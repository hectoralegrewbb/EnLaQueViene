import { loadLine, loadTramo, buildRoute } from '../data/cityData.js';
import { CityWorld } from './cityWorld.js';
import { WorldView } from './worldView.js';
import { zoneBase } from './cityPalette.js';

// Qué ciudad se ve detrás del menú: el último tramo manejado o el centro porteño.
export function backdropPlan(save) {
  const last = save.last;
  return last ? { line: last.line, leg: last.leg, tramo: last.tramo } : { line: '60', leg: 'ida', tramo: 1 };
}

export const prefetchBackdrop = (plan) => Promise.all([loadLine(plan.line), loadTramo(plan.line, plan.leg, plan.tramo)]);

// Fondo vivo de los menús: un colectivo recorre solo el mapa real. De noche en el reloj, de noche en la calle.
export class CityBackdrop {
  constructor(scene, plan) {
    this.scene = scene;
    this.plan = plan;
    this.speed = 0;
    this.alive = true;
    scene.events.once('shutdown', () => this.destroy());
    prefetchBackdrop(plan).then(([doc, data]) => { if (this.alive) this.build(doc, data); }).catch(() => { /* sin red queda el fondo liso */ });
  }

  build(doc, data) {
    const { scene, plan } = this;
    const route = buildRoute(doc, plan.leg, plan.tramo, data);
    this.world = new CityWorld(scene, route, data);
    this.bus = { x: 145, y: -Math.min(data.len * 0.12, 1600) };
    this.shadow = scene.add.image(0, 0, 'busShadow').setDepth(4).setAlpha(0.34);
    this.sprite = scene.add.image(0, 0, `bus_${plan.line}`).setDepth(5);
    this.view = new WorldView(scene, this.world, this.bus);
    const hour = new Date().getHours();
    const night = hour >= 20 || hour < 6;
    Object.assign(this.world.city.look, night ? { night: 1, glow: 1, shadow: 0, wet: 0, veil: [0.04, 0.06, 0.19, 0.5] } : { night: 0, glow: 0, shadow: 0.24, wet: 0, veil: [0, 0, 0, 0], sun: [0.35, 0.4] });
    if (night) {
      this.dark = scene.add.rectangle(0, 0, 4000, 4000, 0x0a1030, 0.5).setDepth(7.5);
      this.dark.__fixed = true;
    }
    this.layout();
    scene.cameras.main.fadeIn(700, 38, 42, 59);
  }

  layout() {
    if (!this.view) return;
    const { width: w, height: h } = this.scene.scale;
    this.view.baseZoom = h >= w ? w / 330 : h / 460;
  }

  update(dt) {
    if (!this.view) return;
    const s = -this.bus.y;
    const cap = Math.min(120, this.world.path.speedCapAt(s) * 0.8);
    this.speed += (cap - this.speed) * Math.min(1, dt * 1.5);
    this.bus.y -= this.speed * dt;
    if (s > this.world.length - 500) this.bus.y = -300;
    this.sprite.setPosition(this.bus.x, this.bus.y);
    this.shadow.setPosition(this.bus.x + 3, this.bus.y + 5);
    this.view.tick(dt, { ahead: 60, shake: 0, zoom: 1 });
    if (this.dark) this.dark.setPosition(this.view.center.x, this.view.center.y);
    this.scene.cameras.main.setBackgroundColor(zoneBase[this.world.segmentAt(this.bus.y).zone] ?? zoneBase[0]);
  }

  destroy() {
    this.alive = false;
    if (this.view) this.view.destroy();
    if (this.world) this.world.destroy();
    this.view = null;
  }
}
