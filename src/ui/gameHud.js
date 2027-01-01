import { el, root, money, toggle } from './dom.js';
import { gameBus } from '../core/gameBus.js';
import { isTouchDevice } from '../core/inputState.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { HudTop } from './hudTop.js';
import { HudNotices } from './hudNotices.js';
import { HudTalk } from './hudTalk.js';
import { HudAlerts } from './hudAlerts.js';
import { HudControls } from './hudControls.js';
import { FareSheet } from './fareSheet.js';
import { SeatsSheet } from './seatsSheet.js';
import { PauseSheet } from './pauseSheet.js';
import { Coach } from './coach.js';
import { reactions } from '../data/dialogues/boarding.js';

// Interfaz del viaje: arma las piezas y las conecta con lo que pasa en el juego.
export class GameHud {
  constructor(scene) {
    this.scene = scene;
    this.state = scene.state;
    this.node = el('div', 'hud');
    root().append(this.node);
    const touch = isTouchDevice();
    this.top = new HudTop(this.node, this.state);
    this.street = el('div', 'street');
    this.node.append(this.street);
    this.talk = new HudTalk(this.node, scene);
    this.controls = new HudControls(this.node, { mode: scene.save.controls, touch, onSeats: () => gameBus.emit('action:seats'), pauseSlot: this.top.slot });
    this.alerts = new HudAlerts(this.node, scene);
    this.notices = new HudNotices(this.node);
    this.fare = new FareSheet(this.node, scene);
    this.seats = new SeatsSheet(this.node, scene);
    this.pause = new PauseSheet(this.node);
    this.coach = new Coach(this.node, touch, () => !this.state.cruise && !this.state.autoDrive);
    this.tick = 0;
    this.beat = 0;
    this.handlers = this.makeHandlers();
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  makeHandlers() {
    const n = this.notices;
    return {
      fareRequest: (req) => { this.talk.close(); this.fare.show(req); this.coach.tell('fare'); },
      fareResolved: (data) => this.fare.resolve(data),
      fareWaiting: () => this.fareNudge(),
      optionKey: (i) => this.fare.key(i) || this.talk.key(i),
      passengerSays: (line) => { if (!this.state.fareRequest) this.talk.say(line); },
      talk: (t) => { this.talk.ask(t); this.coach.tell('talk'); },
      talkEnd: () => this.talk.close(),
      stress: ({ delta, reason }) => n.stress(delta, reason),
      tipPaid: ({ amount }) => n.tip(amount),
      toast: ({ text, tone }) => n.toast(text, tone),
      missionDone: (m) => { this.top.goalNews(m, true); n.tip(m.reward); },
      missionLost: (m) => this.top.goalNews(m, false),
      bell: () => { sfx.bell(); haptics.pulse(12); },
      stopArrived: ({ stop, isTerminal }) => this.arrived(stop, isTerminal),
      stopSkipped: (e) => n.toast(e.empty ? 'Nadie esperaba: seguiste de largo' : e.waiting ? `Dejaste a ${e.waiting} en la parada` : 'Alguien quería bajar ahí', e.empty ? 'good' : 'bad'),
      boardingDone: () => this.coach.tell('go'),
      inspectionStart: () => n.banner('INSPECCIÓN', 'Revisando boletos...', 'info', 2.4),
      inspectionResult: (r) => (r.clean ? n.banner('INSPECCIÓN LIMPIA', `Todos pagaron. Premio ${money(r.bonus)}`, 'good', 2.4) : n.banner(`${r.count} SIN PAGAR`, 'Multa para la empresa y descuento para vos', 'bad', 2.8)),
      mate: () => n.toast('Un mate y a seguir', 'good'),
      perfectStop: ({ streak }) => n.banner(streak > 1 ? `¡PERFECTA x${streak}!` : '¡PARADA PERFECTA!', streak > 2 ? 'Te aplauden desde el fondo' : 'Justo en el cartel', streak > 2 ? 'gold' : 'good', 1.5),
      radio: ({ station }) => n.toast(station ? `${station.name} · ${station.genre.toLowerCase()}` : 'Radio apagada', 'info'),
      radioNews: ({ station, text }) => n.ticker(station, text),
      noPatience: () => n.banner('SIN PACIENCIA', 'Ahora saltás por cualquier cosa. Un mate ayuda', 'bad', 2.8),
      turnAhead: ({ dir, street }) => n.turn(dir, street),
      redAhead: () => this.coach.tell('red'),
      sticker: ({ place }) => { n.banner(place.title, 'Figurita nueva para el álbum', 'violet', 2.6); setTimeout(() => n.toast(place.note, 'info'), 1500); },
      regularDone: ({ def }) => n.banner(`Historia completa: ${def.name}`, def.gift, 'violet', 4),
      favorBroken: () => haptics.pattern([30, 40, 30]),
      runner: () => haptics.pattern([15, 40, 15]),
      greeted: () => n.toast('Te devolvió el bocinazo', 'good'),
      arrived: () => n.banner('¡LLEGASTE EN HORARIO!', '', 'gold', 1.6),
      quality: () => n.toast('Bajé la calidad para que ande fluido', 'info'),
      paused: ({ on }) => (on ? (this.seats.open ? null : this.pause.show(this.state)) : this.pause.close()),
      'action:seats': () => this.toggleSeats()
    };
  }

  // Al llegar a una parada: si el lugar tiene su dato, se cuenta; si es el final, se avisa.
  arrived(stop, isTerminal) {
    this.talk.close();
    const place = stop.places.find((p) => p.note);
    const note = place && `${place.label}. ${place.note}`;
    if (isTerminal) this.notices.toast(`Fin del tramo: ${stop.name}`, 'info');
    else if (note && !this.told) { this.told = true; this.notices.toast(note, 'info'); }
  }

  fareNudge() {
    const lines = reactions.waiting;
    this.notices.toast(lines[Math.floor(Math.random() * lines.length)], 'warn');
  }

  toggleSeats() {
    if (this.seats.open) {
      this.seats.close();
      if (this.state.paused) gameBus.emit('action:pause');
      return;
    }
    if (this.state.paused || this.state.finished) return;
    this.seats.show(this.state, this.scene.passengers);
    gameBus.emit('action:pause');
  }

  update(s, dt) {
    this.talk.update(s.paused ? 0 : dt);
    if (!s.paused) this.coach.update(dt);
    // el resto alcanza con refrescarlo unas doce veces por segundo
    this.tick -= dt;
    if (this.tick > 0) return;
    this.tick = 0.08;
    this.top.update(s, 0.08);
    this.controls.update(s, this.scene.stops.visit);
    toggle(this.node, 'at-stop', !!this.scene.stops.visit);
    this.alerts.update(s, this.scene.passengers);
    if (this.streetName !== s.street) { this.streetName = s.street; this.street.textContent = s.street || ''; }
    toggle(this.street, 'hidden', !s.street || this.talk.node.childElementCount > 0 || !!this.coach.node || !!this.scene.stops.visit);
    this.guide(s);
    this.heart(s);
  }

  guide(s) {
    const manual = !s.cruise && !s.autoDrive;
    if (manual && s.elapsed > 0.4 && !s.doorsOpen) this.coach.tell('pedals');
    if (s.elapsed > 1.5 && s.speedKmh > 15 && this.controls.mode !== 'wheel') this.coach.tell('lane');
    if (s.nearStop && s.nextStopNeeded) this.coach.tell('stop');
    if (!manual && s.scheduleDelay > 4 && s.speedKmh > 30) this.coach.tell('gas');
    if (this.alerts.chips.size) this.coach.tell('alert');
  }

  heart(s) {
    if (s.stress < 85 || s.finished || s.paused) return;
    this.beat -= 0.08;
    if (this.beat > 0) return;
    this.beat = 1.1;
    sfx.heartbeat();
    haptics.pulse(25);
  }

  destroy() {
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.off(e, fn));
    this.coach.clear();
    this.controls.destroy();
    this.node.remove();
  }
}
