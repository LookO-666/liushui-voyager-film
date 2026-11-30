// Collapse the assembled figure to one matte before lighting its outside edge.
// Draw instruments and scenery on the destination, outside this group.
const surfaces = new Map();

function surface(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d');
}

export function silhouette(target, draw, options = {}) {
  const {width, height} = target.canvas;
  const key = width + 'x' + height;
  if (!surfaces.has(key)) {
    surfaces.set(key, {figure: surface(width, height), light: surface(width, height),
                       composite: surface(width, height)});
  }
  const {figure, light, composite} = surfaces.get(key);
  if (target === figure) {
    draw(target);
    return;
  }

  figure.clearRect(0, 0, width, height);
  figure.save();
  try {
    figure.setTransform(target.getTransform());
    draw(figure);
  } finally {
    figure.restore();
  }
  figure.save();
  figure.globalCompositeOperation = 'source-in';
  figure.fillStyle = options.ink || '#191819';
  figure.fillRect(0, 0, width, height);
  figure.restore();

  light.clearRect(0, 0, width, height);
  light.drawImage(figure.canvas, 0, 0);
  light.save();
  light.globalCompositeOperation = 'source-in';
  light.fillStyle = options.rim || '#f2ca8f';
  light.fillRect(0, 0, width, height);
  light.restore();

  const unit = width / 1920;
  composite.clearRect(0, 0, width, height);
  composite.save();
  composite.shadowBlur = 7 * unit;
  composite.shadowColor = 'rgba(248,188,110,0.64)';
  composite.drawImage(light.canvas, 2.65 * unit, -2.45 * unit);
  composite.restore();
  composite.save();
  composite.globalAlpha = 0.54;
  composite.drawImage(light.canvas, -1.05 * unit, 0.7 * unit);
  composite.restore();
  composite.drawImage(figure.canvas, 0, 0);

  target.save();
  target.resetTransform();
  target.drawImage(composite.canvas, 0, 0);
  target.restore();
}
