import { tuning } from '../data/tuning.js';

const placeTexture = {
  station: 'place_station', congreso: 'place_congreso', molino: 'place_molino', theater: 'place_theater',
  pizzeria: 'place_pizzeria', kiosco: 'place_kiosco', hospital: 'place_hospital', plazaLasHeras: 'place_park',
  ecoparque: 'place_ecoparque', botanico: 'place_botanico', rural: 'place_rural', shop: 'place_shop',
  barrancas: 'place_barrancas', subte: 'place_subte', cementerio: 'place_cementerio', basilica: 'place_basilica'
};
const overTexture = { railBridge: 'over_railBridge', chinaArch: 'over_chinaArch', highwayBridge: 'over_highwayBridge' };

// Arma la avenida completa de un tramo: calle, veredas, terrazas, cruces, paradas y lugares reales.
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
    this.streetMarks = [];
    this.build();
  }

  build() {
    const s = this.scene;
    const w = tuning.world;
    const top = this.endY;
    const h = this.length;
    // fondo de manzana
    s.add.rectangle(w.width / 2, top + h / 2, w.width, h, 0x2b2838).setDepth(-5);
    // Tiras en tramos de 1600 px: una sola textura de 15.000 px supera el límite de WebGL.
    const chunk = 1600;
    for (let y0 = 0; y0 < h; y0 += chunk) {
      const ch = Math.min(chunk, h - y0);
      const cy = top + y0 + ch / 2;
      const tile = (x, width, key, depth) => s.add.tileSprite(x, cy, width, ch, key).setDepth(depth).setTilePosition(0, y0);
      tile(w.roadLeft + 48, 96, 'roadTile', -4);
      tile(w.roadLeft - 12, 24, 'sidewalkTile', -4);
      tile(w.roadRight + 12, 24, 'sidewalkTile', -4);
      tile(w.roadLeft - 1, 2, 'curbTile', -3);
      tile(w.roadRight + 1, 2, 'curbTile', -3);
    }

    const reserved = { left: [], right: [] };
    this.placeStops(reserved);
    const crossings = this.placeCrossings(reserved);
    this.fillBuildings('left', reserved.left, 0);
    this.fillBuildings('right', reserved.right, w.roadRight + 24);
    this.placeTrees(crossings);
  }

  placeStops(reserved) {
    const s = this.scene;
    const w = tuning.world;
    this.route.stops.forEach((stop, i) => {
      const y = this.stopYs[i];
      // dársena amarilla, refugio y cartel
      s.add.image(w.roadRight - 15, y, 'busBox').setDepth(-2).setAlpha(0.9);
      s.add.image(w.roadRight + 16, y - 6, 'shelter').setDepth(2);
      s.add.image(w.roadRight + 6, y - 30, 'stopPole').setDepth(3);
      this.addLabel(w.width - 2, y - 44, stop.name, '#f4f1e8', '#2f6fd6', 12, 1);

      if (stop.tags.includes('hospital')) {
        this.quietZones.push({ from: y + 320, to: y - 220 });
      }
      this.streetMarks.push({ y: y + w.stopSpacing / 2, street: stop.street });

      let leftCursor = y + 40;
      let rightCursor = y + 70;
      stop.places.forEach((place) => {
        if (place.side === 'over') {
          const key = overTexture[place.kind];
          const oy = y + 150;
          s.add.image(w.width / 2, oy, key).setDepth(12);
          this.addLabel(w.width / 2, oy - 22, place.label, '#14121f', '#f2c14e', 13);
          return;
        }
        const key = placeTexture[place.kind];
        if (!key) return;
        const frame = s.textures.get(key).getSourceImage();
        const ph = frame.height;
        const side = place.side;
        const baseX = side === 'left' ? 20 : w.roadRight + 44;
        const cursor = side === 'left' ? leftCursor : rightCursor;
        const py = cursor - ph / 2;
        s.add.image(baseX, py, key).setDepth(1);
        this.addLabel(side === 'left' ? 2 : w.width - 2, py - ph / 2 + 8, place.label, '#14121f', '#f4f1e8', 11, side === 'left' ? 0 : 1);
        reserved[side].push({ from: cursor, to: cursor - ph });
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
      if (nearStop || blocked) continue;
      crossings.push(y);
      s.add.rectangle(w.width / 2, y, w.width, 26, 0x3a3a46).setDepth(-3);
      s.add.image(w.roadLeft + 48, y + 19, 'zebra').setDepth(-2);
      s.add.image(w.roadLeft + 48, y - 19, 'zebra').setDepth(-2);
      s.add.image(w.roadLeft + 48, y + 27, 'stopLine').setDepth(-2);
      reserved.left.push({ from: y + 14, to: y - 14 });
      reserved.right.push({ from: y + 14, to: y - 14 });
    }
    return crossings;
  }

  fillBuildings(side, reservedList, x0) {
    const s = this.scene;
    const intervals = [...reservedList].sort((a, b) => b.from - a.from);
    let cursor = this.startY;
    const fillGap = (from, to) => {
      let y = from;
      while (y - to > 8) {
        const gap = y - to;
        const key = `roof${this.rng.int(0, 9)}`;
        const img = s.textures.get(key).getSourceImage();
        if (img.height <= gap) {
          s.add.image(x0 + 20, y - img.height / 2, key).setDepth(0);
          y -= img.height;
        } else {
          s.add.rectangle(x0 + 20, y - gap / 2, 40, gap, 0x4a4656).setDepth(0);
          y = to;
        }
      }
    };
    intervals.forEach((r) => {
      if (r.from < cursor) fillGap(cursor, r.from);
      cursor = Math.min(cursor, r.to);
    });
    fillGap(cursor, this.endY);
  }

  placeTrees(crossings) {
    const s = this.scene;
    const w = tuning.world;
    for (let y = this.startY; y > this.endY; y -= this.rng.int(46, 70)) {
      const nearStop = this.stopYs.some((sy) => Math.abs(sy - y) < 70);
      const nearCross = crossings.some((cy) => Math.abs(cy - y) < 24);
      if (nearCross) continue;
      if (this.rng.chance(0.75)) s.add.image(w.roadLeft - 12, y, 'tree').setDepth(11).setAlpha(0.95);
      if (!nearStop && this.rng.chance(0.6)) s.add.image(w.roadRight + 13, y, 'tree').setDepth(11).setAlpha(0.95);
    }
  }

  addLabel(x, y, text, color, bg, size = 12, originX = 0.5) {
    const label = this.scene.add.text(x, y, text, {
      fontFamily: 'Tiny5', fontSize: `${size}px`, color, backgroundColor: bg,
      padding: { x: 3, y: 1 }
    }).setOrigin(originX, 0.5).setDepth(14).setScale(0.5).setResolution(2);
    return label;
  }

  isQuiet(y) {
    return this.quietZones.some((z) => y < z.from && y > z.to);
  }

  streetAt(y) {
    let street = this.route.stops[0].street;
    for (const mark of this.streetMarks) {
      if (y < mark.y) street = mark.street; else break;
    }
    return street;
  }
}
