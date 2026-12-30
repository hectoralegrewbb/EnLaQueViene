import { RainLayer } from '../ui/rainLayer.js';
import { gameBus } from '../core/gameBus.js';
import { isTouchDevice } from '../core/inputState.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { computeLayout } from '../ui/layout.js';
import { Hud } from '../ui/hud.js';
import { InteriorPanel } from '../ui/interiorPanel.js';
import { FarePanel } from '../ui/farePanel.js';
import { TouchControls } from '../ui/touchControls.js';
import { NextStopCard } from '../ui/nextStopCard.js';
import { placeTags } from '../data/lines.js';
import { formatMoney } from '../systems/fareSystem.js';
import { RouteMap } from '../ui/routeMap.js';
import { ui, textStyle, drawPanel } from '../ui/widgets.js';

// Interfaz encima del manejo: tablero, interior, cobro, controles y avisos.
export class UiScene extends Phaser.Scene {
  constructor() {
    super('ui');
  }

  create() {
    this.state = this.registry.get('run');
    this.touch = isTouchDevice();
    this.input.addPointer(4);
    this.hud = new Hud(this);
    this.rain = new RainLayer(this, 4);
    this.interior = new InteriorPanel(this);
    this.fare = new FarePanel(this);
    this.controls = new TouchControls(this, this.touch);
    this.nextCard = new NextStopCard(this);
    this.routeMap = new RouteMap(this, this.state.route);
    this.toasts = [];
    this.banner = this.add.container(0, 0).setDepth(80).setVisible(false);
    this.bannerG = this.add.graphics();
    this.bannerText = this.add.text(0, 0, '', textStyle(20, ui.white, true, { align: 'center' })).setOrigin(0.5);
    this.bannerSub = this.add.text(0, 0, '', textStyle(12, ui.muted, false, { align: 'center' })).setOrigin(0.5);
    this.banner.add([this.bannerG, this.bannerText, this.bannerSub]);
    this.heartTimer = 0;
    this.applyLayout();
    this.scale.on('resize', this.applyLayout, this);
    this.bindEvents();
    this.events.once('shutdown', () => this.cleanup());
  }

  applyLayout() {
    this.layout = computeLayout(this.scale.width, this.scale.height, this.touch);
    this.hud.layout(this.layout, this.state);
    this.rain.layout(this.layout.road);
    this.interior.layout(this.layout);
    this.fare.layout(this.layout);
    this.controls.layout(this.layout);
    this.nextCard.layout(this.layout);
    this.routeMap.layout(this.layout);
    this.drawControlsBackground();
  }

  drawControlsBackground() {
    if (!this.controlsBg) this.controlsBg = this.add.graphics().setDepth(5);
    const g = this.controlsBg;
    const c = this.layout.controls;
    g.clear();
    g.fillStyle(0x262a3b, 1);
    g.fillRect(c.x, c.y, c.w, c.h);
    g.fillStyle(0x10121c, 0.25);
    g.fillRect(c.x, c.y, c.w, 4);
    if (!this.layout.portrait) {
      g.fillStyle(0x10121c, 0.3);
      g.fillRect(this.layout.road.w - 2, this.layout.top.h, 4, this.layout.height);
    }
  }

  bindEvents() {
    this.handlers = {
      fareRequest: (req) => this.fare.show(req),
      fareResolved: (data) => this.fare.resolve(data),
      fareKey: (i) => this.fare.key(i),
      passengerSays: ({ passenger, text, trouble }) => this.interior.say(passenger, text, trouble),
      stress: ({ delta, reason }) => this.floatStress(delta, reason),
      money: ({ amount }) => this.toast(`+${formatMoney(amount)}`, 'good', true),
      toast: ({ text, tone }) => this.toast(text, tone),
      missionsShow: () => (this.state.missions || []).forEach((m, i) => this.time.delayedCall(i * 1500, () => this.toast(`Misión: ${m.text}`, 'info'))),
      bell: () => { sfx.bell(); haptics.pulse(12); },
      stopArrived: ({ stop, isTerminal }) => this.arrived(stop, isTerminal),
      stopSkipped: () => this.flash(0xe0503a),
      stopLeft: ({ index }) => this.announceNext(index + 1),
      inspectionStart: () => this.showBanner('INSPECCIÓN', 'Revisando boletos...', 0x2f4f7f, 2.6),
      inspectionResult: (r) => r.clean
        ? this.showBanner('INSPECCIÓN LIMPIA', `Todos pagaron. Premio ${formatMoney(r.bonus)}`, 0x2f7f4f, 2.4)
        : this.showBanner(`MULTA: ${r.count} SIN PAGAR`, `-${formatMoney(r.fine)}. Se bajan en la próxima.`, 0x8f3d3d, 2.8),
      mate: () => this.toast('Un mate y a seguir', 'good'),
      perfectStop: ({ streak }) => this.showBanner(streak > 1 ? `¡PARADA PERFECTA x${streak}!` : '¡PARADA PERFECTA!', streak > 2 ? 'Los pasajeros te aplauden' : 'Justo en el cartel', 0x2f7f4f, 1.6),
      radio: ({ station }) => this.toast(station ? `${station.name} · ${station.genre}` : 'Radio apagada', 'info', true),
      radioNews: (n) => this.showTicker(n),
      noPatience: () => this.showBanner('SIN PACIENCIA', 'Ahora saltás por cualquier cosa.', 0x8f3d3d, 3)
    };
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  update(time, delta) {
    const dt = delta / 1000;
    this.hud.update(this.state, dt);
    this.rain.update(dt, this.state.weather ? this.state.weather.rain : 0);
    this.interior.update(this.state);
    this.controls.update(this.state, dt);
    this.nextCard.update(this.state, !!this.state.fareRequest);
    this.routeMap.update(this.state, !!this.state.fareRequest && !this.layout.portrait);
    this.updateToasts(dt);
    if (this.state.stress > 85 && !this.state.finished) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = 1.1;
        sfx.heartbeat();
        haptics.pulse(30);
      }
    }
  }

  // Al llegar: nombre de la parada y, en vertical, el dato del lugar (en apaisado lo muestra la tarjeta).
  arrived(stop, isTerminal) {
    // el nombre ya está en el cartel de arriba: solo se avisa la terminal y el dato del lugar
    if (isTerminal) this.toast(`Terminal: ${stop.name}`, 'info');
    const note = stop.places.map((p) => p.note).find(Boolean);
    if (note && this.layout.portrait) this.time.delayedCall(900, () => this.toast(note, 'info'));
  }

  // En vertical no hay tarjeta de próxima parada: el dato del lugar sale como aviso.
  announceNext(index) {
    if (!this.layout.portrait) return;
    const stop = this.state.route.stops[index];
    if (!stop) return;
    const hint = stop.tags.map((t) => placeTags[t]?.hint).find(Boolean);
    if (hint) this.time.delayedCall(700, () => this.toast(`Próxima: ${stop.name}. ${hint}`, 'info'));
  }

  toast(text, tone = 'info', small = false) {
    const u = this.layout.unit;
    const road = this.layout.road;
    const colors = { good: ui.goodText, bad: ui.badText, warn: ui.warnText, info: ui.white };
    const t = this.add.text(road.x + road.w / 2, road.y + road.h * 0.3, text, textStyle(small ? u * 0.85 : u * 0.9, small ? colors[tone] || ui.white : tone === 'warn' ? '#3a2a10' : ui.white, true, {
      padding: { x: u * 0.8, y: u * 0.35 }, align: 'center', wordWrap: { width: road.w * 0.82 }
    })).setOrigin(0.5).setDepth(45).setAlpha(0);
    if (small) {
      t.setPosition(road.x + road.w * 0.7, road.y + road.h * 0.62);
      t.setShadow(0, 2, '#1d2030', 0, false, true);
    } else {
      // píldora de color pleno detrás del texto, según el tono del aviso
      const fills = { good: 0x3aa36a, bad: 0xe0604a, warn: 0xffc04d, info: 0x3a4060 };
      t.bg = this.add.graphics().setDepth(44.9);
      t.fillColor = fills[tone] || fills.info;
    }
    t.life = small ? 1.1 : 2.1;
    t.total = t.life;
    this.toasts.push(t);
    t.small = small;
    return t;
  }

  // Cambios chicos de estrés: solo el número al lado de la barra. Los grandes, con su motivo.
  floatStress(delta, reason) {
    const sign = delta > 0 ? '+' : '';
    if (Math.abs(delta) >= 6) {
      this.toast(`${reason}  ${sign}${Math.round(delta)}`, delta > 0 ? 'bad' : 'good');
      return;
    }
    const r = this.hud.stressRect;
    const t = this.toast(`${sign}${Math.round(delta)}`, delta > 0 ? 'bad' : 'good', true);
    t.setPosition(r.x + r.w + this.layout.unit * 1.2, r.y + r.h / 2);
  }

  updateToasts(dt) {
    // Los avisos grandes se apilan hacia abajo desde arriba de la calle, el más nuevo abajo.
    const road = this.layout.road;
    let y = road.y + road.h * 0.2;
    this.toasts.filter((t) => !t.small).forEach((t) => {
      t.y = Phaser.Math.Linear(t.y, y + t.height / 2, Math.min(1, dt * 12));
      y += t.height + 4;
    });
    this.toasts = this.toasts.filter((t) => {
      t.life -= dt;
      const age = t.total - t.life;
      const a = Math.min(1, age * 6, t.life * 3);
      t.setAlpha(a);
      if (t.small) t.y -= dt * 30;
      if (t.bg) {
        // aparece con un pequeño rebote
        const pop = 1 + Math.max(0, 0.12 - age * 0.6) * Math.sin(age * 30);
        t.setScale(pop);
        const w = t.width * pop;
        const h = t.height * pop;
        t.bg.clear();
        t.bg.fillStyle(0x10121c, 0.25 * a);
        t.bg.fillRoundedRect(t.x - w / 2, t.y - h / 2 + 3, w, h, Math.min(h / 2, 18));
        t.bg.fillStyle(t.fillColor, 0.96 * a);
        t.bg.fillRoundedRect(t.x - w / 2, t.y - h / 2, w, h, Math.min(h / 2, 18));
      }
      if (t.life <= 0) { if (t.bg) t.bg.destroy(); t.destroy(); return false; }
      return true;
    });
    while (this.toasts.filter((t) => !t.small).length > 2) {
      const oldest = this.toasts.find((t) => !t.small);
      if (oldest.bg) oldest.bg.destroy();
      oldest.destroy();
      this.toasts.splice(this.toasts.indexOf(oldest), 1);
    }
  }

  showBanner(title, sub, color, seconds) {
    const u = this.layout.unit;
    const road = this.layout.road;
    const w = Math.min(road.w * 0.9, u * 20);
    const h = u * 3.8;
    const x = road.x + road.w / 2;
    const y = road.y + road.h * 0.45;
    this.bannerG.clear();
    const flat = { 0x2f7f4f: ui.good, 0x8f3d3d: ui.bad, 0x2f4f7f: ui.blue }[color] || color;
    drawPanel(this.bannerG, { x: x - w / 2, y: y - h / 2, w, h }, flat, ui.ink, 7);
    this.bannerText.setText(title).setFontSize(Math.round(u * 1.3)).setPosition(x, y - u * 0.55);
    this.bannerSub.setText(sub).setFontSize(Math.round(u * 0.72)).setPosition(x, y + u * 0.85).setColor(ui.white);
    this.banner.setVisible(true).setAlpha(1).setScale(1);
    this.tweens.killTweensOf(this.banner);
    this.banner.setPosition(0, u * 0.8);
    this.tweens.add({ targets: this.banner, alpha: { from: 0, to: 1 }, y: 0, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: this.banner, alpha: 0, delay: seconds * 1000, duration: 300, onComplete: () => this.banner.setVisible(false) });
  }

  // Cartel de la radio: el locutor dice algo, aparece arriba de la calle unos segundos.
  showTicker({ station, text, tone }) {
    const u = this.layout.unit;
    const road = this.layout.road;
    if (!this.ticker) {
      this.tickerG = this.add.graphics().setDepth(46);
      this.tickerName = this.add.text(0, 0, '', textStyle(10, ui.amberText)).setDepth(47);
      this.tickerText = this.add.text(0, 0, '', textStyle(12, ui.white, false, { lineSpacing: 2 })).setDepth(47);
      this.ticker = [this.tickerG, this.tickerName, this.tickerText];
    }
    const w = Math.min(road.w - u, u * 24);
    const x = road.x + (road.w - w) / 2;
    const y = road.y + u * 2.2;
    const colors = { good: ui.goodText, bad: ui.badText, info: ui.white };
    this.tickerName.setText(`RADIO · ${station.name}`).setFontSize(Math.round(u * 0.6)).setPosition(x + u * 0.5, y + u * 0.35);
    this.tickerText.setText(text).setFontSize(Math.round(u * 0.78)).setColor(colors[tone] || ui.white).setWordWrapWidth(w - u)
      .setPosition(x + u * 0.5, y + u * 1.1);
    const h = this.tickerText.height + u * 1.6;
    this.tickerG.clear();
    drawPanel(this.tickerG, { x, y, w, h }, 0x3a3456, ui.ink, 4);
    this.tweens.killTweensOf(this.ticker);
    this.ticker.forEach((o) => o.setVisible(true).setAlpha(1));
    this.tweens.add({ targets: this.ticker, alpha: 0, delay: 6500, duration: 400, onComplete: () => this.ticker.forEach((o) => o.setVisible(false)) });
    haptics.pulse(6);
  }

  flash(color) {
    const road = this.layout.road;
    const r = this.add.rectangle(road.x + road.w / 2, road.y + road.h / 2, road.w, road.h, color, 0.25).setDepth(44);
    this.tweens.add({ targets: r, alpha: 0, duration: 400, onComplete: () => r.destroy() });
  }

  cleanup() {
    Object.entries(this.handlers || {}).forEach(([e, fn]) => gameBus.off(e, fn));
    this.scale.off('resize', this.applyLayout, this);
  }
}
