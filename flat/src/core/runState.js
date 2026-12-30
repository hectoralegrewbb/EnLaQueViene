import { tuning } from '../data/tuning.js';

// Estado de una vuelta completa (ida + vuelta). La escena de manejo lo crea y la interfaz lo lee.
export function createRunState(route, carry) {
  return {
    route,
    leg: route.leg,
    stopIndex: 0,
    nextStopIndex: 0,
    stress: carry ? Math.max(tuning.stress.start, carry.stress * 0.5) : tuning.stress.start,
    maxStress: 0,
    money: carry ? carry.money : 0,
    elapsed: 0,
    deadline: route.stops.length * tuning.schedule.deadlinePerStop + tuning.schedule.deadlineBase,
    lateSeconds: 0,
    scheduleDelay: 0,
    onboard: [],
    queue: [],
    fareRequest: null,
    docked: false,
    doorsOpen: false,
    boardingDone: true,
    mateCooldown: 0,
    honkLog: [],
    gameOver: false,
    stressLog: [],
    finished: false,
    stats: carry ? { ...carry.stats } : {
      carried: 0,
      fares: 0,
      evasions: 0,
      forgotten: 0,
      leftWaiting: 0,
      skippedStops: 0,
      collisions: 0,
      inspections: 0,
      cleanInspections: 0,
      fines: 0,
      kicked: 0,
      overcharged: 0,
      lateSeconds: 0,
      lateFines: 0
    },
    legStats: { carried: 0, fares: 0, collisions: 0, forgotten: 0, skippedStops: 0 }
  };
}

export function addStat(state, key, amount = 1) {
  state.stats[key] = (state.stats[key] || 0) + amount;
  if (key in state.legStats) state.legStats[key] += amount;
}
