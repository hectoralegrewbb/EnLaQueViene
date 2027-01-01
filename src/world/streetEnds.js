import { decodePoints } from './meshBuilder.js';

// Puntas de calles laterales que terminan en la nada: donde el mapa del recorrido se recorta
// (o una calle sin salida). Ahí el suelo se vuelve pasto de a poco y se plantan árboles,
// así la calle se pierde en el verde en vez de cortarse en seco.
const joinReach = 12;
const ownReach = 80;

function distToPolyline(pts, x, y, skipLast = -1) {
  let best = Infinity;
  for (let i = 0; i + 3 < pts.length; i += 2) {
    if (i === skipLast) continue;
    const dx = pts[i + 2] - pts[i];
    const dy = pts[i + 3] - pts[i + 1];
    const t = Math.max(0, Math.min(1, ((x - pts[i]) * dx + (y - pts[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(x - pts[i] - dx * t, y - pts[i + 1] - dy * t));
  }
  return best;
}

// Devuelve cada punta con su dirección hacia afuera (ux, uy), su ancho y dónde cae sobre el recorrido.
export function streetEnds(data, track) {
  if (data.__streetEnds) return data.__streetEnds;
  const roads = data.rd.map((r) => ({ half: r[0], own: r[1] >= 10, cls: r[1] % 10, pts: decodePoints(r, 2) }));
  const ends = [];
  roads.forEach((road) => {
    if (road.own || road.cls < 1 || road.cls > 3 || road.pts.length < 4) return;
    const n = road.pts.length;
    const tips = [
      { x: road.pts[0], y: road.pts[1], px: road.pts[2], py: road.pts[3], seg: 0 },
      { x: road.pts[n - 2], y: road.pts[n - 1], px: road.pts[n - 4], py: road.pts[n - 3], seg: n - 4 }
    ];
    tips.forEach((tip) => {
      const near = track.nearestS(tip.x, tip.y);
      if (near.dist < ownReach) return;
      // si la punta toca otra calle, es una esquina de verdad
      const joined = roads.some((o) => o !== road && distToPolyline(o.pts, tip.x, tip.y) < o.half * 0.5 + joinReach)
        || distToPolyline(road.pts, tip.x, tip.y, tip.seg) < joinReach;
      if (joined) return;
      const len = Math.hypot(tip.x - tip.px, tip.y - tip.py) || 1;
      ends.push({ x: tip.x, y: tip.y, ux: (tip.x - tip.px) / len, uy: (tip.y - tip.py) / len, half: road.half, s: near.s, zone: track.segmentAt(near.s).zone });
    });
  });
  data.__streetEnds = ends;
  return ends;
}
