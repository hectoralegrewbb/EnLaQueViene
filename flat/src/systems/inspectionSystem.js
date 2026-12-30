import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { isEvader } from './fareSystem.js';
import { sfx } from '../audio/sfx.js';
import { haptics } from '../core/haptics.js';

// Inspección sorpresa: sube un inspector, revisa boletos y multa por cada evasión.
export class InspectionSystem {
  constructor(state, passengers, stress) {
    this.state = state;
    this.passengers = passengers;
    this.stress = stress;
    this.active = false;
    this.timer = 0;
    this.inspector = null;
  }

  start(inspector) {
    this.inspector = inspector;
    this.active = true;
    this.timer = 2.8;
    addStat(this.state, 'inspections');
    sfx.whistle();
    haptics.pattern([20, 60, 20]);
    gameBus.emit('inspectionStart', { inspector });
  }

  update(dt) {
    if (!this.active) return;
    this.timer -= dt;
    if (this.timer > 0) return;
    this.active = false;
    this.resolve();
  }

  resolve() {
    const s = this.state;
    const evaders = s.onboard.filter((p) => p.type !== 'inspector' && isEvader(p));
    if (evaders.length === 0) {
      addStat(s, 'cleanInspections');
      s.money += tuning.fare.cleanBonus;
      this.stress.relieve(tuning.stress.cleanInspection, 'Inspección limpia');
      sfx.fanfare();
      gameBus.emit('inspectionResult', { clean: true, count: 0, fine: 0, bonus: tuning.fare.cleanBonus });
      return;
    }
    const fine = evaders.length * tuning.fare.fine;
    s.money -= fine;
    addStat(s, 'fines', fine);
    this.stress.add(evaders.length * tuning.stress.finePerInfraction, `Multa: ${evaders.length} sin boleto`);
    sfx.fail();
    haptics.pattern([60, 40, 60]);
    evaders.forEach((p) => {
      p.leaveNext = true;
      p.flagged = false;
      p.paid = 'fined';
      p.mood = 'angry';
    });
    gameBus.emit('inspectionResult', { clean: false, count: evaders.length, fine });
  }

  onStopPassed(index) {
    if (!this.inspector) return;
    const stillAboard = this.state.onboard.includes(this.inspector);
    if (stillAboard && this.inspector.destIndex <= index) this.passengers.remove(this.inspector);
    if (!this.state.onboard.includes(this.inspector)) this.inspector = null;
  }
}
