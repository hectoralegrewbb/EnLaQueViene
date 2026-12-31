import { tuning } from '../data/tuning.js';

// Camino real del tramo. La simulación vive en "espacio de calle" (x lateral, y = -distancia recorrida)
// y esta clase lo dobla sobre el mapa verdadero: curvas, esquinas y nombre de cada calle.
const step = 4;

export class RouteTrack {
  constructor(data) {
    this.startY = 0;
    this.length = data.len;
    this.centerX = tuning.world.width / 2;
    this.sample(data.path);
    this.streets = data.st.map(([s, name, kind, lanes, zone, metro]) => ({ s, name, kind, lanes, zone, metro: !!metro }));
    this.buildCaps();
    this.turns = this.findTurns();
  }

  // Pasa el trazado (en décimas de unidad, con diferencias) a muestras parejas cada 4 unidades.
  sample(path) {
    const xs = [path[0] / 10];
    const ys = [path[1] / 10];
    for (let i = 2; i < path.length; i += 2) {
      xs.push(xs[xs.length - 1] + path[i] / 10);
      ys.push(ys[ys.length - 1] + path[i + 1] / 10);
    }
    const acc = [0];
    for (let i = 1; i < xs.length; i++) acc.push(acc[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
    const scale = acc[acc.length - 1] / this.length;
    const n = Math.floor(this.length / step) + 1;
    this.count = n;
    this.px = new Float64Array(n);
    this.py = new Float64Array(n);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const s = i * step * scale;
      while (k < acc.length - 2 && acc[k + 1] < s) k++;
      const t = Math.min(1, (s - acc[k]) / Math.max(1e-6, acc[k + 1] - acc[k]));
      this.px[i] = xs[k] + (xs[k + 1] - xs[k]) * t;
      this.py[i] = ys[k] + (ys[k + 1] - ys[k]) * t;
    }
    const raw = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 2);
      const b = Math.min(n - 1, i + 2);
      let h = Math.atan2(this.px[b] - this.px[a], -(this.py[b] - this.py[a]));
      if (i > 0) {
        while (h - raw[i - 1] > Math.PI) h -= Math.PI * 2;
        while (h - raw[i - 1] < -Math.PI) h += Math.PI * 2;
      }
      raw[i] = h;
    }
    this.ph = boxBlur(raw, 4);
    this.pk = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 4);
      const b = Math.min(n - 1, i + 4);
      this.pk[i] = (this.ph[b] - this.ph[a]) / ((b - a) * step);
    }
  }

  // Velocidad máxima cómoda en cada punto: el colectivo levanta el pie solo antes de cada esquina.
  buildCaps() {
    const cfg = tuning.corners;
    const cap = new Float64Array(this.count).fill(999);
    for (let i = 0; i < this.count; i++) {
      const k = Math.abs(this.pk[i]);
      if (k > 1 / 900) cap[i] = Math.max(cfg.minSpeed, Math.sqrt(cfg.lateralGrip / k));
    }
    for (let i = this.count - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * cfg.easeBrake * step));
    this.caps = cap;
  }

  findTurns() {
    const out = [];
    let i = 0;
    while (i < this.count) {
      if (Math.abs(this.pk[i]) < 1 / 420) { i++; continue; }
      const sgn = Math.sign(this.pk[i]);
      let j = i;
      while (j + 1 < this.count && Math.sign(this.pk[j + 1]) === sgn && Math.abs(this.pk[j + 1]) >= 1 / 420) j++;
      const theta = this.ph[j] - this.ph[i];
      if (Math.abs(theta) > tuning.corners.minTurn) {
        const sEnd = j * step;
        out.push({ sStart: i * step, sEnd, theta, sgn, street: this.streetAt(sEnd + 60) });
      }
      i = j + 1;
    }
    return out;
  }

  sAt(y) {
    return -y;
  }

  // Centro de nuestra calzada a la distancia s, con su rumbo (0 = norte, horario).
  pointAt(s) {
    const f = Math.max(0, Math.min(this.count - 1.001, s / step));
    const i = Math.floor(f);
    const t = f - i;
    const h = this.ph[i] + (this.ph[i + 1] - this.ph[i]) * t;
    let x = this.px[i] + (this.px[i + 1] - this.px[i]) * t;
    let y = this.py[i] + (this.py[i + 1] - this.py[i]) * t;
    // fuera del tramo se sigue derecho
    const over = s < 0 ? s : Math.max(0, s - (this.count - 1) * step);
    if (over) { x += Math.sin(h) * over; y -= Math.cos(h) * over; }
    return { x, y, h };
  }

  toWorld(x, y) {
    const p = this.pointAt(-y);
    const d = x - this.centerX;
    return { x: p.x + Math.cos(p.h) * d, y: p.y + Math.sin(p.h) * d, h: p.h };
  }

  curvatureAt(s) {
    return this.pk[Math.max(0, Math.min(this.count - 1, Math.round(s / step)))];
  }

  speedCapAt(s) {
    return this.caps[Math.max(0, Math.min(this.count - 1, Math.round(s / step)))];
  }

  // Distancia sobre el camino más cercana a un punto del mapa (búsqueda gruesa y después fina).
  nearestS(x, y, hint = null) {
    let from = 0;
    let to = this.count - 1;
    if (hint !== null) {
      from = Math.max(0, Math.floor((hint - 900) / step));
      to = Math.min(this.count - 1, Math.ceil((hint + 900) / step));
    }
    let best = from;
    let bd = Infinity;
    for (let i = from; i <= to; i += 8) {
      const d = (this.px[i] - x) ** 2 + (this.py[i] - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    for (let i = Math.max(0, best - 8); i <= Math.min(this.count - 1, best + 8); i++) {
      const d = (this.px[i] - x) ** 2 + (this.py[i] - y) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return { s: best * step, dist: Math.sqrt(bd) };
  }

  segmentAt(s) {
    const list = this.streets;
    let lo = 0;
    let hi = list.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (list[mid].s <= s) lo = mid; else hi = mid - 1;
    }
    return list[lo];
  }

  streetAt(s) {
    return this.segmentAt(s).name;
  }

  // Borde izquierdo de la calzada en espacio de calle: cambia de a poco cuando la avenida se ensancha.
  leftEdgeAt(s) {
    const w = tuning.world;
    const edge = (seg) => w.roadLeft - (seg.lanes ? seg.lanes * w.sideLane + w.divider : 0);
    const here = this.segmentAt(s);
    const a = edge(this.segmentAt(s - 70));
    const b = edge(this.segmentAt(s + 70));
    if (a === b) return edge(here);
    const start = here.s > s - 70 && here.s <= s + 70 ? here.s : this.segmentAt(s + 70).s;
    const t = Math.max(0, Math.min(1, (s - start + 70) / 140));
    return a + (b - a) * t * t * (3 - 2 * t);
  }

  nextTurn(s) {
    return this.turns.find((t) => t.sEnd > s) || null;
  }

  cornerAt(s) {
    return this.turns.find((t) => s > t.sStart && s < t.sEnd) || null;
  }

  nearCorner(s, margin = 0) {
    return this.turns.some((t) => s > t.sStart - margin && s < t.sEnd + margin);
  }
}

function boxBlur(src, r) {
  const n = src.length;
  const out = new Float64Array(n);
  let sum = 0;
  for (let i = -r; i <= r; i++) sum += src[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n; i++) {
    out[i] = sum / (2 * r + 1);
    sum += src[Math.min(n - 1, i + r + 1)] - src[Math.max(0, i - r)];
  }
  return out;
}
