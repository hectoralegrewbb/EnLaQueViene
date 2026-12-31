import { loadLine, loadTramo, buildRoute } from '../data/cityData.js';
import { lineById } from '../data/lines.js';
import { starRules } from '../data/missions.js';
import { updateSave } from '../core/saveData.js';
import { seedFromUrl } from '../core/rng.js';
import { mountScreen, onAction } from '../ui/screen.js';
import { cssColor, inkFor, esc } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

const minShow = 1500;
const tips = [
  'Seguir de largo está bien si nadie espera ni baja: arriba se ve cuántos hay.',
  'Dejá el dedo apoyado en la calle para frenar suave.',
  'Si acelerás a fondo, frenar de golpe tira a la gente. Soltá antes.',
  'Un mate con el colectivo parado baja mucho el estrés.',
  'El que se queda dormido te da propina si lo despertás en su parada.',
  'Las paradas perfectas seguidas suman cada vez más.',
  'En el Metrobús no hay autos: aprovechá para recuperar tiempo.',
  'Frente a un hospital, la bocina juega en contra.',
  'Cuando pasa otro colectivo, saludalo con la bocina.',
  'Si el inspector sube y todos pagaron, hay premio.',
  'Las casas, las esquinas y los negocios que ves están donde están de verdad.',
  'El motor y los frenos se mejoran en el taller, con el sueldo de cada viaje.'
];

// Antes de salir: muestra el tramo que toca mientras trae el mapa real y arma el recorrido.
export class TripScene extends Phaser.Scene {
  constructor() {
    super('trip');
  }

  init(data) {
    const params = new URLSearchParams(location.search);
    this.plan = {
      line: data.line || params.get('line') || '60',
      leg: data.leg || params.get('leg') || 'ida',
      tramo: data.tramo ?? Number(params.get('tramo') || 0),
      seed: data.seed || seedFromUrl(),
      service: data.service || null,
      aboard: data.aboard || [],
      stress: data.stress ?? null,
      weather: data.weather || null,
      livery: data.livery || null
    };
  }

  async create() {
    this.cameras.main.setBackgroundColor('#262a3b');
    this.alive = true;
    this.events.once('shutdown', () => { this.alive = false; });
    await this.prepare();
  }

  async prepare() {
    const { plan } = this;
    const started = performance.now();
    try {
      const doc = await loadLine(plan.line);
      const count = doc.legs[plan.leg].tramos.length;
      plan.tramo = Math.max(0, Math.min(count - 1, plan.tramo));
      const pending = loadTramo(plan.line, plan.leg, plan.tramo);
      if (!this.alive) return;
      this.show(doc);
      const data = await pending;
      const route = buildRoute(doc, plan.leg, plan.tramo, data);
      const quick = new URLSearchParams(location.search).has('play');
      await new Promise((ok) => setTimeout(ok, quick ? 0 : Math.max(0, minShow - (performance.now() - started))));
      if (!this.alive) return;
      if (!plan.service) updateSave((s) => { s.last = { line: plan.line, leg: plan.leg, tramo: plan.tramo }; });
      this.scene.start('drive', { ...plan, route, data });
    } catch (e) {
      if (this.alive) this.fail(e);
    }
  }

  show(doc) {
    const { plan } = this;
    const line = lineById(plan.line);
    const leg = doc.legs[plan.leg];
    const [a, b, km] = leg.tramos[plan.tramo];
    const stops = leg.stops.slice(a, b + 1).map((s) => s[0]);
    const { body, stripe } = line.livery;
    const tip = tips[Math.floor(Math.random() * tips.length)];
    this.node = mountScreen(this, 'trip center', `
      <div class="card">
        <div class="trip-head"><div class="badge" style="background:${cssColor(body)};color:${inkFor(body)};border-color:${cssColor(stripe)}">${line.id}</div>
          <div><small>${plan.service ? 'SERVICIO DEL DÍA' : `${plan.leg === 'vuelta' ? 'VUELTA' : 'IDA'} · TRAMO ${plan.tramo + 1} DE ${leg.tramos.length}`}</small><h2>${esc(stops[stops.length - 1])}</h2><span>desde ${esc(stops[0])} · ${km.toFixed(1).replace('.', ',')} km · ${stops.length} paradas</span></div></div>
        ${plan.service ? `<p class="twist">${icon('flame')} <b>${esc(plan.service.rule.name)}:</b> ${esc(plan.service.rule.text)}</p>` : ''}
        <ol class="stops">${stops.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="stars3">${starRules.map((r) => `<span>${icon('star')}${esc(r.title)}</span>`).join('')}</div>
        <div class="loadbar"><i></i></div><p class="tip">${esc(tip)}</p>
      </div>`);
  }

  fail() {
    if (this.node) this.node.remove();
    this.node = mountScreen(this, 'center', `<div class="card"><h2>El mapa no llegó</h2><p>No pude descargar este tramo del recorrido. Fijate la conexión y probá otra vez.</p>
      <div class="acts two"><button class="btn main" data-go="retry">Reintentar</button><button class="btn" data-go="back">Volver</button></div></div>`);
    onAction(this.node, { retry: () => { this.node.remove(); this.prepare(); }, back: () => this.scene.start('title', { page: 'lines' }) });
  }
}
