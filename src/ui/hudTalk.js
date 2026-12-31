import { el, esc, faceUrl, press } from './dom.js';
import { gameBus } from '../core/gameBus.js';

// Cuadro de diálogo arriba de los controles: cara, nombre, lo que dice y, si pregunta algo, dos respuestas.
export class HudTalk {
  constructor(parent, scene) {
    this.scene = scene;
    this.node = el('div', 'talk');
    parent.append(this.node);
    this.queue = [];
    this.left = 0;
    this.talk = null;
  }

  // Frases sueltas: esperan su turno y duran según el largo. Con una pregunta abierta no se muestran.
  say({ passenger, text, trouble, long }) {
    if (!text) return;
    const line = { passenger, text, trouble, seconds: Math.min(6.5, (long ? 2.4 : 1.5) + text.length * 0.047) };
    if (this.talk) return;
    if (this.left > 0 && (trouble || long)) { this.queue = [line]; this.left = Math.min(this.left, 0.9); return; }
    if (this.left > 0.9) { if (this.queue.length < 2) this.queue.push(line); return; }
    this.show(line);
  }

  show(line) {
    this.left = line.seconds;
    this.node.replaceChildren(this.box(line.passenger, line.text, line.trouble));
  }

  box(p, text, trouble = false, tag = '') {
    const mood = p.asleep ? 'asleep' : p.mood;
    return el('div', `box${trouble ? ' trouble' : ''}`, `
      <div class="face"><img src="${faceUrl(this.scene, p.look, mood)}" alt=""></div>
      <div class="who">${esc(p.name)}${tag ? ` <em>${esc(tag)}</em>` : ''}</div>
      <p>${esc(text)}</p>`);
  }

  ask(talk) {
    this.talk = talk;
    this.queue = [];
    const tag = talk.regular ? `${talk.regular} · ${talk.chapter}/${talk.chapters}` : talk.favor ? 'Te pide un favor' : '';
    const box = this.box(talk.passenger, talk.text, false, tag);
    const opts = el('div', 'opts');
    talk.options.forEach((o, i) => {
      const b = el('button', '', esc(o[0]));
      press(b, () => gameBus.emit('action:talk', i));
      opts.append(b);
    });
    this.bar = el('div', 'time');
    box.append(opts, this.bar);
    this.node.replaceChildren(box);
  }

  // Teclas 1 y 2 para contestar.
  key(i) {
    if (!this.talk || i > 1) return false;
    gameBus.emit('action:talk', i);
    return true;
  }

  close() {
    this.talk = null;
    this.left = 0;
    this.node.replaceChildren();
  }

  update(dt) {
    if (this.talk) {
      this.bar.style.transform = `scaleX(${Math.max(0, this.talk.left / this.talk.total).toFixed(3)})`;
      return;
    }
    if (this.left <= 0) return;
    this.left -= dt;
    if (this.left > 0) return;
    const next = this.queue.shift();
    if (next) this.show(next); else this.node.replaceChildren();
  }
}
