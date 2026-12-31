import { tuning } from '../data/tuning.js';
import { gameBus } from '../core/gameBus.js';
import { addStat } from '../core/runState.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';

// Lo que sale mal en la calle: choques, sustos a peatones, rojos y barreras. Cada cosa pega distinto en el estrés.
export class Incidents {
  constructor({ scene, state, stress, passengers, life, bus }) {
    this.scene = scene;
    this.state = state;
    this.stress = stress;
    this.passengers = passengers;
    this.life = life;
    this.bus = bus;
    this.brakeWait = 0;
    this.scrapeWait = 0;
  }

  update(dt) {
    this.brakeWait = Math.max(0, this.brakeWait - dt);
    this.scrapeWait = Math.max(0, this.scrapeWait - dt);
  }

  hardBrake() {
    if (this.brakeWait > 0) return;
    this.brakeWait = 1.2;
    gameBus.emit('hardBrake');
    sfx.screech();
    if (!this.state.onboard.length) return;
    if (this.passengers.onHardBrake() > 0) this.stress.add(tuning.stress.hardBrake, 'Frenazo');
  }

  scrape() {
    if (this.scrapeWait > 0) return;
    this.scrapeWait = 0.8;
    sfx.scrape();
    haptics.pulse(20);
    this.stress.add(tuning.stress.curbScrape, 'Rozaste el cordón');
  }

  // Choque según la fuerza: un toque suave es un raspón; uno fuerte, choque con todo.
  crash(strength = 80) {
    if (strength < 40) {
      sfx.scrape();
      haptics.pulse(30);
      this.bus.bump = Math.max(this.bus.bump, 0.35);
      this.stress.add(tuning.stress.curbScrape, 'Lo tocaste');
      return;
    }
    const k = Math.min(1.3, strength / 110);
    addStat(this.state, 'collisions');
    this.bus.bump = Math.min(1, 0.5 + k * 0.5);
    this.shock(k);
    this.life.debris(this.bus.x, this.bus.y - this.bus.halfL, k);
    this.stress.add(Math.round(tuning.stress.collision * Math.max(0.6, k)), 'Choque');
    gameBus.emit('crash', { strength });
  }

  shock(k) {
    sfx.crash();
    haptics.pattern([80, 30, 60]);
    this.scene.cameras.main.flash(100, 255, 200, 180);
    this.scene.shake = Math.max(this.scene.shake || 0, 9 * k);
    if (this.state.onboard.length > 0) this.passengers.onCrash();
  }

  pedestrians(e) {
    if (e.hit) {
      addStat(this.state, 'pedestrianScares');
      this.shock(0.6);
      this.stress.add(tuning.stress.pedestrianHit, 'Casi atropellás a alguien');
      gameBus.emit('toast', { text: '¡Casi atropellás a alguien! Se salvó de un salto', tone: 'bad' });
    } else if (e.nearMiss) {
      addStat(this.state, 'pedestrianScares');
      haptics.pattern([40, 30, 40]);
      this.stress.add(tuning.stress.pedestrianClose, 'Peatón rozado');
      gameBus.emit('toast', { text: 'Pasaste rozando a un peatón', tone: 'warn' });
    }
    if (e.redRun) this.redLight();
    if (e.barrier) this.barrier();
    if (e.redAhead) gameBus.emit('redAhead');
  }

  redLight() {
    addStat(this.state, 'redLights');
    this.stress.add(tuning.stress.redLight, 'Pasaste en rojo');
    gameBus.emit('toast', { text: 'Te comiste un rojo', tone: 'bad' });
  }

  barrier() {
    addStat(this.state, 'redLights');
    this.shock(0.5);
    this.stress.add(tuning.stress.pedestrianHit, 'Cruzaste la barrera baja');
    gameBus.emit('toast', { text: '¡Cruzaste con la barrera baja!', tone: 'bad' });
  }

  // Un auto de la transversal que se llevó puesto por pasar en rojo.
  crossHit() {
    addStat(this.state, 'collisions');
    this.bus.bump = 0.9;
    this.bus.speed *= 0.4;
    this.shock(1);
    this.life.debris(this.bus.x, this.bus.y - this.bus.halfL * 0.6, 1);
    this.stress.add(tuning.stress.collision, 'Choque en el cruce');
    gameBus.emit('crash', { strength: 120 });
  }
}
