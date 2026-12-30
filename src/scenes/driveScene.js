import { WeatherSystem } from '../systems/weatherSystem.js';
import { StreetLife } from '../systems/streetLife.js';
import { Pedestrians } from '../systems/pedestrians.js';
import { MissionSystem } from '../systems/missionSystem.js';
import { makeZoneTextures } from '../art/zoneArt.js';
import { SideTraffic } from '../systems/sideTraffic.js';
import { tuning } from '../data/tuning.js';
import { getRouteForLeg, lineCatalog } from '../data/lines.js';
import { useFareTable } from '../systems/fareSystem.js';
import { gameBus } from '../core/gameBus.js';
import { inputState, isTouchDevice } from '../core/inputState.js';
import { createRng, seedFromUrl } from '../core/rng.js';
import { createRunState, addStat } from '../core/runState.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { makeCityTextures } from '../art/cityArt.js';
import { makeBusTexture } from '../art/vehicleArt.js';
import { makeCarFleet } from '../art/carFactory.js';
import { RoadWorld } from '../systems/roadWorld.js';
import { BusController } from '../systems/busController.js';
import { TrafficSystem } from '../systems/trafficSystem.js';
import { StressSystem } from '../systems/stressSystem.js';
import { PassengerSystem } from '../systems/passengerSystem.js';
import { InspectionSystem } from '../systems/inspectionSystem.js';
import { StopSystem } from '../systems/stopSystem.js';
import { AutoPilot } from '../systems/autoPilot.js';
import { WorldView } from '../systems/worldView.js';
import { TemperSystem } from '../systems/temperSystem.js';
import { BrakeGuide } from '../systems/brakeGuide.js';
import { RadioNews } from '../systems/radioNews.js';
import { radio } from '../audio/radio.js';
import { computeLayout } from '../ui/layout.js';

// Escena principal: maneja el colectivo por un tramo (ida o vuelta).
export class DriveScene extends Phaser.Scene {
  constructor() {
    super('drive');
  }

  init(data) {
    const params = new URLSearchParams(location.search);
    this.leg = data.leg || params.get('leg') || 'ida';
    this.lineId = data.line || params.get('line') || '60';
    this.carry = data.carry || null;
  }

  create() {
    const params = new URLSearchParams(location.search);
    this.camY = undefined;
    this.hardBrakeCooldown = 0;
    this.scrapeCooldown = 0;
    this.rng = createRng(seedFromUrl() + (this.leg === 'vuelta' ? 7 : 0));
    const route = getRouteForLeg(this.lineId, this.leg);
    useFareTable(route.fare);
    this.state = createRunState(route, this.carry);
    this.registry.set('run', this.state);
    const line = lineCatalog.find((l) => l.id === route.lineId);
    // líneas con más de una empresa: cada partida sale con uno de sus colectivos (la vuelta repite el de la ida)
    const lv = (this.carry && this.carry.livery) || (line.altLiveries && this.rng.chance(0.5) ? this.rng.pick(line.altLiveries) : line.livery);
    this.state.livery = lv;
    route.livery = lv;
    makeBusTexture(this, 'bus', lv);
    makeCityTextures(this, createRng(1234));
    makeZoneTextures(this, createRng(4321));

    this.world = new RoadWorld(this, route, createRng(99 + (this.leg === 'vuelta' ? 1 : 0)));
    // Se arranca vacío en el playón de la línea: hay que sacar el colectivo a la calle.
    const base = tuning.base;
    this.bus = new BusController(this, base.busX, this.world.path.startY - base.busS);
    this.state.phase = 'base';
    this.view = new WorldView(this, this.world, this.bus);
    this.setupRouteLine(route);
    this.stress = new StressSystem(this.state);
    this.passengers = new PassengerSystem(this.state, this.rng, this.stress);
    this.state.legStart = { perfectStops: this.state.stats.perfectStops || 0, carried: this.state.stats.carried || 0 };
    this.missions = new MissionSystem(this.state, createRng(this.rng.int(1, 1e9)));
    this.inspection = new InspectionSystem(this.state, this.passengers, this.stress);
    this.stops = new StopSystem(this, this.state, this.world, this.passengers, this.stress, this.inspection);
    // flota de autos nueva en cada tramo: modelos, colores y detalles al azar
    this.fleet = makeCarFleet(this, createRng(this.rng.int(1, 1e9)));
    this.traffic = new TrafficSystem(this, this.rng, this.world);
    this.traffic.fleet = this.fleet;
    this.sideTraffic = new SideTraffic(this, this.world, createRng(seedFromUrl() + 31));
    this.traffic.placeParked(createRng(seedFromUrl() * 3 + (this.leg === 'vuelta' ? 5 : 0)));
    this.life = new StreetLife(this, this.world, createRng(seedFromUrl() + 55));
    this.peds = new Pedestrians(this, this.world, this.life, createRng(this.rng.int(1, 1e9)));
    this.traffic.peds = this.peds;
    // los semáforos que cortan suman algo de margen al horario
    this.state.deadline += this.life.lights.filter((l) => !l.wave).length * 2;
    this.weather = new WeatherSystem(this, this.state, createRng(seedFromUrl() * 7 + 3));
    this.temper = new TemperSystem(this.state, this.rng);
    this.brakeGuide = new BrakeGuide(this);
    this.radioNews = new RadioNews(this.state, createRng(seedFromUrl() + 77), this.stress, this.passengers, this.traffic);
    this.autoPilot = params.has('auto') ? new AutoPilot(this) : null;
    // manejo automático elegido por el jugador: maneja solo, los pasajeros siguen siendo tuyos
    this.driveAssist = new AutoPilot(this, { handlePeople: false });
    this.state.autoDrive = false;
    // ?speed=4 acelera la simulación (solo para pruebas).
    this.timeScale = Math.max(1, Math.min(8, Number(params.get('speed')) || 1));
    this.tweens.timeScale = this.timeScale;
    this.time.timeScale = this.timeScale;

    this.setupCamera();
    this.setupKeys();
    this.bindEvents();
    this.time.delayedCall(600, () => gameBus.emit('toast', { text: 'Sacá el colectivo: acelerá y doblá a la izquierda por el portón', tone: 'info' }));

    this.scene.launch('ui');
    this.scene.bringToTop('ui');
    sfx.engineStart();
    this.events.once('shutdown', () => this.cleanup());
  }

  setupCamera() {
    const cam = this.cameras.main;
    cam.setBackgroundColor('#2b2838');
    cam.roundPixels = false;
    this.applyLayout();
    this.scale.on('resize', this.applyLayout, this);
  }

  applyLayout() {
    const layout = computeLayout(this.scale.width, this.scale.height, isTouchDevice());
    this.layout = layout;
    const cam = this.cameras.main;
    const r = layout.road;
    cam.setViewport(r.x, r.y, r.w, r.h);
    const zoom = r.w / tuning.world.width;
    cam.setZoom(zoom);
    this.viewH = r.h / zoom;
  }

  updateCamera(dt) {
    // más velocidad, más calle adelante: hay que ver venir a los estacionados
    const target = this.viewH * (0.26 + Math.min(0.11, Math.max(0, this.bus.speed) / 2000));
    this.lookAhead = this.lookAhead === undefined ? target : Phaser.Math.Linear(this.lookAhead, target, Math.min(1, dt * 5));
    this.view.tick(dt, this.lookAhead, this.bus.bump * 2);
  }

  // Esquinas: cuántas hay (suman tiempo al horario) y dónde caen paradas y esquinas en el mapa chico.
  setupRouteLine(route) {
    const path = this.world.path;
    const turns = path.corners.filter((c) => c.turn).length;
    this.state.deadline += turns * tuning.corners.secondsPerTurn;
    const stopS = this.world.stopYs.map((y) => path.sAt(y));
    this.lineS = [];
    route.stops.forEach((_, i) => {
      this.lineS.push(stopS[i]);
      path.corners.filter((c) => c.after === i).forEach((c) => this.lineS.push(c.s));
    });
  }

  linePosAt(s) {
    const list = this.lineS;
    if (s <= list[0]) return 0;
    for (let i = 0; i < list.length - 1; i++) {
      if (s <= list[i + 1]) return i + (s - list[i]) / Math.max(1, list[i + 1] - list[i]);
    }
    return list.length - 1;
  }

  // Aviso de la próxima esquina, giro puesto y castigo si doblás muy rápido.
  updateCorners(busEvents, sNow) {
    const path = this.world.path;
    const next = path.nextTurn(sNow);
    const cfg = tuning.corners;
    this.bus.turnSignal = next && next.sStart - sNow < 300 ? next.sgn : 0;
    if (next && !next.announced && next.sStart - sNow < cfg.announceAhead) {
      next.announced = true;
      const dir = next.sgn > 0 ? 'derecha' : 'izquierda';
      gameBus.emit('toast', { text: `Doblá a la ${dir} en ${next.street}. Despacio.`, tone: 'info' });
      gameBus.emit('turnAhead', { dir: next.sgn, street: next.street });
    }
    const corner = path.cornerAt(sNow);
    if (busEvents.cornerFast && corner && corner.turn && !corner.fastHit) {
      corner.fastHit = true;
      addStat(this.state, 'fastTurns');
      haptics.pattern([40, 30, 40]);
      if (this.state.onboard.length > 0) this.passengers.onHardBrake();
      this.stress.add(tuning.stress.cornerFast, 'Doblaste muy rápido: se golpean atrás');
    }
  }

  setupKeys() {
    const k = this.input.keyboard;
    this.keys = k.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,H,M,ONE,TWO,THREE,FOUR,FIVE,ESC');
    k.on('keydown-SPACE', () => this.honk());
    k.on('keydown-H', () => this.honk());
    k.on('keydown-M', () => this.mate());
    k.on('keydown-T', () => this.toggleAutoDrive());
    k.on('keydown-R', () => this.nextStation());
    ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE'].forEach((name, i) => k.on(`keydown-${name}`, () => gameBus.emit('fareKey', i)));
    k.on('keydown', () => sfx.unlock());
  }

  bindEvents() {
    this.busHandlers = {
      'action:honk': () => this.honk(),
      'action:mate': () => this.mate(),
      'action:autoDrive': () => this.toggleAutoDrive(),
      'action:radio': () => this.nextStation(),
      'action:answer': (value) => this.stops.answer(value),
      'action:passenger': (p) => this.passengers.interact(p, {
        doorsOpen: this.state.doorsOpen, stopIndex: this.state.stopIndex, requestAlight: (pp) => this.stops.requestAlight(pp)
      }),
      legComplete: () => {
        this.chargeLateness();
        this.missions.finish();
        this.time.delayedCall(900, () => this.finish(false));
      }
    };
    Object.entries(this.busHandlers).forEach(([event, fn]) => gameBus.on(event, fn));
    this.events.on('trafficEvent', (e) => {
      if (e.type === 'cutIn') gameBus.emit('toast', { text: 'Uno se te mete sin poner el giro', tone: 'warn' });
      if (e.type === 'brakeCheck') gameBus.emit('toast', { text: '¡El taxi clavó los frenos!', tone: 'warn' });
    });
  }

  honk() {
    if (this.state.gameOver || this.state.finished) return;
    sfx.unlock();
    sfx.horn();
    haptics.pulse(25);
    const now = this.time.now / 1000;
    this.state.honkLog = this.state.honkLog.filter((t) => now - t < 8);
    this.state.honkLog.push(now);
    if (this.state.phase === 'route') addStat(this.state, 'honks');
    if (this.world.isQuiet(this.bus.y)) {
      this.stress.add(tuning.stress.honkInQuiet, 'Bocina en zona de hospital');
      return;
    }
    if (this.state.honkLog.length > 3) {
      this.stress.add(tuning.stress.honkSpam, 'Los pasajeros se quejan de la bocina');
      return;
    }
    this.life.scare(this.bus);
    this.peds.scare(this.bus);
    const target = this.traffic.honk(this.bus);
    if (target) this.stress.relieve(tuning.stress.honkRelief, 'Bocinazo');
  }

  // Manejo automático: se prende y se apaga cuando quieras. Calma y experiencia rinden menos.
  toggleAutoDrive() {
    const s = this.state;
    if (s.finished || s.phase !== 'route') {
      gameBus.emit('toast', { text: 'El manejo automático se prende en la calle.', tone: 'warn' });
      return;
    }
    s.autoDrive = !s.autoDrive;
    haptics.pulse(12);
    sfx.coin();
    gameBus.emit('autoDrive', { on: s.autoDrive });
    if (s.autoDrive && !this.autoDriveExplained) {
      this.autoDriveExplained = true;
      gameBus.emit('toast', { text: 'Maneja solo: vos atendé a los pasajeros. Calma y experiencia rinden la mitad.', tone: 'info' });
    }
  }

  // Radio: apagada > cumbia > cuarteto > rock. Con la radio prendida, el locutor tira noticias.
  nextStation() {
    sfx.unlock();
    radio.touched = true;
    const st = radio.next();
    haptics.pulse(8);
    gameBus.emit('radio', { station: st });
  }

  // Pitido de marcha atrás.
  reverseBeep(dt) {
    if (this.bus.speed >= -0.5) { this.beepTimer = 0; return; }
    this.beepTimer = (this.beepTimer || 0) - dt;
    if (this.beepTimer <= 0) {
      this.beepTimer = 0.55;
      sfx.reverse();
    }
  }

  mate() {
    if (this.state.mateCooldown > 0 || Math.abs(this.bus.speed) > 8 || this.state.gameOver) {
      gameBus.emit('toast', { text: this.state.mateCooldown > 0 ? 'El termo está vacío. Esperá un rato.' : 'El mate se toma con el colectivo parado.', tone: 'warn' });
      return;
    }
    this.state.mateCooldown = tuning.stress.mateCooldown;
    sfx.calm();
    this.stress.relieve(tuning.stress.mateRelief, 'Un mate');
    gameBus.emit('mate');
  }

  readInput() {
    const k = this.keys;
    const frozen = this.state.gameOver || this.state.finished;
    const input = {
      gas: !frozen && (k.UP.isDown || k.W.isDown || inputState.touchGas),
      brake: frozen || k.DOWN.isDown || k.S.isDown || inputState.touchBrake,
      left: !frozen && (k.LEFT.isDown || k.A.isDown || inputState.touchLeft),
      right: !frozen && (k.RIGHT.isDown || k.D.isDown || inputState.touchRight),
      steer: frozen ? 0 : inputState.touchSteer || 0
    };
    if (this.autoPilot && !frozen) return this.autoPilot.input(input);
    if (this.state.autoDrive && !frozen) return this.driveAssist.input(input);
    return input;
  }

  update(time, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    for (let i = 0; i < this.timeScale; i++) this.step(dt);
    sfx.engineSet(Math.abs(this.bus.speed) / tuning.bus.maxSpeed, this.lastInput && this.lastInput.gas);
    this.reverseBeep(deltaMs / 1000);
    this.updateCamera(dt);
  }

  step(dt) {
    this.stepDt = dt;
    const s = this.state;
    if (s.finished) return;
    // el reloj del recorrido arranca cuando salís a la calle
    if (s.phase === 'base') this.updateBase();
    else s.elapsed += dt;
    if (s.autoDrive) s.stats.autoSeconds = (s.stats.autoSeconds || 0) + dt;
    this.bus.canReverse = s.phase === 'route' && !s.doorsOpen && !s.autoDrive && !this.autoPilot;
    s.mateCooldown = Math.max(0, s.mateCooldown - dt);

    const input = this.readInput();
    this.lastInput = input;
    const sNow = this.world.path.sAt(this.bus.y);
    this.bus.assistX = s.phase === 'route' ? this.assistLane() : null;
    const busEvents = this.bus.update(dt, input, this.stress.ratio, this.world.path.curvatureAt(sNow));
    this.updateCorners(busEvents, sNow);
    if (busEvents.hardBrake && s.onboard.length > 0 && !this.hardBrakeCooldown) {
      this.hardBrakeCooldown = 1.2;
      const complaints = this.passengers.onHardBrake();
      if (complaints > 0) this.stress.add(tuning.stress.hardBrake, 'Frenazo: se quejan atrás');
    }
    this.hardBrakeCooldown = Math.max(0, (this.hardBrakeCooldown || 0) - dt);
    if (busEvents.curbScrape && !this.scrapeCooldown) {
      this.scrapeCooldown = 0.8;
      sfx.scrape();
      this.stress.add(tuning.stress.curbScrape, 'Rozaste el cordón');
    }
    this.scrapeCooldown = Math.max(0, (this.scrapeCooldown || 0) - dt);

    const trafficEvents = this.traffic.update(dt, this.bus);
    this.bus.render(this.bus.steerShown || 0);
    this.life.update(dt, this.bus, this.traffic);
    this.handlePedestrians(this.peds.update(dt, this.bus));
    this.weather.update(dt, this.bus, this.traffic, this.world);
    this.sideTraffic.update(dt, this.bus);
    if (trafficEvents.crash) this.crash(trafficEvents.strength);

    this.stops.update(dt, this.bus);
    this.missions.update();
    this.inspection.update(dt);
    this.passengers.update(dt);
    if (s.fareRequest) s.fareRequest.waited += dt;
    if (s.fareRequest && s.fareRequest.waited > tuning.boarding.fareTimeout) {
      s.fareRequest.waited = 0;
      this.stress.add(3, `${s.fareRequest.passenger.name} se impacienta`);
      gameBus.emit('passengerSays', { passenger: s.fareRequest.passenger, text: '¿Me cobrás o qué?', trouble: true });
    }
    const progress = Math.max(0, this.stops.progress(this.bus.y));
    s.scheduleDelay = s.elapsed - (progress * tuning.schedule.secondsPerStop + this.stops.boardedTotal * tuning.schedule.secondsPerBoarding);
    this.stress.update(dt, { problemAboard: this.passengers.hasProblemAboard() });
    this.temper.update(dt);
    this.radioNews.update(dt);

    const stopY = s.nextStopIndex < this.world.stopYs.length ? this.world.stopYs[s.nextStopIndex] : null;
    s.brakeGuide = this.brakeGuide.update(dt, this.bus, s, stopY, !!this.stops.visit);
    this.announceStreet();

    s.speedKmh = Math.round(this.bus.speed * tuning.bus.kmhPerUnit);
    s.reversing = this.bus.speed < -0.5;
    s.street = this.world.streetAt(this.bus.y);
    s.quiet = this.world.isQuiet(this.bus.y);
    s.progress = progress;
    s.linePos = this.linePosAt(this.world.path.sAt(this.bus.y));
  }

  nearestLane(x) {
    const lanes = tuning.world.laneCenters;
    return lanes.reduce((best, lane) => (Math.abs(lane - x) < Math.abs(best - x) ? lane : best), lanes[0]);
  }

  // Carril al que se acomoda solo: el más cercano hacia donde va, salvo que haya un auto al lado ahí.
  assistLane() {
    const bus = this.bus;
    const wanted = this.nearestLane(bus.x + bus.lateral * 0.25);
    const here = this.nearestLane(bus.x);
    if (wanted === here) return wanted;
    const beside = this.traffic.obstacles().some((c) => Math.abs(c.x - wanted) < 16 && Math.abs(c.y - bus.y) < bus.halfL * 2 + 24);
    return beside ? here : wanted;
  }

  // En la avenida derecha la calle cambia de nombre en cada esquina del recorrido real: lo muestra el cartel de arriba.
  announceStreet() {
    this.lastStreet = this.world.streetAt(this.bus.y);
  }

  // En el playón: se puede salir solo por el portón y hay una pared al fondo.
  updateBase() {
    const b = tuning.base;
    const bus = this.bus;
    const w = tuning.world;
    const sNow = this.world.path.sAt(bus.y);
    const yardMinX = b.x0 + bus.halfW + 2;
    const atGate = sNow - bus.halfL > b.gateFrom - 10 && sNow + bus.halfL < b.gateTo + 4;
    const crossing = bus.x < yardMinX;
    bus.speedCap = b.speedCap;
    bus.limits = {
      minX: atGate || crossing ? w.roadLeft + bus.halfW + 1 : yardMinX,
      maxX: b.x1 - bus.halfW - 3,
      minY: bus.x > w.roadRight - 2 ? this.world.path.startY - (b.sTo - bus.halfL - 2) : undefined,
      scrape: false
    };
    if (bus.x <= w.roadRight - bus.halfW - 1) {
      this.state.phase = 'route';
      bus.limits = null;
      bus.speedCap = null;
      gameBus.emit('toast', { text: '¡Arrancamos! Empieza el recorrido.', tone: 'good' });
      this.time.delayedCall(1400, () => gameBus.emit('missionsShow'));
      // la radio se prende sola al salir a la calle la primera vez (después la maneja el jugador)
      if (!radio.station && !radio.touched) {
        radio.touched = true;
        radio.play(0);
        gameBus.emit('radio', { station: radio.station });
      }
      haptics.pulse(20);
    }
  }

  // Llegar tarde a la terminal: la empresa descuenta por cada 10 segundos.
  chargeLateness() {
    const s = this.state;
    const late = Math.max(0, Math.round(s.elapsed - s.deadline));
    s.lateSeconds = late;
    if (late <= 0) {
      gameBus.emit('toast', { text: 'Llegaste en horario', tone: 'good' });
      return;
    }
    const fine = Math.ceil(late / 10) * tuning.schedule.lateFinePer10s;
    s.money -= fine;
    addStat(s, 'lateSeconds', late);
    addStat(s, 'lateFines', fine);
    gameBus.emit('toast', { text: `Llegaste ${late} s tarde: la empresa te descuenta`, tone: 'bad' });
  }

  // Peatones y semáforos: asustar a alguien o pasar en rojo te sube el estrés.
  handlePedestrians(e) {
    const s = this.state;
    if (s.phase !== 'route') return;
    if (e.hit) {
      addStat(s, 'pedestrianScares');
      sfx.crash();
      haptics.pattern([90, 40, 90]);
      this.cameras.main.shake(180, 0.006);
      this.stress.add(tuning.stress.pedestrianHit, '¡Casi atropellás a alguien!');
      if (s.onboard.length > 0) this.passengers.onHardBrake();
      gameBus.emit('toast', { text: '¡Casi atropellás a alguien! Se salvó de un salto.', tone: 'bad' });
    } else if (e.nearMiss) {
      addStat(s, 'pedestrianScares');
      haptics.pattern([40, 30, 40]);
      this.stress.add(tuning.stress.pedestrianClose, 'Pasaste muy cerca de un peatón');
      gameBus.emit('toast', { text: 'Pasaste rozando a un peatón', tone: 'warn' });
    }
    if (e.redRun) {
      addStat(s, 'redLights');
      this.stress.add(tuning.stress.redLight, 'Pasaste en rojo');
      gameBus.emit('toast', { text: 'Te comiste un rojo', tone: 'bad' });
    }
    if (e.redAhead) gameBus.emit('toast', { text: 'Semáforo en rojo: frená antes de la senda', tone: 'info' });
  }

  // Choque según la fuerza: un toque suave es un raspón; uno fuerte, choque con todo.
  crash(strength = 80) {
    const s = this.state;
    if (strength < 40) {
      sfx.scrape();
      haptics.pulse(30);
      this.bus.bump = Math.max(this.bus.bump, 0.35);
      this.stress.add(tuning.stress.curbScrape, 'Lo tocaste');
      return;
    }
    const k = Math.min(1.3, strength / 110);
    addStat(s, 'collisions');
    this.bus.bump = Math.min(1, 0.5 + k * 0.5);
    sfx.crash();
    haptics.pattern([80, 30, 60]);
    this.cameras.main.flash(100, 255, 200, 180);
    this.cameras.main.shake(160, 0.004 * k);
    this.life.debris(this.bus.x, this.bus.y - this.bus.halfL, k);
    this.stress.add(Math.round(tuning.stress.collision * Math.max(0.6, k)), '¡Choque!');
    if (s.onboard.length > 0) this.passengers.onCrash();
  }

  finish(burnout) {
    if (this.state.finished) return;
    this.state.finished = true;
    sfx.engineStop();
    if (burnout) sfx.fail(); else sfx.fanfare();
    this.scene.stop('ui');
    this.scene.start('summary', { state: this.state, burnout });
  }

  cleanup() {
    Object.entries(this.busHandlers || {}).forEach(([event, fn]) => gameBus.off(event, fn));
    if (this.view) this.view.destroy();
    if (this.weather) this.weather.destroy();
    if (this.peds) this.peds.destroy();
    if (this.temper) this.temper.destroy();
    this.scale.off('resize', this.applyLayout, this);
    inputState.reset();
    sfx.engineStop();
  }
}
