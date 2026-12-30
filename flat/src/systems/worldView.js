import { tuning } from '../data/tuning.js';
// Cámara 2.5D: dobla todo lo que se mueve desde el espacio de calle al mapa justo antes de dibujar,
// gira la cámara con el rumbo del colectivo y levanta las terrazas según la distancia al centro.
const heightFactor = 0.07;
const windowBehind = 520;
const windowAhead = 900;

export class WorldView {
  constructor(scene, world, bus) {
    this.scene = scene;
    this.world = world;
    this.path = world.path;
    this.bus = bus;
    this.decor = world.decor;
    this.angle = null;
    this.dt = 1 / 60;
    this.lo = 0;
    this.hi = -1;
    this.swapped = [];
    this.center = { x: 0, y: 0 };
    this.lookAhead = 60;
    this.shake = 0;
    this.onPre = () => this.preRender();
    this.onPost = () => this.restore();
    scene.events.on('prerender', this.onPre);
    scene.events.on('render', this.onPost);
  }

  tick(dt, lookAhead, shake) {
    this.dt = dt;
    this.lookAhead = lookAhead;
    this.shake = shake;
  }

  preRender() {
    // lo dinámico (colectivo, autos, gente) vive en espacio de calle: se dobla y se vuelve después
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
    this.updateDecor();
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
    const here = this.path.toWorld(bus.x, bus.y);
    const target = this.path.pointAt(this.path.sAt(bus.y) + 40).h;
    if (this.angle === null) this.angle = target;
    let diff = target - this.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    // en las rectas la cámara queda clavada al rumbo exacto: con un giro mínimo el pixel art tiembla
    if (Math.abs(diff) < 0.003) this.angle = target;
    else this.angle += diff * Math.min(1, this.dt * 4.2);
    const settled = this.angle === target;
    const fx = Math.sin(this.angle);
    const fy = -Math.cos(this.angle);
    // de costado la cámara se queda cerca del centro de la calle: así se ve la mano contraria
    // de la ruta o la autopista de al lado, y el colectivo no arrastra la vista de un lado al otro
    const mid = this.path.toWorld(tuning.world.width / 2, bus.y);
    const tx = here.x + (mid.x - here.x) * 0.7 + fx * this.lookAhead;
    const ty = here.y + fy * this.lookAhead;
    if (!this.smooth) this.smooth = { x: tx, y: ty };
    const k = Math.min(1, this.dt * 12);
    this.smooth.x += (tx - this.smooth.x) * k;
    this.smooth.y += (ty - this.smooth.y) * k;
    const jx = (Math.random() - 0.5) * this.shake;
    this.center.x = this.smooth.x + jx;
    this.center.y = this.smooth.y;
    cam.roundPixels = settled;
    cam.setRotation(-this.angle);
    cam.centerOn(this.center.x, this.center.y);
  }

  // Solo se dibuja lo que está cerca; las terrazas se corren hacia afuera del centro (altura falsa).
  updateDecor() {
    const s = this.path.sAt(this.bus.y);
    const from = s - windowBehind;
    const to = s + windowAhead;
    const d = this.decor;
    let lo = lowerBound(d, from);
    let hi = lowerBound(d, to) - 1;
    for (let i = this.lo; i <= this.hi; i++) if (i < lo || i > hi) show(d[i], false);
    const cx = this.center.x;
    const cy = this.center.y;
    for (let i = lo; i <= hi; i++) {
      const item = d[i];
      if (i < this.lo || i > this.hi) show(item, true);
      if (!item.h) continue;
      const k = item.h * heightFactor;
      const ox = (item.bx - cx) * k;
      const oy = (item.by - cy) * k;
      item.obj.x = item.bx + ox;
      item.obj.y = item.by + oy;
      if (item.layers) {
        item.layers[1].x = item.bx + ox * 0.5;
        item.layers[1].y = item.by + oy * 0.5;
      }
    }
    this.lo = lo;
    this.hi = hi;
  }

  destroy() {
    this.scene.events.off('prerender', this.onPre);
    this.scene.events.off('render', this.onPost);
  }
}

function show(item, visible) {
  item.obj.setVisible(visible);
  if (item.layers) item.layers.forEach((l) => l.setVisible(visible));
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
