import { icon } from '../icons.js';
import { esc, faceUrl } from '../dom.js';
import { places } from '../../data/places.js';
import { regulars } from '../../data/dialogues/regulars.js';
import { careerGoals } from '../../data/missions.js';
import { goalValues } from '../../core/progress.js';
import { createLook, customLook } from '../../art/peopleArt.js';
import { createRng } from '../../core/rng.js';

const looks = {
  station: ['bus', '#3f69b5'], gov: ['home', '#8a6d3b'], park: ['sun', '#3d8a55'], school: ['book', '#7a5bb5'], hospital: ['heart', '#b34a4a'],
  theater: ['party', '#a8476f'], mall: ['coin', '#b0702a'], church: ['star', '#5c6b8a'], subway: ['map', '#2f8a86']
};

export const regularLook = (r) => customLook(createLook(createRng(r.look), 'normal', r.age), { ...r.style, kind: r.id });

// Álbum: lugares reales por los que pasaste, los habitués con su historia y las metas de carrera.
export function albumPage({ save, scene }) {
  const owned = new Set(save.album);
  const values = goalValues(save);
  const figs = places.map((p) => {
    const [ic, color] = looks[p.kind] || looks.gov;
    return owned.has(p.id) ? `<div class="fig" style="--c:${color}">${icon(ic)}<b>${esc(p.title)}</b><span>${esc(p.note)}</span></div>` : `<div class="fig no">${icon('ask')}<b>${esc(p.title)}</b><span>Pasá manejando por al lado.</span></div>`;
  }).join('');
  const people = regulars.map((r) => {
    const n = save.regulars[r.id] || 0;
    const done = n >= r.chapters.length;
    if (!n) return `<div class="fig no">${icon('person')}<b>${esc(r.title)}</b><span>Todavía no se cruzaron.</span></div>`;
    return `<div class="fig" style="--c:${done ? '#7f6ad6' : '#4a5482'}"><img src="${faceUrl(scene, regularLook(r), 'happy')}" alt=""><b>${esc(r.name)}</b><span>${esc(done ? r.gift : r.about)}</span><div class="bar2"><i style="width:${(n / r.chapters.length) * 100}%"></i></div></div>`;
  }).join('');
  const goals = careerGoals.map((g) => {
    const done = save.career.done.includes(g.id);
    const v = Math.min(g.target, values[g.id] || 0);
    return `<li class="${done ? 'yes' : ''}">${icon(done ? 'check' : 'star')}<div><b>${esc(g.text)}</b><span>${done ? 'Cumplida' : `${v.toLocaleString('es-AR')} de ${g.target.toLocaleString('es-AR')}`}</span></div></li>`;
  }).join('');
  return {
    cls: 'shade',
    html: `<div class="wrap"><div class="headbar"><button class="iconbtn" data-go="page" data-v="home">${icon('left')}</button><h2>Álbum</h2><span class="wallet">${icon('album')}${owned.size}/${places.length}</span></div>
      <h4>Metas de carrera</h4><ul class="rules">${goals}</ul>
      <h4>Habitués</h4><div class="cards">${people}</div>
      <h4>Lugares del recorrido</h4><div class="cards">${figs}</div></div>`
  };
}
