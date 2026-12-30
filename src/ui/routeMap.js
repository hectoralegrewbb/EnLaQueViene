import { ui, textStyle, drawPanel } from './widgets.js';

// Mapa chico del recorrido real: las paradas en su posición geográfica, la línea y el colectivo.
export class RouteMap {
  constructor(scene, route) {
    this.scene = scene;
    this.route = route;
    this.g = scene.add.graphics().setDepth(32);
    this.label = scene.add.text(0, 0, 'MAPA', textStyle(9, ui.muted)).setDepth(33);
    this.north = scene.add.text(0, 0, 'N', textStyle(9, ui.muted)).setOrigin(0.5).setDepth(33);
    const lats = route.stops.map((s) => s.lat);
    const lngs = route.stops.map((s) => s.lng);
    this.bounds = { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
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
    this.u = u;
    this.label.setFontSize(Math.round(u * 0.5)).setPosition(this.rect.x + u * 0.35, this.rect.y + u * 0.2);
    this.north.setFontSize(Math.round(u * 0.5)).setPosition(this.rect.x + this.rect.w - u * 0.5, this.rect.y + u * 0.45);
    this.points = this.project(this.route.stops);
    this.linePts = this.project(this.route.linePoints || this.route.stops);
  }

  // Proyección simple: longitud a x, latitud a y, corrigiendo por el coseno de la latitud.
  project(list) {
    const r = this.rect;
    const pad = this.u * 0.9;
    const b = this.bounds;
    const k = Math.cos((b.minLat * Math.PI) / 180);
    const spanX = (b.maxLng - b.minLng) * k || 0.001;
    const spanY = b.maxLat - b.minLat || 0.001;
    const scale = Math.min((r.w - pad * 2) / spanX, (r.h - pad * 2) / spanY);
    const offX = r.x + (r.w - spanX * scale) / 2;
    const offY = r.y + (r.h - spanY * scale) / 2;
    return list.map((s) => ({
      x: offX + (s.lng - b.minLng) * k * scale,
      y: offY + (b.maxLat - s.lat) * scale
    }));
  }

  update(state, hidden) {
    // en vertical el recorrido ya se ve en la tira de paradas de arriba: el mapa sobra
    const visible = !hidden && !this.portrait;
    this.g.setVisible(visible);
    this.label.setVisible(visible);
    this.north.setVisible(visible);
    if (!visible || !this.points) return;
    const g = this.g;
    const pts = this.points;
    g.clear();
    drawPanel(g, this.rect, 0x0d0b12, ui.border, 3);
    g.lineStyle(3, 0x2f6fd6, 1);
    g.beginPath();
    this.linePts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.strokePath();
    const next = Math.min(state.nextStopIndex, pts.length - 1);
    pts.forEach((p, i) => {
      const terminal = i === 0 || i === pts.length - 1;
      const dest = state.fareRequest && state.fareRequest.passenger.destIndex === i;
      g.fillStyle(0x0d0b12, 1);
      g.fillCircle(p.x, p.y, terminal ? 4 : 3);
      g.fillStyle(dest ? ui.amber : i === next ? 0xffd166 : i < next ? 0x6a6580 : 0xf4f1e8, 1);
      g.fillCircle(p.x, p.y, terminal ? 3 : 2);
    });
    // colectivo sobre la línea del recorrido (paradas y esquinas) según el avance
    const line = this.linePts;
    const progress = Phaser.Math.Clamp(state.linePos || 0, 0, line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(progress));
    const t = progress - i;
    const bx = line[i].x + (line[i + 1].x - line[i].x) * t;
    const by = line[i].y + (line[i + 1].y - line[i].y) * t;
    const blink = Math.floor(this.scene.time.now / 300) % 2 === 0;
    g.fillStyle(0x0d0b12, 1);
    g.fillRect(bx - 4, by - 4, 8, 8);
    g.fillStyle(blink ? 0xffffff : 0x2f6fd6, 1);
    g.fillRect(bx - 3, by - 3, 6, 6);
  }
}
