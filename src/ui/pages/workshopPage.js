import { icon } from '../icons.js';
import { esc, money } from '../dom.js';
import { upgrades, decorations, upgradePrice, neonColors } from '../../data/workshop.js';
import { bonusStations } from '../../audio/bonusSongs.js';
import { unlockValues, unlockedSongs } from '../../core/progress.js';
import { radio } from '../../audio/radio.js';
import { lineById } from '../../data/lines.js';
import { updateSave, loadSave } from '../../core/saveData.js';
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
  const neon = neonColors.map((n) => {
    const own = save.neonOwned.includes(n.id);
    const on = save.neon === n.id;
    const swatch = `<span class="ic" style="width:26px;height:26px;border-radius:50%;flex:none;background:${n.rgb === null ? 'conic-gradient(#ff5f6d,#ffc94d,#5dff8a,#4fd4ff,#a46bff,#ff5fc8,#ff5f6d)' : `#${n.rgb.toString(16).padStart(6, '0')}`};box-shadow:0 0 12px ${n.rgb === null ? '#ffffff88' : `#${n.rgb.toString(16).padStart(6, '0')}`}"></span>`;
    const action = own ? `<button class="btn ${on ? 'violet' : ''}" data-go="neon" data-v="${n.id}">${on ? 'Puesto' : 'Poner'}</button>` : `<button class="btn main" data-go="buyNeon" data-v="${n.id}" ${save.money >= n.price ? '' : 'disabled'}>${money(n.price)}</button>`;
    return `<div class="item">${swatch}<div><b>${esc(n.name)}</b><span>${esc(n.text)}</span></div>${action}</div>`;
  }).join('');
  const values = unlockValues(save);
  const open = unlockedSongs(save).map((st) => st.id);
  const tapes = bonusStations.map((st) => {
    const got = open.includes(st.id);
    const playing = radio.station && radio.station.id === st.id;
    const need = `${esc(st.need.text)} (${Math.min(values[st.need.key], st.need.n)}/${st.need.n})`;
    const action = got ? `<button class="btn ${playing ? 'violet' : ''}" data-go="listen" data-v="${st.id}">${playing ? 'Parar' : 'Escuchar'}</button>` : `<button class="btn" disabled>${icon('lock')}</button>`;
    return `<div class="item">${icon(got ? 'note' : 'lock')}<div><b>${esc(st.name)}</b><span>${got ? `${esc(st.genre.toLowerCase())} · suena en la radio del colectivo` : need}</span></div>${action}</div>`;
  }).join('');
  const change = (fn) => { updateSave(fn); sfx.sticker(); ctx.refresh(); };
  return {
    cls: 'shade',
    html: `<div class="wrap"><div class="headbar"><button class="iconbtn" data-go="page" data-v="home">${icon('left')}</button><h2>Taller</h2><span class="wallet">${icon('coin')}${money(save.money)}</span></div>
      <div class="busview"><img src="${roofArt(scene, line, save.decoOn)}" alt="Tu colectivo visto desde arriba"></div>
      <h4>Mecánica</h4><div class="shop">${parts}</div><h4>Adornos</h4><div class="shop">${deco}</div>
      <h4>Luces de neón</h4><div class="shop">${neon}</div><h4>Casetes</h4><div class="shop">${tapes}</div></div>`,
    ready: () => ({
      buy: (id) => {
        const u = upgrades.find((x) => x.id === id);
        change((s) => { const price = upgradePrice(u, s); if (price !== null && s.money >= price) { s.money -= price; s.upgrades[id] = (s.upgrades[id] || 0) + 1; } });
      },
      deco: (id) => {
        const d = decorations.find((x) => x.id === id);
        change((s) => { if (s.money >= d.price && !s.decoOwned.includes(id)) { s.money -= d.price; s.decoOwned.push(id); s.decoOn.push(id); } });
      },
      buyNeon: (id) => {
        const n = neonColors.find((x) => x.id === id);
        change((s) => { if (s.money >= n.price && !s.neonOwned.includes(id)) { s.money -= n.price; s.neonOwned.push(id); s.neon = id; } });
      },
      neon: (id) => change((s) => { s.neon = s.neon === id ? '' : id; }),
      // escuchar un casete ganado desde el taller (se corta al salir)
      listen: (id) => {
        radio.setStations(unlockedSongs(loadSave()));
        if (radio.station && radio.station.id === id) radio.off(); else radio.tune(id);
        ctx.refresh();
      },
      wear: (id) => change((s) => { s.decoOn = s.decoOn.includes(id) ? s.decoOn.filter((x) => x !== id) : [...s.decoOn, id]; })
    })
  };
}
