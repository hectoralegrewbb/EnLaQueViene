// Colectivo de costado para el garaje, en flat: carrocería, ruedas que giran despacio,
// un rebote de suspensión y una sombra en el piso. Mantiene la interfaz del viejo carrusel 3D.
const bodyW = 84;
const bodyH = 32;

export class BusStack {
  constructor(scene, line, depth = 5) {
    this.scene = scene;
    this.angle = 0;
    this.holder = scene.add.container(0, 0).setDepth(depth);
    this.shadow = new Phaser.GameObjects.Ellipse(scene, 0, 1, bodyW * 0.95, 7, 0x10121c, 0.3);
    this.body = new Phaser.GameObjects.Image(scene, 0, 0, `busSide_${line.id}`).setOrigin(0.5, 1);
    this.wheels = [-bodyW / 2 + 18, bodyW / 2 - 26].map((x) => new Phaser.GameObjects.Image(scene, x, -7, 'sideWheel0'));
    this.holder.add([this.shadow, this.body, ...this.wheels]);
    // el garaje usa rt para ordenar la profundidad
    this.rt = this.holder;
    this.t = Math.random() * 10;
  }

  setTextures(line) {
    this.body.setTexture(`busSide_${line.id}`);
  }

  place(x, y, zoom, alpha = 1) {
    this.holder.setPosition(x, y + (bodyH / 2) * zoom).setScale(zoom * 0.62).setAlpha(alpha);
    return this;
  }

  setVisible(v) {
    this.holder.setVisible(v);
    return this;
  }

  draw() {
    this.t += 1 / 60;
    // motor en marcha: la carrocería vibra apenas sobre las ruedas
    this.body.y = -Math.abs(Math.sin(this.t * 9)) * 0.6;
    this.wheels.forEach((wh) => { wh.rotation = this.angle * 3; });
  }

  destroy() {
    this.holder.destroy();
  }
}
