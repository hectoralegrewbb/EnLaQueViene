import { loadSave, writeSave, levelFromXp, rankName } from '../core/saveData.js';
import { recordTrip, nextTramo, nextLine, totalStars } from '../core/progress.js';
import { recordDaily, currentStreak } from '../data/daily.js';
import { missionReward } from '../data/missions.js';
import { tuning } from '../data/tuning.js';
import { places } from '../data/places.js';
import { tripStars, tripPay, tripScore } from '../systems/tripWallet.js';
import { noteTrip, testReport, shareText } from '../core/testReport.js';
import { mountScreen, onAction } from '../ui/screen.js';
import { esc, money, clockText } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../audio/sfx.js';
import { haptics } from '../core/haptics.js';

const titles = ['Llegaste, que no es poco', 'Bien ahí, chofer', '¡Gran viaje!', '¡Viaje impecable!'];

// Resultado del tramo: estrellas, recibo de sueldo, novedades y adónde seguir.
export class SummaryScene extends Phaser.Scene {
  constructor() {
    super('summary');
  }

  init({ state, trip, travellers }) {
    this.run = state;
    this.trip = trip;
    this.travellers = travellers;
  }

  create() {
    this.cameras.main.setBackgroundColor('#262a3b');
    const s = this.run;
    const { route, stats } = s;
    const rules = tripStars(s);
    const stars = rules.filter((r) => r.ok).length;
    const pay = tripPay(s, stars);
    const score = tripScore(s, stars);
    const missions = s.missions || [];
    const missionsDone = missions.filter((m) => m.done).length;
    // el manejo automático rinde menos experiencia, según cuánto estuvo prendido
    const autoShare = Math.min(1, stats.autoSeconds / Math.max(1, s.elapsed));
    const xp = Math.round((100 + stars * 60 + missionsDone * missionReward.xp + stats.cleanInspections * 40) * (1 - autoShare * tuning.autoDrive.xpPenalty));
    const save = loadSave();
    const before = levelFromXp(save.xp).level;
    const news = recordTrip(save, { route, stats, stars, score, pay: pay.total, xp, missionsDone, service: this.trip.service });
    const daily = this.trip.service ? recordDaily(save, this.trip.service, score, stars) : null;
    writeSave(save);
    const level = levelFromXp(save.xp);
    this.score = score;
    this.stars = stars;
    this.streak = currentStreak(save);
    this.next = nextTramo(route.lineId, route.leg, route.tramo, route.tramoCount);
    noteTrip(`línea ${route.lineId} ${route.leg} tramo ${route.tramo + 1}, ${stars} estrellas, ${score} puntos, ${clockText(s.elapsed)}, ${stats.collisions} choques`);
    this.node = mountScreen(this, 'center', this.html({ rules, stars, pay, score, missions, news, daily, level, levelUp: level.level > before, xp, save }));
    onAction(this.node, {
      next: () => this.go(),
      retry: () => this.scene.start('trip', this.trip.service ? this.planDaily() : { line: route.lineId, leg: route.leg, tramo: route.tramo }),
      lines: () => this.scene.start('title', { page: 'lines' }),
      home: () => this.scene.start('title', { page: 'home' }),
      workshop: () => this.scene.start('title', { page: 'workshop' }),
      share: (_, b) => this.share(b),
      report: (_, b) => this.report(b)
    });
    this.input.keyboard.on('keydown-ENTER', () => (this.trip.service ? this.scene.start('title', { page: 'home' }) : this.go()));
    for (let i = 0; i < stars; i++) this.time.delayedCall(350 + i * 350, () => { sfx.star(i); haptics.pulse(20); });
    this.cameras.main.fadeIn(250, 29, 32, 48);
  }

  html({ rules, stars, pay, score, missions, news, daily, level, levelUp, xp, save }) {
    const s = this.run;
    const { route, stats } = s;
    const left = s.deadline - s.elapsed;
    const stat = (n, text) => `<div><b>${n}</b>${text}</div>`;
    const items = [];
    const promoted = rankName(level.level) !== rankName(level.level - 1);
    if (levelUp) items.push(`<div class="gold">${icon('flame')}<span><b>¡Subiste a nivel ${level.level}!</b>${promoted ? ` Ahora sos ${esc(rankName(level.level))}` : ''}</span></div>`);
    news.lines.forEach((l) => items.push(`<div class="green">${icon('bus')}<span><b>¡Te dieron la línea ${l.id}!</b> ${esc(l.terminals.join(' ↔ '))}</span></div>`));
    news.songs.forEach((st) => items.push(`<div class="violet">${icon('note')}<span><b>¡Casete nuevo: ${esc(st.name)}!</b> Ya suena en la radio del colectivo.</span></div>`));
    news.goals.forEach((g) => items.push(`<div class="gold">${icon('star')}<span><b>Meta de carrera:</b> ${esc(g.text)}. ${money(g.money)}</span></div>`));
    const figs = s.stickers.map((id) => places.find((p) => p.id === id).title);
    if (figs.length) items.push(`<div>${icon('album')}<span><b>${figs.length > 1 ? `${figs.length} figuritas nuevas` : 'Figurita nueva'}:</b> ${esc(figs.join(', '))}</span></div>`);
    const ahead = nextLine(save);
    if (!news.lines.length && ahead && !this.trip.service) items.push(`<div style="background:var(--ink)">${icon('lock')}<span>Con ${ahead.stars - totalStars(save)} estrellas más te dan la línea ${ahead.id}</span></div>`);
    const travellers = this.travellers.length;
    const main = this.trip.service
      ? `<button class="btn main" data-go="share">${icon('share')} Compartir resultado</button><div class="acts two" style="margin:0"><button class="btn" data-go="retry">${icon('retry')} Otra vez</button><button class="btn" data-go="home">${icon('home')} Inicio</button></div>`
      : `<button class="btn main" data-go="next">${icon('play')}<span>${this.next.leg !== route.leg ? 'ARRANCAR LA OTRA MANO' : 'SEGUIR AL TRAMO ' + (this.next.tramo + 1)}<small>${travellers ? `${travellers} ${travellers > 1 ? 'pasajeros siguen' : 'pasajero sigue'} viaje con vos` : `Desde ${esc(route.to)}`}</small></span></button>
        <div class="acts two" style="margin:0"><button class="btn" data-go="retry">${icon('retry')} Repetir</button><button class="btn" data-go="workshop">${icon('wrench')} Taller</button><button class="btn" data-go="lines">${icon('map')} Líneas</button></div>`;
    return `<div class="card">
      <div style="text-align:center"><small style="color:var(--amber2);font-weight:700">${this.trip.service ? 'SERVICIO DEL DÍA' : `LÍNEA ${route.lineId} · TRAMO ${route.tramo + 1} DE ${route.tramoCount}`}</small><h2>${titles[stars]}</h2></div>
      <div class="bigstars">${[0, 1, 2].map((i) => icon('star', i < stars ? 'y' : '')).join('')}</div>
      <div style="text-align:center;font-size:15px"><b style="font-size:23px">${score.toLocaleString('es-AR')}</b> puntos${daily ? (daily.better && !daily.first ? ' · ¡tu mejor de hoy!' : '') + ` · racha de ${this.streak} ${this.streak === 1 ? 'día' : 'días'}` : ''}</div>
      <div class="news">${items.join('')}</div>
      <h4>Estrellas</h4><ul class="rules">${rules.map((r) => `<li class="${r.ok ? 'yes' : 'no'}">${icon('star')}<div><b>${esc(r.title)}</b><span>${esc(this.why(r, left))}</span></div></li>`).join('')}</ul>
      ${missions.length ? `<h4>Misiones</h4><ul class="rules">${missions.map((m) => `<li class="${m.done ? 'yes' : 'no'}">${icon(m.done ? 'check' : 'cross')}<div><b>${esc(m.text)}</b></div></li>`).join('')}</ul>` : ''}
      <div class="bill">${pay.rows.filter((r) => r.amount).map((r) => `<div class="${r.amount < 0 ? 'neg' : ''}"><span>${esc(r.label)}</span><b>${r.amount < 0 ? '-' : ''}${money(Math.abs(r.amount))}</b></div>`).join('')}<div class="sum"><span>Cobraste</span><b>${money(pay.total)}</b></div></div>
      <div class="nums">${stat(stats.carried, 'pasajeros')}${stat(stats.perfectStops, 'paradas perfectas')}${stat(stats.talks, 'charlas')}${stat(money(stats.fares), 'recaudación')}${stat(`+${xp}`, 'experiencia')}${stat(clockText(s.elapsed), 'de viaje')}</div>
      <button class="btn quiet" data-go="report">Copiar informe de prueba</button><div class="acts sticky">${main}</div></div>`;
  }

  // Por qué se ganó o se perdió cada estrella, con los números del viaje.
  why(rule, left) {
    const st = this.run.stats;
    if (rule.id === 'onTime') return left >= 0 ? `Llegaste ${clockText(left)} antes` : `Llegaste ${clockText(-left)} tarde`;
    if (rule.id === 'service') {
      const lost = [st.leftWaiting && `${st.leftWaiting} en la vereda`, st.forgotten && `${st.forgotten} ${st.forgotten === 1 ? 'pasado' : 'pasados'} de su parada`].filter(Boolean);
      return lost.length ? lost.join(' y ') : 'No quedó nadie tirado';
    }
    const bad = [[st.collisions, 'choques'], [st.redLights, 'rojos'], [st.pedestrianScares, 'sustos'], [st.fights, 'peleas']].filter(([n]) => n).map(([n, t]) => `${n} ${n === 1 ? t.slice(0, -1) : t}`);
    return bad.length ? bad.join(', ') : 'Ni un raspón';
  }

  planDaily() {
    const t = this.trip;
    return { line: t.line, leg: t.leg, tramo: t.tramo, seed: t.service.seed, weather: t.service.weather, service: t.service };
  }

  // El tramo que sigue: los que van más lejos siguen arriba, con el mismo clima y el mismo colectivo.
  go() {
    const { route } = this.run;
    const same = this.next.leg === route.leg;
    this.scene.start('trip', { ...this.next, aboard: same ? this.travellers : [], stress: this.run.stress, livery: this.run.livery, weather: { time: this.run.weather.time, sky: this.run.weather.sky, next: true } });
  }

  async share(button) {
    const { route } = this.run;
    const { service } = this.trip;
    const [, m, d] = service.key.split('-');
    const text = `🚌 En La Que Viene · Servicio del día ${d}/${m}\nLínea ${route.lineId} · ${service.rule.name}\n${'★'.repeat(this.stars)}${'☆'.repeat(3 - this.stars)} · ${this.score.toLocaleString('es-AR')} puntos · racha ${this.streak}\n${location.origin}${location.pathname}`;
    this.tell(button, await shareText(text));
  }

  async report(button) {
    this.tell(button, await shareText(testReport()));
  }

  tell(button, result) {
    if (result === 'copied') button.textContent = 'Copiado: pegalo en el chat';
    if (result === 'failed') button.textContent = 'No pude copiarlo en este navegador';
  }
}
