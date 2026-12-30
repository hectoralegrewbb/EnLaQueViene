import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { formatMoney } from './fareSystem.js';

const replies = [
  '¡¿Y a mí qué me gritás?!',
  '¡Qué mal humor, chofer!',
  '¡Te voy a denunciar a la empresa!',
  '¡Tratame bien que te pago el sueldo!',
  '¡Andá a gritarle a tu jefe!'
];

// Sin paciencia no perdés: te peleás con la gente. Cada pelea es una queja a la empresa.
export class TemperSystem {
  constructor(state, rng) {
    this.state = state;
    this.rng = rng;
    this.cooldown = 0;
    this.boiling = 0;
    this.onSays = (e) => this.onTrouble(e);
    gameBus.on('passengerSays', this.onSays);
  }

  update(dt) {
    const s = this.state;
    const cfg = tuning.temper;
    this.cooldown = Math.max(0, this.cooldown - dt);
    // con la paciencia en cero, cualquier cosa te hace saltar aunque nadie diga nada
    const empty = s.stress >= tuning.stress.max - 1;
    this.boiling = empty ? this.boiling + dt : 0;
    if (empty && this.boiling > cfg.snapEverySec && this.cooldown <= 0) {
      this.boiling = 0;
      const target = this.rng.pick(s.onboard.filter((p) => p.type !== 'inspector'));
      if (target) this.fight(target);
    }
  }

  onTrouble(e) {
    if (!e || !e.trouble || e.fight || !e.passenger || this.cooldown > 0) return;
    const cfg = tuning.temper;
    const chance = Phaser.Math.Clamp((this.state.stress - cfg.from) / cfg.span, 0, cfg.maxChance);
    if (chance > 0 && this.rng.chance(chance)) this.fight(e.passenger);
  }

  fight(p) {
    const s = this.state;
    const cfg = tuning.temper;
    this.cooldown = cfg.cooldown;
    addStat(s, 'fights');
    s.money -= cfg.complaintFine;
    p.mood = 'angry';
    gameBus.emit('passengerSays', { passenger: p, text: this.rng.pick(replies), trouble: true, fight: true });
    gameBus.emit('toast', { text: `Te peleaste con ${p.name}: queja a la empresa (-${formatMoney(cfg.complaintFine)})`, tone: 'bad' });
  }

  destroy() {
    gameBus.off('passengerSays', this.onSays);
  }
}
