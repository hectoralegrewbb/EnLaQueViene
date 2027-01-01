import { el, money } from './dom.js';
import { totalStars } from '../core/progress.js';
import { resetProgress } from '../core/saveData.js';
import { onAction } from './screen.js';

// Lo que se pierde, en palabras: solo lo que hay.
function losses(save) {
  const stars = totalStars(save);
  const stories = Object.keys(save.regulars).length;
  const list = [
    stars && `${stars} ${stars === 1 ? 'estrella' : 'estrellas'}`,
    save.money && money(save.money),
    save.album.length && `${save.album.length} ${save.album.length === 1 ? 'figurita' : 'figuritas'}`,
    Object.keys(save.upgrades).length + save.decoOwned.length && 'lo del taller',
    stories && `${stories} ${stories === 1 ? 'historia empezada' : 'historias empezadas'}`
  ].filter(Boolean);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list[list.length - 1]}` : list[0];
}

// Partida nueva: avisa qué se borra y recién con el segundo toque empieza de cero. Los ajustes quedan.
export function askNewGame(parent, save, onStart) {
  const lost = losses(save);
  const node = el('div', 'cover', `
    <div class="card"><h2>¿Empezar de cero?</h2>
      <p>${lost ? `Vas a perder ${lost}. No se puede recuperar.` : 'Volvés a ser suplente, en el primer tramo de la 60.'}</p>
      <p class="tip">Los ajustes quedan como están.</p>
      <div class="acts two"><button class="btn" data-go="no">Cancelar</button><button class="btn bad" data-go="yes">Sí, empezar</button></div>
    </div>`);
  onAction(node, { no: () => node.remove(), yes: () => { resetProgress(); node.remove(); onStart(); } });
  parent.append(node);
  return node;
}
