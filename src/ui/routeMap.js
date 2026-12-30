import { ui, textStyle, drawPanel } from './widgets.js';
import { makeRouteMapTexture } from '../art/routeMapArt.js';
import { lineById } from '../data/lines.js';

// Mapa chico del recorrido real en pixel art: el trazado sale de las coordenadas de las paradas
// y encima se marcan la próxima parada, el destino del que está pagando y el colectivo.
export class RouteMap {
  constructor(scene, route) {
    this.scene = scene;
    this.route = route;
    this.livery = lineById(route.lineId).livery;
    this.frame = scene.add.graphics().setDepth(32);
    this.img = scene.add.image(0, 0, '__WHITE').setOrigin(0).setDepth(32).setVisible(false);
    this.g = scene.add.graphics().setDepth(33);
    this.label = scene.add.text(0, 0, 'MAPA', textStyle(9, ui.muted)).setDepth(34);
    this.north = scene.add.text(0, 0, 'N', textStyle(9, ui.muted)).setOrigin(0.5).setDepth(34);
  }

  layout(layout) {
    const u = layout.unit;
    this.portrait = layout.portrait;
    if (layout.portrait) {
      const size = Math.min(layout.road.w * 0.3, u * 7);
      this.rect = { x: layout.road.x + layout.road.w - size - u * 0.4, y: layout.road.y + u * 2.2, w: size, h: size * 1.1 };
    } else {
      const info = layout.info;
      const size = Math.min(info.h - u * 1.6, info.w * 0.36);
      this.rect = { x: info.x + info.w - size - u * 0.9, y: info.y + u * 0.8, w: size, h: info.h - u * 1.6 };
    }
    const r = this.rect;
    // escala entera para que los píxeles del mapa queden parejos
    this.px = Math.max(1, Math.floor(Math.min(r.w, r.h) / 70));
    const tw = Math.floor((r.w - 4) / this.px);
    const th = Math.floor((r.h - 4) / this.px);
    const key = `routeMap_${this.route.lineId}_${this.route.leg}_${tw}x${th}`;
    this.project = makeRouteMapTexture(this.scene, key, this.route, tw, th, this.livery);
    this.origin = { x: Math.round(r.x + (r.w - tw * this.px) / 2), y: Math.round(r.y + (r.h - th * this.px) / 2) };
    this.img.setTexture(key).setScale(this.px).setPosition(this.origin.x, this.origin.y);
    this.frame.clear();
    drawPanel(this.frame, r, 0x0d0b12, ui.border, 3);
    this.label.setFontSize(Math.round(u * 0.5)).setPosition(r.x + u * 0.35, r.y + u * 0.2);
    this.north.setFontSize(Math.round(u * 0.5)).setPosition(r.x + r.w - u * 0.5, r.y + u * 0.45);
    this.points = this.route.stops.map((s) => this.toScreen(s));
    this.linePts = (this.route.linePoints || this.route.stops).map((s) => this.toScreen(s));
  }

  toScreen(s) {
    const p = this.project(s.lat, s.lng);
    return { x: this.origin.x + p.x * this.px + this.px / 2, y: this.origin.y + p.y * this.px + this.px / 2 };
  }

  update(state, hidden) {
    // en vertical el recorrido ya se ve en la tira de paradas de arriba: el mapa sobra
    const visible = !hidden && !this.portrait;
    [this.frame, this.img, this.g, this.label, this.north].forEach((o) => o.setVisible(visible));
    if (!visible || !this.points) return;
    const g = this.g;
    const px = this.px;
    g.clear();
    const next = Math.min(state.nextStopIndex, this.points.length - 1);
    const destIndex = state.fareRequest ? state.fareRequest.passenger.destIndex : -1;
    this.points.forEach((p, i) => {
      if (i < next && i !== destIndex) {
        g.fillStyle(0x6a6580, 1);
        g.fillRect(p.x - px, p.y - px, px * 2, px * 2);
      }
    });
    const blinkSlow = Math.floor(this.scene.time.now / 400) % 2 === 0;
    const mark = (p, color) => {
      g.fillStyle(0x0d0b12, 1);
      g.fillRect(p.x - px * 3, p.y - px * 3, px * 6, px * 6);
      g.fillStyle(color, 1);
      g.fillRect(p.x - px * 2, p.y - px * 2, px * 4, px * 4);
    };
    if (blinkSlow) mark(this.points[next], 0xffd166);
    if (destIndex >= 0) mark(this.points[destIndex], ui.amber);
    // colectivo sobre la línea del recorrido según el avance
    const line = this.linePts;
    const progress = Phaser.Math.Clamp(state.linePos || 0, 0, line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(progress));
    const t = progress - i;
    const bx = Math.round(line[i].x + (line[i + 1].x - line[i].x) * t);
    const by = Math.round(line[i].y + (line[i + 1].y - line[i].y) * t);
    const blink = Math.floor(this.scene.time.now / 300) % 2 === 0;
    g.fillStyle(0x0d0b12, 1);
    g.fillRect(bx - px * 3, by - px * 3, px * 6, px * 6);
    g.fillStyle(blink ? 0xffffff : this.livery.body, 1);
    g.fillRect(bx - px * 2, by - px * 2, px * 4, px * 4);
  }
}
