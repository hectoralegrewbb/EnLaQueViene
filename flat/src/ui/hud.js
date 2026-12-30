import { ui, textStyle, drawPanel } from './widgets.js';
import { lineCatalog } from '../data/lines.js';
import { tuning } from '../data/tuning.js';
import { formatMoney } from '../systems/fareSystem.js';

// Barra de arriba: línea, cartel de próxima parada, plata, reloj, recorrido y estrés.
export class Hud {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(20);
    this.stripG = scene.add.graphics().setDepth(21);
    this.stressG = scene.add.graphics().setDepth(30);
    this.vignette = scene.add.graphics().setDepth(29);
    this.badge = scene.add.text(0, 0, '60', textStyle(20, ui.white, true)).setOrigin(0.5).setDepth(22);
    this.legText = scene.add.text(0, 0, 'IDA', textStyle(10, ui.muted, true)).setOrigin(0.5).setDepth(22);
    this.signTitle = scene.add.text(0, 0, 'PRÓXIMA', textStyle(10, ui.amberText, false)).setDepth(22);
    this.signText = scene.add.text(0, 0, '', textStyle(16, ui.amberText, true)).setDepth(22);
    this.streetText = scene.add.text(0, 0, '', textStyle(11, ui.muted)).setDepth(22);
    this.moneyText = scene.add.text(0, 0, '', textStyle(15, ui.goodText, true)).setOrigin(1, 0).setDepth(22);
    this.clockText = scene.add.text(0, 0, '', textStyle(11, ui.muted)).setOrigin(1, 0).setDepth(22);
    this.stressLabel = scene.add.text(0, 0, 'ESTRÉS', textStyle(10, ui.white, true)).setDepth(31);
    this.stressFace = scene.add.text(0, 0, '', textStyle(12, ui.white, true)).setOrigin(0.5).setDepth(31);
    // clima: ícono en una pastilla y el nombre al lado
    this.weatherG = scene.add.graphics().setDepth(30);
    this.weatherIcon = scene.add.image(0, 0, 'wx_sun').setDepth(31).setVisible(false);
    this.weatherText = scene.add.text(0, 0, '', textStyle(11, ui.white, true)).setOrigin(0, 0.5).setDepth(31);
    this.missionText = scene.add.text(0, 0, '', textStyle(11, ui.white, true)).setOrigin(0, 0.5).setDepth(31);
    this.missionClock = 0;
    this.hintText = scene.add.text(0, 0, '', textStyle(13, ui.white, true, { backgroundColor: '#1d2030', padding: { x: 8, y: 4 } })).setOrigin(1, 0).setDepth(31);
    this.stopLabels = [];
    this.highlightIndex = -1;
    this.displayStress = 0;
  }

  layout(layout, state) {
    this.l = layout;
    const u = layout.unit;
    const top = layout.top;
    const line = lineCatalog.find((x) => x.id === state.route.lineId);
    this.livery = state.route.livery || line.livery;
    const row1H = Math.round(u * 2.6);
    this.row1H = row1H;
    // número de la línea sobre su color: letra oscura si la carrocería es clara (Metropol)
    const body = this.livery.body;
    const light = ((body >> 16) & 255) * 0.3 + ((body >> 8) & 255) * 0.59 + (body & 255) * 0.11 > 160;
    this.badge.setText(line.id).setColor(light ? '#262a3b' : ui.white)
      .setFontSize(Math.round(u * (line.id.length > 2 ? 0.75 : 1.1))).setPosition(u * 1.6, top.y + row1H * 0.42);
    this.legText.setColor(light ? '#262a3b' : ui.white).setFontSize(Math.round(u * 0.7)).setText(state.leg === 'vuelta' ? 'VUELTA' : 'IDA').setPosition(u * 1.6, top.y + row1H * 0.84);
    const signX = u * 3.3;
    const signW = top.w - signX - u * 6.2;
    this.sign = { x: signX, y: top.y + u * 0.3, w: signW, h: row1H - u * 0.4 };
    this.signTitle.setFontSize(Math.round(u * 0.62)).setPosition(signX + u * 0.4, this.sign.y + u * 0.2);
    this.signText.setFontSize(Math.round(u * 1.05)).setPosition(signX + u * 0.4, this.sign.y + u * 0.75);
    this.streetText.setFontSize(Math.round(u * 0.62));
    this.moneyText.setFontSize(Math.round(u * 1.0)).setPosition(top.w - u * 0.5, top.y + u * 0.3);
    this.clockText.setFontSize(Math.round(u * 0.65)).setPosition(top.w - u * 0.5, top.y + u * 1.45);
    this.strip = { x: u * 0.8, y: top.y + row1H, w: top.w - u * 1.6, h: top.h - row1H };
    this.buildStopLabels(state, u);
    const road = layout.road;
    this.stressRect = { x: road.x + u * 0.5, y: road.y + u * 0.5, w: Math.min(road.w * 0.5, u * 11), h: Math.round(u * 1.2) };
    this.stressLabel.setFontSize(Math.round(u * 0.62)).setPosition(this.stressRect.x + u * 2.9, this.stressRect.y + this.stressRect.h * 0.12);
    this.stressFace.setFontSize(Math.round(u * 0.9)).setPosition(this.stressRect.x + u * 1.4, this.stressRect.y + this.stressRect.h / 2);
    this.hintText.setFontSize(Math.round(u * 0.72)).setPosition(road.x + road.w - u * 0.5, road.y + u * 0.5);
    this.drawStatic();
  }

  buildStopLabels(state, u) {
    this.stopLabels.forEach((t) => t.destroy());
    this.stopLabels = state.route.stops.map(() => this.scene.add.text(0, 0, '', textStyle(Math.round(u * 0.6), ui.white, true)).setOrigin(0.5, 1).setDepth(23));
  }

  drawStatic() {
    const g = this.g;
    const l = this.l;
    const u = l.unit;
    g.clear();
    g.fillStyle(ui.panel, 1);
    g.fillRect(l.top.x, l.top.y, l.top.w, l.top.h);
    g.fillStyle(0x10121c, 0.3);
    g.fillRect(l.top.x, l.top.y + l.top.h, l.top.w, 4);
    // insignia de la línea con los colores de su pintura
    const bx = u * 0.5;
    const bw = u * 2.2;
    const bh = this.row1H - u * 0.4;
    const by = l.top.y + u * 0.25;
    g.fillStyle(0x10121c, 0.3);
    g.fillRoundedRect(bx, by + 2, bw, bh, 7);
    g.fillStyle(this.livery.body, 1);
    g.fillRoundedRect(bx, by, bw, bh, 7);
    g.fillStyle(this.livery.stripe, 1);
    g.fillRect(bx, l.top.y + this.row1H * 0.66, bw, 3);
    // cartel de destino
    drawPanel(g, this.sign, 0x1d2030, 0x000000, 4);
  }

  update(state, dt) {
    const l = this.l;
    if (!l) return;
    const u = l.unit;
    const stops = state.route.stops;
    const next = stops[Math.min(state.nextStopIndex, stops.length - 1)];
    const isTerminal = state.nextStopIndex >= stops.length - 1;
    this.signTitle.setText(state.doorsOpen ? 'PARADA' : isTerminal ? 'TERMINAL' : 'PRÓXIMA');
    this.signText.setText((state.doorsOpen ? stops[state.stopIndex].name : next.name).toUpperCase());
    this.streetText.setText(`${state.street || ''} · ${state.reversing ? 'R' : `${state.speedKmh || 0} km/h`}${state.autoDrive ? ' · AUTO' : ''}`);
    this.streetText.setPosition(this.sign.x + this.sign.w - u * 0.4 - this.streetText.width, this.sign.y + u * 0.2);
    this.moneyText.setText(formatMoney(state.money));
    // Horario de llegada a la terminal: cuenta regresiva, en rojo si ya estás tarde.
    const left = Math.round(state.deadline - state.elapsed);
    const late = Math.round(state.scheduleDelay);
    const pace = late > 5 ? ' · atrasado' : late < -5 ? ' · adelantado' : '';
    this.clockText.setText(left >= 0 ? `llegada en ${formatTime(left)}${pace}` : `tarde +${formatTime(-left)}`);
    this.clockText.setColor(left < 0 || late > tuning.stress.lateAfterSec ? ui.badText : left < 30 ? ui.warnText : ui.muted);
    this.drawStrip(state);
    this.drawStress(state, dt);
    this.drawHint(state);
    this.drawWeather(state);
  }

  drawWeather(state) {
    const w = state.weather;
    const g = this.weatherG;
    g.clear();
    if (!w || !w.label) {
      this.weatherIcon.setVisible(false);
      this.weatherText.setVisible(false);
      return;
    }
    const u = this.l.unit;
    const r = this.stressRect;
    const h = u * 1.2;
    const x = r.x;
    const y = r.y + r.h + u * 0.35;
    this.weatherText.setText(w.label).setFontSize(Math.round(u * 0.6)).setPosition(x + h + u * 0.1, y + h / 2).setVisible(true);
    const pillW = h + u * 0.4 + this.weatherText.width;
    g.fillStyle(0x1d2030, 0.85);
    g.fillRoundedRect(x, y, pillW, h, h / 2);
    this.weatherIcon.setTexture(w.icon).setVisible(true).setPosition(x + h / 2 + u * 0.1, y + h / 2).setScale((h * 0.8) / 16);
    this.drawMission(state, x, y + h + u * 0.3, h);
  }

  // Pastilla de misiones: cuántas van y, de a una, la que sigue con su avance.
  drawMission(state, x, y, h) {
    const list = state.missions;
    const g = this.weatherG;
    if (!list || !list.length || state.phase !== 'route') { this.missionText.setVisible(false); return; }
    const u = this.l.unit;
    this.missionClock += this.scene.game.loop.delta / 1000;
    const open = list.filter((m) => !m.done && !m.failed);
    const done = list.filter((m) => m.done).length;
    let label = `★ ${done}/${list.length}`;
    if (open.length) {
      const m = open[Math.floor(this.missionClock / 4) % open.length];
      label += ` · ${m.text}${m.def.kind === 'count' ? ` (${m.progress}/${m.n})` : ''}`;
    }
    this.missionText.setText(label).setFontSize(Math.round(u * 0.6)).setPosition(x + u * 0.4, y + h / 2).setVisible(true);
    g.fillStyle(done === list.length ? 0x2f7f4f : 0x1d2030, 0.85);
    g.fillRoundedRect(x, y, this.missionText.width + u * 0.8, h, h / 2);
  }

  drawStrip(state) {
    const g = this.stripG;
    const s = this.strip;
    const n = state.route.stops.length;
    const u = this.l.unit;
    g.clear();
    const lineY = s.y + s.h * 0.66;
    g.fillStyle(ui.border, 1);
    g.fillRoundedRect(s.x, lineY - 2, s.w, 4, 2);
    const step = s.w / (n - 1);
    const progress = Phaser.Math.Clamp(state.progress || 0, 0, n - 1);
    g.fillStyle(this.livery.body, 1);
    if (progress > 0.02) g.fillRoundedRect(s.x, lineY - 2, step * progress, 4, 2);
    const dest = state.fareRequest ? state.fareRequest.passenger.destIndex : -1;
    state.route.stops.forEach((stop, i) => {
      const x = s.x + step * i;
      const passed = i <= state.stopIndex && (i < state.stopIndex || !state.doorsOpen || i === 0) && i < state.nextStopIndex;
      const r = i === dest ? u * 0.42 : u * 0.28;
      g.fillStyle(i === dest ? ui.amber : passed ? 0x6a7090 : 0xfbf8f1, 1);
      g.fillCircle(x, lineY, r);
      const label = this.stopLabels[i];
      const ahead = i - state.stopIndex;
      const km = (state.route.kmAt[i] - state.route.kmAt[state.stopIndex]).toFixed(1).replace('.', ',');
      if (i === dest) {
        label.setText(`${km} km`).setColor(ui.amberText);
      } else if (state.fareRequest && ahead > 0) {
        label.setText(km).setColor(ui.muted);
      } else if (i === state.nextStopIndex && !state.doorsOpen) {
        label.setText('▼').setColor(ui.amberText);
      } else {
        label.setText('');
      }
      label.setPosition(x, lineY - u * 0.45);
    });
    // colectivito en la tira
    const bxp = s.x + step * progress;
    g.fillStyle(0x10121c, 0.3);
    g.fillRoundedRect(bxp - u * 0.55, lineY - u * 0.32 + 2, u * 1.1, u * 0.64, u * 0.2);
    g.fillStyle(this.livery.body, 1);
    g.fillRoundedRect(bxp - u * 0.55, lineY - u * 0.32, u * 1.1, u * 0.64, u * 0.2);
    g.fillStyle(0x3b4a66, 1);
    g.fillRoundedRect(bxp + u * 0.2, lineY - u * 0.2, u * 0.25, u * 0.28, u * 0.06);
  }

  drawStress(state, dt) {
    const g = this.stressG;
    const r = this.stressRect;
    const u = this.l.unit;
    this.displayStress = Phaser.Math.Linear(this.displayStress, state.stress, Math.min(1, dt * 6));
    const ratio = this.displayStress / tuning.stress.max;
    g.clear();
    drawPanel(g, r, 0x1d2030, 0x000000, 3);
    const barX = r.x + u * 2.9;
    const barW = r.w - u * 3.3;
    const barY = r.y + r.h * 0.58;
    const barH = r.h * 0.28;
    g.fillStyle(0x3f4562, 1);
    g.fillRoundedRect(barX, barY, barW, barH, barH / 2);
    const color = ratio < 0.4 ? ui.good : ratio < 0.7 ? 0xffc04d : ui.bad;
    g.fillStyle(color, 1);
    if (ratio > 0.02) g.fillRoundedRect(barX, barY, Math.max(barH, barW * ratio), barH, barH / 2);
    // si no pasa nada el estrés baja solo: el cartel lo muestra
    const calming = state.calming && state.stress > 0.5;
    if (this.stressLabel.text !== (calming ? 'SE CALMA' : 'ESTRÉS')) this.stressLabel.setText(calming ? 'SE CALMA' : 'ESTRÉS');
    this.stressLabel.setColor(calming ? '#7fe08f' : ui.white);
    // carita flat del chofer: verde tranquilo, ámbar tenso, rojo a punto de explotar
    this.stressFace.setVisible(false);
    const fx = r.x + u * 1.4;
    const fy = r.y + r.h / 2;
    const fr = r.h * 0.36;
    g.fillStyle(ratio < 0.4 ? ui.good : ratio < 0.7 ? 0xffc04d : ui.bad, 1);
    g.fillCircle(fx, fy, fr);
    g.fillStyle(0x2a2d3e, 1);
    g.fillCircle(fx - fr * 0.36, fy - fr * 0.18, fr * 0.12);
    g.fillCircle(fx + fr * 0.36, fy - fr * 0.18, fr * 0.12);
    g.lineStyle(Math.max(1.5, fr * 0.13), 0x2a2d3e, 1);
    g.beginPath();
    if (ratio < 0.3) g.arc(fx, fy + fr * 0.08, fr * 0.42, 0.35, Math.PI - 0.35, false);
    else if (ratio < 0.55) { g.moveTo(fx - fr * 0.35, fy + fr * 0.38); g.lineTo(fx + fr * 0.35, fy + fr * 0.38); }
    else if (ratio < 0.8) g.arc(fx, fy + fr * 0.78, fr * 0.42, Math.PI + 0.45, -0.45, false);
    else { g.moveTo(fx - fr * 0.4, fy + fr * 0.42); g.lineTo(fx - fr * 0.13, fy + fr * 0.28); g.lineTo(fx + fr * 0.13, fy + fr * 0.46); g.lineTo(fx + fr * 0.4, fy + fr * 0.3); }
    g.strokePath();
    // viñeta roja con estrés alto
    const v = this.vignette;
    v.clear();
    if (ratio > tuning.stress.highThreshold / 100) {
      const road = this.l.road;
      const pulse = 0.18 + Math.sin(this.scene.time.now / 180) * 0.08;
      const edge = u * 1.2;
      v.fillStyle(0xe0503a, pulse * (ratio - 0.6) * 2.4);
      v.fillRect(road.x, road.y, road.w, edge);
      v.fillRect(road.x, road.y + road.h - edge, road.w, edge);
      v.fillRect(road.x, road.y, edge, road.h);
      v.fillRect(road.x + road.w - edge, road.y, edge, road.h);
    }
  }

  drawHint(state) {
    let text = '';
    let color = ui.white;
    if (state.quiet) { text = 'Zona de hospital: sin bocina'; color = ui.warnText; }
    if (state.nearStop && !state.doorsOpen && state.nextStopNeeded === false) { text = 'Nadie espera ni baja: podés seguir'; color = ui.goodText; }
    if (state.nearStop && !state.doorsOpen && state.brakeGuide === 'perfect') { text = 'Si frenás ahora, queda justo'; color = ui.goodText; }
    if (state.stopHint === 'frena') { text = 'Frená en la parada'; color = ui.amberText; }
    if (state.stopHint === 'arrimate') { text = 'Arrimate al cordón →'; color = ui.amberText; }
    if (state.reversing) { text = 'Marcha atrás'; color = ui.warnText; }
    if (state.doorsOpen && !state.boardingDone) { text = 'Puertas abiertas'; color = ui.warnText; }
    if (state.doorsOpen && state.boardingDone) { text = '¡Listo! Arrancá'; color = ui.goodText; }
    this.hintText.setText(text).setColor(color).setVisible(text.length > 0);
  }
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
