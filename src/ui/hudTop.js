import { el, setText, toggle, money, clockText, cssColor, inkFor, esc } from './dom.js';
import { icon } from './icons.js';
import { tuning } from '../data/tuning.js';

const weatherIcons = { wx_sun: 'sun', wx_moon: 'moon', wx_cloud: 'cloud', wx_rain: 'rain' };

// Tablero de arriba: línea, próxima parada con sus metros, tira del tramo, estrés, reloj, propinas y misiones.
export class HudTop {
  constructor(parent, state) {
    const { route, livery } = state;
    const node = el('div', 'top');
    node.innerHTML = `
      <div class="bar">
        <div class="badge" style="background:${cssColor(livery.body)};color:${inkFor(livery.body)};border-color:${cssColor(livery.stripe)}">${route.lineId}<small>${route.leg === 'vuelta' ? 'VUELTA' : 'IDA'}</small></div>
        <div class="sign"><div class="sign-k"><span data-k></span><b data-m></b><span class="who" data-up></span><span class="who" data-down></span></div><div class="sign-n" data-n></div></div>
        <div class="slot"></div>
      </div>
      <div class="strip"><i></i><u style="background:${cssColor(livery.body)}"></u>${route.stops.map((_, i) => `<b style="left:${(i / (route.stops.length - 1)) * 100}%"></b>`).join('')}<span class="me" style="background:${cssColor(livery.body)};color:${inkFor(livery.body)}">${icon('bus')}</span></div>
      <div class="row">
        <div class="pill stress"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" data-face></circle><circle cx="8.3" cy="10" r="1.3" fill="#23273a"/><circle cx="15.7" cy="10" r="1.3" fill="#23273a"/><path data-mouth fill="none" stroke="#23273a" stroke-width="1.6" stroke-linecap="round"/></svg><div class="meter"><i></i></div></div>
        <div class="pill" data-clock>${icon('clock')}<span></span></div>
        <div class="pill" data-tips>${icon('coin')}<span></span></div>
        <div class="pill" data-weather></div>
      </div>
      <div class="pill goal hidden">${icon('star')}<span></span></div>
      <div class="pill favor hidden"></div>`;
    parent.append(node);
    this.slot = node.querySelector('.slot');
    const q = (s) => node.querySelector(s);
    this.kicker = q('[data-k]');
    this.metres = q('[data-m]');
    this.up = q('[data-up]');
    this.down = q('[data-down]');
    this.name = q('[data-n]');
    this.dots = [...node.querySelectorAll('.strip b')];
    this.fill = q('.strip u');
    this.me = q('.strip .me');
    this.stress = q('.stress');
    this.meter = q('.meter i');
    this.face = q('[data-face]');
    this.mouth = q('[data-mouth]');
    this.clock = q('[data-clock]');
    this.tips = q('[data-tips] span');
    this.weather = q('[data-weather]');
    this.goal = q('.goal');
    this.favor = q('.favor');
    this.shown = 0;
    this.goalTimer = 0;
    this.lines = 0;
  }

  update(s, dt) {
    const { stops } = s.route;
    const next = stops[Math.min(s.nextStopIndex, stops.length - 1)];
    const last = s.nextStopIndex >= stops.length - 1;
    const here = s.doorsOpen ? stops[s.stopIndex] : next;
    setText(this.kicker, s.doorsOpen ? 'PARADA' : last ? 'FIN DEL TRAMO' : 'PRÓXIMA');
    setText(this.metres, s.doorsOpen ? `${s.onboard.length}/${tuning.bus.capacity} a bordo` : s.nextMetres < 12 ? 'acá' : `${roundMetres(s.nextMetres)} m`);
    setText(this.name, here.name);
    toggle(this.name, 'long', here.name.length > 23 && here.name.length <= 29);
    toggle(this.name, 'xl', here.name.length > 29);
    this.count(this.up, 'person', s.doorsOpen ? 0 : s.nextWaiting);
    this.count(this.down, 'down', s.doorsOpen ? 0 : s.nextAlighting);
    this.updateStrip(s, stops.length);
    this.updateStress(s, dt);
    this.updateClock(s);
    setText(this.tips, money(s.tips));
    if (s.weather && s.weather.icon !== this.weatherKey) {
      this.weatherKey = s.weather.icon;
      this.weather.innerHTML = icon(s.weather.time === 'dusk' && s.weather.rain < 0.5 && s.weather.dark < 0.5 ? 'dusk' : weatherIcons[s.weather.icon] || 'sun');
    }
    this.updateGoal(s, dt);
    this.updateFavor(s);
  }

  count(node, name, n) {
    if (node.__n === n) return;
    node.__n = n;
    node.innerHTML = n ? `${icon(name)}${n}` : '';
  }

  updateStrip(s, n) {
    const share = Math.max(0, Math.min(1, s.progress / (n - 1))) * 100;
    if (Math.abs((this.share ?? -1) - share) > 0.15) {
      this.share = share;
      this.me.style.left = `${share}%`;
      this.fill.style.width = `${share}%`;
    }
    this.dots.forEach((d, i) => { toggle(d, 'past', i < s.nextStopIndex); toggle(d, 'next', i === s.nextStopIndex); });
  }

  // La cara del chofer: tranquila, seria o a punto de explotar.
  updateStress(s, dt) {
    this.shown += (s.stress - this.shown) * Math.min(1, dt * 6);
    const k = this.shown / tuning.stress.max;
    const step = Math.round(k * 100);
    if (step === this.step) return;
    this.step = step;
    this.meter.style.transform = `scaleX(${Math.max(0.03, k)})`;
    const color = k < 0.4 ? '#46b872' : k < 0.7 ? '#ffc04d' : '#ee6049';
    this.meter.style.backgroundColor = color;
    this.face.setAttribute('fill', color);
    const bend = 3.4 - k * 7;
    this.mouth.setAttribute('d', `M7.8 ${(15.2 - bend * 0.25).toFixed(1)}Q12 ${(15.2 + bend).toFixed(1)} 16.2 ${(15.2 - bend * 0.25).toFixed(1)}`);
    toggle(this.stress, 'hot', k > 0.85);
  }

  updateClock(s) {
    const left = s.deadline - s.elapsed;
    setText(this.clock.lastChild, left >= 0 ? clockText(left) : `+${clockText(-left)}`);
    toggle(this.clock, 'late', left < 0 || s.scheduleDelay > 18);
  }

  // Las misiones pasan de a una; al cumplirse o perderse se quedan un momento.
  updateGoal(s, dt) {
    const list = s.missions || [];
    this.goalTimer -= dt;
    if (this.goalTimer > 0 || !list.length) return;
    this.goalTimer = 4.5;
    this.lines++;
    const open = list.filter((m) => !m.done && !m.failed);
    const done = list.filter((m) => m.done).length;
    this.goal.classList.remove('hidden', 'flash', 'gone');
    if (!open.length) { setText(this.goal.lastChild, `${done} de ${list.length} misiones`); return; }
    const m = open[this.lines % open.length];
    const value = m.def.kind === 'count' || m.def.kind === 'max' ? (m.def.money ? ` ${money(m.progress)}` : ` ${m.progress}/${m.n}`) : '';
    setText(this.goal.lastChild, `${m.text}${value}`);
  }

  goalNews(m, won) {
    this.goalTimer = 4;
    this.goal.classList.remove('hidden', 'flash', 'gone');
    this.goal.classList.add(won ? 'flash' : 'gone');
    setText(this.goal.lastChild, won ? `¡Misión cumplida! ${m.text}` : `Misión perdida: ${m.text}`);
  }

  updateFavor(s) {
    const f = s.favor;
    const key = f ? `${f.def.id}${f.failed}${f.left === null ? '' : Math.max(0, Math.ceil(f.left))}${f.lanes}` : '';
    if (key === this.favorKey) return;
    this.favorKey = key;
    toggle(this.favor, 'hidden', !f);
    if (!f) return;
    toggle(this.favor, 'broken', f.failed);
    const extra = f.left !== null ? ` ${clockText(f.left)}` : f.def.kind === 'lanes' ? ` (${Math.max(0, f.def.limit - f.lanes)})` : '';
    this.favor.innerHTML = `${icon(f.def.icon)}<span>${esc(f.def.short)}${extra} · ${esc(f.passenger.name)}</span>`;
  }
}

function roundMetres(m) {
  return m > 100 ? Math.round(m / 10) * 10 : m;
}
