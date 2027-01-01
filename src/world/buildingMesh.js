import { tuning } from '../data/tuning.js';
import { MeshBuilder, kinds, decodePoints } from './meshBuilder.js';
import { streetEnds } from './streetEnds.js';
import { zoneIds, wallColors, glassWalls, roofColors, tileRoofs, sheetRoofs, shopColors, treeTones, bloomTones, ground, shadeRgb, mixRgb, hash } from './cityPalette.js';

const light = { x: -0.55, y: -0.83 };
const metre = 8;

// Todo lo que tiene altura: edificios con su huella y alto reales, techos, árboles, puentes, toldos y faroles.
export function buildStructures(data, track) {
  const mesh = new MeshBuilder(90000);
  const w = tuning.world;
  const place = (s, x) => {
    const p = track.pointAt(s);
    const d = x - w.width / 2;
    return [p.x + Math.cos(p.h) * d, p.y + Math.sin(p.h) * d, p.h];
  };
  data.bd.forEach((b) => addBuilding(mesh, b, track));
  for (let i = 0; i < data.tr.length; i += 4) addTree(mesh, data.tr[i], data.tr[i + 1], data.tr[i + 2], data.tr[i + 3], track);
  streetEnds(data, track).forEach((end) => plantEnd(mesh, end, track));
  const decks = [];
  data.dk.forEach((d) => addDeck(mesh, d, track, decks));
  data.sh.forEach((sh) => addAwning(mesh, sh, place));
  lampSpots(data, track).forEach((l) => addLamp(mesh, l, place));
  const out = mesh.finish();
  out.decks = decks.sort((a, b) => a - b);
  return out;
}

// ---------- edificios ----------

function addBuilding(mesh, b, track) {
  const s = b[0];
  const hm = Math.max(2.8, b[1] / 10);
  const pts = decodePoints(b, 3);
  const zone = track.segmentAt(s).zone;
  const seed = Math.floor(hash(pts[0], pts[1]) * 1e6);
  const r = (k) => hash(seed, k);
  mesh.at(s);
  if (b[2] === 1) { addHouse(mesh, pts, hm, r); return; }
  const h = hm * metre + r(9) * 0.6;
  const tower = hm > 26 && r(1) < 0.22;
  const wall = b[2] === 2 ? [0xd8d3c6, 0xb9c2cc, 0xcabfa8][Math.floor(r(2) * 3)] : tower ? glassWalls[Math.floor(r(2) * glassWalls.length)] : wallColors[Math.floor(r(2) * wallColors.length)];
  const roof = b[2] === 2 ? sheetRoofs[Math.floor(r(3) * sheetRoofs.length)] : b[2] === 3 ? 0xc0634a : roofColors[Math.floor(r(3) * roofColors.length)];
  const shop = zone === zoneIds.city || zone === zoneIds.town;
  addWalls(mesh, pts, 0, h, wall, Math.max(1, Math.round(hm / 3)), Math.floor(r(4) * 60), shop && b[2] === 0 ? kinds.shopWall : kinds.wall);
  // terraza con pretil claro
  const inner = inset(pts, 2.6);
  if (inner && b[2] !== 2) {
    mesh.paint(mixRgb(roof, 0xffffff, 0.42));
    for (let i = 0; i < pts.length; i += 2) {
      const j = (i + 2) % pts.length;
      mesh.quad(pts[i], pts[i + 1], pts[j], pts[j + 1], inner[j], inner[j + 1], inner[i], inner[i + 1], h);
    }
    mesh.paint(roof).polygon(inner, h - 3);
    addWalls(mesh, inner, h - 3, h, shadeRgb(mixRgb(roof, 0xffffff, 0.3), 0.82), 0, 0, kinds.plain, true);
  } else {
    mesh.paint(roof, 1, b[2] === 2 ? kinds.sheet : kinds.plain).polygon(pts, h);
  }
  if (b[2] !== 2) roofDetails(mesh, inner || pts, h - (inner ? 3 : 0), hm, r, roof);
}

// Paredes: cada una con su luz según para dónde mira, y ventanas por piso (las dibuja el shader).
function addWalls(mesh, pts, h0, h1, rgb, floors, shift, kind, inward = false) {
  const n = pts.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    const dx = pts[j] - pts[i];
    const dy = pts[j + 1] - pts[i + 1];
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;
    const sign = inward ? -1 : 1;
    const lit = (dy * light.x - dx * light.y) / len * sign;
    mesh.paint(shadeRgb(rgb, 0.8 + lit * 0.19), 1, kind);
    const cols = Math.max(1, Math.round(len / 14));
    const u0 = shift * 16 + i * 3;
    mesh.vert(pts[i], pts[i + 1], h0, u0, 0);
    mesh.vert(pts[j], pts[j + 1], h0, u0 + cols, 0);
    mesh.vert(pts[j], pts[j + 1], h1, u0 + cols, floors);
    mesh.vert(pts[i], pts[i + 1], h0, u0, 0);
    mesh.vert(pts[j], pts[j + 1], h1, u0 + cols, floors);
    mesh.vert(pts[i], pts[i + 1], h1, u0, floors);
  }
}

// Corre cada vértice hacia adentro por la bisectriz. Si la forma es muy finita, no hay pretil.
function inset(pts, d) {
  const n = pts.length;
  let area = 0;
  let per = 0;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    area += pts[i] * pts[j + 1] - pts[j] * pts[i + 1];
    per += Math.hypot(pts[j] - pts[i], pts[j + 1] - pts[i + 1]);
  }
  if (Math.abs(area) / per < d * 4) return null;
  const out = [];
  for (let i = 0; i < n; i += 2) {
    const a = (i - 2 + n) % n;
    const c = (i + 2) % n;
    const e1 = unit(pts[i] - pts[a], pts[i + 1] - pts[a + 1]);
    const e2 = unit(pts[c] - pts[i], pts[c + 1] - pts[i + 1]);
    // normal hacia adentro de cada lado (el polígono tiene área positiva)
    const nx = -e1.y - e2.y;
    const ny = e1.x + e2.x;
    const l = Math.hypot(nx, ny);
    if (l < 0.35) { out.push(pts[i], pts[i + 1]); continue; }
    const k = Math.min(3, 2 / (l * l)) * d;
    out.push(pts[i] + nx * k, pts[i + 1] + ny * k);
  }
  return out;
}

function unit(x, y) {
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

function insideOf(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    if ((pts[i + 1] > y) !== (pts[j + 1] > y) && x < ((pts[j] - pts[i]) * (y - pts[i + 1])) / (pts[j + 1] - pts[i + 1]) + pts[i]) c = !c;
  }
  return c;
}

// Tanques, aires, claraboyas, sala de máquinas y plantas: lo que se ve en cualquier terraza porteña.
function roofDetails(mesh, pts, h, hm, r, roof) {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]);
    y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]);
  }
  const area = (x1 - x0) * (y1 - y0);
  if (area < 1300) return;
  const turn = Math.atan2(pts[3] - pts[1], pts[2] - pts[0]);
  const count = Math.min(7, 1 + Math.floor(area / 3600));
  for (let k = 0; k < count; k++) {
    const x = x0 + 9 + (x1 - x0 - 18) * r(20 + k);
    const y = y0 + 9 + (y1 - y0 - 18) * r(40 + k);
    const clear = [[-8, -8], [8, -8], [8, 8], [-8, 8]].every(([a, b]) => insideOf(pts, x + a, y + b));
    if (!clear) continue;
    const t = r(60 + k);
    if (k === 0 && hm > 15 && area > 2600) box(mesh, x, y, 10, 8, turn, h, h + 20, 0xe6e0d4);
    else if (t < 0.34) tank(mesh, x, y, 5 + r(80 + k) * 2.5, h, 9);
    else if (t < 0.66) { box(mesh, x, y, 5.5, 3.8, turn, h, h + 6, 0xe4e8ef); mesh.paint(0xaab4c2).disc(x, y, 2.6, h + 6.2, 7); }
    else if (t < 0.84) box(mesh, x, y, 7, 5, turn, h, h + 3, 0x7f98b8);
    else [[-5, 0], [0, 3], [5, -1]].forEach(([a, b]) => { mesh.paint(0x4f9a5a).disc(x + a, y + b, 3.2, h + 6, 6); mesh.paint(0x8cc96a).disc(x + a - 0.8, y + b - 0.8, 1.7, h + 8, 5); });
  }
  if (area > 5200 && r(5) < 0.3) { mesh.paint(shadeRgb(roof, 0.86)).stroke([x0 + 8, (y0 + y1) / 2, x1 - 8, (y0 + y1) / 2], 1, h + 0.3, false); }
}

function box(mesh, x, y, hx, hy, turn, h0, h1, rgb) {
  const c = Math.cos(turn);
  const n = Math.sin(turn);
  const pts = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].flatMap(([a, b]) => [x + a * c - b * n, y + a * n + b * c]);
  addWalls(mesh, pts, h0, h1, shadeRgb(rgb, 0.92), 0, 0, kinds.plain);
  mesh.paint(rgb).quad(...pts, h1);
}

function tank(mesh, x, y, rad, h, tall) {
  const pts = [];
  for (let i = 0; i < 9; i++) pts.push(x + Math.cos((i / 9) * 6.2832) * rad, y + Math.sin((i / 9) * 6.2832) * rad);
  addWalls(mesh, pts, h, h + tall, 0xaab4c2, 0, 0, kinds.plain);
  mesh.paint(0xc9d2de).disc(x, y, rad, h + tall, 9);
  mesh.paint(0xe4eaf2).disc(x - rad * 0.25, y - rad * 0.25, rad * 0.45, h + tall + 0.4, 7);
}

// Casa con techo a dos aguas sobre su rectángulo real.
function addHouse(mesh, pts, hm, r) {
  const o = orientedBox(pts);
  const [ux, uy, vx, vy] = [Math.cos(o.a), Math.sin(o.a), -Math.sin(o.a), Math.cos(o.a)];
  const at = (a, b) => [o.x + ux * a + vx * b, o.y + uy * a + vy * b];
  const eave = Math.min(hm * 0.62, 3.4) * metre;
  const top = Math.max(eave + 8, hm * metre);
  const wall = wallColors[Math.floor(r(2) * wallColors.length)];
  const [A, B, C, D] = [at(-o.hx, -o.hy), at(o.hx, -o.hy), at(o.hx, o.hy), at(-o.hx, o.hy)];
  addWalls(mesh, [...A, ...B, ...C, ...D], 0, eave, wall, 1, Math.floor(r(4) * 60), kinds.wall);
  const roof = r(5) < 0.7 ? tileRoofs[Math.floor(r(3) * tileRoofs.length)] : sheetRoofs[Math.floor(r(3) * sheetRoofs.length)];
  const kind = r(5) < 0.7 ? kinds.tile : kinds.sheet;
  const over = 2.6;
  const [e1, e2, e3, e4] = [at(-o.hx - over, -o.hy - over), at(o.hx + over, -o.hy - over), at(o.hx + over, o.hy + over), at(-o.hx - over, o.hy + over)];
  const [r1, r2] = [at(-o.hx - over, 0), at(o.hx + over, 0)];
  const slope = (p, q, rr, t, sideY) => {
    const lit = (vx * sideY * light.x + vy * sideY * light.y);
    mesh.paint(shadeRgb(roof, 0.92 + lit * 0.16), 1, kind);
    const len = o.hx * 2;
    mesh.vert(p[0], p[1], eave, 0, 0); mesh.vert(q[0], q[1], eave, len, 0); mesh.vert(rr[0], rr[1], top, len, o.hy);
    mesh.vert(p[0], p[1], eave, 0, 0); mesh.vert(rr[0], rr[1], top, len, o.hy); mesh.vert(t[0], t[1], top, 0, o.hy);
  };
  slope(e1, e2, r2, r1, -1);
  slope(e4, e3, r2, r1, 1);
  // tímpanos
  [[A, D, at(-o.hx, 0), -1], [B, C, at(o.hx, 0), 1]].forEach(([p, q, m, sg]) => {
    mesh.paint(shadeRgb(wall, 0.84 + (ux * sg * light.x + uy * sg * light.y) * 0.16));
    mesh.vert(p[0], p[1], eave); mesh.vert(q[0], q[1], eave); mesh.vert(m[0], m[1], top - 1.5);
  });
  if (r(6) < 0.4) { const c = at(o.hx * 0.4, -o.hy * 0.45); box(mesh, c[0], c[1], 2.6, 2.6, o.a, eave, top + 5, 0xb5654a); }
  if (r(7) < 0.3) { const c = at(-o.hx * 0.35, o.hy * 0.4); tank(mesh, c[0], c[1], 4, eave + (top - eave) * 0.5, 8); }
}

// Rectángulo de menor área que contiene la huella.
function orientedBox(pts) {
  let best = null;
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i + 2) % pts.length;
    const a = Math.atan2(pts[j + 1] - pts[i + 1], pts[j] - pts[i]);
    const c = Math.cos(a);
    const n = Math.sin(a);
    let u0 = Infinity; let u1 = -Infinity; let v0 = Infinity; let v1 = -Infinity;
    for (let k = 0; k < pts.length; k += 2) {
      const u = pts[k] * c + pts[k + 1] * n;
      const v = -pts[k] * n + pts[k + 1] * c;
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) {
      const um = (u0 + u1) / 2;
      const vm = (v0 + v1) / 2;
      best = { area, a, x: um * c - vm * n, y: um * n + vm * c, hx: (u1 - u0) / 2, hy: (v1 - v0) / 2 };
    }
  }
  if (best.hy > best.hx) { [best.hx, best.hy] = [best.hy, best.hx]; best.a += Math.PI / 2; }
  return best;
}

// ---------- árboles ----------

function addTree(mesh, x, y, rad, tall, track) {
  const near = track.nearestS(x, y);
  if (near.dist > 470) return;
  const k = hash(x, y);
  const tone = k < 0.045 ? bloomTones[Math.floor(k * 400) % 2] : treeTones[Math.floor(k * 97) % treeTones.length];
  const top = Math.min(15, Math.max(4.5, tall * 0.72)) * metre;
  mesh.at(near.s);
  mesh.paint(0x7a5a42).stroke([x - 1, y, x + 1, y], 1.5, 0, false);
  blob(mesh, x, y, rad, top * 0.55, tone[0], k, 10);
  blob(mesh, x - rad * 0.12, y - rad * 0.14, rad * 0.8, top * 0.8, tone[1], k + 0.3, 9);
  blob(mesh, x - rad * 0.22, y - rad * 0.26, rad * 0.46, top, tone[2], k + 0.6, 7);
}

// Arboleda que tapa la punta de una calle cortada: la calle parece perderse entre los árboles.
function plantEnd(mesh, end, track) {
  const count = 5 + Math.floor(hash(end.x, end.y, 3) * 3);
  for (let i = 0; i < count; i++) {
    const r = (k) => hash(end.x * 7 + i, end.y * 13 - i, k);
    const t = -26 + r(1) * 70;
    const o = (r(2) * 2 - 1) * (end.half + 24);
    const x = end.x + end.ux * t - end.uy * o;
    const y = end.y + end.uy * t + end.ux * o;
    addTree(mesh, x, y, 17 + r(3) * 13, 8 + r(4) * 8, track);
  }
}

function blob(mesh, x, y, rad, h, rgb, seed, sides) {
  mesh.paint(rgb, 1, kinds.leaf);
  const r = (i) => rad * (0.86 + 0.26 * hash(seed * 1e5, i % sides));
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * 6.28319;
    const b = ((i + 1) / sides) * 6.28319;
    mesh.vert(x, y, h);
    mesh.vert(x + Math.cos(a) * r(i), y + Math.sin(a) * r(i), h);
    mesh.vert(x + Math.cos(b) * r(i + 1), y + Math.sin(b) * r(i + 1), h);
  }
}

// ---------- puentes que pasan por arriba ----------

export const deckHeight = { low: 38, top: 47 };

function addDeck(mesh, d, track, decks) {
  const half = d[0];
  const rail = d[1] === 1;
  const pts = decodePoints(d, 2);
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const len = Math.hypot(pts[i + 2] - pts[i], pts[i + 3] - pts[i + 1]) || 1;
    const n = Math.max(1, Math.ceil(len / 200));
    const ux = (pts[i + 2] - pts[i]) / len;
    const uy = (pts[i + 3] - pts[i + 1]) / len;
    for (let k = 0; k < n; k++) {
      const [t0, t1] = [(len * k) / n, (len * (k + 1)) / n];
      const at = (t, o) => [pts[i] + ux * t - uy * o, pts[i + 1] + uy * t + ux * o];
      const mid = at((t0 + t1) / 2, 0);
      const near = track.nearestS(mid[0], mid[1]);
      if (near.dist > 520) continue;
      mesh.at(near.s);
      // ¿Este pedazo pasa por arriba del recorrido? Se mira en varios puntos del pedazo.
      for (let t = t0; t <= t1; t += Math.max(8, (t1 - t0) / 12)) {
        const q = at(t, 0);
        const hit = track.nearestS(q[0], q[1], near.s);
        if (hit.dist < 30) decks.push(hit.s);
      }
      const [a, b, c, e] = [at(t0, -half), at(t1, -half), at(t1, half), at(t0, half)];
      addWalls(mesh, [...a, ...b, ...c, ...e], deckHeight.low, deckHeight.top + 4, 0xaeb3c0, 0, 0, kinds.deck);
      mesh.paint(rail ? ground.ballast : 0x5b6070, 1, kinds.deck).quad(...a, ...b, ...c, ...e, deckHeight.top);
      const strip = (o, hw, rgb, h) => { const [p, q, r2, s2] = [at(t0, o - hw), at(t1, o - hw), at(t1, o + hw), at(t0, o + hw)]; mesh.paint(rgb, 1, kinds.deck).quad(...p, ...q, ...r2, ...s2, h); };
      strip(-half + 1.4, 1.4, 0xd5d9e2, deckHeight.top + 4);
      strip(half - 1.4, 1.4, 0xd5d9e2, deckHeight.top + 4);
      if (rail) [-5.8, 5.8].forEach((o) => strip(o, 0.9, 0xd2d6de, deckHeight.top + 1));
      else for (let t = t0 + 6; t + 14 < t1; t += 40) { const [p, q, r2, s2] = [at(t, -1), at(t + 16, -1), at(t + 16, 1), at(t, 1)]; mesh.paint(ground.white, 1, kinds.deck).quad(...p, ...q, ...r2, ...s2, deckHeight.top + 0.6); }
      if (near.dist > 78 + half * 0.4 && k % 2 === 0) box(mesh, mid[0], mid[1], 6, 6, Math.atan2(uy, ux), 0, deckHeight.low, 0x9aa0b0);
    }
  }
}

// ---------- vereda: toldos y faroles ----------

function addAwning(mesh, [s, side, f, cat], place) {
  const rgb = shopColors[cat] || 0x4a86d8;
  const x = tuning.world.width / 2 + side * f;
  const n = 5;
  const wide = 40;
  mesh.at(s);
  for (let i = 0; i < n; i++) {
    const s0 = s - wide / 2 + (wide * i) / n;
    const s1 = s0 + wide / n;
    const [a, b, c, d] = [place(s0, x + side * 1.5), place(s1, x + side * 1.5), place(s1, x - side * 10), place(s0, x - side * 10)];
    mesh.paint(i % 2 ? 0xfbf6ec : rgb);
    mesh.vert(a[0], a[1], 27); mesh.vert(b[0], b[1], 27); mesh.vert(c[0], c[1], 20);
    mesh.vert(a[0], a[1], 27); mesh.vert(c[0], c[1], 20); mesh.vert(d[0], d[1], 20);
  }
}

// Faroles cada ~29 m, salteando cruces y paradas.
export function lampSpots(data, track) {
  const w = tuning.world;
  const out = [];
  const stops = data.stops.map((p) => p[1]);
  for (let s = 90, i = 0; s < track.length - 40; s += 232, i++) {
    const seg = track.segmentAt(s);
    if (seg.zone === zoneIds.route && i % 2) continue;
    [1, -1].forEach((side) => {
      const at = s + (side < 0 ? 116 : 0);
      if (data.cr.some((c) => at > c[0] - 30 && at < c[1] + 30)) return;
      if (side > 0 && stops.some((p) => Math.abs(p - at) < 62)) return;
      out.push({ s: at, side, x: side > 0 ? w.roadRight + 6 : track.leftEdgeAt(at) - 6 });
    });
  }
  return out;
}

function addLamp(mesh, l, place) {
  const base = place(l.s, l.x);
  const head = place(l.s, l.x - l.side * 17);
  mesh.at(l.s);
  box(mesh, base[0], base[1], 1.1, 1.1, 0, 0, 54, 0x7a8194);
  mesh.paint(0x7a8194).stroke([base[0], base[1], head[0], head[1]], 0.9, 54, false);
  mesh.paint(0xfff1c4).disc(head[0], head[1], 3.4, 54.5, 8);
}
