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

  update(dt, context) {
    const cfg = tuning.stress;
    this.sinceLastHit += dt;
    // Si no pasa nada, la paciencia vuelve sola, despacio (más lento con un problemático arriba).
    if (this.sinceLastHit > cfg.calmAfterSec) {
      const rate = cfg.calmDecayPerSec * (context.problemAboard ? 0.4 : 1) * (this.state.autoDrive ? tuning.autoDrive.reliefFactor : 1) * (this.state.weatherCalm || 1);
      this.state.stress = Math.max(0, this.state.stress - rate * dt);
      this.state.calming = this.state.stress > 0;
    } else {
      this.state.calming = false;
    }
    // Atraso con el horario.
    if (this.state.scheduleDelay > cfg.lateAfterSec) {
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
