// Colectivo en pseudo 3D: apila las capas giradas en una textura chica (a 1x, píxel a píxel)
// y la muestra agrandada, así el giro mantiene el pixel art nítido.
const size = 112;

export class BusStack {
  constructor(scene, layerKeys, depth = 5) {
    this.scene = scene;
    this.angle = 0;
    // inclinación de la cámara: aplasta el piso y separa las capas hacia arriba
    this.squash = 0.5;
    this.lift = 1;
    this.holder = new Phaser.GameObjects.Container(scene, 0, 0);
    this.layers = layerKeys.map((key, i) => {
      const img = new Phaser.GameObjects.Image(scene, 0, -i * this.lift / this.squash, key);
      this.holder.add(img);
      return img;
    });
    this.holder.setScale(1, this.squash);
    this.rt = scene.add.renderTexture(0, 0, size, size).setDepth(depth);
    this.shadow = scene.add.ellipse(0, 0, 84, 34, 0x000000, 0.35).setDepth(depth - 0.5);
  }

  setTextures(layerKeys) {
    this.layers.forEach((img, i) => img.setTexture(layerKeys[Math.min(i, layerKeys.length - 1)]));
  }

  place(x, y, zoom, alpha = 1) {
    this.rt.setPosition(x, y).setScale(zoom).setAlpha(alpha);
    this.shadow.setPosition(x, y + size * 0.12 * zoom).setScale(zoom).setAlpha(alpha);
    return this;
  }

  setVisible(v) {
    this.rt.setVisible(v);
    this.shadow.setVisible(v);
    return this;
  }

  draw() {
    this.layers.forEach((img) => img.setRotation(this.angle));
    this.rt.clear();
    this.rt.draw(this.holder, size / 2, size * 0.62);
  }

  destroy() {
    this.rt.destroy();
    this.shadow.destroy();
    this.holder.destroy();
  }
}
