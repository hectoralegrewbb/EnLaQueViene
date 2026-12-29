import { ui, textStyle, drawPanel } from './widgets.js';
import { placeTags } from '../data/lines.js';

// Tarjeta de la próxima parada (pantalla apaisada): lugares reales y qué cambian en el juego.
export class NextStopCard {
  constructor(scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(15);
    this.kicker = scene.add.text(0, 0, 'PRÓXIMA PARADA', textStyle(10, ui.amberText, true)).setDepth(16);
    this.name = scene.add.text(0, 0, '', textStyle(18, ui.white, true)).setDepth(16);
    this.body = scene.add.text(0, 0, '', textStyle(12, ui.muted, false, { lineSpacing: 4 })).setDepth(16);
    this.shownIndex = -1;
  }

  layout(layout) {
    this.l = layout;
    this.enabled = !!layout.info;
    this.shownIndex = -1;
    [this.g, this.kicker, this.name, this.body].forEach((o) => o.setVisible(this.enabled));
  }

  update(state, hidden) {
    if (!this.enabled) return;
    const visible = !hidden;
    [this.g, this.kicker, this.name, this.body].forEach((o) => o.setVisible(visible));
    const index = state.doorsOpen ? state.stopIndex : Math.min(state.nextStopIndex, state.route.stops.length - 1);
    const key = `${index}-${state.doorsOpen}`;
    if (!visible) { this.shownIndex = -1; return; }
    if (key === this.shownIndex) return;
    this.shownIndex = key;
    const stop = state.route.stops[index];
    const r = this.l.info;
    const u = this.l.unit;
    const panel = { x: r.x + u * 0.4, y: r.y + u * 0.4, w: r.w - u * 0.8, h: r.h - u * 0.8 };
    this.g.clear();
    drawPanel(this.g, panel, 0x17141f, ui.border, 5);
    this.kicker.setText(state.doorsOpen ? 'EN LA PARADA' : 'PRÓXIMA PARADA').setFontSize(Math.round(u * 0.62)).setPosition(panel.x + u * 0.6, panel.y + u * 0.5);
    this.name.setText(stop.name).setFontSize(Math.round(u * 1.15)).setPosition(panel.x + u * 0.6, panel.y + u * 1.2);
    const places = stop.places.map((p) => `· ${p.label}`).join('\n');
    const note = stop.places.map((p) => p.note).find(Boolean);
    const hints = stop.tags.map((t) => placeTags[t]?.hint).filter(Boolean).map((h) => `> ${h}`).join('\n');
    const textW = panel.w * 0.6;
    this.name.setWordWrapWidth(textW);
    this.body.setFontSize(Math.round(u * 0.62)).setPosition(panel.x + u * 0.6, panel.y + u * 2.8).setWordWrapWidth(textW);
    // Del texto más completo al más corto, hasta que entre en la tarjeta.
    const options = [
      `${stop.street}\n${places}${note ? `\n\n${note}` : ''}\n\n${hints}`,
      `${stop.street}\n${places}${note ? `\n\n${note}` : ''}`,
      `${stop.street}${note ? `\n\n${note}` : `\n${places}`}`,
      stop.street
    ];
    const bottom = panel.y + panel.h - u * 0.4;
    for (const text of options) {
      this.body.setText(text);
      if (this.body.y + this.body.height <= bottom) break;
    }
  }
}
