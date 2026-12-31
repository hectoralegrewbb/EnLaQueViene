import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { loadSave } from '../core/saveData.js';
import { upgradeMods } from '../data/workshop.js';
import { missionReward, starRules } from '../data/missions.js';
import { sfx } from '../audio/sfx.js';

// La plata del chofer: propinas durante el viaje y el sueldo al terminar. La recaudación es de la empresa.
export class TripWallet {
  constructor(state) {
    this.state = state;
    this.tipFactor = upgradeMods(loadSave()).tips * (state.rule.tips || 1);
    this.onTip = ({ passenger, amount }) => {
      const value = Math.round((amount * this.tipFactor) / 50) * 50;
      state.tips += value;
      addStat(state, 'tips', value);
      sfx.coin();
      gameBus.emit('tipPaid', { passenger, amount: value });
    };
    gameBus.on('tip', this.onTip);
  }

  destroy() {
    gameBus.off('tip', this.onTip);
  }
}

// Estrellas del tramo: una por cada regla cumplida.
export function tripStars(state) {
  return starRules.map((r) => ({ ...r, ok: r.check(state) }));
}

// Recibo de sueldo: de dónde sale cada peso.
export function tripPay(state, stars) {
  const s = state.stats;
  const missions = (state.missions || []).filter((m) => m.done).length;
  const rows = [
    { label: `Viaje de ${state.route.km.toFixed(1).replace('.', ',')} km`, amount: Math.round((1200 + state.route.km * 800) / 50) * 50 },
    { label: `Estrellas: ${stars}`, amount: stars * 900 },
    { label: `Misiones: ${missions}`, amount: missions * missionReward.money },
    { label: 'Propinas', amount: state.tips }
  ];
  if (s.cleanInspections) rows.push({ label: 'Inspección limpia', amount: s.cleanInspections * 1500 });
  const fines = s.lateFines + s.fines * 0.25 + s.fights * 500;
  if (fines) rows.push({ label: 'Descuentos', amount: -Math.round(fines) });
  const total = Math.max(0, rows.reduce((a, r) => a + r.amount, 0));
  return { rows, total };
}

// Puntaje comparable entre jugadores (servicio del día).
export function tripScore(state, stars) {
  const s = state.stats;
  const missions = (state.missions || []).filter((m) => m.done).length;
  const spare = Math.max(0, Math.min(40, state.deadline - state.elapsed));
  const points = s.carried * 40 + s.fareCount * 25 + s.perfectStops * 150 + s.bestStreak * 60 + missions * 300 + stars * 500 + (s.favors || 0) * 250 + s.kind * 100
    + s.talks * 40 + Math.round(state.tips / 20) + Math.round(spare * 12)
    - s.collisions * 250 - s.redLights * 150 - s.forgotten * 200 - s.leftWaiting * 80 - s.pedestrianScares * 150 - s.lateSeconds * 10 - s.evasions * 40;
  return Math.max(0, Math.round(points * (1 - 0.4 * Math.min(1, s.autoSeconds / Math.max(1, state.elapsed)))));
}
