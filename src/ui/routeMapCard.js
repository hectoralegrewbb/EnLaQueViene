import { ui, textStyle, drawPanel } from './widgets.js';
import { makeRouteMapTexture } from '../art/routeMapArt.js';

// Tarjeta con el mapa en pixel art de una línea (selector de líneas): el recorrido de ida
// y los nombres de las cabeceras.
export class RouteMapCard {
  constructor(scene, depth = 9) {
    this.scene = scene;
    this.frame = scene.add.graphics().setDepth(depth);
    this.img = scene.add.image(0, 0, '__WHITE').setOrigin(0).setDepth(depth);
    this.from = scene.add.text(0, 0, '', textStyle(10, ui.white)).setDepth(depth + 1);
    this.to = scene.add.text(0, 0, '', textStyle(10, ui.white)).setDepth(depth + 1);
    this.setVisible(false);
  }

  setVisible(v) {
    [this.frame, this.img, this.from, this.to].forEach((o) => o.setVisible(v));
    return this;
  }

  // rect: lugar disponible en pantalla. px: tamaño de cada píxel del mapa.
  show(route, livery, rect, px, fontSize) {
    const tw = Math.floor((rect.w - 6) / px);
    const th = Math.floor((rect.h - 6) / px);
    if (tw < 40 || th < 30) return this.setVisible(false);
    const key = `routeCard_${route.lineId}_${tw}x${th}`;
    const project = makeRouteMapTexture(this.scene, key, route, tw, th, livery);
    const ox = Math.round(rect.x + (rect.w - tw * px) / 2);
    const oy = Math.round(rect.y + (rect.h - th * px) / 2);
    this.frame.clear();
    drawPanel(this.frame, { x: ox - 3, y: oy - 3, w: tw * px + 6, h: th * px + 6 }, 0x0d0b12, ui.border, 3);
    this.img.setTexture(key).setScale(px).setPosition(ox, oy);
    const place = (text, stop) => {
      const p = project(stop.lat, stop.lng);
      const x = ox + p.x * px;
      const y = oy + p.y * px;
      const right = x < ox + (tw * px) / 2;
      text.setText(stop.name).setFontSize(fontSize).setOrigin(right ? 0 : 1, 0.5)
        .setBackgroundColor('#0d0b12').setPadding(3, 1, 3, 1)
        .setPosition(Phaser.Math.Clamp(x + (right ? px * 5 : -px * 5), ox, ox + tw * px), Phaser.Math.Clamp(y, oy + fontSize, oy + th * px - fontSize));
    };
    place(this.from, route.stops[0]);
    place(this.to, route.stops[route.stops.length - 1]);
    return this.setVisible(true);
  }
}
