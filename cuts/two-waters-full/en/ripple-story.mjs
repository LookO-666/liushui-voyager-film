// A short visual memory of chapter three, drawn after the listening excerpt ends.
import { boyaStory } from './boya-story.mjs';

const W = 1920, H = 1080;
const start = 654, end = 662.3;
const tau = Math.PI * 2;
const lerp = (a, b, u) => a + (b - a) * u;

function ease(a, b, value) {
  const u = Math.max(0, Math.min(1, (value - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

let drawing;
function memoryCanvas() {
  if (!drawing) {
    drawing = document.createElement('canvas');
    drawing.width = W;
    drawing.height = H;
  }
  return drawing;
}

// At first each contour follows the water curling round the toe of the same rock
// seen in chapter three. As the camera loses the bank, the ripples take on a
// common centre, tilt and spacing, anticipating the record's engraved surface.
function wake(c, index, t) {
  const born = 2.18 + index * 0.33;
  const life = t - born;
  if (life <= 0) return;
  const reach = 1 - Math.exp(-life * 0.64);
  const groove = ease(4.22, 7.04, t);
  const spread = 1 - Math.exp(-life * 0.9);
  const cx = lerp(731, 1490, groove);
  const cy = lerp(677, 395, groove);
  const rx = lerp(66 + 920 * reach, 934 - index * 23, groove);
  const ry = lerp(8 + 86 * reach, 350 - index * 11, groove);
  const angle = lerp(-0.045, -0.29, groove);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  // A wake first describes an open crescent downstream of the stone.
  const from = lerp(0.44 - 0.38 * spread, -0.26, groove);
  const to = lerp(2.64 + 0.52 * spread, 3.28, groove);
  const alpha = ease(0, 0.42, life) * (1 - 0.15 * index);
  const warm = ease(4.38, 6.75, t);
  const light = [
    Math.round(lerp(181, 228, warm)),
    Math.round(lerp(220, 192, warm)),
    Math.round(lerp(201, 129, warm))
  ].join(',');
  for (let j = 0; j < 84; j++) {
    const u0 = j / 84, u1 = (j + 1) / 84;
    const point = u => {
      const a = lerp(from, to, u);
      const uneven = (1 - groove) * spread * (2.8 * Math.sin(8 * a + t)
        + 1.6 * Math.sin(19 * a - 1.4 * t + index));
      const x = (rx + uneven) * Math.cos(a);
      const y = (ry + uneven) * Math.sin(a);
      return [cx + x * cos - y * sin, cy + x * sin + y * cos];
    };
    const [ax, ay] = point(u0), [bx, by] = point(u1);
    const taper = Math.sin(Math.PI * (u0 + u1) * 0.5) ** 0.58;
    const thickness = lerp(3.9, 2.4, groove) * (0.4 + 0.6 * taper);
    c.beginPath(); c.moveTo(ax, ay + 2.4); c.lineTo(bx, by + 2.4);
    c.lineWidth = thickness * 1.4; c.strokeStyle = 'rgba(7,37,35,' + (alpha * taper * 0.6) + ')'; c.stroke();
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
    c.lineWidth = thickness; c.strokeStyle = 'rgba(' + light + ',' + (alpha * taper * 0.96) + ')'; c.stroke();
  }
}

export function rippleStory(c, filmTime) {
  if (filmTime < start || filmTime >= end) return;
  const t = filmTime - start;
  const opacity = ease(0, 0.48, t) * (1 - ease(6.54, end - start, t));
  if (opacity <= 0) return;
  const surface = memoryCanvas();
  const image = surface.getContext('2d');
  image.save();
  image.fillStyle = '#0d1c23';
  image.fillRect(0, 0, W, H);

  // Use the very same set, rocks, sun, paper and running streamlines the viewer
  // saw before. Time gradually coasts, staying inside the river-only shot.
  const screenTime = 237.55 + 3.85 * (1 - Math.exp(-t * 0.32));
  const slip = ease(1.58, 4.82, t);
  const water = 1 - ease(3.25, 5.85, t);
  if (water > 0) {
    image.save();
    image.translate(731, 677);
    image.scale(1 + 0.11 * slip, 1 + 0.11 * slip);
    image.translate(-731, -677);
    boyaStory(image, screenTime);
    image.restore();
    image.fillStyle = 'rgba(13,28,35,' + (1 - water) + ')';
    image.fillRect(0, 0, W, H);
  }

  image.lineCap = 'round';
  for (let i = 0; i < 3; i++) wake(image, i, t);
  // Keep every bit of the new imagery above the film's burnt-in subtitles.
  const lower = image.createLinearGradient(0, 740, 0, 930);
  lower.addColorStop(0, 'rgba(13,28,35,0)');
  lower.addColorStop(1, '#0d1c23');
  image.fillStyle = lower;
  image.fillRect(0, 740, W, 190);
  image.fillStyle = '#0d1c23';
  image.fillRect(0, 930, W, 150);
  image.restore();

  c.save();
  c.globalAlpha *= opacity;
  c.drawImage(surface, 0, 0);
  c.restore();
}
