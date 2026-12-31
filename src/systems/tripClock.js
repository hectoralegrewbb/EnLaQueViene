import { tuning } from '../data/tuning.js';
import { zones } from '../data/zones.js';
import { addStat } from '../core/runState.js';

// Horario del tramo: cuánto se tarda según los metros reales de cada calle, las paradas y los rojos que tocan.
export class TripClock {
  constructor(state, world, reds) {
    this.state = state;
    this.world = world;
    const cfg = tuning.schedule;
    this.marks = [];
    let t = 0;
    const list = world.path.streets;
    list.forEach((seg, i) => {
      const end = i + 1 < list.length ? list[i + 1].s : world.length;
      this.marks.push({ s: seg.s, t });
      t += (end - seg.s) / (cfg.unitsPerSecond * (zones[seg.zone]?.speed || 1) * (seg.metro ? 1.06 : 1));
    });
    this.marks.push({ s: world.length, t });
    this.start = 0;
    this.redTime = reds * cfg.secondsPerRed;
    const last = world.stopS[world.stopS.length - 1];
    this.total = last;
    state.deadline = Math.round(this.driveTime(last) + (world.stopS.length - 1) * cfg.secondsPerStop + this.redTime + cfg.margin) * (state.rule.time || 1);
  }

  // Desde dónde arranca el colectivo.
  setStart(s) {
    const before = this.driveTime(s);
    this.start = before;
    this.state.deadline = Math.round(this.state.deadline - before);
  }

  driveTime(s) {
    const m = this.marks;
    let i = 0;
    while (i < m.length - 2 && m[i + 1].s < s) i++;
    const k = Math.max(0, Math.min(1, (s - m[i].s) / Math.max(1, m[i + 1].s - m[i].s)));
    return m[i].t + (m[i + 1].t - m[i].t) * k;
  }

  update(dt, s) {
    const st = this.state;
    st.elapsed += dt;
    const share = Math.min(1, s / this.total);
    const stopsDone = Math.max(0, st.nextStopIndex);
    const expected = this.driveTime(s) - this.start + stopsDone * tuning.schedule.secondsPerStop + (this.redTime + tuning.schedule.margin * 0.6) * share;
    st.scheduleDelay = st.elapsed - expected;
  }

  // Al llegar: si es tarde, la empresa descuenta por cada 10 segundos.
  settle() {
    const st = this.state;
    st.lateSeconds = Math.max(0, Math.round(st.elapsed - st.deadline));
    if (!st.lateSeconds) return;
    addStat(st, 'lateSeconds', st.lateSeconds);
    addStat(st, 'lateFines', Math.ceil(st.lateSeconds / 10) * tuning.schedule.lateFinePer10s);
  }
}
