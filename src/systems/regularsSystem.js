import { regulars } from '../data/dialogues/regulars.js';
import { createProfile } from './passengerProfile.js';
import { createLook, customLook } from '../art/peopleArt.js';
import { createRng } from '../core/rng.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { loadSave, updateSave } from '../core/saveData.js';

// El último que apareció no se repite en el viaje siguiente.
let lastSeen = null;

// Habitués: en cada tramo puede subir uno conocido y seguir contando su historia.
export class RegularsSystem {
  constructor({ state, rng, passengers, stress }) {
    this.state = state;
    this.rng = rng;
    this.stress = stress;
    this.passengers = passengers;
    this.story = null;
    const save = loadSave();
    const open = regulars.filter((r) => (save.regulars[r.id] || 0) < r.chapters.length && r.id !== lastSeen);
    const last = state.route.stops.length - 1;
    if (!open.length || last < 3 || !rng.chance(0.8)) return;
    // primero los que ya empezaron: da gusto seguir la historia
    const weights = Object.fromEntries(open.map((r, i) => [i, 1 + (save.regulars[r.id] || 0) * 0.8]));
    const def = open[Number(rng.weighted(weights))];
    lastSeen = def.id;
    this.invite(def, save.regulars[def.id] || 0, rng.int(1, Math.max(1, last - 2)));
  }

  invite(def, chapterIndex, stopIndex) {
    const chapter = def.chapters[chapterIndex];
    const profile = { ...createProfile(this.rng, 'habitue', 'ok'), age: def.age, name: def.name, bag: 'none', slow: 1, quirk: null, patience: 0.9, politeness: 0.9, startMood: 'happy', label: def.title };
    const look = customLook(createLook(createRng(def.look), 'normal', def.age), { ...def.style, kind: def.id });
    const last = this.state.route.stops.length - 1;
    const dest = this.passengers.localDest(Math.min(last, stopIndex + this.rng.int(2, 3)));
    const p = this.passengers.create('habitue', stopIndex, dest, profile, look);
    p.line = chapter.board;
    p.regular = def.id;
    this.story = { def, chapter, chapterIndex, passenger: p, told: false };
    this.passengers.invite(stopIndex, p);
  }

  // La charla que toca, cuando ya está arriba.
  pending() {
    const st = this.story;
    if (!st || st.told || !this.state.onboard.includes(st.passenger)) return null;
    st.told = true;
    const { chapter, passenger } = st;
    const fill = (t) => t.replace('{linea}', this.state.route.lineId);
    return {
      passenger, regular: st.def.title, chapter: st.chapterIndex + 1, chapters: st.def.chapters.length, seconds: 13,
      text: fill(chapter.text), options: [chapter.a, chapter.b],
      onAnswer: (i) => this.finish(i ? chapter.b : chapter.a, fill),
      onIgnore: () => { st.told = false; this.story = null; gameBus.emit('passengerSays', { passenger, text: 'Otro día le cuento. Maneje tranquilo.' }); }
    };
  }

  finish([, reply, effect = {}], fill) {
    const { def, chapterIndex, passenger } = this.story;
    const done = chapterIndex + 1 >= def.chapters.length;
    updateSave((save) => { save.regulars[def.id] = chapterIndex + 1; });
    addStat(this.state, 'stories');
    gameBus.emit('passengerSays', { passenger, text: fill(reply), long: true });
    if (effect.stress) this.stress.relieve(-effect.stress, def.name);
    passenger.mood = 'happy';
    if (effect.tip) gameBus.emit('tip', { passenger, amount: effect.tip });
    if (done) gameBus.emit('regularDone', { def, passenger });
  }
}
