import { el, esc, faceUrl, press, money } from './dom.js';
import { gameBus } from '../core/gameBus.js';
import { fareSections, sectionPrice, correctSectionIndex } from '../systems/fareSystem.js';
import { loadSave, updateSave } from '../core/saveData.js';

const helpedFares = 4;
const alternatives = {
  noBalance: [{ value: 'pass', label: 'Pasá igual', sub: 'viaja sin pagar', cls: 'yes' }, { value: 'out', label: 'Bajate', sub: 'se enoja', cls: 'no' }],
  argue: [{ value: 'insist', label: 'Es lo que es', sub: 'más estrés', cls: 'no' }, { value: 'lower', label: 'Cobrarle menos', sub: 'riesgo de multa', cls: 'yes' }]
};

// Cobro: el pasajero dice adónde va, se ven los kilómetros y el chofer marca la sección. Después apoya la SUBE.
export class FareSheet {
  constructor(parent, scene) {
    this.parent = parent;
    this.scene = scene;
    this.node = null;
    this.request = null;
    this.help = Math.max(0, helpedFares - (loadSave().seen.fares || 0));
  }

  show(req) {
    this.request = req;
    this.close();
    const p = req.passenger;
    this.node = el('div', 'sheet fare');
    this.node.innerHTML = `
      <div class="head"><div class="face"><img src="${faceUrl(this.scene, p.look, p.mood)}" alt=""></div>
        <div class="say"><small>${esc(p.name)} · ${esc(p.tagLabel || p.def.label)}${p.unregistered ? ' <span class="warn">· SUBE sin registrar: paga doble</span>' : ''}</small><p>${esc(req.text)}</p></div></div>
      <div class="dest"><b>${esc(p.destName)}</b><span>${p.km.toFixed(1).replace('.', ',')} km</span></div>`;
    const keys = el('div', 'keys');
    this.buttons = this.options(req, p).map((o) => {
      const b = el('button', o.cls || '', `<b>${esc(o.label)}</b><small>${esc(o.sub)}</small>`);
      press(b, () => this.choose(o.value));
      keys.append(b);
      return { b, value: o.value };
    });
    this.node.append(keys);
    this.parent.append(this.node);
  }

  options(req, p) {
    if (req.mode !== 'sections') return alternatives[req.mode];
    const right = correctSectionIndex(p.km);
    return fareSections().map((s, i) => ({ value: i, label: s.id.replace(' km', ''), sub: money(sectionPrice(i, p.unregistered)), cls: this.help > 0 && i === right ? 'hint' : '' }));
  }

  choose(value) {
    if (!this.request) return;
    if (this.request.mode === 'sections') {
      this.help = Math.max(0, this.help - 1);
      updateSave((s) => { s.seen.fares = (s.seen.fares || 0) + 1; });
    }
    gameBus.emit('action:answer', value);
  }

  key(i) {
    if (!this.request || !this.buttons[i]) return false;
    this.choose(this.buttons[i].value);
    return true;
  }

  // Apoyó la tarjeta: la franja se pone verde un instante y se va.
  resolve({ boarded, price }) {
    this.request = null;
    if (!this.node) return;
    if (!boarded || price === undefined) { this.close(); return; }
    const node = this.node;
    node.classList.add('ok');
    node.querySelector('.dest').innerHTML = `<b>SUBE aceptada</b><span>${money(price)}</span>`;
    node.querySelector('.keys').style.opacity = 0.35;
    this.closing = setTimeout(() => { if (this.node === node) this.close(); }, 320);
  }

  close() {
    clearTimeout(this.closing);
    if (this.node) this.node.remove();
    this.node = null;
  }
}
