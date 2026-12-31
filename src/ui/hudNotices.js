import { el, esc, money } from './dom.js';
import { icon } from './icons.js';

// Avisos sobre la calle: píldoras, carteles grandes, la próxima esquina, la radio y los numeritos que suben.
export class HudNotices {
  constructor(parent) {
    this.parent = parent;
    this.toasts = el('div', 'toasts');
    parent.append(this.toasts);
    this.bannerNode = null;
    this.recent = new Map();
  }

  toast(text, tone = 'info') {
    // el mismo aviso no se repite enseguida
    const now = performance.now();
    if (now - (this.recent.get(text) || -9999) < 2500) return;
    this.recent.set(text, now);
    const node = el('div', `toast ${tone}`, esc(text));
    this.toasts.append(node);
    while (this.toasts.children.length > 2) this.toasts.firstChild.remove();
    const life = 1500 + text.length * 34;
    setTimeout(() => node.classList.add('out'), life);
    setTimeout(() => node.remove(), life + 260);
  }

  banner(title, sub, tone = 'good', seconds = 1.7) {
    if (this.bannerNode) this.bannerNode.remove();
    const node = el('div', 'banner', `<div class="${tone}"><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`);
    this.parent.append(node);
    this.bannerNode = node;
    setTimeout(() => node.remove(), seconds * 1000);
  }

  turn(dir, street) {
    if (this.turnNode) this.turnNode.remove();
    this.turnNode = el('div', 'turn', `${icon(dir > 0 ? 'turnR' : 'turnL')}<span>${esc(street)}</span>`);
    this.parent.append(this.turnNode);
    const node = this.turnNode;
    setTimeout(() => node.remove(), 3400);
  }

  ticker(station, text) {
    if (this.tickerNode) this.tickerNode.remove();
    this.tickerNode = el('div', 'ticker', `<b>${esc(station.name)}</b>${esc(text)}`);
    this.parent.append(this.tickerNode);
    const node = this.tickerNode;
    setTimeout(() => node.remove(), 5600);
  }

  // x, y en porcentaje de la pantalla
  float(text, cls, x, y) {
    const node = el('div', `float ${cls}`, text);
    node.style.left = `${x}%`;
    node.style.top = `${y}%`;
    this.parent.append(node);
    setTimeout(() => node.remove(), 1250);
  }

  stress(delta, reason) {
    const up = delta > 0;
    if (Math.abs(delta) < 2 || !reason) return;
    this.float(`${esc(reason)} ${up ? '+' : ''}${Math.round(delta)}`, up ? 'bad' : 'good', 34 + Math.random() * 8, 47 + Math.random() * 4);
  }

  tip(amount) {
    this.float(`${icon('coin')} ${money(amount)}`, 'tip', 62, 50);
  }
}
