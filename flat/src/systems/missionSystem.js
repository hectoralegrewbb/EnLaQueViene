import { missionPool, missionReward } from '../data/missions.js';
import { gameBus } from '../core/gameBus.js';
import { sfx } from '../audio/sfx.js';

// Tres misiones al azar por tramo. Se siguen con las estadísticas del viaje y se avisan al cumplirse o al perderse.
export class MissionSystem {
  constructor(state, rng) {
    this.state = state;
    const stops = state.route.stops.length;
    const pool = missionPool.slice();
    const picked = [];
    // una de cada tipo cuando se puede, para que no salgan tres "sin..." juntas
    ['count', 'clean', 'end'].forEach((kind) => {
      const options = pool.filter((m) => m.kind === kind);
      const m = rng.pick(options);
      pool.splice(pool.indexOf(m), 1);
      picked.push(m);
    });
    this.list = picked.map((def) => {
      let n = def.n ? rng.int(def.n[0], def.n[1]) : 0;
      if (def.perStop) n = Math.max(def.n[0], Math.round(Math.min(n, stops * def.perStop * 0.8)));
      return { def, n, text: def.text(n), base: state.stats[def.stat] || 0, progress: 0, done: false, failed: false };
    });
    state.missions = this.list;
  }

  update() {
    const s = this.state;
    this.list.forEach((m) => {
      if (m.done || m.failed) return;
      const value = (s.stats[m.def.stat] || 0) - m.base;
      if (m.def.kind === 'count') {
        m.progress = Math.min(m.n, value);
        if (value >= m.n) this.complete(m);
      } else if (m.def.kind === 'clean' && value > 0) {
        m.failed = true;
        gameBus.emit('toast', { text: `Misión perdida: ${m.text}`, tone: 'bad' });
      }
    });
  }

  // Al llegar a la terminal se cierran las que dependen del final.
  finish() {
    const s = this.state;
    this.list.forEach((m) => {
      if (m.done || m.failed) return;
      if (m.def.kind === 'end') { if (m.def.check(s)) this.complete(m); else m.failed = true; }
      else if (m.def.kind === 'clean') this.complete(m);
      else m.failed = true;
    });
  }

  complete(m) {
    m.done = true;
    this.state.money += missionReward.money;
    sfx.coin();
    gameBus.emit('toast', { text: `★ Misión cumplida: ${m.text}`, tone: 'good' });
    gameBus.emit('money', { amount: missionReward.money });
  }

  doneCount() {
    return this.list.filter((m) => m.done).length;
  }
}
