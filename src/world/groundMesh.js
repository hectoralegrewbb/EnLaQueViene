import { tuning } from '../data/tuning.js';
import { MeshBuilder, kinds, decodePoints } from './meshBuilder.js';
import { ground, landColors, zoneIds, shadeRgb } from './cityPalette.js';
import { streetEnds } from './streetEnds.js';

// Suelo del tramo: verde, agua, veredas, calles reales, vías, carriles, sendas y dársenas.
// Devuelve capas en orden de dibujo.
export function buildGround(data, track, stopS) {
  const w = tuning.world;
  const names = ['land', 'water', 'walk', 'paths', 'ballast', 'curb', 'road', 'roadMarks', 'ends', 'main', 'rails', 'marks'];
  const L = Object.fromEntries(names.map((n) => [n, new MeshBuilder(8192)]));
  const place = (s, x) => {
    const p = track.pointAt(s);
    const d = x - w.width / 2;
    return [p.x + Math.cos(p.h) * d, p.y + Math.sin(p.h) * d];
  };

  drawLand(data, track, L);
  drawStreets(data, track, L);
  streetEnds(data, track).forEach((end) => drawStreetEnd(end, L.ends));
  drawOwnStreet(track, L, place);
  drawRails(data, track, L);
  const blocked = (s) => data.cr.some((c) => c[6] && s > c[0] - 6 && s < c[1] + 6);
  drawLanes(track, L.marks, place, (s) => blocked(s));
  data.cr.forEach((c) => drawCrossing(c, track, L.marks, place));
  stopS.forEach((s) => drawStopBox(s, L.marks, place));
  return names.map((n) => ({ name: n, ...L[n].finish() }));
}

// Filas a lo largo del camino: más juntas en las curvas.
export function rowsAlong(track, from = 0, to = track.length) {
  const rows = [];
  let s = from;
  while (s < to) {
    rows.push(s);
    s += Math.abs(track.curvatureAt(s)) > 1 / 2600 || Math.abs(track.curvatureAt(s + 24)) > 1 / 2600 ? 8 : 40;
  }
  rows.push(to);
  return rows;
}

function drawLand(data, track, L) {
  data.gr.forEach((g) => {
    const pts = decodePoints(g, 1);
    const kind = g[0];
    const cx = pts.reduce((a, v, i) => (i % 2 ? a : a + v), 0) / (pts.length / 2);
    const cy = pts.reduce((a, v, i) => (i % 2 ? a + v : a), 0) / (pts.length / 2);
    // los parques grandes se cortan en triángulos y cada uno se ubica por su centro
    const idx = Phaser.Geom.Polygon.Earcut(pts, null, 2);
    const green = [1, 2, 4, 7, 9].includes(kind);
    L.land.paint(landColors[kind] || 0xcccccc, 1, green ? kinds.grass : kinds.plain);
    const big = Math.max(...pts.map((v, i) => Math.abs(v - (i % 2 ? cy : cx)))) > 420;
    if (!big) L.land.at(track.nearestS(cx, cy).s);
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 2, idx[i + 1] * 2, idx[i + 2] * 2];
      if (big) L.land.at(track.nearestS((pts[a] + pts[b] + pts[c]) / 3, (pts[a + 1] + pts[b + 1] + pts[c + 1]) / 3).s);
      L.land.tri(pts[a], pts[a + 1], pts[b], pts[b + 1], pts[c], pts[c + 1]);
    }
    // borde de cancha
    if (kind === 2) L.paths.at(track.nearestS(cx, cy).s).paint(ground.white, 0.8).stroke([...pts, pts[0], pts[1]], 1, 0, false);
  });
  data.wt.forEach((w) => {
    const pts = decodePoints(w);
    L.water.at(track.nearestS(pts[0], pts[1]).s).paint(ground.water, 1, kinds.water).polygon(pts);
  });
  data.wk.forEach((w) => pieces(decodePoints(w), track, (seg, s) => L.paths.at(s).paint(ground.path, 1).stroke(seg, 6)));
}

// Corta un trazo largo en pedazos para poder ubicar cada uno sobre el recorrido.
function pieces(pts, track, draw) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const [ax, ay, bx, by] = [pts[i], pts[i + 1], pts[i + 2], pts[i + 3]];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 360));
    for (let k = 0; k < n; k++) {
      const [x0, y0, x1, y1] = [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, ax + ((bx - ax) * (k + 1)) / n, ay + ((by - ay) * (k + 1)) / n];
      draw([x0, y0, x1, y1], track.nearestS((x0 + x1) / 2, (y0 + y1) / 2).s);
    }
  }
}

function drawStreets(data, track, L) {
  data.rd.forEach((r) => {
    const half = r[0];
    const own = r[1] >= 10;
    const cls = r[1] % 10;
    const pts = decodePoints(r, 2);
    pieces(pts, track, (seg, s) => {
      const zone = track.segmentAt(s).zone;
      const open = zone === zoneIds.route || zone === zoneIds.highway;
      if (cls === 4) { L.walk.at(s).paint(0xd2c3ae, 1, kinds.paving).stroke(seg, half + 26); return; }
      if (cls === 0) { L.road.at(s).paint(shadeRgb(ground.sideAsphalt, 1.12), 1, kinds.asphalt).stroke(seg, half); return; }
      if (cls === 3 || open) L.walk.at(s).paint(open ? ground.gravel : ground.sidewalk, 1).stroke(seg, half + (open ? 9 : 16));
      else {
        if (zone === zoneIds.suburb) L.walk.at(s - 0.01).paint(ground.verge, 1, kinds.grass).stroke(seg, half + 32);
        L.walk.at(s).paint(ground.sidewalk, 1, kinds.paving).stroke(seg, half + (zone === zoneIds.suburb ? 19 : cls === 2 ? 34 : 28));
      }
      if (own) return;
      if (!open) L.curb.at(s).paint(ground.curb).stroke(seg, half + 2);
      L.road.at(s).paint(ground.sideAsphalt, 1, kinds.asphalt).stroke(seg, half);
    });
    if (own || cls < 1 || cls === 4) return;
    // línea cortada en el medio (o dos carriles en las calzadas anchas)
    const lanes = half > 40 ? [-half / 3, half / 3] : [0];
    dashes(pts, lanes, track, L.roadMarks, cls === 3 ? 0.75 : 0.5);
  });
}

// Punta de una calle que se corta: el asfalto se va volviendo pasto y termina redondeada.
function drawStreetEnd(end, mesh) {
  const { x, y, ux, uy } = end;
  const w = end.half + 38;
  const at = (t, o) => [x + ux * t - uy * o, y + uy * t + ux * o];
  const vert = (p, alpha) => { mesh.paint(ground.verge, alpha, kinds.grass); mesh.vert(p[0], p[1]); };
  const band = (t0, a0, t1, a1) => {
    const [p, q, r, s] = [at(t0, -w), at(t1, -w), at(t1, w), at(t0, w)];
    [[p, a0], [q, a1], [r, a1], [p, a0], [r, a1], [s, a0]].forEach(([pt, a]) => vert(pt, a));
  };
  mesh.at(end.s);
  band(-90, 0, -50, 0.55);
  band(-50, 0.55, -14, 1);
  band(-14, 1, 30, 1);
  mesh.paint(ground.verge, 1, kinds.grass);
  const c = at(30, 0);
  const turn = Math.atan2(uy, ux);
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + (i / 10) * Math.PI;
    const b = turn - Math.PI / 2 + ((i + 1) / 10) * Math.PI;
    mesh.tri(c[0], c[1], c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, c[0] + Math.cos(b) * w, c[1] + Math.sin(b) * w);
  }
}

function dashes(pts, offsets, track, mesh, alpha) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const dx = pts[i + 2] - pts[i];
    const dy = pts[i + 3] - pts[i + 1];
    const len = Math.hypot(dx, dy);
    const ux = dx / (len || 1);
    const uy = dy / (len || 1);
    for (let t = 10; t + 16 < len; t += 42) {
      const s = track.nearestS(pts[i] + ux * t, pts[i + 1] + uy * t);
      if (s.dist > 420) continue;
      mesh.at(s.s).paint(ground.white, alpha);
      offsets.forEach((o) => {
        const x = pts[i] + ux * t - uy * o;
        const y = pts[i + 1] + uy * t + ux * o;
        mesh.quad(x - uy, y + ux, x + ux * 16 - uy, y + uy * 16 + ux, x + ux * 16 + uy, y + uy * 16 - ux, x + uy, y - ux);
      });
    }
  }
}

// Nuestra calle: vereda, cordón y calzada con su ancho real.
function drawOwnStreet(track, L, place) {
  const w = tuning.world;
  const rows = rowsAlong(track);
  for (let i = 0; i + 1 < rows.length; i++) {
    const [s0, s1] = [rows[i], rows[i + 1]];
    const mid = (s0 + s1) / 2;
    const zone = track.segmentAt(mid).zone;
    const l0 = track.leftEdgeAt(s0);
    const l1 = track.leftEdgeAt(s1);
    const band = (mesh, a0, a1, b0, b1, rgb, kind = 0) => {
      const [p, q, r, t] = [place(s0, a0), place(s1, a1), place(s1, b1), place(s0, b0)];
      mesh.at(mid).paint(rgb, 1, kind);
      mesh.vert(p[0], p[1], 0, a0, s0); mesh.vert(q[0], q[1], 0, a1, s1); mesh.vert(r[0], r[1], 0, b1, s1);
      mesh.vert(p[0], p[1], 0, a0, s0); mesh.vert(r[0], r[1], 0, b1, s1); mesh.vert(t[0], t[1], 0, b0, s0);
    };
    const open = zone === zoneIds.route || zone === zoneIds.highway;
    const wide = open ? 14 : zone === zoneIds.suburb ? 20 : 30;
    const side = open ? ground.gravel : ground.sidewalk;
    if (zone === zoneIds.suburb) band(L.walk, l0 - 36, l1 - 36, w.roadRight + 36, w.roadRight + 36, ground.verge, kinds.grass);
    band(L.walk, l0 - wide, l1 - wide, w.roadRight + wide, w.roadRight + wide, side, open ? 0 : kinds.paving);
    if (!open) band(L.curb, l0 - 2.4, l1 - 2.4, w.roadRight + 2.4, w.roadRight + 2.4, ground.curb);
    band(L.main, l0, l1, w.roadRight, w.roadRight, ground.asphalt, kinds.asphalt);
    // carril del cordón apenas más oscuro, como el carril exclusivo
    if (!open) band(L.main, 130, 130, w.roadRight, w.roadRight, shadeRgb(ground.asphalt, 0.94), kinds.asphalt);
  }
}

function drawRails(data, track, L) {
  data.rl.forEach((r) => {
    const pts = decodePoints(r);
    pieces(pts, track, (seg, s) => {
      L.ballast.at(s).paint(ground.ballast).stroke(seg, 15);
      const len = Math.hypot(seg[2] - seg[0], seg[3] - seg[1]) || 1;
      const ux = (seg[2] - seg[0]) / len;
      const uy = (seg[3] - seg[1]) / len;
      L.ballast.at(s).paint(ground.tie);
      for (let t = 4; t < len; t += 9) L.ballast.stroke([seg[0] + ux * t - uy * 9, seg[1] + uy * t + ux * 9, seg[0] + ux * t + uy * 9, seg[1] + uy * t - ux * 9], 1.6, 0, false);
      L.rails.at(s).paint(ground.rail);
      [-5.8, 5.8].forEach((o) => L.rails.stroke([seg[0] - uy * o, seg[1] + ux * o, seg[2] - uy * o, seg[3] + ux * o], 0.9, 0, false));
    });
  });
}

// Líneas de carril sobre nuestra calzada, con el centro amarillo cuando hay mano contraria.
function drawLanes(track, mesh, place, blocked) {
  const w = tuning.world;
  const line = (s0, s1, x0, x1, half, rgb, alpha = 0.92) => {
    const a = place(s0, x0 - half);
    const b = place(s1, x1 - half);
    const c = place(s1, x1 + half);
    const d = place(s0, x0 + half);
    mesh.at(s0).paint(rgb, alpha).quad(a[0], a[1], b[0], b[1], c[0], c[1], d[0], d[1]);
  };
  for (let s = 8; s < track.length - 20; s += 40) {
    if (blocked(s + 8)) continue;
    const seg = track.segmentAt(s);
    [96, 128].forEach((x) => line(s, s + 17, x, x, 1, ground.white));
    for (let k = 1; k < seg.lanes; k++) {
      const x = w.roadLeft - w.divider - k * w.sideLane;
      line(s, s + 17, x, x, 0.9, ground.white, 0.8);
    }
    if (seg.lanes && seg.kind === 2) line(s, s + 17, w.roadLeft - 1, w.roadLeft - 1, 1, ground.white);
  }
  const step = 20;
  for (let s = 0; s < track.length - step; s += step) {
    if (blocked(s + step / 2)) continue;
    const seg = track.segmentAt(s + step / 2);
    line(s, s + step, w.roadRight - 2.2, w.roadRight - 2.2, 0.8, ground.yellow);
    const l0 = track.leftEdgeAt(s) + 2;
    const l1 = track.leftEdgeAt(s + step) + 2;
    line(s, s + step, l0, l1, 0.7, ground.white, 0.75);
    if (seg.lanes && seg.kind === 1) [w.roadLeft - 0.6, w.roadLeft - 3.8].forEach((x) => line(s, s + step, x, x, 0.75, ground.yellow));
  }
}

// Sendas peatonales (la nuestra y las de la calle que cruza) y línea de frenado.
function drawCrossing(c, track, mesh, place) {
  const w = tuning.world;
  const [a, b, light, stopLine, zebras, , kind] = c;
  const cell = (s0, s1, x0, x1) => {
    const p = [place(s0, x0), place(s1, x0), place(s1, x1), place(s0, x1)];
    mesh.quad(p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
  };
  zebras.forEach((z) => {
    mesh.at(z).paint(ground.white, 0.95);
    for (let x = track.leftEdgeAt(z) + 4; x < w.roadRight - 4; x += 10) cell(z - 11, z + 11, x, x + 5.4);
  });
  if (light) {
    mesh.at(stopLine).paint(ground.white, 0.95);
    cell(stopLine - 1.6, stopLine + 1.6, w.roadLeft + 2, w.roadRight - 3);
  }
  // en las esquinas donde doblamos la senda de costado quedaría torcida sobre la vereda
  if (kind === 2 && zebras.length && b - a < 170 && !track.nearCorner((a + b) / 2, 40)) {
    mesh.at((a + b) / 2).paint(ground.white, 0.9);
    const l = track.leftEdgeAt((a + b) / 2);
    for (let s = a + 5; s < b - 6; s += 10) {
      cell(s, s + 5.4, w.roadRight + 4, w.roadRight + 24);
      cell(s, s + 5.4, l - 24, l - 4);
    }
  }
}

function drawStopBox(s, mesh, place) {
  const w = tuning.world;
  const x0 = 131;
  const x1 = w.roadRight - 2;
  const cell = (s0, s1, a, b, alpha) => {
    const p = [place(s0, a), place(s1, a), place(s1, b), place(s0, b)];
    mesh.at(s).paint(ground.yellow, alpha).quad(p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
  };
  cell(s - 42, s + 42, x0, x1, 0.2);
  cell(s - 42, s - 39.6, x0, x1, 0.95);
  cell(s + 39.6, s + 42, x0, x1, 0.95);
  cell(s - 42, s + 42, x0, x0 + 2.2, 0.95);
  for (let k = -30; k < 34; k += 16) cell(s + k, s + k + 3, x0 + 5, x1 - 4, 0.28);
}
