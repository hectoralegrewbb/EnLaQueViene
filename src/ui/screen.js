import { el, root } from './dom.js';

// Pantalla de menú en HTML atada a una escena: se monta al crearla y se borra al salir.
export function mountScreen(scene, cls, html) {
  const node = el('section', `screen ${cls}`, html);
  root().append(node);
  scene.events.once('shutdown', () => node.remove());
  return node;
}

// Un solo oyente por pantalla: cada botón dice en data-go qué hace y con qué dato.
export function onAction(node, actions) {
  node.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (!b || !node.contains(b) || b.disabled) return;
    const fn = actions[b.dataset.go];
    if (fn) fn(b.dataset.v, b);
  });
}
