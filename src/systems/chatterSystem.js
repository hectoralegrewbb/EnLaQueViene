import { chatter, placeChatter, pairs } from '../data/dialogues/chatter.js';
import { placeFor } from '../data/places.js';
import { gameBus } from '../core/gameBus.js';

const minGap = 4.5;
const spoken = new Set();

// Comentarios al paso: los pasajeros opinan sobre lo que pasa en la calle, el lugar, la hora y el clima.
export class ChatterSystem {
  constructor({ state, rng, world }) {
    this.state = state;
    this.rng = rng;
    this.world = world;
    this.quiet = 5;
    this.idle = rng.range(8, 13);
    this.queue = [];
    this.places = world.data.lm.map(([s, , , , , name]) => ({ s, place: placeFor(name) })).filter((p) => p.place && placeChatter[p.place.id]);
    this.on = {
      chatter: ({ topic }) => this.topic(topic, 0.9),
      hardBrake: () => this.topic('hardBrake', 0.6),
      crash: () => this.topic('crash', 0.8),
      perfectStop: ({ streak }) => this.topic(streak > 1 ? 'smooth' : 'perfect', 0.45),
      stopSkipped: ({ empty }) => { if (empty) this.topic('skip', 0.4); },
      mate: () => this.topic('mate', 0.7),
      radio: ({ station }) => { if (station) this.topic(station.talk || { cumbia: 'radioCumbia', cuarteto: 'radioCuarteto', rock: 'radioRock' }[station.id], 0.55); },
      passengerSays: () => { this.quiet = Math.max(this.quiet, minGap); }
    };
    Object.entries(this.on).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  speaker(except = null) {
    const list = this.state.onboard.filter((p) => ['normal', 'habitue', 'distraido'].includes(p.type) && !p.asleep && p !== except);
    return list.length ? this.rng.pick(list) : null;
  }

  // Elige una línea que todavía no se dijo en esta sesión.
  fresh(list) {
    const left = list.filter((t) => !spoken.has(t));
    if (!left.length) list.forEach((t) => spoken.delete(t));
    const line = this.rng.pick(left.length ? left : list);
    spoken.add(line);
    return line;
  }

  fill(text) {
    const s = this.state;
    const next = s.route.stops[Math.min(s.nextStopIndex, s.route.stops.length - 1)];
    return text.replace('{calle}', s.street || 'acá').replace('{parada}', next.name).replace('{linea}', s.route.lineId);
  }

  topic(name, chance = 1) {
    if (!chatter[name] || !this.rng.chance(chance)) return;
    this.say(chatter[name]);
  }

  say(list) {
    const s = this.state;
    if (this.quiet > 0 || s.talk || s.fareRequest || s.finished) return false;
    const who = this.speaker();
    if (!who) return false;
    this.quiet = minGap;
    gameBus.emit('passengerSays', { passenger: who, text: this.fill(this.fresh(list)) });
    return true;
  }

  update(dt) {
    const s = this.state;
    this.quiet = Math.max(0, this.quiet - dt);
    if (this.queue.length) {
      this.queue[0].wait -= dt;
      if (this.queue[0].wait <= 0) {
        const line = this.queue.shift();
        if (s.onboard.includes(line.who)) gameBus.emit('passengerSays', { passenger: line.who, text: line.text });
      }
      return;
    }
    const near = this.places.find((p) => Math.abs(p.s + s.busY) < 150);
    if (near && this.say(placeChatter[near.place.id])) {
      this.places.splice(this.places.indexOf(near), 1);
      return;
    }
    if (s.doorsOpen) return;
    this.idle -= dt;
    if (this.idle > 0) return;
    this.idle = this.rng.range(11, 19);
    if (s.onboard.length > 4 && this.rng.chance(0.3)) this.dialogue();
    else this.say(chatter[this.moment()]);
  }

  // De qué se habla ahora, según el momento.
  moment() {
    const s = this.state;
    const w = s.weather || {};
    const now = new Date();
    const day = now.getDay();
    const month = now.getMonth();
    const date = now.getDate();
    const seg = this.world.segmentAt(s.busY);
    const zone = this.world.zoneAt(s.busY).id;
    const options = { lapse: 5 };
    if (w.rain > 0.35) options.rain = 4;
    if (w.time === 'dusk') options.dusk = 1.5;
    if (w.dark > 0.5) options.night = 3;
    else if (w.sky === 'sun') options.sun = 2;
    if (s.scheduleDelay > 14) options.late = 3.5;
    if (s.scheduleDelay < -10) options.early = 1.5;
    if (s.onboard.length > 20) options.crowded = 3.5;
    if (s.onboard.length < 5) options.empty = 2.5;
    if (seg.metro) options.metro = 3;
    if (zone === 'route' || zone === 'highway') options.highway = 5;
    if (day === 5) options.friday = 1.2;
    if (day === 1) options.monday = 1.2;
    if (day === 0 || day === 6) options.weekend = 1.2;
    if ((month === 11 && date >= 28) || (month === 0 && date <= 4)) options.newYear = 3.5;
    if (month === 11 && date >= 15 && date <= 25) options.christmas = 2.5;
    if ([11, 0, 1].includes(month)) options.summer = 1.2;
    if ([5, 6, 7].includes(month)) options.winter = 1.2;
    return this.rng.weighted(options);
  }

  // Dos pasajeros que charlan entre ellos.
  dialogue() {
    const s = this.state;
    if (this.quiet > 0 || s.talk || s.fareRequest) return;
    const a = this.speaker();
    const b = this.speaker(a);
    const left = pairs.filter((p) => !spoken.has(p[0]));
    if (!a || !b || !left.length) return;
    const talk = this.rng.pick(left);
    spoken.add(talk[0]);
    this.queue = talk.map((text, i) => ({ who: i % 2 ? b : a, text: this.fill(text), wait: i === 0 ? 0 : 2.1 }));
  }

  destroy() {
    Object.entries(this.on).forEach(([e, fn]) => gameBus.off(e, fn));
  }
}
