import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';

// Medidor de estrés del chofer. Sube con cada problema y baja solo si manejás tranquilo.
export class StressSystem {
  constructor(state) {
    this.state = state;
    this.sinceLastHit = 0;
    this.lateAccumulator = 0;
  }

  // quiet: sumas de fondo (el atraso) que no cortan la recuperación.
  add(amount, reason, quiet = false) {
    const s = this.state;
    const before = s.stress;
    s.stress = Phaser.Math.Clamp(s.stress + amount, 0, tuning.stress.max);
    s.maxStress = Math.max(s.maxStress, s.stress);
    if (amount > 0 && !quiet) this.sinceLastHit = 0;
    const delta = Math.round((s.stress - before) * 10) / 10;
    if (Math.abs(delta) >= 1 && reason) gameBus.emit('stress', { delta, reason });
    if (s.stressLog && delta !== 0) s.stressLog.push(`${s.elapsed.toFixed(0)}s ${delta > 0 ? '+' : ''}${delta} ${reason || 'atraso'}`);
    // Sin paciencia no se pierde: se avisa una vez y desde ahí te peleás con cualquiera.
    if (s.stress >= tuning.stress.max && !this.empty) {
      this.empty = true;
      gameBus.emit('noPatience');
    }
    if (s.stress < tuning.stress.max * 0.8) this.empty = false;
  }

  relieve(amount, reason) {
    const k = this.state.autoDrive ? tuning.autoDrive.reliefFactor : 1;
    this.add(-amount * k, reason);
  }

  // A dónde tiende el estrés si no pasa nada: sube con gente arriba, lluvia, noche y atraso.
  get restLevel() {
    const s = this.state;
    const w = s.weather || { rain: 0, dark: 0 };
    const late = Phaser.Math.Clamp((s.scheduleDelay || 0) * 0.4, 0, 14);
    return 6 + s.onboard.length * 0.75 + w.rain * 8 + w.dark * 4 + late;
  }

  update(dt, context) {
    const cfg = tuning.stress;
    const s = this.state;
    this.sinceLastHit += dt;
    s.calming = false;
    // Si no pasa nada, la paciencia vuelve sola, despacio (más lento con un problemático arriba).
    if (this.sinceLastHit > cfg.calmAfterSec) {
      const rest = this.restLevel;
      if (s.stress > rest) {
        const rate = cfg.calmDecayPerSec * (context.problemAboard ? 0.4 : 1) * (s.autoDrive ? tuning.autoDrive.reliefFactor : 1) * (s.weatherCalm || 1);
        s.stress = Math.max(rest, s.stress - rate * dt);
        s.calming = true;
      } else s.stress += (rest - s.stress) * cfg.driftPerSec * dt;
    }
    // Atraso con el horario.
    if (s.scheduleDelay > cfg.lateAfterSec) {
      this.lateAccumulator += cfg.lateRatePerSec * dt;
      if (this.lateAccumulator >= 1) {
        this.add(1, null, true);
        this.lateAccumulator -= 1;
      }
    }
  }

  get ratio() {
    return this.state.stress / tuning.stress.max;
  }
}
