import { tuning } from '../data/tuning.js';
import { questions } from '../data/dialogues/questions.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { sfx } from '../audio/sfx.js';

// En la sesión no se repiten preguntas hasta agotarlas.
const asked = new Set();

// Charlas con dos respuestas mientras se maneja: preguntas sueltas, favores e historias de habitués.
export class TalkSystem {
  constructor({ state, rng, stress, favors, regulars }) {
    this.state = state;
    this.rng = rng;
    this.stress = stress;
    this.favors = favors;
    this.regulars = regulars;
    this.timer = tuning.talk.firstDelay;
    this.sinceStop = 0;
    this.handlers = {
      stopLeft: () => { this.sinceStop = 0; },
      alighted: ({ passenger }) => { if (this.state.talk && this.state.talk.passenger === passenger) this.close(); }
    };
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.on(e, fn));
  }

  update(dt) {
    const s = this.state;
    if (s.talk) {
      if (s.doorsOpen && s.fareRequest) return;
      s.talk.left -= dt;
      if (s.talk.left <= 0) this.ignore();
      return;
    }
    if (s.doorsOpen || s.fareRequest || s.nearStop || s.finished) return;
    this.sinceStop += dt;
    this.timer -= dt;
    if (this.sinceStop < 1.6) return;
    const story = this.regulars.pending();
    if (story) {
      this.open(story);
      return;
    }
    if (this.timer > 0) return;
    this.timer = this.rng.range(...tuning.talk.every) * (s.rule.talk || 1);
    const talk = this.rng.chance(0.42) ? this.favors.offer() || this.question() : this.question() || this.favors.offer();
    if (talk) this.open(talk);
  }

  // Una pregunta que venga al caso: clima, hora, atraso, gente o cualquiera.
  question() {
    const s = this.state;
    const w = s.weather || {};
    const day = new Date().getDay();
    const now = {
      any: true, rain: w.rain > 0.35, night: w.dark > 0.5, late: s.scheduleDelay > 14, morning: w.time === 'day', crowded: s.onboard.length > 16,
      traffic: s.elapsed > 40 && s.scheduleDelay > 4, weekend: day === 0 || day === 6
    };
    const pool = questions.filter((q) => now[q.when] && !asked.has(q.id));
    if (!pool.length) {
      asked.clear();
      return null;
    }
    const weights = Object.fromEntries(pool.map((q, i) => [i, (q.w || 1) * (q.when === 'any' ? 1 : 2.4)]));
    const q = pool[Number(this.rng.weighted(weights))];
    const who = this.speaker(q.ages, q.id === 'perroViaja' ? 'perro' : null);
    if (!who) return null;
    asked.add(q.id);
    return { passenger: who, text: q.text, options: [q.a, q.b], onAnswer: (i) => this.applyReply(who, (i ? q.b : q.a)) };
  }

  speaker(ages, bag) {
    const list = this.state.onboard.filter((p) => ['normal', 'distraido'].includes(p.type) && !p.asleep && p.mood !== 'angry' && !p.favor
      && (!ages || ages.includes(p.profile.age)) && (!bag || p.profile.bag === bag));
    return list.length ? this.rng.pick(list) : null;
  }

  open(talk) {
    const s = this.state;
    s.talk = { ...talk, left: talk.seconds || tuning.talk.answerSeconds, total: talk.seconds || tuning.talk.answerSeconds };
    sfx.chat();
    gameBus.emit('talk', s.talk);
  }

  answer(index) {
    const s = this.state;
    const t = s.talk;
    if (!t) return;
    s.talk = null;
    addStat(s, 'talks');
    gameBus.emit('talkEnd', { answered: true });
    t.onAnswer(index);
  }

  applyReply(p, [, reply, effect = {}]) {
    gameBus.emit('passengerSays', { passenger: p, text: reply });
    if (effect.stress < 0) this.stress.relieve(-effect.stress, 'Buena charla');
    if (effect.stress > 0) this.stress.add(effect.stress, 'Mala respuesta');
    if (effect.mood) p.mood = effect.mood;
    if (effect.tip) gameBus.emit('tip', { passenger: p, amount: effect.tip });
    if (effect.radio) gameBus.emit('action:station', effect.radio);
  }

  // Sin respuesta: nadie se ofende demasiado, el chofer está manejando.
  ignore() {
    const t = this.state.talk;
    this.close();
    if (t.onIgnore) t.onIgnore();
    else gameBus.emit('passengerSays', { passenger: t.passenger, text: this.rng.pick(['Está concentrado. Bien.', 'Bueno, maneje tranquilo.', '...', 'Me contestó con el volante.']) });
  }

  close() {
    this.state.talk = null;
    gameBus.emit('talkEnd', { answered: false });
  }

  destroy() {
    Object.entries(this.handlers).forEach(([e, fn]) => gameBus.off(e, fn));
  }
}
