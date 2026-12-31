import { leanOf } from './cityShaders.js';
import { shopColors } from './cityPalette.js';
import { hex } from '../art/pixelCanvas.js';
import { isLandmark } from '../data/places.js';

const perFrame = 2;
// hasta dónde se ve a cada lado del centro en vertical, y el ancho máximo de un cartel de referencia
const sideReach = 142;
const maxWidth = 84;

// Nombres oficiales larguísimos: alcanza con el principio.
const brief = (name) => (name.length <= 32 ? name : `${name.slice(0, 30).replace(/\s+\S*$/, '')}…`);

const styles = {
  shop: { size: 8.4, color: '#ffffff', weight: '700', h: 28, depth: 9 },
  street: { size: 7.6, color: '#ffffff', bg: '#2f5a9a', weight: '700', h: 26, depth: 9.4 },
  stop: { size: 9.6, color: '#ffffff', bg: '#3a76d0', weight: '700', h: 24, depth: 9.6 },
  mark: { size: 10.6, color: '#262a3b', bg: '#ffc94d', weight: '800', h: 60, depth: 9.5 }
};

// Carteles de la calle: comercios, esquinas, paradas y lugares. Se crean de a poco cuando se acercan
// y se borran al quedar atrás, así un tramo con cien locales no pesa.
export class CityLabels {
  constructor(scene, data, track, route) {
    this.scene = scene;
    this.track = track;
    this.live = new Map();
    this.entries = this.collect(data, route).sort((a, b) => a.s - b.s);
  }

  collect(data, route) {
    const out = [];
    const mid = this.track.centerX;
    const put = (kind, s, x, text, bg, side) => {
      const p = this.track.toWorld(x, -s);
      out.push({ kind, s, x: p.x, y: p.y, h: p.h, text, bg, side, lateral: (x - mid) * side });
    };
    const taken = { 1: [], '-1': [] };
    const free = (s, side, gap) => !taken[side].some((v) => Math.abs(v - s) < gap);
    route.stops.forEach((stop) => { put('stop', stop.s + 52, mid + 74, stop.name, null, 1); taken[1].push(stop.s + 52); });
    data.lm.forEach(([s, side, x, y, kind, name]) => {
      if (!isLandmark(kind, name) || !free(s, side, 26)) return;
      const near = this.track.pointAt(s);
      const dx = x - near.x;
      const dy = y - near.y;
      const edge = side > 0 ? 70 : mid - this.track.leftEdgeAt(s) + 22;
      put('mark', s, mid + side * Math.min(150, Math.max(edge, Math.hypot(dx, dy) * 0.6)), kind === 'subway' ? `Subte ${name}` : brief(name), null, side);
      taken[side].push(s);
    });
    data.cr.forEach(([, b, , , , name]) => {
      if (!name || !free(b + 14, 1, 16)) return;
      put('street', b + 14, mid + 56, name.toUpperCase(), null, 1);
      taken[1].push(b + 14);
    });
    data.sh.forEach(([s, side, f, cat, name]) => {
      if (!free(s, side, 14)) return;
      put('shop', s, mid + side * (f + 3), name, hex(shopColors[cat] || 0x4a86d8), side);
      taken[side].push(s);
    });
    return out;
  }

  update(center, s) {
    const from = s - 340;
    const to = s + 700;
    let made = 0;
    this.live.forEach((label, e) => {
      if (e.s < from || e.s > to) {
        label.destroy();
        this.live.delete(e);
      }
    });
    for (const e of this.entries) {
      if (e.s < from) continue;
      if (e.s > to) break;
      let label = this.live.get(e);
      if (!label) {
        if (made >= perFrame) continue;
        made++;
        label = this.create(e);
        this.live.set(e, label);
      }
      const k = leanOf(styles[e.kind].h);
      label.setPosition(e.x + (e.x - center.x) * k, e.y + (e.y - center.y) * k);
      if (label.alpha < 1) label.setAlpha(Math.min(1, label.alpha + 0.08));
    }
  }

  create(e) {
    const st = styles[e.kind];
    const origin = e.side > 0 ? 0 : 1;
    // la letra se dibuja al tamaño exacto en que se va a ver: nítida en cualquier resolución
    const fontPx = Math.round(Math.min(44, Math.max(12, st.size * this.scene.cameras.main.zoom)));
    const scale = st.size / fontPx;
    const wide = e.kind === 'mark' || e.kind === 'stop';
    const label = this.scene.add.text(e.x, e.y, e.text, {
      fontFamily: 'Rubik', fontStyle: st.weight, fontSize: `${fontPx}px`, color: st.color, backgroundColor: e.bg || st.bg,
      padding: { x: Math.round(fontPx * 0.41), y: Math.round(fontPx * 0.18) },
      ...(wide ? { wordWrap: { width: maxWidth / scale }, lineSpacing: -fontPx * 0.14 } : {})
    }).setOrigin(origin, 0.5).setScale(scale).setRotation(e.h).setDepth(st.depth).setAlpha(0);
    // los carteles que orientan (paradas y lugares) se corren hacia adentro para que entren enteros
    const extra = wide ? Math.max(0, Math.min(e.lateral - 58, e.lateral + label.width * scale - sideReach)) : 0;
    if (extra) {
      e.x -= Math.cos(e.h) * e.side * extra;
      e.y -= Math.sin(e.h) * e.side * extra;
      e.lateral -= extra;
      label.setPosition(e.x, e.y);
    }
    label.__fixed = true;
    return label;
  }

  destroy() {
    this.live.forEach((l) => l.destroy());
    this.live.clear();
  }
}
