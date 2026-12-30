import { tuning } from '../data/tuning.js';

// Trazado real del recorrido. La simulación vive en "espacio de calle" (x = posición lateral,
// y = avance hacia y negativa, como una avenida recta) y esta clase lo dobla sobre el mapa:
// tramos rectos con el rumbo real de cada calle y curvas en cada esquina.
export class RoutePath {
  // stopS: distancia de cada parada desde el inicio. gaps: espacio libre que pide cada parada.
  constructor(route, stopS, gaps, startY) {
    this.startY = startY;
    this.centerX = tuning.world.width / 2;
    this.radius = tuning.corners.radius;
    this.startStreet = route.startStreet;
    // Avenida derecha: mismo recorrido y nombres de calles, sin doblar.
    const headings = buildHeadings(route).map((h) => (tuning.world.straightAvenue ? 0 : h));
    this.corners = placeCorners(route, stopS, gaps, headings, this.radius);
    this.pieces = buildPieces(this.corners, headings[0], this.radius, stopS[stopS.length - 1] + 4000);
  }

  // Punto central de la calle a una distancia s, con su rumbo (radianes, 0 = norte, horario).
  pointAt(s) {
    const p = this.pieceAt(s);
    const t = Math.max(0, s - p.s0);
    if (p.type === 'line') {
      return { x: p.x0 + Math.sin(p.h0) * t, y: p.y0 - Math.cos(p.h0) * t, h: p.h0 };
    }
    const h = p.h0 + p.sgn * (t / this.radius);
    return { x: p.cx - p.sgn * Math.cos(h) * this.radius, y: p.cy - p.sgn * Math.sin(h) * this.radius, h };
  }

  // De espacio de calle a mapa.
  toWorld(x, y) {
    const p = this.pointAt(this.startY - y);
    const d = x - this.centerX;
    return { x: p.x + Math.cos(p.h) * d, y: p.y + Math.sin(p.h) * d, h: p.h };
  }

  sAt(y) {
    return this.startY - y;
  }

  pieceAt(s) {
    const list = this.pieces;
    let lo = 0;
    let hi = list.length - 1;
    if (s <= list[0].s0) return list[0];
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (list[mid].s0 <= s) lo = mid; else hi = mid - 1;
    }
    return list[lo];
  }

  // Curvatura con signo: positiva doblando a la derecha.
  curvatureAt(s) {
    const p = this.pieceAt(s);
    return p.type === 'arc' && s < p.s1 ? p.sgn / this.radius : 0;
  }

  // Próxima esquina de verdad (no las curvitas suaves) después de s.
  nextTurn(s) {
    return this.corners.find((c) => c.turn && c.sEnd > s) || null;
  }

  cornerAt(s) {
    return this.corners.find((c) => s > c.sStart && s < c.sEnd) || null;
  }

  streetAt(s) {
    let street = this.startStreet;
    for (const c of this.corners) {
      if (s >= c.s) street = c.street; else break;
    }
    return street;
  }

  // ¿Está s cerca de una esquina? Ahí no van cruces de peatones.
  nearCorner(s, margin = 0) {
    return this.corners.some((c) => Math.abs(s - c.s) < c.clear + margin);
  }

  // ¿Un objeto puesto en (x, y) del mapa cae sobre otra calle (otro tramo, la curva o la calle que cruza)?
  // Así los edificios llegan hasta la esquina sin taparla.
  overStreet(x, y, s, size, from, to) {
    const half = 72 + size;
    for (const p of this.pieces) {
      if (p.type === 'line') {
        if (s >= p.s0 && s <= p.s1) continue;
        const a = Math.max(from, p.s0);
        const b = Math.min(to, p.s1);
        if (b <= a) continue;
        const ax = p.x0 + Math.sin(p.h0) * (a - p.s0);
        const ay = p.y0 - Math.cos(p.h0) * (a - p.s0);
        if (segmentDistance(x, y, ax, ay, Math.sin(p.h0), -Math.cos(p.h0), b - a) < half) return true;
      } else {
        const d = Math.hypot(x - p.cx, y - p.cy);
        if (Math.abs(d - this.radius) < half && inSector(x - p.cx, y - p.cy, p)) return true;
      }
    }
    for (const c of this.corners) {
      if (!c.turn) continue;
      if (segmentDistance(x, y, c.x0, c.y0, Math.sin(c.h0), -Math.cos(c.h0), c.reach) < 48 + size) return true;
      if (segmentDistance(x, y, c.x1, c.y1, -Math.sin(c.h1), Math.cos(c.h1), c.reach) < 48 + size) return true;
    }
    return false;
  }
}

function segmentDistance(x, y, ax, ay, dx, dy, len) {
  const t = Math.max(0, Math.min(len, (x - ax) * dx + (y - ay) * dy));
  return Math.hypot(x - (ax + dx * t), y - (ay + dy * t));
}

// ¿El punto (relativo al centro del arco) cae dentro del ángulo que barre la curva? (con un poco de margen)
function inSector(dx, dy, p) {
  const off = p.sgn > 0 ? Math.PI : 0;
  const a = Math.atan2(dy, dx);
  const a0 = p.h0 + off;
  const span = p.corner.theta;
  let rel = a - a0;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  rel *= Math.sign(span) || 1;
  return rel > -0.35 && rel < Math.abs(span) + 0.35;
}

function bearing(a, b) {
  const k = Math.cos((a.lat * Math.PI) / 180);
  return Math.atan2((b.lng - a.lng) * k, b.lat - a.lat);
}

function wrap(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function distance(a, b) {
  const k = Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot((b.lng - a.lng) * k, b.lat - a.lat);
}

// Rumbo de cada tramo entre esquinas: salida, entre esquinas y llegada.
function buildHeadings(route) {
  const pts = [route.stops[0], ...route.corners, route.stops[route.stops.length - 1]];
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) out.push(bearing(pts[i], pts[i + 1]));
  return out;
}

// Ubica cada esquina entre sus dos paradas según la distancia real y deja lugar libre alrededor.
function placeCorners(route, stopS, gaps, headings, radius) {
  const minTurn = tuning.corners.minTurn;
  const corners = route.corners.map((c, j) => {
    const theta = wrap(headings[j + 1] - headings[j]);
    const arc = radius * Math.abs(theta);
    const turn = Math.abs(theta) >= minTurn;
    return { ...c, theta, arc, turn, clear: arc / 2 + 30, reach: radius * Math.tan(Math.min(1.2, Math.abs(theta) / 2)) + 220 };
  });
  for (let i = 0; i < route.stops.length - 1; i++) {
    const group = corners.filter((c) => c.after === i);
    if (!group.length) continue;
    const a = route.stops[i];
    const b = route.stops[i + 1];
    const chain = [a, ...group, b];
    const lens = [];
    for (let k = 0; k < chain.length - 1; k++) lens.push(distance(chain[k], chain[k + 1]));
    const total = lens.reduce((x, y) => x + y, 0) || 1;
    const lo = stopS[i] + gaps[i].after;
    const hi = stopS[i + 1] - gaps[i + 1].before;
    let acc = 0;
    group.forEach((c, k) => {
      acc += lens[k];
      c.s = Phaser.Math.Clamp(stopS[i] + (acc / total) * (stopS[i + 1] - stopS[i]), lo, hi);
    });
    // Separación mínima entre esquinas seguidas; si no entra, se reparten parejo.
    // Separación entre esquinas seguidas: amplia si entra, mínima si no, y si tampoco, se reparten parejo.
    const spread = (extra) => {
      const need = (x, y) => x.arc / 2 + y.arc / 2 + (x.turn && y.turn ? extra : 40);
      for (let k = 1; k < group.length; k++) group[k].s = Math.max(group[k].s, group[k - 1].s + need(group[k - 1], group[k]));
      for (let k = group.length - 2; k >= 0; k--) group[k].s = Math.min(group[k].s, group[k + 1].s - need(group[k], group[k + 1]));
      return group[0].s >= lo && group[group.length - 1].s <= hi;
    };
    if (!spread(200) && !spread(60)) {
      group.forEach((c, k) => { c.s = lo + ((k + 1) / (group.length + 1)) * (hi - lo); });
    }
  }
  let last = -Infinity;
  corners.forEach((c) => {
    c.sStart = Math.max(last, c.s - c.arc / 2);
    c.sEnd = c.sStart + c.arc;
    c.s = (c.sStart + c.sEnd) / 2;
    last = c.sEnd;
  });
  return corners;
}

// Encadena rectas y arcos integrando el rumbo desde el origen del mapa.
function buildPieces(corners, h0, radius, endS) {
  const pieces = [];
  let x = 0;
  let y = 0;
  let h = h0;
  let s = -2000;
  // un tramo recto de arranque detrás de la cabecera
  x -= Math.sin(h) * 2000;
  y += Math.cos(h) * 2000;
  const line = (to) => {
    const len = Math.max(0, to - s);
    pieces.push({ type: 'line', s0: s, s1: to, x0: x, y0: y, h0: h });
    x += Math.sin(h) * len;
    y -= Math.cos(h) * len;
    s = to;
  };
  corners.forEach((c) => {
    line(c.sStart);
    const sgn = Math.sign(c.theta) || 1;
    const cx = x + Math.cos(h) * radius * sgn;
    const cy = y + Math.sin(h) * radius * sgn;
    const piece = { type: 'arc', s0: s, s1: c.sEnd, h0: h, sgn, cx, cy, corner: c };
    pieces.push(piece);
    Object.assign(c, { cx, cy, sgn, h0: h, h1: h + c.theta, x0: x, y0: y });
    h += c.theta;
    x = cx - sgn * Math.cos(h) * radius;
    y = cy - sgn * Math.sin(h) * radius;
    s = c.sEnd;
    c.x1 = x;
    c.y1 = y;
  });
  line(endS);
  return pieces;
}
