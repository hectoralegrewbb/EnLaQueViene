import { icon } from '../icons.js';
import { esc, cssColor, money } from '../dom.js';
import { lineCatalog, lineById } from '../../data/lines.js';
import { loadLine, legInfo } from '../../data/cityData.js';
import { tramoKey } from '../../core/saveData.js';
import { lineOpen, tramoOpen, totalStars } from '../../core/progress.js';
import { drawLineMap } from '../lineMap.js';
import { lineArt } from '../busPictures.js';

const starRow = (n) => `<span class="st">${[0, 1, 2].map((i) => icon('star', i < n ? 'y' : '')).join('')}</span>`;

// Elegir línea y tramo sobre el mapa real del recorrido.
export function linesPage(ctx) {
  const { save, scene } = ctx;
  const first = lineOpen(save, lineById(save.last?.line || '60')) ? save.last?.line || '60' : '60';
  const pick = { line: ctx.pick?.line || first, leg: ctx.pick?.leg || save.last?.leg || 'ida' };
  const cards = [...lineCatalog].sort((a, b) => a.stars - b.stars).map((l) => {
    const open = lineOpen(save, l);
    return `<button class="lcard${open ? '' : ' locked'}" data-go="line" data-v="${l.id}">
      <div class="art" style="background:${cssColor(l.livery.body)}33"><img src="${lineArt(scene, l)}" alt="">${open ? '' : `<div class="lock"><div>${icon('lock')}Faltan ${Math.max(1, l.stars - totalStars(save))} estrellas</div></div>`}</div>
      <h3>Línea ${l.id}<span>${icon('star')}${lineStars(save, l.id)}</span></h3><p>${esc(l.terminals.join(' ↔ '))}</p><q>${esc(l.tagline)}</q></button>`;
  }).join('');
  return {
    cls: 'shade',
    html: `<div class="wrap"><div class="headbar"><button class="iconbtn" data-go="page" data-v="home">${icon('left')}</button><h2>Elegí tu recorrido</h2><span class="wallet">${icon('coin')}${money(save.money)}</span></div>
      <div class="lines">${cards}</div><div data-body></div></div>`,
    ready: (node) => {
      const body = node.querySelector('[data-body]');
      const select = (line, leg, scroll) => {
        pick.line = line;
        pick.leg = leg;
        node.querySelectorAll('.lcard').forEach((c) => {
          const on = c.dataset.v === line;
          c.classList.toggle('sel', on);
          if (on && scroll) c.parentElement.scrollLeft = c.offsetLeft - (c.parentElement.clientWidth - c.clientWidth) / 2;
        });
        showLeg(body, ctx, pick);
      };
      select(pick.line, pick.leg, true);
      return { line: (id) => select(id, pick.leg, true), leg: (leg) => select(pick.line, leg, false), tramo: (n) => ctx.drive({ ...pick, tramo: Number(n) }) };
    }
  };
}

function lineStars(save, id) {
  return Object.entries(save.tramos).filter(([k]) => k.startsWith(`${id}-`)).reduce((a, [, t]) => a + t.stars, 0);
}

async function showLeg(body, { save }, pick) {
  const line = lineById(pick.line);
  const token = `${pick.line}-${pick.leg}`;
  body.dataset.token = token;
  let doc;
  try {
    doc = await loadLine(pick.line);
  } catch (e) {
    body.innerHTML = '<p>No pude traer el mapa de esta línea. Fijate la conexión.</p>';
    return;
  }
  if (body.dataset.token !== token) return;
  const info = legInfo(doc, pick.leg);
  const open = lineOpen(save, line);
  const now = info.tramos.find((t) => open && tramoOpen(save, line.id, pick.leg, t.n) && !save.tramos[tramoKey(line.id, pick.leg, t.n)]);
  const rows = info.tramos.map((t) => {
    const done = save.tramos[tramoKey(line.id, pick.leg, t.n)];
    const can = open && tramoOpen(save, line.id, pick.leg, t.n);
    return `<button class="tramo${now && now.n === t.n ? ' now' : ''}" data-go="tramo" data-v="${t.n}" ${can ? '' : 'disabled'}><span class="n">${can ? t.n + 1 : icon('lock')}</span>
      <div><b>${esc(t.from)} → ${esc(t.to)}</b><small>${t.km.toFixed(1).replace('.', ',')} km · ${t.stops} paradas${done && done.score ? ` · ${done.score.toLocaleString('es-AR')} pts` : ''}</small></div>${starRow(done ? done.stars : 0)}</button>`;
  }).join('');
  const leg = (id, text) => `<button class="${pick.leg === id ? 'on' : ''}" data-go="leg" data-v="${id}">${text}</button>`;
  const total = info.stops[info.stops.length - 1].km;
  body.innerHTML = `<div class="legrow"><div class="seg">${leg('ida', 'Ida')}${leg('vuelta', 'Vuelta')}</div><span>${total.toFixed(0)} km · ${info.stops.length} paradas reales</span></div>
    <canvas class="map"></canvas><div class="tramos">${rows}</div>`;
  drawLineMap(body.querySelector('canvas'), info, line, (n) => {
    if (open && save.tramos[tramoKey(line.id, pick.leg, n)]) return 'done';
    return now && now.n === n ? 'now' : 'todo';
  });
}
