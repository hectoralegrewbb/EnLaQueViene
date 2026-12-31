import { icon } from '../icons.js';
import { esc, money } from '../dom.js';
import { upgrades, decorations, upgradePrice } from '../../data/workshop.js';
import { lineById } from '../../data/lines.js';
import { updateSave } from '../../core/saveData.js';
import { roofArt } from '../busPictures.js';
import { sfx } from '../../audio/sfx.js';

// Taller: el sueldo se gasta en mejoras que se sienten al manejar y en adornos que se ven en la calle.
export function workshopPage(ctx) {
  const { save, scene } = ctx;
  const line = lineById(save.last?.line || '60');
  const parts = upgrades.map((u) => {
    const level = save.upgrades[u.id] || 0;
    const price = upgradePrice(u, save);
    const action = price === null ? '<button class="btn" disabled>Al máximo</button>' : `<button class="btn main" data-go="buy" data-v="${u.id}" ${save.money >= price ? '' : 'disabled'}>${money(price)}</button>`;
    return `<div class="item">${icon(u.icon)}<div><b>${esc(u.name)}</b><span>${esc(u.text)}</span><div class="pips">${u.prices.map((_, i) => `<i class="${i < level ? 'y' : ''}"></i>`).join('')}</div></div>${action}</div>`;
  }).join('');
  const deco = decorations.map((d) => {
    const own = save.decoOwned.includes(d.id);
    const on = save.decoOn.includes(d.id);
    const action = own ? `<button class="btn ${on ? 'violet' : ''}" data-go="wear" data-v="${d.id}">${on ? 'Puesto' : 'Poner'}</button>` : `<button class="btn main" data-go="deco" data-v="${d.id}" ${save.money >= d.price ? '' : 'disabled'}>${money(d.price)}</button>`;
    return `<div class="item">${icon(d.id === 'bocina' ? 'horn' : 'star')}<div><b>${esc(d.name)}</b><span>${esc(d.text)}</span></div>${action}</div>`;
  }).join('');
  const change = (fn) => { updateSave(fn); sfx.sticker(); ctx.refresh(); };
  return {
    cls: 'shade',
    html: `<div class="wrap"><div class="headbar"><button class="iconbtn" data-go="page" data-v="home">${icon('left')}</button><h2>Taller</h2><span class="wallet">${icon('coin')}${money(save.money)}</span></div>
      <div class="busview"><img src="${roofArt(scene, line, save.decoOn)}" alt="Tu colectivo visto desde arriba"></div>
      <h4>Mecánica</h4><div class="shop">${parts}</div><h4>Adornos</h4><div class="shop">${deco}</div></div>`,
    ready: () => ({
      buy: (id) => {
        const u = upgrades.find((x) => x.id === id);
        change((s) => { const price = upgradePrice(u, s); if (price !== null && s.money >= price) { s.money -= price; s.upgrades[id] = (s.upgrades[id] || 0) + 1; } });
      },
      deco: (id) => {
        const d = decorations.find((x) => x.id === id);
        change((s) => { if (s.money >= d.price && !s.decoOwned.includes(id)) { s.money -= d.price; s.decoOwned.push(id); s.decoOn.push(id); } });
      },
      wear: (id) => change((s) => { s.decoOn = s.decoOn.includes(id) ? s.decoOn.filter((x) => x !== id) : [...s.decoOn, id]; })
    })
  };
}
