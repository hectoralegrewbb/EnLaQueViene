import { zoneOf } from '../data/zones.js';
import { tuning } from '../data/tuning.js';
import { palette, tileScale, artScale } from '../art/pixelCanvas.js';
import { RoutePath } from './routePath.js';

const placeTexture = {
  station: 'place_station', congreso: 'place_congreso', molino: 'place_molino', theater: 'place_theater',
  pizzeria: 'place_pizzeria', kiosco: 'place_kiosco', hospital: 'place_hospital', plazaLasHeras: 'place_park',
  ecoparque: 'place_ecoparque', botanico: 'place_botanico', rural: 'place_rural', shop: 'place_shop',
  barrancas: 'place_barrancas', subte: 'place_subte', cementerio: 'place_cementerio', basilica: 'place_basilica',
  plaza: 'place_park', church: 'place_basilica', mall: 'place_shop', factory: 'place_shop'
};
const overTexture = { railBridge: 'over_railBridge', chinaArch: 'over_chinaArch', highwayBridge: 'over_highwayBridge' };
const wallTint = 0x3c4056;
const leftNearX = 20;
const leftFarX = -26;

// Arma la ciudad de un tramo sobre el trazado real: calles, esquinas, veredas, terrazas con altura,
// cruces, paradas y lugares. Todo se dibuja en "espacio de calle" y se dobla con RoutePath.
export class RoadWorld {
  constructor(scene, route, rng) {
    this.scene = scene;
    this.route = route;
    this.rng = rng;
    const w = tuning.world;
    this.stopYs = route.stops.map((_, i) => -(w.introLength + i * w.stopSpacing));
    this.startY = 200;
    this.endY = this.stopYs[this.stopYs.length - 1] - w.outroLength;
    this.length = this.startY - this.endY;
    this.quietZones = [];
    this.decor = [];
    this.trafficLights = [];
    this.trees = [];
    const stopS = this.stopYs.map((y) => this.startY - y);
    this.path = new RoutePath(route, stopS, this.stopGaps(), this.startY);
    this.stopZones = route.stops.map((stop) => zoneOf(stop));
    this.build();
    this.decor.sort((a, b) => a.s - b.s);
  }

  // Lugar libre que necesita cada parada antes y después (sus lugares se apilan hacia adelante).
  stopGaps() {
    const tex = this.scene.textures;
    return this.route.stops.map((stop) => {
      const extent = { left: 40, right: 70 };
      stop.places.forEach((p) => {
        const key = placeTexture[p.kind];
        if (key && p.side !== 'over') extent[p.side] += tex.getFrame(key).realHeight + 6;
      });
      return { before: 290, after: Math.max(300, Math.max(extent.left, extent.right) + 250) };
    });
  }

  // Lleva un objeto del espacio de calle al mapa y lo registra para recorte y altura.
  // test: se descarta si cae sobre otra calle (cerca de las esquinas).
  place(obj, h = 0, walls = false, test = false) {
    const s = this.startY - obj.y;
    const p = this.path.toWorld(obj.x, obj.y);
    if (test && this.path.overStreet(p.x, p.y, s, Math.max(obj.width, obj.height) * 0.4, -500, this.length + 700)) {
      obj.destroy();
      return null;
    }
    obj.setPosition(p.x, p.y);
    obj.setRotation((obj.rotation || 0) + p.h);
    obj.__fixed = true;
    const item = { obj, s, h, bx: p.x, by: p.y, layers: null };
    if (walls) {
      // dos copias oscuras debajo: base y medio, para que la terraza levantada parezca un edificio
      const base = this.scene.add.image(p.x, p.y, obj.texture.key).setRotation(obj.rotation).setTint(wallTint).setDepth(obj.depth - 0.2);
      const mid = this.scene.add.image(p.x, p.y, obj.texture.key).setRotation(obj.rotation).setTint(0x50566e).setDepth(obj.depth - 0.1);
      base.__fixed = true;
      mid.__fixed = true;
      item.layers = [base, mid];
    }
    obj.setVisible(false);
    if (item.layers) item.layers.forEach((l) => l.setVisible(false));
    this.decor.push(item);
    return obj;
  }

  build() {
    this.drawGround();
    const reserved = { left: [], right: [], farLeft: [], farRight: [] };
    this.reserveCorners(reserved);
    this.placeBase(reserved);
    this.placeStops(reserved);
    const crossings = this.placeCrossings(reserved);
    this.crossingYs = [...crossings, ...this.path.corners.map((c) => this.startY - c.s)];
    this.fillBuildings(reserved.left, leftNearX, 'nearLeft');
    this.fillBuildings(reserved.right, tuning.world.roadRight + 44, 'near');
    this.fillBuildings(reserved.farLeft, leftFarX, 'far');
    this.fillBuildings(reserved.farRight, tuning.world.width + 26, 'far');
    this.placeTrees(crossings);
    this.fillCornerBlocks();
  }

  // Manzanas alrededor de cada esquina: terrazas en grilla, sin pisar ninguna calle.
  fillCornerBlocks() {
    const s = this.scene;
    const taken = this.decor.filter((d) => d.layers).map((d) => ({ x: d.bx, y: d.by, s: d.s }));
    this.path.corners.filter((c) => c.turn).forEach((c) => {
      const T = this.path.radius * Math.tan(Math.abs(c.theta) / 2);
      const px = c.x0 + Math.sin(c.h0) * T;
      const py = c.y0 - Math.cos(c.h0) * T;
      const fx = Math.sin(c.h0);
      const fy = -Math.cos(c.h0);
      const near = taken.filter((t) => Math.abs(t.s - c.s) < 900);
      for (let u = -330; u <= 330; u += 44) {
        for (let v = -330; v <= 330; v += 44) {
          const x = px + fx * u - fy * v;
          const y = py + fy * u + fx * v;
          if (this.path.overStreet(x, y, NaN, 20, -500, this.length + 700)) continue;
          if (near.some((t) => Math.abs(t.x - x) < 36 && Math.abs(t.y - y) < 36)) continue;
          const key = `roof${this.rng.int(0, 9)}`;
          const img = s.add.image(x, y, key).setDepth(0).setRotation(c.h0);
          this.addFixed(img, c.s, 0.7 + this.rng.next() * 0.7);
          near.push({ x, y, s: c.s });
        }
      }
    });
  }

  // Objeto ya ubicado en el mapa: edificio con paredes, registrado para recorte y altura.
  addFixed(obj, s, h) {
    obj.__fixed = true;
    const wall = (tint, depth) => {
      const l = this.scene.add.image(obj.x, obj.y, obj.texture.key).setRotation(obj.rotation).setTint(tint).setDepth(depth).setVisible(false);
      l.__fixed = true;
      return l;
    };
    const item = { obj, s, h, bx: obj.x, by: obj.y, layers: [wall(wallTint, obj.depth - 0.2), wall(0x50566e, obj.depth - 0.1)] };
    obj.setVisible(false);
    this.decor.push(item);
  }

  // Calle, veredas y cordones por tramo recto, y cada esquina dibujada aparte.
  drawGround() {
    const s = this.scene;
    const w = tuning.world;
    const from = -500;
    const to = this.length + 700;
    const breaks = this.zoneBreaks();
    this.path.pieces.forEach((piece) => {
      if (piece.type !== 'line') return;
      const a = Math.max(from, piece.s0);
      const b = Math.min(to, piece.s1);
      const cuts = [a, ...breaks.filter((x) => x > a && x < b), b];
      for (let c = 0; c + 1 < cuts.length; c++) {
        for (let s0 = cuts[c]; s0 < cuts[c + 1]; s0 += 1600) {
          const s1 = Math.min(cuts[c + 1], s0 + 1600);
          const len = s1 - s0;
          if (len < 2) continue;
          const y = this.startY - (s0 + s1) / 2;
          const tile = (x, width, key, depth) => {
            const tl = s.add.tileSprite(x, y, width, len, key).setDepth(depth).setTileScale(tileScale).setTilePosition(0, -s1 * artScale);
            const p = this.path.toWorld(x, y);
            tl.setPosition(p.x, p.y).setRotation(p.h);
            tl.__fixed = true;
          };
          this.drawZoneGround(this.zoneAt(y), tile, w);
        }
      }
    });
    this.path.corners.forEach((c) => this.drawCorner(c));
  }

  // Piso de un tramo: avenida siempre igual; a los costados vereda, banquina o carriles.
  drawZoneGround(zone, tile, w) {
    if (zone !== this.cityZone()) tile(w.width / 2, w.width + 260, 'grassTile', -5);
    tile(w.roadLeft + 48, 96, zone.road || 'roadTile', -4);
    if (zone.leftRoad) {
      tile(26, 52, zone.leftRoad, -4);
      tile(w.roadLeft - 6, 12, zone.divider, -4);
    } else {
      tile(w.roadLeft - 12, 24, zone.leftGround, -4);
      tile(w.roadLeft - 1, 2, 'curbTile', -3);
    }
    if (zone.rightGround === 'gravel') {
      tile(w.roadRight + 6, 12, 'gravelTile', -4);
    } else {
      tile(w.roadRight + 12, 24, zone.rightGround, -4);
      tile(w.roadRight + 1, 2, 'curbTile', -3);
    }
  }

  cityZone() {
    return zoneOf({});
  }

  drawCorner(c) {
    if (tuning.world.straightAvenue) {
      this.drawStreetChange(c);
      return;
    }
    const g = this.scene.add.graphics().setDepth(-4.4);
    g.__fixed = true;
    // las esquinas son gráficos vectoriales: solo se dibujan cuando están cerca
    this.decor.push({ obj: g.setVisible(false), s: c.s, h: 0, layers: null });
    const R = this.path.radius;
    const off = c.sgn > 0 ? Math.PI : 0;
    const a0 = c.h0 + off;
    const a1 = c.h1 + off;
    const acw = c.sgn < 0;
    const band = (r0, r1, color) => {
      g.fillStyle(color, 1);
      g.beginPath();
      g.arc(c.cx, c.cy, r1, a0, a1, acw);
      g.arc(c.cx, c.cy, r0, a1, a0, !acw);
      g.closePath();
      g.fillPath();
    };
    if (c.turn) {
      // las dos calles siguen de largo: la esquina se ve como un cruce de verdad
      const reach = c.reach;
      const ext = this.scene.add.graphics().setDepth(-4.6);
      ext.__fixed = true;
      this.decor.push({ obj: ext.setVisible(false), s: c.s, h: 0, layers: null });
      this.drawStreetStub(ext, c.x0, c.y0, c.h0, reach);
      this.drawStreetStub(ext, c.x1, c.y1, c.h1 + Math.PI, reach);
    }
    band(R - 48, R + 48, palette.asphalt);
    const innerSide = R - 48;
    band(innerSide - 24, innerSide, palette.sidewalk);
    g.lineStyle(2, palette.curb, 1);
    g.beginPath();
    g.arc(c.cx, c.cy, innerSide, a0, a1, acw);
    g.strokePath();
    if (!c.turn) {
      band(R + 48, R + 72, palette.sidewalk);
      g.beginPath();
      g.arc(c.cx, c.cy, R + 48, a0, a1, acw);
      g.strokePath();
    }
    // líneas de carril cortadas
    g.lineStyle(2, palette.laneWhite, 0.85);
    [R - 16, R + 16].forEach((r) => {
      const steps = Math.max(2, Math.floor((r * Math.abs(c.theta)) / 12));
      for (let k = 0; k < steps; k += 2) {
        const t0 = a0 + ((a1 - a0) * k) / steps;
        const t1 = a0 + ((a1 - a0) * Math.min(steps, k + 1)) / steps;
        g.lineBetween(c.cx + Math.cos(t0) * r, c.cy + Math.sin(t0) * r, c.cx + Math.cos(t1) * r, c.cy + Math.sin(t1) * r);
      }
    });
  }

  // En la avenida derecha cada esquina del recorrido real es un cruce donde la calle cambia de nombre.
  drawStreetChange(c) {
    const s = this.scene;
    const w = tuning.world;
    const y = this.startY - c.s;
    this.place(s.add.rectangle(w.width / 2, y, w.width + 140, 26, palette.asphalt).setDepth(-3));
    this.place(s.add.image(w.roadLeft + 48, y + 19, 'zebra').setDepth(-2));
    this.place(s.add.image(w.roadLeft + 48, y - 19, 'zebra').setDepth(-2));
    this.place(this.addLabel(w.roadLeft + 48, y, c.street.toUpperCase(), '#fbf8f1', '#2f8a5a', 11), 0.5);
    const imgs = [
      this.place(s.add.image(w.roadRight + 7, y + 34, 'tl_g').setDepth(10), 0.7),
      this.place(s.add.image(w.roadLeft - 7, y + 34, 'tl_g').setDepth(10), 0.7)
    ];
    this.trafficLights.push({ y, imgs });
  }

  // Pedazo de calle recta que sigue más allá de la esquina (la calle que cruza).
  drawStreetStub(g, x, y, h, length) {
    const fx = Math.sin(h);
    const fy = -Math.cos(h);
    const rx = Math.cos(h);
    const ry = Math.sin(h);
    g.fillStyle(palette.asphalt, 1);
    g.fillPoints([
      { x: x - rx * 48, y: y - ry * 48 },
      { x: x + rx * 48, y: y + ry * 48 },
      { x: x + rx * 48 + fx * length, y: y + ry * 48 + fy * length },
      { x: x - rx * 48 + fx * length, y: y - ry * 48 + fy * length }
    ], true);
    g.lineStyle(2, palette.laneWhite, 0.7);
    [-16, 16].forEach((d) => {
      for (let t = 24; t < length; t += 32) {
        g.lineBetween(x + rx * d + fx * t, y + ry * d + fy * t, x + rx * d + fx * (t + 16), y + ry * d + fy * (t + 16));
      }
    });
  }

  // Playón de la línea: de acá sale el colectivo vacío y entra a la calle por el portón.
  placeBase(reserved) {
    const s = this.scene;
    const b = tuning.base;
    const w = tuning.world;
    const yOf = (sv) => this.startY - sv;
    const midY = yOf((b.sFrom + b.sTo) / 2);
    const len = b.sTo - b.sFrom;
    const cx = (b.x0 + b.x1) / 2;
    const width = b.x1 - b.x0;
    this.place(s.add.rectangle(cx, midY, width, len, 0x575c6b).setDepth(-3.5));
    // portón: el cordón y la vereda se cortan
    const gateLen = b.gateTo - b.gateFrom;
    this.place(s.add.rectangle(w.roadRight + 13, yOf(b.gateFrom + gateLen / 2), 28, gateLen, palette.asphalt).setDepth(-2.95));
    // líneas de los lugares de estacionamiento
    this.place(s.add.rectangle(b.parkedX - 26, midY, 2, len - 40, palette.laneWhite, 0.45).setDepth(-3.4));
    // paredes con altura
    const wall = (x, y, ww, hh) => this.place(s.add.rectangle(x, y, ww, hh, 0xb0a493).setDepth(1), 0.5);
    wall(b.x1 - 2, midY, 4, len);
    wall(cx, yOf(b.sTo) + 2, width, 4);
    wall(cx, yOf(b.sFrom) - 2, width, 4);
    const sideLen = b.gateFrom - b.sFrom;
    wall(b.x0 + 2, yOf(b.sFrom + sideLen / 2), 4, sideLen);
    // colectivos de la línea guardados
    [b.busS + 40, b.busS + 160].forEach((sv) => this.place(s.add.image(b.parkedX, yOf(sv), 'bus').setDepth(4), 0.15));
    const name = this.route.leg === 'vuelta' ? `PLAYÓN ${this.route.from.toUpperCase()}` : `BASE LÍNEA ${this.route.lineId}`;
    this.place(this.addLabel(cx, yOf(b.sTo) + 14, name, '#262a3b', '#f6c453', 12), 0.5);
    this.place(this.addLabel(b.x0 + 10, yOf(b.gateFrom + gateLen / 2), '← SALIDA', '#fbf8f1', '#e8604a', 11), 0.3);
    const from = yOf(b.sFrom - 20);
    const to = yOf(b.sTo + 20);
    reserved.right.push({ from, to });
    reserved.farRight.push({ from, to });
    this.baseZone = { from: b.sFrom - 30, to: b.sTo + 30 };
  }

  // Alrededor de cada esquina no van edificios, árboles ni cruces.
  reserveCorners(reserved) {
    this.path.corners.forEach((c) => {
      const from = this.startY - (c.s - c.clear);
      const to = this.startY - (c.s + c.clear);
      Object.values(reserved).forEach((list) => list.push({ from, to }));
    });
  }

  placeStops(reserved) {
    const s = this.scene;
    const w = tuning.world;
    this.route.stops.forEach((stop, i) => {
      const y = this.stopYs[i];
      // dársena amarilla, refugio y cartel
      this.place(s.add.image(w.roadRight - 15, y, 'busBox').setDepth(-2).setAlpha(0.9));
      this.place(s.add.image(w.roadRight + 16, y - 6, 'shelter').setDepth(2), 0.3);
      this.place(s.add.image(w.roadRight + 6, y - 30, 'stopPole').setDepth(3), 0.4);
      this.place(this.addLabel(w.width - 2, y - 44, stop.name, '#fbf8f1', '#4a86d8', 12, 1), 0.4);

      if (stop.tags.includes('hospital')) {
        this.quietZones.push({ from: y + 320, to: y - 220 });
      }

      let leftCursor = y + 40;
      let rightCursor = y + 70;
      stop.places.forEach((place) => {
        if (place.side === 'over') {
          const key = overTexture[place.kind];
          const oy = y + 150;
          this.place(s.add.image(w.width / 2, oy, key).setDepth(12), 1.6);
          this.place(this.addLabel(w.width / 2, oy - 22, place.label, '#262a3b', '#f6c453', 13), 1.6);
          return;
        }
        const key = placeTexture[place.kind];
        if (!key) return;
        const frame = s.textures.getFrame(key);
        const ph = frame.realHeight;
        const side = place.side;
        const pushed = side === 'left' && this.zoneAt(y).leftRoad;
        const baseX = side === 'left' ? (pushed ? leftFarX : leftNearX) : w.roadRight + 44;
        const cursor = side === 'left' ? leftCursor : rightCursor;
        const py = cursor - ph / 2;
        this.place(s.add.image(baseX, py, key).setDepth(1), 0.8, true);
        this.place(this.addLabel(side === 'left' ? baseX - 18 : w.width - 2, py - ph / 2 + 8, place.label, '#262a3b', '#fbf8f1', 11, side === 'left' ? 0 : 1), 0.8);
        reserved[pushed ? 'farLeft' : side].push({ from: cursor, to: cursor - ph });
        if (side === 'left') leftCursor -= ph + 6; else rightCursor -= ph + 6;
      });
    });
  }

  placeCrossings(reserved) {
    const s = this.scene;
    const w = tuning.world;
    const crossings = [];
    for (let y = this.startY - 120; y > this.endY + 80; y -= w.blockLength) {
      const nearStop = this.stopYs.some((sy) => Math.abs(sy - y) < 120);
      const blocked = [...reserved.left, ...reserved.right].some((r) => y + 20 > r.to && y - 20 < r.from);
      const sy = this.startY - y;
      const inBase = sy > this.baseZone.from && sy < this.baseZone.to;
      if (nearStop || blocked || inBase || !this.zoneAt(y).crossings || this.path.nearCorner(sy, this.path.radius + 140)) continue;
      crossings.push(y);
      this.place(s.add.rectangle(w.width / 2, y, w.width + 140, 26, palette.asphalt).setDepth(-3));
      this.place(s.add.image(w.roadLeft + 48, y + 19, 'zebra').setDepth(-2));
      this.place(s.add.image(w.roadLeft + 48, y - 19, 'zebra').setDepth(-2));
      this.place(s.add.image(w.roadLeft + 48, y + 27, 'stopLine').setDepth(-2));
      // semáforos en las dos esquinas de nuestro lado del cruce
      const imgs = [
        this.place(s.add.image(w.roadRight + 7, y + 34, 'tl_g').setDepth(10), 0.7),
        this.place(s.add.image(w.roadLeft - 7, y + 34, 'tl_g').setDepth(10), 0.7)
      ];
      this.trafficLights.push({ y, imgs });
      Object.values(reserved).forEach((list) => list.push({ from: y + 14, to: y - 14 }));
    }
    return crossings;
  }

  // Edificios del tramo en una franja. En la ruta y la autopista la franja izquierda cercana
  // queda libre: ahí van los carriles.
  fillBuildings(reservedList, cx, strip) {
    const s = this.scene;
    const rng = this.rng;
    const intervals = [...reservedList].sort((a, b) => b.from - a.from);
    let cursor = this.startY + 300;
    const fillGap = (from, to) => {
      let y = from;
      while (y - to > 8) {
        const zone = this.zoneAt(y);
        if (strip === 'nearLeft' && zone.leftRoad) {
          y -= 40;
          continue;
        }
        const spec = strip === 'far' ? zone.far : zone.near;
        if (spec.gap && rng.chance(spec.gap)) {
          y -= rng.int(16, 36);
          continue;
        }
        const { key, h } = this.pickBuilding(spec);
        const imgH = s.textures.getFrame(key).realHeight;
        if (imgH > y - to) break;
        this.place(s.add.image(cx, y - imgH / 2, key).setDepth(0), h, h > 0, true);
        y -= imgH;
      }
    };
    intervals.forEach((r) => {
      if (r.from < cursor) fillGap(cursor, r.from);
      cursor = Math.min(cursor, r.to);
    });
    fillGap(cursor, this.endY - 400);
  }

  pickBuilding(spec) {
    const rng = this.rng;
    for (const [prefix, count, chance] of spec.extra || []) {
      if (rng.chance(chance)) {
        const key = count > 1 ? `${prefix}${rng.int(0, count - 1)}` : prefix;
        return { key, h: prefix === 'galpon' ? rng.range(0.4, 0.6) : 0.3 };
      }
    }
    const key = `${spec.keys}${rng.int(0, spec.count - 1)}`;
    return { key, h: spec.h[0] + rng.next() * (spec.h[1] - spec.h[0]) };
  }

  placeTrees(crossings) {
    const s = this.scene;
    const w = tuning.world;
    for (let y = this.startY; y > this.endY; y -= this.rng.int(46, 70)) {
      const zone = this.zoneAt(y);
      const nearStop = this.stopYs.some((sy) => Math.abs(sy - y) < 70);
      const nearCross = crossings.some((cy) => Math.abs(cy - y) < 24);
      if (nearCross || this.path.nearCorner(this.startY - y)) continue;
      // en la ruta los árboles van del otro lado de la mano contraria
      const leftX = zone.leftRoad ? -6 : w.roadLeft - 12;
      if (this.rng.chance(zone.trees)) this.addTree(this.place(s.add.image(leftX, y, zone.treeKey).setDepth(11), 0.5, false, true));
      const sy = this.startY - y;
      const atGate = sy > tuning.base.gateFrom - 20 && sy < tuning.base.gateTo + 20;
      const rightX = zone.rightGround === 'gravel' ? w.roadRight + 20 : w.roadRight + 13;
      if (!nearStop && !atGate && this.rng.chance(zone.trees * 0.8)) this.addTree(this.place(s.add.image(rightX, y, zone.treeKey).setDepth(11), 0.5, false, true));
    }
  }

  addTree(obj) {
    if (obj) this.trees.push(obj);
  }

  addLabel(x, y, text, color, bg, size = 12, originX = 0.5) {
    const label = this.scene.add.text(x, y, text, {
      fontFamily: 'Rubik', fontStyle: '700', fontSize: `${size}px`, color, backgroundColor: bg,
      padding: { x: 4, y: 2 }
    }).setOrigin(originX, 0.5).setDepth(14).setScale(0.5).setResolution(2);
    return label;
  }

  // Tramo del escenario en una altura de calle: el de la parada más cercana.
  zoneAt(y) {
    let best = 0;
    for (let i = 1; i < this.stopYs.length; i++) {
      if (Math.abs(this.stopYs[i] - y) < Math.abs(this.stopYs[best] - y)) best = i;
    }
    return this.stopZones[best];
  }

  // Cortes de tramo en espacio de calle (s), a mitad de camino entre paradas que cambian de tramo.
  zoneBreaks() {
    const out = [];
    for (let i = 1; i < this.stopYs.length; i++) {
      if (this.stopZones[i] !== this.stopZones[i - 1]) out.push(this.startY - (this.stopYs[i] + this.stopYs[i - 1]) / 2);
    }
    return out;
  }

  isNearCrossing(y, margin) {
    return (this.crossingYs || []).some((cy) => Math.abs(cy - y) < margin);
  }

  isQuiet(y) {
    return this.quietZones.some((z) => y < z.from && y > z.to);
  }

  streetAt(y) {
    return this.path.streetAt(this.startY - y);
  }
}
