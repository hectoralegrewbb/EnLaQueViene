import { faceKey } from '../art/peopleArt.js';

// La interfaz es HTML encima del lienzo: textos nítidos, botones grandes y respeta la muesca del celular.
export const root = () => document.getElementById('ui');

export function el(tag, cls = '', html = '') {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (html) node.innerHTML = html;
  return node;
}

export function esc(text) {
  return String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

// Botón de juego: responde al apoyar el dedo, no al levantarlo. Con hold avisa también cuando se suelta,
// aunque el dedo se haya ido del botón.
export function press(node, down, up = null) {
  const fingers = new Set();
  node.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (node.disabled) return;
    // primer dedo en la pantalla: lo que haya quedado anotado de antes es un dedo que se levantó sin avisar
    if (e.isPrimary) fingers.clear();
    fingers.add(e.pointerId);
    try { node.setPointerCapture(e.pointerId); } catch (err) { /* algunos navegadores no lo dejan */ }
    node.classList.add('on');
    down(e);
  });
  const release = (e) => {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    node.classList.remove('on');
    if (up) up(e);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => node.addEventListener(ev, release));
  node.addEventListener('contextmenu', (e) => e.preventDefault());
  return node;
}

// Cambia el texto solo si es distinto: así la pantalla no se repinta de más.
export function setText(node, text) {
  if (node.__text === text) return;
  node.__text = text;
  node.textContent = text;
}

export function toggle(node, cls, on) {
  if (node.classList.contains(cls) !== !!on) node.classList.toggle(cls, !!on);
}

// Retrato de un pasajero como imagen (la cara la dibuja el armador de pasajeros).
const faces = new Map();
export function faceUrl(scene, look, mood) {
  const key = faceKey(scene, look, mood);
  if (!faces.has(key)) {
    if (faces.size > 260) faces.clear();
    faces.set(key, scene.textures.get(key).getSourceImage().toDataURL());
  }
  return faces.get(key);
}

export function money(amount) {
  return `$${Math.round(amount).toLocaleString('es-AR')}`;
}

export function clockText(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const cssColor = (c) => '#' + c.toString(16).padStart(6, '0');

// Letra oscura o clara según el fondo.
export function inkFor(color) {
  const lum = ((color >> 16) & 255) * 0.3 + ((color >> 8) & 255) * 0.59 + (color & 255) * 0.11;
  return lum > 150 ? '#23273a' : '#ffffff';
}
