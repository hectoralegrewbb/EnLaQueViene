import { missionReward, careerGoals } from '../data/missions.js';
import { tuning } from '../data/tuning.js';
import { loadSave, writeSave, levelFromXp, rankName } from '../core/saveData.js';
import { formatTime } from '../ui/hud.js';
import { ui, textStyle, titleStyle, drawPanel, TouchButton } from '../ui/widgets.js';
import { sfx } from '../audio/sfx.js';
import { formatMoney } from '../systems/fareSystem.js';
import { haptics } from '../core/haptics.js';

// Resumen al llegar a la terminal (o al quemarte): números, estrellas y experiencia.
export class SummaryScene extends Phaser.Scene {
  constructor() {
    super('summary');
  }

  init(data) {
    this.run = data.state;
    this.burnout = data.burnout;
  }

  create() {
    const s = this.run;
    const st = s.stats;
    this.stars = this.burnout ? 0 : this.computeStars(s);
    const baseXp = this.burnout ? 40 : 120 + this.stars * 60 + st.cleanInspections * 40;
    // el manejo automático rinde menos experiencia, en proporción al tiempo que estuvo prendido
    const autoShare = Math.min(1, (st.autoSeconds || 0) / Math.max(1, s.elapsed));
    this.goalLine = '';
    const missions = s.missions || [];
    const missionsDone = this.burnout ? 0 : missions.filter((m) => m.done).length;
    const save = loadSave();
    const goalXp = this.burnout ? 0 : this.updateCareer(save, s, missionsDone);
    const xpGain = Math.round((baseXp + missionsDone * missionReward.xp) * (1 - autoShare * tuning.autoDrive.xpPenalty)) + goalXp;
    const before = levelFromXp(save.xp);
    save.xp += xpGain;
    if (!this.burnout && s.leg === 'vuelta') save.best[s.route.lineId] = Math.max(save.best[s.route.lineId] || 0, this.stars);
    writeSave(save);
    const after = levelFromXp(save.xp);
    this.levelUp = after.level > before.level;
    this.g = this.add.graphics();
    const title = this.burnout ? 'TE QUEMASTE' : s.leg === 'ida' ? `LLEGASTE A ${s.route.to.toUpperCase()}` : 'VUELTA COMPLETA';
    this.title = this.add.text(0, 0, title, { ...titleStyle(26, this.burnout ? ui.badText : ui.amberText), align: 'center' }).setOrigin(0.5);
    this.starsText = this.add.text(0, 0, this.burnout ? 'Dejaste el colectivo y saliste a tomar aire.' : '★'.repeat(this.stars) + '☆'.repeat(3 - this.stars), textStyle(28, ui.amberText, true)).setOrigin(0.5);
    const rows = [
      ...missions.map((m) => [`${m.done ? '✓' : '✗'} ${m.text}`, m.done ? `+${formatMoney(missionReward.money)}` : '—']),
      ['Pasajeros llevados', st.carried],
      ['Recaudación', formatMoney(s.money)],
      ['Evasiones', st.evasions],
      ['Olvidados', st.forgotten],
      ['Dejados en la parada', st.leftWaiting],
      ['Paradas salteadas', st.skippedStops],
      ['Llegada a la terminal', s.lateSeconds > 0 ? `${s.lateSeconds} s tarde (-${formatMoney(st.lateFines)})` : 'en horario'],
      ['Choques', st.collisions],
      ...(st.pedestrianScares || st.redLights ? [['Sustos a peatones · en rojo', `${st.pedestrianScares || 0} · ${st.redLights || 0}`]] : []),
      ['Manejo automático', `${Math.round(autoShare * 100)} % del tiempo`],
      ['Paradas perfectas', `${st.perfectStops || 0} (racha ${st.bestStreak || 0})`],
      ['Mal estacionado', st.badParking || 0],
      ['Peleas con pasajeros', st.fights || 0],
      ['Inspecciones limpias', `${st.cleanInspections}/${st.inspections}`],
      ['Estrés máximo', `${Math.round(s.maxStress)}%`],
      ['Tiempo', formatTime(s.elapsed)]
    ];
    this.rows = rows.map(([k, v]) => [
      this.add.text(0, 0, k, textStyle(13, ui.muted)),
      this.add.text(0, 0, String(v), textStyle(13, ui.white, true)).setOrigin(1, 0)
    ]);
    this.xpText = this.add.text(0, 0, `+${xpGain} XP · ${rankName(after.level)} (nivel ${after.level})${this.levelUp ? '  ¡SUBISTE DE NIVEL!' : ''}\n${this.goalLine}`, textStyle(13, ui.goodText, true, { align: 'center' })).setOrigin(0.5);
    const nextLeg = !this.burnout && s.leg === 'ida';
    this.primary = new TouchButton(this, { label: nextLeg ? 'ARRANCAR LA VUELTA' : 'OTRA VUELTA', sub: nextLeg ? `${s.route.to} > ${s.route.from}` : `desde ${s.leg === 'ida' ? s.route.from : s.route.to}`, color: 0x2f7f4f });
    this.secondary = new TouchButton(this, { label: 'MENÚ', color: 0x34304a });
    this.input.on('pointerdown', (p) => {
      if (this.primary.contains(p.x, p.y)) this.next(nextLeg);
      if (this.secondary.contains(p.x, p.y)) this.scene.start('title');
    });
    this.input.keyboard.on('keydown-ENTER', () => this.next(nextLeg));
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
    if (this.levelUp) { sfx.fanfare(); haptics.pattern([30, 50, 30, 50, 60]); }
    this.cameras.main.fadeIn(300, 20, 18, 31);
  }

  computeStars(s) {
    const st = s.stats;
    let score = 3;
    if (st.forgotten + st.leftWaiting > 0) score--;
    if (s.lateSeconds > 0) score--;
    if (st.collisions > 1) score--;
    if ((st.fights || 0) > 1) score--;
    if (st.evasions > 2 || st.fines > 0) score--;
    if (s.maxStress > 85) score--;
    return Math.max(1, score);
  }

  layout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const u = Math.max(11, Math.min(w, h) / 30);
    const pw = Math.min(w - u * 2, u * 24);
    const px = w / 2 - pw / 2;
    const py = u * 1.2;
    const ph = h - u * 2.4;
    this.g.clear();
    drawPanel(this.g, { x: px, y: py, w: pw, h: ph }, ui.panel, ui.border, 6);
    this.title.setFontSize(Math.round(Math.min(u * 1.4, pw / 15))).setPosition(w / 2, py + u * 1.0).setOrigin(0.5, 0).setWordWrapWidth(pw - u * 2);
    this.starsText.setFontSize(Math.round(this.burnout ? u * 0.85 : u * 2)).setOrigin(0.5, 0).setPosition(w / 2, this.title.y + this.title.height + u * 0.4);
    const bh = u * 3.5;
    const listTop = this.starsText.y + this.starsText.height + u * 1.0;
    const listBottom = py + ph - bh * 2 - u * 4.2;
    const rowH = Math.min(u * 1.9, (listBottom - listTop) / this.rows.length);
    const fs = Math.round(Math.min(u * 0.95, rowH * 0.7));
    let y = listTop;
    this.rows.forEach(([k, v]) => {
      k.setFontSize(fs).setPosition(px + u, y);
      v.setFontSize(fs).setPosition(px + pw - u, y);
      y += rowH;
    });
    this.xpText.setFontSize(Math.round(u * 0.85)).setPosition(w / 2, y + u * 1.0).setWordWrapWidth(pw - u * 2);
    this.primary.setRect({ x: px + u, y: py + ph - bh * 2 - u * 1.4, w: pw - u * 2, h: bh }, Math.round(u * 1.1));
    this.secondary.setRect({ x: px + u, y: py + ph - bh - u * 0.8, w: pw - u * 2, h: bh * 0.8 }, Math.round(u * 0.9));
  }

  // Metas de carrera: avanzan con cada tramo y dan experiencia al cumplirse.
  updateCareer(save, s, missionsDone) {
    const c = save.career || { lines: [], missions: 0, perfect: 0, carried: 0, done: [] };
    const st = s.stats;
    const start = s.legStart || { perfectStops: 0, carried: 0 };
    if (!c.lines.includes(s.route.lineId)) c.lines.push(s.route.lineId);
    c.missions += missionsDone;
    c.perfect += (st.perfectStops || 0) - start.perfectStops;
    c.carried += (st.carried || 0) - start.carried;
    const value = { lines: c.lines.length, missions: c.missions, perfect: c.perfect, carried: c.carried };
    let xp = 0;
    const reached = [];
    careerGoals.forEach((g) => {
      if (!c.done.includes(g.id) && value[g.id] >= g.target) {
        c.done.push(g.id);
        xp += g.xp;
        reached.push(g.text);
      }
    });
    save.career = c;
    // la meta que muestra: la recién cumplida o la más cerca de cumplirse
    const open = careerGoals.filter((g) => !c.done.includes(g.id)).sort((a, b) => value[b.id] / b.target - value[a.id] / a.target);
    this.goalLine = reached.length ? `¡Meta cumplida: ${reached[0]}! +${xp} XP`
      : open.length ? `Meta: ${open[0].text} (${Math.min(value[open[0].id], open[0].target)}/${open[0].target})` : 'Cumpliste todas las metas';
    return xp;
  }

  next(nextLeg) {
    sfx.unlock();
    const line = this.run.route.lineId;
    if (nextLeg) this.scene.start('drive', { leg: 'vuelta', line, carry: this.run });
    else this.scene.start('drive', { leg: 'ida', line });
  }
}
