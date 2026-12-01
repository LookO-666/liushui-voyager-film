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

// The three expanding wakes become cut grooves in one oblique plane. Only a
// shallow band of brass is revealed, catching the same low light as the river.
let metalLayer;
function recordSurface(out,t) {
  const reveal=ease(4.42,6.52,t);
  if (!reveal) return;
  if(!metalLayer){
    metalLayer=document.createElement('canvas');metalLayer.width=W;metalLayer.height=H;
  }
  const c=metalLayer.getContext('2d');c.clearRect(0,0,W,H);
  const groove=ease(4.22,7.04,t);
  const life=t-2.18, reach=1-Math.exp(-life*.64);
  const rx=lerp(66+920*reach,934,groove), ry=lerp(8+86*reach,350,groove);
  c.save();
  c.globalAlpha*=reveal;
  c.translate(lerp(731,1490,groove),lerp(677,395,groove));
  c.rotate(lerp(-.045,-.29,groove));
  c.scale(1,ry/rx);
  // One broad, softened specular reflection changes with the viewing angle.
  const light=-.17+.29*ease(4.5,7.5,t);
  const foil=c.createLinearGradient(-rx,0,rx,0);
  const bands=[[0,'#1c2e30'],[.17,'#414032'],[.33,'#5e5038'],[.45+light,'#9b7142'],
    [.52+light,'#c2a266'],[.63+light,'#746345'],[.84,'#514333'],[1,'#273326']];
  for(const [at,tone] of bands)foil.addColorStop(at,tone);
  // Soft edges let the field develop out of the water, then indicate disc thickness.
  for(const [inner,outer,alpha] of [[.69,1.04,.33],[.75,1.03,.43],[.81,1.012,.50]]){
    c.beginPath();c.arc(0,0,rx*outer,0,tau);
    c.arc(0,0,rx*inner,tau,0,true);c.closePath();c.fillStyle=foil;
    c.save();c.globalAlpha*=alpha;c.fill();c.restore();
  }
  const sheen=c.createLinearGradient(-rx,0,rx,0);
  sheen.addColorStop(0,'rgba(94,84,58,0)');sheen.addColorStop(.24,'rgba(177,142,86,.20)');
  sheen.addColorStop(.50+light,'rgba(245,215,151,.82)');sheen.addColorStop(.69+light,'rgba(181,147,89,.35)');
  sheen.addColorStop(1,'rgba(103,83,51,0)');
  for(let i=0;i<22;i++){
    const r=rx*(.772+i*.0102);
    c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=i%5===0?2.3:1.1;
    c.strokeStyle=i%3===0?'rgba(33,44,40,.46)':sheen;c.stroke();
  }
  c.restore();
  // Only the front crescent catches light. Fade the far surface in screen
  // space so its outer edge dissolves into the same mist as the riverbank.
  c.save();c.globalCompositeOperation='destination-in';
  const haze=c.createLinearGradient(0,300,0,725);
  haze.addColorStop(0,'rgba(0,0,0,0)');haze.addColorStop(.36,'rgba(0,0,0,.10)');
  haze.addColorStop(.73,'rgba(0,0,0,.78)');haze.addColorStop(1,'#000');
  c.fillStyle=haze;c.fillRect(0,0,W,H);c.restore();
  out.drawImage(metalLayer,0,0);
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
    c.lineWidth = thickness * 1.7; c.strokeStyle = 'rgba(7,37,35,' + (alpha * taper * 0.6) + ')'; c.stroke();
    c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by);
    c.lineWidth = thickness; c.strokeStyle = 'rgba(' + light + ',' + (alpha * taper * 0.96) + ')'; c.stroke();
    // The crest nearest the light flashes briefly while its trough stays cool.
    const gleam = Math.exp(-(((u0 - .27 - .24*spread + .07*Math.sin(t*.80))/ .105)**2));
    if(gleam>.035){
      c.beginPath();c.moveTo(ax,ay-.8);c.lineTo(bx,by-.8);
      c.strokeStyle='rgba(255,228,170,'+(.82*alpha*taper*gleam)+')';
      c.lineWidth=thickness*.62;c.stroke();
    }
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

  recordSurface(image,t);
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
