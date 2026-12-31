import { el, root } from './dom.js';

// El mapa real se dibuja con la placa de video: sin WebGL no hay ciudad.
export function showNoWebGl() {
  root().append(el('section', 'screen center', `<div class="card"><h2>No puedo dibujar la ciudad</h2>
    <p>El mapa real del recorrido necesita WebGL y este navegador lo tiene apagado o no lo trae.</p>
    <p>Probá con Chrome, Firefox o Safari actualizados, o activá la aceleración por hardware en la configuración.</p></div>`));
}
