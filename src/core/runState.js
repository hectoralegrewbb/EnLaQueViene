import { tuning } from '../data/tuning.js';

const zeroStats = () => ({
  carried: 0, fares: 0, fareCount: 0, evasions: 0, forgotten: 0, leftWaiting: 0, skippedStops: 0, collisions: 0, inspections: 0, cleanInspections: 0,
  fines: 0, kicked: 0, overcharged: 0, lateSeconds: 0, lateFines: 0, perfectStops: 0, bestStreak: 0, badParking: 0, fights: 0, calmed: 0,
  redLights: 0, pedestrianScares: 0, honks: 0, autoSeconds: 0, tips: 0, talks: 0, waited: 0, kind: 0, waves: 0
});

// Estado de un tramo. La escena de manejo lo crea, los sistemas lo cambian y la interfaz lo lee.
// aboard: los que siguen viaje desde el tramo anterior.
export function createRunState(route, { aboard = [], stress = null, service = null } = {}) {
  return {
    route,
    leg: route.leg,
    service,
    // la regla del servicio del día; en un viaje común no cambia nada
    rule: service ? service.rule : {},
    phase: 'route',
    stopIndex: -1,
    nextStopIndex: 0,
    stress: stress === null ? tuning.stress.start : Math.max(tuning.stress.start, stress * 0.6),
    maxStress: 0,
    money: 0,
    tips: 0,
    elapsed: 0,
    deadline: 0,
    lateSeconds: 0,
    scheduleDelay: 0,
    onboard: aboard,
    fareRequest: null,
    talk: null,
    docked: false,
    doorsOpen: false,
    boardingDone: true,
    mateCooldown: 0,
    honkLog: [],
    gameOver: false,
    finished: false,
    paused: false,
    stats: zeroStats()
  };
}

export function addStat(state, key, amount = 1) {
  state.stats[key] = (state.stats[key] || 0) + amount;
}
