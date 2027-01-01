import { tuning } from '../data/tuning.js';
import { lineById, lineCatalog } from '../data/lines.js';
import { upgradeMods } from '../data/workshop.js';
import { gameBus } from '../core/gameBus.js';
import { inputState } from '../core/inputState.js';
import { createRng } from '../core/rng.js';
import { createRunState, addStat } from '../core/runState.js';
import { loadSave } from '../core/saveData.js';
import { viewport, QualityGuard } from '../core/viewport.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';
import { makeBusTexture } from '../art/vehicleArt.js';
import { makeCarFleet } from '../art/carFactory.js';
import { makeStreetTextures } from '../art/streetArt.js';
import { zoneBase } from '../world/cityPalette.js';
import { CityWorld } from '../world/cityWorld.js';
import { WorldView } from '../world/worldView.js';
import { useFareTable } from '../systems/fareSystem.js';
import { BusController } from '../systems/busController.js';
import { DriveInput, frozenInput } from '../systems/driveInput.js';
import { TripClock } from '../systems/tripClock.js';
import { TrafficSystem } from '../systems/trafficSystem.js';
import { SideTraffic } from '../systems/sideTraffic.js';
import { BusNeon } from '../systems/busNeon.js';
import { unlockedSongs } from '../core/progress.js';
import { CrossTraffic } from '../systems/crossTraffic.js';
import { RailwaySystem } from '../systems/railwaySystem.js';
import { StreetLife } from '../systems/streetLife.js';
import { StreetEvents } from '../systems/streetEvents.js';
import { Pedestrians } from '../systems/pedestrians.js';
import { WeatherSystem } from '../systems/weatherSystem.js';
import { StressSystem } from '../systems/stressSystem.js';
import { TemperSystem } from '../systems/temperSystem.js';
import { PassengerSystem } from '../systems/passengerSystem.js';
import { InspectionSystem } from '../systems/inspectionSystem.js';
import { StopSystem } from '../systems/stopSystem.js';
import { MissionSystem } from '../systems/missionSystem.js';
import { FavorSystem } from '../systems/favorSystem.js';
import { RegularsSystem } from '../systems/regularsSystem.js';
import { TalkSystem } from '../systems/talkSystem.js';
import { ChatterSystem } from '../systems/chatterSystem.js';
import { AlbumSystem } from '../systems/albumSystem.js';
import { RadioNews } from '../systems/radioNews.js';
import { BrakeGuide } from '../systems/brakeGuide.js';
import { BusEmotes } from '../systems/busEmotes.js';
import { AutoPilot } from '../systems/autoPilot.js';
import { Incidents } from '../systems/incidents.js';
import { TripWallet } from '../systems/tripWallet.js';
import { GameHud } from '../ui/gameHud.js';

const approachUnits = 470;

// Escena principal: maneja el colectivo por un tramo del mapa real.
// trip: { route, data, seed, weather, service, aboard, stress } lo arma tripScene.
export class DriveScene extends Phaser.Scene {
  constructor() {
    super('drive');
  }

  init(data) {
    this.trip = data;
  }

  create() {
    const params = new URLSearchParams(location.search);
    const { route, data, seed } = this.trip;
    this.save = loadSave();
    this.rng = createRng(seed);
    const sub = (salt) => createRng(((seed * 31 + salt) >>> 0) + 1);
    useFareTable(route.fare);
    this.state = createRunState(route, this.trip);
    this.registry.set('run', this.state);
    this.makeVehicles(route);
    this.world = new CityWorld(this, route, data);
    // ?desde=1200 arranca el colectivo en ese punto del tramo (solo para pruebas)
    const from = Number(params.get('desde')) || Math.max(80, this.world.stopS[0] - approachUnits);
    this.bus = new BusController(this, tuning.world.laneCenters[2] + 1.5, -from, upgradeMods(this.save));
    this.bus.speed = 90;
    this.state.busY = this.bus.y;
    this.view = new WorldView(this, this.world, this.bus);
    this.buildSystems(sub);
    this.setupControls(params);
    this.bindEvents();
    this.applyLayout();
    this.scale.on('resize', this.applyLayout, this);
    this.shake = 0;
    this.hud = new GameHud(this);
    this.guard = new QualityGuard(this.game, () => gameBus.emit('quality'));
    this.scene.launch('fx');
    this.scene.bringToTop('fx');
    sfx.engineStart();
    this.cameras.main.fadeIn(420, 29, 32, 48);
    this.events.once('shutdown', () => this.cleanup());
    radio.setStations(unlockedSongs(this.save));
    this.startRadio();
  }

  // El colectivo con sus adornos, la flota de autos de esta partida y colectivos de otras líneas.
  makeVehicles(route) {
    makeStreetTextures(this);
    const line = lineById(route.lineId);
    const livery = this.trip.livery || (line.altLiveries && this.rng.chance(0.5) ? this.rng.pick(line.altLiveries) : line.livery);
    this.state.livery = livery;
    makeBusTexture(this, 'bus', livery, this.save.decoOn);
    this.fleet = makeCarFleet(this, createRng(this.rng.int(1, 1e9)));
    this.otherBuses = lineCatalog.filter((l) => l.id !== route.lineId).map((l) => `bus_${l.id}`);
  }

  buildSystems(sub) {
    const { state, world, rng, bus } = this;
    this.stress = new StressSystem(state);
    this.passengers = new PassengerSystem(state, rng, this.stress);
    this.regulars = new RegularsSystem({ state, rng: sub(5), passengers: this.passengers, stress: this.stress });
    if (state.route.tramo > 0 && !state.onboard.length) this.passengers.prefill(rng.int(4, 9));
    this.inspection = new InspectionSystem(state, this.passengers, this.stress);
    this.stops = new StopSystem({ scene: this, state, world, passengers: this.passengers, stress: this.stress, inspection: this.inspection, rng: sub(9) });
    this.missions = new MissionSystem(state, sub(11));
    this.traffic = new TrafficSystem(this, rng, world);
    this.traffic.fleet = this.fleet;
    this.traffic.otherBuses = this.otherBuses;
    this.traffic.placeParked(sub(13));
    this.sideTraffic = new SideTraffic(this, world, sub(17));
    this.life = new StreetLife(this, world, sub(19));
    this.rail = new RailwaySystem(this, world, sub(23));
    this.life.addRailways(this.rail.list);
    this.crossTraffic = new CrossTraffic(this, world, this.life, sub(29));
    this.peds = new Pedestrians(this, world, this.life, sub(31));
    this.traffic.peds = this.peds;
    this.clock = new TripClock(state, world, this.life.lights.filter((l) => !l.wave).length);
    this.clock.setStart(-bus.y);
    this.weather = new WeatherSystem(this, state, sub(37));
    this.temper = new TemperSystem(state, sub(41));
    this.favors = new FavorSystem({ state, rng: sub(43), stress: this.stress, world });
    this.talk = new TalkSystem({ state, rng: sub(47), stress: this.stress, favors: this.favors, regulars: this.regulars });
    this.chatter = new ChatterSystem({ state, rng: sub(53), world });
    this.album = new AlbumSystem({ state, world });
    this.radioNews = new RadioNews(state, sub(59), this.stress, this.passengers, this.traffic);
    this.surprises = new StreetEvents({ state, rng: sub(61), traffic: this.traffic, stress: this.stress });
    this.incidents = new Incidents({ scene: this, state, stress: this.stress, passengers: this.passengers, life: this.life, bus });
    this.wallet = new TripWallet(state);
    this.brakeGuide = new BrakeGuide(this);
    this.emotes = new BusEmotes(this, state, bus);
    this.neon = new BusNeon(this, state, bus, this.save.neon);
  }

  setupControls(params) {
    this.driveInput = new DriveInput(this, { lanes: this.save.controls !== 'wheel' });
    this.autoPilot = params.has('auto') ? new AutoPilot(this, { hurry: params.get('auto') === 'apurado', pedals: params.get('auto') === 'manual' }) : null;
    // manejo automático elegido por el jugador: maneja solo, los pasajeros siguen siendo tuyos
    this.driveAssist = new AutoPilot(this, { handlePeople: false });
    this.setDriveMode(params.get('conduccion') || this.save.drive);
    // ?speed=4 acelera la simulación (solo para pruebas)
    this.timeScale = Math.max(1, Math.min(8, Number(params.get('speed')) || 1));
    this.tweens.timeScale = this.timeScale;
    this.time.timeScale = this.timeScale;
    inputState.reset();
  }

  bindEvents() {
    this.busHandlers = {
      'action:honk': () => this.honk(),
      'action:mate': () => this.mate(),
      'action:autoDrive': () => this.toggleAutoDrive(),
      driveMode: (mode) => this.setDriveMode(mode),
      'action:radio': () => this.setStation(() => radio.next()),
      'action:station': (id) => this.setStation(() => radio.tune(id)),
      'action:answer': (value) => this.stops.answer(value),
      'action:talk': (index) => this.talk.answer(index),
      'action:depart': () => this.stops.requestDepart(this.bus),
      'action:pause': () => this.togglePause(),
      'action:quit': () => this.quit(),
      'action:restart': () => this.restart(),
      'action:passenger': (p) => this.passengers.interact(p, { doorsOpen: this.state.doorsOpen, stopIndex: this.state.stopIndex, requestAlight: (pp) => this.stops.requestAlight(pp) }),
      legComplete: () => this.arrive()
    };
    Object.entries(this.busHandlers).forEach(([event, fn]) => gameBus.on(event, fn));
    this.events.on('trafficEvent', (e) => { if (e.type === 'cutIn') gameBus.emit('chatter', { topic: 'cutIn' }); });
    this.onHidden = () => { if (document.hidden && !this.state.paused && !this.state.finished && !this.autoPilot) this.togglePause(true); };
    document.addEventListener('visibilitychange', this.onHidden);
  }

  startRadio() {
    if (radio.station || radio.touched || !this.save.sound) return;
    radio.touched = true;
    this.time.delayedCall(1200, () => this.setStation(() => { radio.play(0); return radio.station; }));
  }

  applyLayout() {
    const w = this.scale.width;
    const h = this.scale.height;
    const portrait = h >= w;
    this.portrait = portrait;
    // vertical: entra el ancho de la calle; apaisado: entra un largo fijo de avenida
    this.view.baseZoom = portrait ? w / tuning.world.viewWidth : h / 452;
    // el colectivo va por debajo del medio: en vertical, justo arriba de los botones
    this.busShare = portrait ? 0.13 : 0.2;
    // en un celular apaisado el cobro ocupa la derecha: en la parada la vista se corre para que se vean el colectivo y la gente
    this.stopShift = !portrait && window.innerHeight < 500 ? (w / this.view.baseZoom) * 0.16 : 0;
    this.viewAhead = (h / this.view.baseZoom) * (0.5 + this.busShare + 0.1);
  }

  updateCamera(dt) {
    const zoomed = this.stops.visit ? 1.16 : 1.03 - Math.min(0.21, Math.max(0, this.bus.speed) / 1620);
    const height = this.scale.height / this.view.baseZoom;
    this.shake = Math.max(0, this.shake - dt * 22);
    this.view.tick(dt, { ahead: height * this.busShare + Math.max(0, this.bus.speed) * 0.12, shake: this.shake + this.bus.bump * 2, zoom: zoomed, side: this.stops.visit ? this.stopShift : 0 });
    this.state.viewShift = this.view.shift * this.cameras.main.zoom;
    const tint = zoneBase[this.world.segmentAt(this.bus.y).zone] ?? zoneBase[0];
    if (tint !== this.tint) { this.tint = tint; this.cameras.main.setBackgroundColor(tint); }
  }

  honk() {
    const s = this.state;
    if (s.finished || s.paused) return;
    sfx.unlock();
    if (s.rule.noHonk) {
      sfx.click();
      gameBus.emit('toast', { text: 'La bocina está rota: hoy se frena', tone: 'warn' });
      return;
    }
    if (this.save.decoOn.includes('bocina')) sfx.hornSong(); else sfx.horn();
    haptics.pulse(25);
    gameBus.emit('honked');
    if (this.surprises.greet()) return;
    const now = this.time.now / 1000;
    s.honkLog = s.honkLog.filter((t) => now - t < 8);
    s.honkLog.push(now);
    addStat(s, 'honks');
    if (this.world.isQuiet(this.bus.y)) {
      this.stress.add(tuning.stress.honkInQuiet, 'Bocina frente al hospital');
      return;
    }
    if (s.honkLog.length > 3) {
      this.stress.add(tuning.stress.honkSpam, 'Se quejan de la bocina');
      return;
    }
    this.life.scare(this.bus);
    this.peds.scare(this.bus);
    if (this.traffic.honk(this.bus)) this.stress.relieve(tuning.stress.honkRelief, 'Bocinazo');
  }

  // Conducción. manual: mandan los pedales. semi: anda solo; vos elegís carril, frenás y lo apurás. auto: maneja él y vos atendés.
  setDriveMode(mode) {
    this.state.cruise = mode !== 'manual';
    this.state.autoDrive = mode === 'auto';
    inputState.reset();
  }

  // El botón del costado prende y apaga el automático en el momento; al apagarlo vuelve a manual o semi, lo que tengas elegido.
  toggleAutoDrive() {
    const s = this.state;
    if (s.finished) return;
    s.autoDrive = !s.autoDrive;
    if (s.autoDrive) inputState.reset();
    haptics.pulse(12);
    sfx.click();
    gameBus.emit('autoDrive', { on: s.autoDrive });
    gameBus.emit('toast', { text: s.autoDrive ? 'Automático: vos atendé a los pasajeros. La experiencia rinde menos' : s.cruise ? 'Semi: anda solo y vos elegís carril y frenás' : 'Manual: vos acelerás y frenás', tone: 'info' });
  }

  setStation(change) {
    sfx.unlock();
    radio.touched = true;
    const station = change();
    haptics.pulse(8);
    gameBus.emit('radio', { station });
  }

  mate() {
    const s = this.state;
    if (s.finished || s.paused) return;
    if (s.mateCooldown > 0 || Math.abs(this.bus.speed) > 8) {
      gameBus.emit('toast', { text: s.mateCooldown > 0 ? 'El termo está vacío: esperá un rato' : 'El mate se toma con el colectivo parado', tone: 'warn' });
      return;
    }
    s.mateMax = tuning.stress.mateCooldown * (this.bus.mods.mate || 1);
    s.mateCooldown = s.mateMax;
    sfx.calm();
    this.stress.relieve(tuning.stress.mateRelief, 'Un mate');
    gameBus.emit('mate');
  }

  togglePause(force) {
    const s = this.state;
    if (s.finished) return;
    s.paused = force === true ? true : !s.paused;
    this.tweens.timeScale = s.paused ? 0 : this.timeScale;
    this.time.paused = s.paused;
    if (s.paused) sfx.engineStop(); else sfx.engineStart();
    inputState.reset();
    if (!s.paused) this.save = loadSave();
    gameBus.emit('paused', { on: s.paused });
  }

  readInput(dt) {
    const s = this.state;
    if (s.finished) return frozenInput;
    const input = this.driveInput.read();
    input.cruise = s.cruise;
    if (this.autoPilot) return this.autoPilot.input(dt);
    if (s.autoDrive) {
      // como el control de crucero de un auto: tocar un pedal o un carril te devuelve el mando en el acto
      if (!input.gas && !input.brake && !input.shift && !input.left && !input.right && !input.steer) return this.driveAssist.input(dt);
      this.toggleAutoDrive();
    }
    return input;
  }

  update(time, deltaMs) {
    const s = this.state;
    const dt = Math.min(0.05, deltaMs / 1000);
    if (!s.paused) {
      for (let i = 0; i < this.timeScale; i++) this.step(dt);
      sfx.engineSet(Math.abs(this.bus.speed) / (tuning.bus.cruiseSpeed * tuning.bus.boost), this.bus.throttleLevel > 0.5);
      this.reverseBeep(dt);
      this.updateCamera(dt);
      this.guard.update(deltaMs);
    }
    this.hud.update(s, dt);
  }

  step(dt) {
    const s = this.state;
    if (s.finished) return;
    const { bus, world } = this;
    const path = world.path;
    const sNow = -bus.y;
    s.busY = bus.y;
    this.clock.update(dt, sNow);
    if (s.autoDrive) s.stats.autoSeconds += dt;
    s.mateCooldown = Math.max(0, s.mateCooldown - dt);
    bus.canReverse = !s.doorsOpen && !s.autoDrive && !this.autoPilot && this.needsReverse();
    const input = this.readInput(dt);
    if (!input.lanes) bus.assistX = this.assistLane();
    const laneBefore = bus.goalLane;
    const zone = world.zoneAt(bus.y);
    const events = bus.update(dt, input, { cap: Math.min(path.speedCapAt(sNow), this.followSpeed(), this.easeToStop(input)), speed: zone.speed, flow: !!zone.flow, hold: !!this.stops.visit, wait: this.waitsAtLight(), stress: this.stress.ratio });
    if (bus.goalLane !== laneBefore) { sfx.lane(); gameBus.emit('laneChange'); }
    this.updateTurns(sNow);
    this.incidents.update(dt);
    if (events.hardBrake) this.incidents.hardBrake();
    if (events.curbScrape) this.incidents.scrape();
    this.updateStreet(dt);
    this.stops.update(dt, bus);
    this.updatePeople(dt);
    this.readouts(zone, input);
    if (sNow > world.length - 40 && !this.stops.visit) this.arrive();
  }

  // Freno asistido: en semi y auto acompaña al auto que va adelante en el mismo carril. Con los estacionados no ayuda.
  followSpeed() {
    const alone = this.state.autoDrive || !!this.autoPilot;
    if (!alone && (!this.state.cruise || this.save.follow === false)) return 999;
    const { bus } = this;
    const reach = 150 + Math.max(0, bus.speed - 180) * 0.9;
    // en automático deja más distancia: alguno siempre clava los frenos
    const room = alone ? 12 + Math.max(0, bus.speed) * 0.4 : 12;
    let cap = 999;
    this.traffic.cars.forEach((c) => {
      const gap = bus.y - bus.halfL - (c.y + c.h / 2);
      const side = Math.min(Math.abs(c.x - bus.x), Math.abs(c.targetX - bus.x));
      if (gap < -6 || gap > reach || side > (c.w + bus.halfW * 2) / 2 - 2) return;
      cap = Math.min(cap, Math.max(0, c.speed + (gap - room) * 1.5));
    });
    return cap;
  }

  // En ruta y autopista levanta el pie antes de una parada con gente, como en las esquinas. Acelerando, no.
  easeToStop(input) {
    const s = this.state;
    const slow = tuning.bus.cruiseSpeed;
    if (input.gas || !input.cruise || s.nextStopNeeded === false || !(s.stopDistance > 0 && s.stopDistance < 1100)) return 999;
    return Math.sqrt(slow * slow + 160 * Math.max(0, s.stopDistance - 420));
  }

  // La marcha atrás aparece solo cuando sirve: te pasaste un poco de la parada o quedaste contra algo.
  needsReverse() {
    const { bus, state: s } = this;
    const past = s.stopDistance < -8 && s.stopDistance > -tuning.bus.dockWindow - 8;
    return past || this.traffic.parked.some((c) => Math.abs(c.x - bus.x) < 22 && bus.y - bus.halfL - (c.y + c.h / 2) < 16 && c.y < bus.y);
  }

  // Parado delante de un rojo, el colectivo espera solo hasta el verde.
  waitsAtLight() {
    const { bus } = this;
    if (bus.speed > 6) return false;
    const line = this.peds.holdLine(bus);
    return line !== null && bus.y - bus.halfL - line < 95;
  }

  updateStreet(dt) {
    const { bus, world } = this;
    const hit = this.traffic.update(dt, bus);
    this.life.update(dt, bus, this.traffic);
    this.rail.update(dt, bus);
    this.incidents.pedestrians(this.peds.update(dt, bus));
    this.weather.update(dt, bus, this.traffic, world);
    this.sideTraffic.update(dt, bus);
    if (this.crossTraffic.update(dt, bus)) this.incidents.crossHit();
    this.surprises.update(dt, bus);
    this.emotes.update(dt);
    this.neon.update(dt);
    if (hit.crash) this.incidents.crash(hit.strength);
  }

  updatePeople(dt) {
    const s = this.state;
    this.missions.update();
    this.inspection.update(dt);
    this.passengers.update(dt);
    this.favors.update(dt);
    this.talk.update(dt);
    this.chatter.update(dt);
    this.album.update();
    this.stress.update(dt, { problemAboard: this.passengers.hasProblemAboard() });
    this.temper.update(dt);
    this.radioNews.update(dt);
    const req = s.fareRequest;
    if (!req) return;
    req.waited += dt;
    if (req.waited < tuning.boarding.fareTimeout) return;
    req.waited = 0;
    this.stress.add(2, `${req.passenger.name} se impacienta`);
    gameBus.emit('fareWaiting', req);
  }

  // Lo que lee la interfaz.
  readouts(zone, input) {
    const { state: s, bus, world } = this;
    const stopY = world.stopYs[s.nextStopIndex];
    s.brakeGuide = this.brakeGuide.update(this.stepDt || 1 / 60, bus, s, stopY === undefined ? null : stopY, !!this.stops.visit);
    s.speedKmh = Math.round(Math.abs(bus.speed) * tuning.bus.kmhPerUnit);
    // el rebote contra un auto no cuenta como marcha atrás
    s.reversing = bus.speed < -0.5 && bus.braking;
    s.street = world.streetAt(bus.y);
    s.zoneName = zone.name;
    s.quiet = world.isQuiet(bus.y);
    s.progress = world.progressAt(bus.y);
    s.nextMetres = stopY === undefined ? 0 : Math.max(0, Math.round((bus.y - stopY) / tuning.world.unitsPerMeter));
    s.redAhead = this.peds.holdLine(bus) !== null;
    // estacionado adelante en el carril: se marca la flecha para esquivarlo
    const reach = 90 + Math.max(0, bus.speed) * 1.25;
    s.dodge = bus.goalLane === 2 && this.traffic.parked.some((c) => c.y < bus.y && bus.y - bus.halfL - (c.y + c.h / 2) < reach);
    s.pass = input.gas && input.lanes ? this.passSide() : 0;
  }

  // Acelerás y no avanza porque tenés un auto adelante: por qué lado hay lugar para pasarlo (-1, 1 o 0).
  passSide() {
    const { bus } = this;
    if (this.stops.visit || this.followSpeed() > bus.speed + 30) return 0;
    const lanes = tuning.world.laneCenters;
    const free = (lane) => lanes[lane] !== undefined && !this.driveAssist.laneBusy(lanes[lane]);
    return free(bus.goalLane - 1) ? -1 : free(bus.goalLane + 1) ? 1 : 0;
  }

  // El colectivo dobla solo: aviso con la flecha, el giro puesto y el nombre de la calle nueva.
  updateTurns(sNow) {
    const next = this.world.path.nextTurn(sNow);
    this.bus.cornerSignal = next && next.sStart - sNow < 260 ? next.sgn : 0;
    if (!next || next.announced || next.sStart - sNow > tuning.corners.announceAhead) return;
    next.announced = true;
    gameBus.emit('turnAhead', { dir: next.sgn, street: next.street });
    if (Math.random() < 0.3) this.time.delayedCall(2600, () => gameBus.emit('chatter', { topic: 'corner' }));
  }

  assistLane() {
    const { bus } = this;
    const lanes = tuning.world.laneCenters;
    const near = (x) => lanes.reduce((best, lane) => (Math.abs(lane - x) < Math.abs(best - x) ? lane : best), lanes[0]);
    const wanted = near(bus.x + bus.lateral * 0.25);
    const here = near(bus.x);
    if (wanted === here) return wanted;
    const beside = this.traffic.obstacles().some((c) => Math.abs(c.x - wanted) < 16 && Math.abs(c.y - bus.y) < bus.halfL * 2 + 24);
    return beside ? here : wanted;
  }

  // Pitido de marcha atrás.
  reverseBeep(dt) {
    if (!this.state.reversing) { this.beepTimer = 0; return; }
    this.beepTimer = (this.beepTimer || 0) - dt;
    if (this.beepTimer > 0) return;
    this.beepTimer = 0.55;
    sfx.reverse();
  }

  arrive() {
    const s = this.state;
    if (s.finished) return;
    s.finished = true;
    this.clock.settle();
    this.missions.finish();
    if (s.lateSeconds <= 0) gameBus.emit('arrived', { onTime: true });
    sfx.engineStop();
    sfx.fanfare();
    const travellers = this.passengers.travellers();
    this.time.delayedCall(1500 / this.timeScale, () => {
      this.cameras.main.fadeOut(320, 29, 32, 48);
      this.time.delayedCall(340, () => this.scene.start('summary', { state: s, trip: this.trip, travellers }));
    });
  }

  restart() {
    this.scene.start('drive', { ...this.trip, aboard: [], stress: null });
  }

  quit() {
    radio.off();
    radio.touched = false;
    this.scene.start('title', { page: 'lines' });
  }

  cleanup() {
    Object.entries(this.busHandlers).forEach(([event, fn]) => gameBus.off(event, fn));
    document.removeEventListener('visibilitychange', this.onHidden);
    this.scale.off('resize', this.applyLayout, this);
    [this.hud, this.view, this.world, this.weather, this.peds, this.temper, this.favors, this.talk, this.chatter, this.album, this.stops, this.wallet, this.emotes, this.neon]
      .forEach((x) => x && x.destroy && x.destroy());
    this.scene.stop('fx');
    this.time.paused = false;
    inputState.reset();
    sfx.engineStop();
  }
}
