import { makeBusTexture } from '../art/vehicleArt.js';

const cache = new Map();

// Colectivo de costado con sus ruedas puestas, como imagen para las tarjetas.
export function lineArt(scene, line) {
  if (cache.has(line.id)) return cache.get(line.id);
  const src = (key) => scene.textures.get(key).getSourceImage();
  const body = src(`busSide_${line.id}`);
  const wheel = src('sideWheel0');
  const c = document.createElement('canvas');
  c.width = body.width;
  c.height = body.height;
  const g = c.getContext('2d');
  g.drawImage(body, 0, 0);
  const k = body.width / 84;
  [18, 58].forEach((x) => g.drawImage(wheel, x * k - wheel.width / 2, 25 * k - wheel.height / 2));
  cache.set(line.id, c.toDataURL());
  return cache.get(line.id);
}

// Colectivo visto de arriba con los adornos puestos, para el taller.
export function roofArt(scene, line, deco) {
  makeBusTexture(scene, 'busPreview', line.livery, deco);
  return scene.textures.get('busPreview').getSourceImage().toDataURL();
}
