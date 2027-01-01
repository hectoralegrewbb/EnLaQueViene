import { tuning } from '../data/tuning.js';

// Cámara: justo antes de dibujar lleva todo lo que se mueve del espacio de calle al mapa,
// gira con el rumbo del colectivo, mira más lejos cuando va rápido y se acerca en las paradas.
export class WorldView {
  constructor(scene, world, bus) {
    this.scene = scene;
    this.world = world;
    this.path = world.path;
    this.bus = bus;
    this.angle = null;
    this.dt = 1 / 60;
    this.swapped = [];
    this.center = { x: 0, y: 0 };
    this.lookAhead = 60;
    this.shake = 0;
    this.shift = 0;
    this.baseZoom = 1;
    this.zoomK = 1;
    this.onPre = () => this.preRender();
    this.onPost = () => this.restore();
    scene.events.on('prerender', this.onPre);
    scene.events.on('render', this.onPost);
  }

  // look: { ahead, shake, zoom, side } en unidades del mundo. side corre la vista a la derecha.
  tick(dt, look) {
    this.dt = dt;
    this.lookAhead = look.ahead;
    this.shake = look.shake;
    this.shift += ((look.side || 0) - this.shift) * Math.min(1, dt * 3.2);
    this.zoomK += (look.zoom - this.zoomK) * Math.min(1, dt * 1.8);
  }

  preRender() {
    const list = this.scene.children.list;
    const swapped = this.swapped;
    swapped.length = 0;
    for (let i = 0; i < list.length; i++) {
      const obj = list[i];
      if (obj.__fixed || !obj.visible) continue;
      const p = this.path.toWorld(obj.x, obj.y);
      swapped.push(obj, obj.x, obj.y, obj.rotation);
      obj.x = p.x;
      obj.y = p.y;
      obj.rotation += p.h;
    }
    this.updateCamera();
    this.world.update(this.dt, this.center, -this.bus.y, this.path.toWorld(this.bus.x, this.bus.y));
  }

  restore() {
    const s = this.swapped;
    for (let i = 0; i < s.length; i += 4) {
      s[i].x = s[i + 1];
      s[i].y = s[i + 2];
      s[i].rotation = s[i + 3];
    }
    s.length = 0;
  }

  updateCamera() {
    const cam = this.scene.cameras.main;
    const bus = this.bus;
    const s = -bus.y;
    // el rumbo se anticipa un poco: en las esquinas la vista empieza a girar antes
    const target = this.path.pointAt(s + 70).h;
    if (this.angle === null) this.angle = target;
    const diff = target - this.angle;
    if (Math.abs(diff) < 0.0008) this.angle = target;
    else this.angle += diff * Math.min(1, this.dt * 3.6);
    const fx = Math.sin(this.angle);
    const fy = -Math.cos(this.angle);
    const w = tuning.world;
    const extra = w.roadLeft - this.path.leftEdgeAt(s);
    const side = w.width / 2 + (bus.x - w.width / 2) * 0.3 - Math.min(60, extra) * 0.22;
    const here = this.path.toWorld(side, bus.y);
    const tx = here.x + fx * this.lookAhead - fy * this.shift;
    const ty = here.y + fy * this.lookAhead + fx * this.shift;
    if (!this.smooth) this.smooth = { x: tx, y: ty };
    const k = Math.min(1, this.dt * 14);
    this.smooth.x += (tx - this.smooth.x) * k;
    this.smooth.y += (ty - this.smooth.y) * k;
    this.center.x = this.smooth.x + (Math.random() - 0.5) * this.shake;
    this.center.y = this.smooth.y + (Math.random() - 0.5) * this.shake;
    cam.setZoom(this.baseZoom * this.zoomK);
    cam.setRotation(-this.angle);
    cam.centerOn(this.center.x, this.center.y);
  }

  destroy() {
    this.scene.events.off('prerender', this.onPre);
    this.scene.events.off('render', this.onPost);
  }
}
