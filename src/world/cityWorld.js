import { tuning } from '../data/tuning.js';
import { zones } from '../data/zones.js';
import { RouteTrack } from './routeTrack.js';
import { CityRenderer } from './cityRenderer.js';
import { CityLabels } from './cityLabels.js';
import { decodePoints } from './meshBuilder.js';
import { leanOf } from './cityShaders.js';

// ¿El punto está a menos de reach de la línea quebrada?
function touchesLine(pts, reach, p) {
  for (let i = 0; i + 3 < pts.length; i += 2) {
    const dx = pts[i + 2] - pts[i];
    const dy = pts[i + 3] - pts[i + 1];
    const t = Math.max(0, Math.min(1, ((p.x - pts[i]) * dx + (p.y - pts[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(p.x - pts[i] - dx * t, p.y - pts[i + 1] - dy * t) < reach) return true;
  }
  return false;
}

// El tramo listo para jugar: camino, ciudad dibujada, paradas, cruces con sus semáforos y vías.
export class CityWorld {
  constructor(scene, route, data) {
    this.scene = scene;
    this.route = route;
    this.data = data;
    this.path = new RouteTrack(data);
    this.startY = 0;
    this.length = data.len;
    this.stopS = route.stops.map((s) => s.s);
    this.stopYs = this.stopS.map((s) => -s);
    this.endY = -(this.stopS[this.stopS.length - 1] + 620);
    this.props = [];
    this.city = new CityRenderer(scene, data, this.path, this.stopS);
    this.labels = new CityLabels(scene, data, this.path, route);
    this.crossings = data.cr.map(([a, b, light, line, zebras, name, kind]) => ({
      y: -(a + b) / 2, from: -a, to: -b, lineY: -line, zebras: zebras.map((z) => -z), light: !!light, name, side: kind
    }));
    this.railways = data.rc.map(([a, b, tracks]) => ({ y: -(a + b) / 2, from: -a + 34, to: -b - 34, lineY: -a + 46, tracks: tracks.map((t) => decodePoints(t)) }));
    this.trafficLights = this.crossings.filter((c) => c.light && Math.abs(c.y) > 60).map((c) => this.placeLight(c));
    this.quietZones = route.stops.filter((s) => s.tags.includes('hospital')).map((s) => ({ from: -s.s + 320, to: -s.s - 220 }));
    this.placeStops();
    this.railways.forEach((r) => this.placeBarrier(r));
    this.props.sort((a, b) => a.s - b.s);
    this.shown = new Set();
  }

  // Objeto quieto del mapa: se ubica en espacio de calle, se dobla una vez y se muestra solo de cerca.
  prop(obj, height = 0) {
    const p = this.path.toWorld(obj.x, obj.y);
    obj.setPosition(p.x, p.y).setRotation(obj.rotation + p.h).setVisible(false);
    obj.__fixed = true;
    this.props.push({ obj, s: -(obj.streetY ?? 0), h: height, x: p.x, y: p.y });
    return obj;
  }

  add(x, y, key, depth, height = 0) {
    const obj = this.scene.add.image(x, y, key).setDepth(depth);
    obj.streetY = y;
    return this.prop(obj, height);
  }

  placeLight(c) {
    const w = tuning.world;
    const y = c.lineY - 10;
    const left = this.path.leftEdgeAt(-y);
    const imgs = [this.add(w.roadRight + 8, y, 'tl_g', 8.3, 30), this.add(left - 8, y, 'tl_g', 8.3, 30)];
    imgs.forEach((img) => img.setScale(1.3));
    return { ...c, imgs };
  }

  placeStops() {
    const w = tuning.world;
    this.route.stops.forEach((stop) => {
      const y = -stop.s;
      if (stop.shelter || stop.tags.includes('station')) this.add(w.roadRight + 17, y + 8, 'shelter', 6.4, 20);
      this.add(w.roadRight + 7, y - 40, 'stopPole', 6.5, 22);
    });
  }

  // Barreras del paso a nivel: dos brazos que bajan cuando viene el tren.
  placeBarrier(r) {
    const w = tuning.world;
    const y = r.lineY - 12;
    r.lights = [this.add(w.roadRight + 9, y, 'railSignal0', 8.3, 26), this.add(w.roadLeft - 9, y, 'railSignal0', 8.3, 26)];
    r.arms = [this.add(w.roadRight + 5, y, 'railArm', 6.9, 12).setOrigin(1, 0.5), this.add(w.roadLeft - 5, y, 'railArm', 6.9, 12).setOrigin(0, 0.5).setFlipX(true)];
    r.arms.forEach((arm) => { arm.baseRotation = arm.rotation; });
  }

  // bus: punto del mapa donde está el colectivo (para los rayos X debajo de los puentes)
  update(dt, center, sBus, bus = null) {
    this.city.update(dt, center, sBus, bus);
    this.labels.update(center, sBus);
    const from = sBus - 560;
    const to = sBus + 940;
    this.shown.forEach((p) => { if (p.s < from || p.s > to) { p.obj.setVisible(false); this.shown.delete(p); } });
    for (let i = lowerBound(this.props, from); i < this.props.length && this.props[i].s <= to; i++) {
      const p = this.props[i];
      if (!this.shown.has(p)) { p.obj.setVisible(true); this.shown.add(p); }
      if (!p.h) continue;
      const k = leanOf(p.h);
      p.obj.setPosition(p.x + (p.x - center.x) * k, p.y + (p.y - center.y) * k);
    }
  }

  zoneAt(y) {
    return zones[this.path.segmentAt(-y).zone] || zones[0];
  }

  segmentAt(y) {
    return this.path.segmentAt(-y);
  }

  leftEdgeAt(y) {
    return this.path.leftEdgeAt(-y);
  }

  streetAt(y) {
    return this.path.streetAt(-y);
  }

  // ¿De ese lado hay vereda, o el mapa tiene ahí otra calle (una colectora, la mano de al lado)?
  hasSidewalk(right, y) {
    if (!this.sideRoads) this.sideRoads = this.data.rd.filter((r) => r[1] >= 1 && r[1] <= 3).map((r) => ({ half: r[0] + 3, pts: decodePoints(r, 2) }));
    const p = this.path.toWorld(right ? tuning.world.roadRight + 14 : this.leftEdgeAt(y) - 14, y);
    return !this.sideRoads.some((road) => touchesLine(road.pts, road.half, p));
  }

  isNearCrossing(y, margin = 0) {
    return this.crossings.some((c) => y < c.from + margin + 26 && y > c.to - margin - 26) || this.railways.some((r) => y < r.from + margin && y > r.to - margin);
  }

  nearStop(y, margin) {
    return this.stopYs.some((sy) => Math.abs(sy - y) < margin);
  }

  isQuiet(y) {
    return this.quietZones.some((z) => y < z.from && y > z.to);
  }

  // Avance en paradas (con decimales): 2,5 = a mitad de camino entre la tercera y la cuarta.
  progressAt(y) {
    const s = -y;
    const list = this.stopS;
    if (s <= list[0]) return 0;
    for (let i = 0; i + 1 < list.length; i++) if (s < list[i + 1]) return i + (s - list[i]) / (list[i + 1] - list[i]);
    return list.length - 1;
  }

  destroy() {
    this.city.destroy();
    this.labels.destroy();
  }
}

function lowerBound(list, s) {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid].s < s) lo = mid + 1; else hi = mid;
  }
  return lo;
}
