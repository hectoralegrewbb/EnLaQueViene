import { loadSave, writeSave } from '../core/saveData.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { ui, textStyle, titleStyle, TouchButton } from '../ui/widgets.js';
import { MenuBackdrop } from '../ui/menuBackdrop.js';

const faq = [
  ['¿Tengo que parar en todas?', 'No. Tenés horario: si nadie espera ni baja, seguí de largo sin culpa.'],
  ['¿Cómo freno justo?', 'Cerca de la parada aparece una silueta en la calle: es donde vas a quedar. En verde, parada perfecta.'],
  ['¿Cómo cobro?', 'El pasajero dice adónde va. Marcás la sección según los kilómetros y apoya la SUBE.'],
  ['¿Y si me quedo sin paciencia?', 'No perdés, pero te peleás con cualquiera. Un mate con el colectivo parado ayuda.'],
  ['¿Cómo manejo en el celular?', 'Volante a la izquierda: apoyá el dedo y corrélo. Pedales a la derecha.'],
  ['¿Y si me paso de la parada?', 'Con el colectivo parado, mantené el freno: pone marcha atrás.'],
  ['¿Para qué sirve AUTO?', 'Maneja solo y vos atendés a los pasajeros. La calma y la experiencia rinden menos.'],
  ['¿Y la radio?', 'Cambia entre cumbia, cuarteto y rock. El locutor tira noticias que cambian el humor de todos.'],
  ['¿Las paradas son de verdad?', 'Sí. Recorridos, lugares y precios de la SUBE son reales. Las distancias están achicadas.']
];

// Páginas simples del menú: opciones y preguntas frecuentes, con un solo botón para volver.
export class MenuPageScene extends Phaser.Scene {
  constructor() {
    super('menuPage');
  }

  init(data) {
    this.page = data.page || new URLSearchParams(location.search).get('page') || 'options';
  }

  create() {
    this.save = loadSave();
    this.backdrop = new MenuBackdrop(this);
    this.heading = this.add.text(0, 0, this.page === 'faq' ? 'PREGUNTAS' : 'OPCIONES', titleStyle(26)).setOrigin(0.5).setDepth(4);
    this.back = new TouchButton(this, { label: 'VOLVER', color: 0x34304a, depth: 5 });
    this.toggles = [];
    this.texts = [];
    if (this.page === 'faq') {
      this.texts = faq.map(([q, a]) => [
        this.add.text(0, 0, q, textStyle(13, ui.amberText)).setDepth(4),
        this.add.text(0, 0, a, textStyle(12, ui.white, false, { lineSpacing: 3 })).setDepth(4)
      ]);
    } else {
      this.toggles = [
        { key: 'sound', label: 'SONIDO', btn: new TouchButton(this, { label: '', color: 0x34304a, depth: 5 }) },
        { key: 'haptics', label: 'VIBRACIÓN', btn: new TouchButton(this, { label: '', color: 0x34304a, depth: 5 }) }
      ];
    }
    this.input.on('pointerdown', (p) => this.onPointer(p));
    this.input.keyboard.on('keydown-ESC', () => this.close());
    this.input.keyboard.on('keydown-BACKSPACE', () => this.close());
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    this.cameras.main.fadeIn(160, 20, 18, 31);
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const u = Math.max(11, Math.min(w, h) / 30);
    this.backdrop.layout();
    this.heading.setFontSize(Math.round(u * 2)).setPosition(w / 2, u * 3.5);
    const colW = Math.min(w - u * 3, u * 26);
    const x = w / 2 - colW / 2;
    let y = u * 6;
    this.texts.forEach(([q, a]) => {
      q.setFontSize(Math.round(u * 0.95)).setPosition(x, y).setWordWrapWidth(colW);
      y += q.height + u * 0.3;
      a.setFontSize(Math.round(u * 0.8)).setPosition(x, y).setWordWrapWidth(colW);
      y += a.height + u * 1;
    });
    this.toggles.forEach((t, i) => {
      t.btn.setRect({ x, y: u * 7 + i * u * 3.8, w: colW, h: u * 3 }, Math.round(u * 1.1));
    });
    this.refresh();
    const bw = Math.min(colW, u * 12);
    this.back.setRect({ x: w / 2 - bw / 2, y: h - u * 4.2, w: bw, h: u * 2.8 }, Math.round(u * 1.1));
  }

  refresh() {
    this.toggles.forEach((t) => t.btn.setLabel(`${t.label}: ${this.save[t.key] ? 'SÍ' : 'NO'}`, ''));
  }

  onPointer(p) {
    sfx.unlock();
    if (this.back.contains(p.x, p.y)) {
      this.close();
      return;
    }
    const t = this.toggles.find((tt) => tt.btn.contains(p.x, p.y));
    if (!t) return;
    this.save[t.key] = !this.save[t.key];
    writeSave(this.save);
    sfx.setMuted(!this.save.sound);
    haptics.enabled = this.save.haptics;
    haptics.pulse(20);
    sfx.coin();
    this.refresh();
  }

  close() {
    sfx.door();
    this.cameras.main.fadeOut(150, 20, 18, 31);
    this.time.delayedCall(160, () => this.scene.start('title'));
  }

  update(time, delta) {
    this.backdrop.update(delta);
  }
}
