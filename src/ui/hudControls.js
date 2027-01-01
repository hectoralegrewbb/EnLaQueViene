import { el, press, toggle, setText } from './dom.js';
import { icon } from './icons.js';
import { inputState } from '../core/inputState.js';
import { gameBus } from '../core/gameBus.js';
import { haptics } from '../core/haptics.js';
import { sfx } from '../audio/sfx.js';
import { radio } from '../audio/radio.js';

const swipe = 30;
const holdMs = 230;

// Controles: carriles, acelerador y freno abajo; bocina, mate, radio, espejo y automático al costado.
// También se maneja con la calle: deslizar cambia de carril y dejar el dedo apoyado frena.
export class HudControls {
  constructor(parent, { mode, touch, onSeats, pauseSlot }) {
    this.mode = mode;
    this.node = el('div', 'controls');
    this.go = el('div', 'go hidden');
    this.side = el('div', 'side');
    parent.append(this.node, this.go, this.side);
    if (mode === 'wheel') this.buildWheel(); else this.buildLanes(touch);
    this.buildPedals(touch);
    this.buildGo();
    this.buildSide(onSeats);
    pauseSlot.append(this.pause);
    this.gestures = touch && mode !== 'wheel' ? bindStreetGestures(document.getElementById('game')) : null;
  }

  button(cls, iconName, down, up, key = '') {
    const b = el('button', cls, icon(iconName) + (key ? `<kbd>${key}</kbd>` : ''));
    press(b, () => { sfx.unlock(); down(); }, up);
    return b;
  }

  buildLanes(touch) {
    const lane = (dir, name, key) => this.button('ctl lane', name, () => { inputState.shiftLane(dir); haptics.pulse(8); }, null, touch ? '' : key);
    this.laneL = lane(-1, 'left', '←');
    this.laneR = lane(1, 'right', '→');
    this.node.append(this.laneL, this.laneR);
  }

  // Volante: apoyar el dedo y correrlo a los costados.
  buildWheel() {
    const w = el('div', 'ctl wheel', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#e9ecf5" stroke-width="9"/><path d="M12 48h26M62 48h26M50 62v26" stroke="#e9ecf5" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="50" r="13" fill="#ffb84d"/></svg>');
    const art = w.firstChild;
    let id = null;
    const set = (e) => {
      const r = w.getBoundingClientRect();
      const k = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.3));
      inputState.touchSteer = Math.abs(k) < 0.12 ? 0.001 : k;
      art.style.transform = `rotate(${k * 95}deg)`;
    };
    w.addEventListener('pointerdown', (e) => { id = e.pointerId; w.setPointerCapture(id); sfx.unlock(); set(e); });
    w.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => w.addEventListener(ev, () => { id = null; inputState.touchSteer = 0; art.style.transform = 'rotate(0deg)'; }));
    this.node.append(w);
  }

  buildPedals(touch) {
    this.gas = this.button('ctl gas', 'gas', () => { inputState.touchGas = true; haptics.pulse(5); gameBus.emit('boost'); }, () => { inputState.touchGas = false; }, touch ? '' : '↑');
    this.brake = this.button('ctl brake', 'brake', () => { inputState.touchBrake = true; haptics.pulse(9); }, () => { inputState.touchBrake = false; }, touch ? '' : '↓');
    this.node.append(this.gas, this.brake);
  }

  buildGo() {
    this.goBtn = el('button', 'ready', `${icon('doors')}<span>CERRAR Y ARRANCAR</span>`);
    press(this.goBtn, () => { sfx.unlock(); haptics.pulse(18); gameBus.emit('action:depart'); });
    this.goText = this.goBtn.lastChild;
    this.go.append(this.goBtn);
  }

  buildSide(onSeats) {
    const act = (name, event) => this.button('rb', name, () => gameBus.emit(event));
    this.pause = act('pause', 'action:pause');
    this.horn = act('horn', 'action:honk');
    this.mate = act('mate', 'action:mate');
    this.mateWait = el('i', 'wait');
    this.mate.append(this.mateWait);
    this.radio = act('radio', 'action:radio');
    this.seats = this.button('rb', 'seats', onSeats);
    this.seatCount = el('small');
    this.seats.append(this.seatCount);
    this.auto = act('auto', 'action:autoDrive');
    this.driveTag = el('small', 'tag');
    this.auto.append(this.driveTag);
    this.side.append(this.seats, this.horn, this.mate, this.radio, this.auto);
  }

  update(s, visit) {
    const stopped = !!visit && !visit.isTerminal && visit.phase !== 'done';
    const paying = !!s.fareRequest;
    toggle(this.node, 'hidden', stopped || s.finished);
    toggle(this.go, 'hidden', !stopped || paying);
    if (stopped) {
      const ready = s.boardingDone && !s.runner;
      toggle(this.goBtn, 'ready', ready);
      toggle(this.goBtn, 'wait', !ready);
      setText(this.goText, s.runner ? '¿LO ESPERÁS?' : ready ? 'CERRAR Y ARRANCAR' : 'ESTÁN SUBIENDO...');
    }
    toggle(this.brake, 'call', (s.redAhead || s.brakeGuide === 'perfect') && s.speedKmh > 8);
    if (this.laneL) {
      toggle(this.laneL, 'call', !!s.dodge || s.pass < 0);
      toggle(this.laneR, 'call', s.pass > 0);
    }
    toggle(this.horn, 'call', !!s.canGreet);
    toggle(this.radio, 'lit', !!radio.station);
    toggle(this.auto, 'lit', !!s.autoDrive);
    setText(this.driveTag, s.autoDrive ? 'AUTO' : s.cruise ? 'SEMI' : 'MANUAL');
    toggle(this.node, 'manual', !s.cruise && !s.autoDrive);
    setText(this.seatCount, String(s.onboard.length));
    const p = s.mateCooldown > 0 ? Math.ceil((s.mateCooldown / (s.mateMax || 40)) * 100) : 0;
    if (p !== this.mateP) { this.mateP = p; this.mateWait.style.setProperty('--p', `${p}%`); }
    if (this.brakeName !== s.reversing) {
      this.brakeName = s.reversing;
      this.brake.firstChild.outerHTML = icon(s.reversing ? 'reverse' : 'brake');
    }
  }

  destroy() {
    if (this.gestures) this.gestures();
  }
}

// Gestos sobre la calle: deslizar cambia de carril, dejar el dedo frena. Devuelve la función que los suelta.
function bindStreetGestures(target) {
  let touch = null;
  const end = () => {
    if (!touch) return;
    clearTimeout(touch.timer);
    inputState.holdBrake = false;
    touch = null;
  };
  const start = (e) => {
    // si el celular nunca avisó que se levantó el dedo anterior, manda el nuevo: el gesto no puede quedar trabado
    end();
    sfx.unlock();
    const timer = setTimeout(() => { if (touch && !touch.moved) { inputState.holdBrake = true; haptics.pulse(8); } }, holdMs);
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, timer };
  };
  const slide = (e) => {
    const dx = e.clientX - touch.x;
    // frenando con el dedo apoyado hace falta correrlo más, para no cambiar de carril sin querer
    if (Math.abs(dx) < swipe * (inputState.holdBrake ? 1.7 : 1) || Math.abs(dx) < Math.abs(e.clientY - touch.y)) return;
    touch.moved = true;
    touch.x = e.clientX;
    touch.y = e.clientY;
    inputState.shiftLane(Math.sign(dx));
    haptics.pulse(8);
  };
  const mine = (e) => touch && e.pointerId === touch.id;
  const move = (e) => { if (mine(e)) slide(e); };
  // en un celular lento el deslizamiento puede llegar entero recién al levantar el dedo
  const up = (e) => { if (mine(e)) { slide(e); end(); } };
  const cancel = (e) => { if (mine(e)) end(); };
  const list = [['pointerdown', start], ['pointermove', move], ['pointerup', up], ['pointercancel', cancel]];
  list.forEach(([ev, fn]) => target.addEventListener(ev, fn));
  return () => { list.forEach(([ev, fn]) => target.removeEventListener(ev, fn)); end(); };
}
