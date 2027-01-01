import { loadSave } from '../core/saveData.js';
import { loadLine } from '../data/cityData.js';
import { dailyService, dailyTramo } from '../data/daily.js';
import { radio } from '../audio/radio.js';
import { sfx } from '../audio/sfx.js';
import { haptics } from '../core/haptics.js';
import { CityBackdrop, backdropPlan } from '../world/cityBackdrop.js';
import { el, root } from '../ui/dom.js';
import { onAction } from '../ui/screen.js';
import { goFull } from '../ui/settingsPanel.js';
import { askNewGame } from '../ui/newGameCard.js';
import { nextTramo, tramoDone } from '../core/progress.js';
import { homePage } from '../ui/pages/homePage.js';
import { linesPage } from '../ui/pages/linesPage.js';
import { workshopPage } from '../ui/pages/workshopPage.js';
import { albumPage } from '../ui/pages/albumPage.js';
import { settingsPage } from '../ui/pages/settingsPage.js';

const pages = { home: homePage, lines: linesPage, workshop: workshopPage, album: albumPage, settings: settingsPage };

// Menú: las páginas en HTML van pasando sobre la ciudad real, con un colectivo que la recorre solo.
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  init(data) {
    this.first = (data && data.page) || new URLSearchParams(location.search).get('page') || 'home';
  }

  create() {
    radio.off();
    radio.touched = false;
    this.cameras.main.setBackgroundColor('#262a3b');
    this.backdrop = new CityBackdrop(this, backdropPlan(loadSave()));
    this.open(this.first);
    this.scale.on('resize', this.layout, this);
    this.input.keyboard.on('keydown-ESC', () => (this.asking() ? this.ask.remove() : this.page !== 'home' && this.open('home')));
    this.input.keyboard.on('keydown-ENTER', () => this.page === 'home' && !this.asking() && this.continue());
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.layout, this);
      if (this.node) this.node.remove();
    });
  }

  open(page) {
    // el casete que se estaba escuchando en el taller se corta al cambiar de pantalla
    if (this.page && this.page !== page && radio.station) radio.off();
    const keep = this.node && this.page === page ? this.node.scrollTop : 0;
    if (this.node) this.node.remove();
    this.page = page;
    const ctx = { scene: this, save: loadSave(), refresh: () => this.open(page), drive: (plan) => this.drive(plan) };
    const view = pages[page](ctx);
    this.node = el('section', `screen ${view.cls || ''}`, view.html);
    root().append(this.node);
    const own = view.ready ? view.ready(this.node) : {};
    onAction(this.node, {
      page: (id) => { sfx.unlock(); sfx.click(); this.open(id); },
      continue: () => this.continue(),
      daily: () => this.daily(),
      fresh: () => this.newGame(),
      ...own
    });
    this.node.scrollTop = keep;
    if (page === 'home') this.showNext();
  }

  // Debajo del botón principal: qué tramo toca.
  async showNext() {
    const node = this.node;
    const plan = await this.nextPlan();
    const label = node.querySelector('[data-next]');
    if (label && loadSave().last) label.textContent = `Línea ${plan.line} · ${plan.leg === 'vuelta' ? 'vuelta' : 'ida'} · tramo ${plan.tramo + 1}`;
  }

  layout() {
    this.backdrop.layout();
  }

  // Sigue en el último tramo, o en el siguiente si ya estaba hecho.
  async nextPlan() {
    const save = loadSave();
    const last = save.last || { line: '60', leg: 'ida', tramo: 0 };
    if (!tramoDone(save, last.line, last.leg, last.tramo)) return last;
    try {
      const doc = await loadLine(last.line);
      return nextTramo(last.line, last.leg, last.tramo, doc.legs[last.leg].tramos.length);
    } catch (e) {
      return last;
    }
  }

  async continue() {
    this.drive(await this.nextPlan());
  }

  asking() {
    return !!this.ask && this.ask.isConnected;
  }

  newGame() {
    if (this.asking() || this.leaving) return;
    sfx.unlock();
    sfx.click();
    this.ask = askNewGame(this.node, loadSave(), () => this.drive({ line: '60', leg: 'ida', tramo: 0 }));
  }

  async daily() {
    const service = dailyService();
    let tramo = 0;
    try { tramo = dailyTramo(service, await loadLine(service.line)); } catch (e) { /* el aviso lo da la pantalla de carga */ }
    this.drive({ line: service.line, leg: service.leg, tramo, seed: service.seed, weather: service.weather, service });
  }

  drive(plan) {
    if (this.leaving) return;
    this.leaving = true;
    radio.off();
    if (loadSave().full) goFull(true);
    sfx.unlock();
    sfx.door();
    haptics.pulse(18);
    this.cameras.main.fadeOut(200, 38, 42, 59);
    this.time.delayedCall(210, () => { this.leaving = false; this.scene.start('trip', plan); });
  }

  update(time, delta) {
    this.backdrop.update(Math.min(0.05, delta / 1000));
  }
}
