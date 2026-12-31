// Tamaño del lienzo: dibuja a la resolución real de la pantalla (hasta 2x) y, si el celular no llega
// a mover el juego fluido, baja un escalón solo. La interfaz es HTML y no pierde nitidez.
const steps = [2, 1.5, 1.25, 1];
const slowFrameMs = 25;

const params = new URLSearchParams(window.location.search);
const forced = Number(params.get('dpr')) || 0;

export const viewport = { dpr: 1, width: 0, height: 0, frameMs: 0 };

function measure() {
  viewport.width = Math.max(200, window.innerWidth);
  viewport.height = Math.max(200, window.innerHeight);
}

export function startViewport(quality) {
  measure();
  const real = window.devicePixelRatio || 1;
  viewport.limit = quality === 'low' ? 1.25 : quality === 'high' ? 2 : Math.min(2, Number(quality) || 2);
  viewport.locked = forced > 0 || quality === 'high' || quality === 'low';
  viewport.dpr = forced || Math.max(1, Math.min(real, viewport.limit));
  return viewport;
}

export function scaleConfig() {
  return { mode: Phaser.Scale.NONE, width: Math.round(viewport.width * viewport.dpr), height: Math.round(viewport.height * viewport.dpr), zoom: 1 / viewport.dpr };
}

function apply(game) {
  measure();
  game.scale.setZoom(1 / viewport.dpr);
  game.scale.resize(Math.round(viewport.width * viewport.dpr), Math.round(viewport.height * viewport.dpr));
}

export function bindViewport(game) {
  let timer = 0;
  const later = () => { clearTimeout(timer); timer = setTimeout(() => apply(game), 60); };
  window.addEventListener('resize', later);
  window.addEventListener('orientationchange', later);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', later);
}

// Mira cuánto tarda cada cuadro mientras se maneja y baja la resolución si hace falta.
export class QualityGuard {
  constructor(game, onChange) {
    this.game = game;
    this.onChange = onChange;
    this.wait = 3;
    this.sum = 0;
    this.count = 0;
  }

  update(ms) {
    if (document.hidden || ms > 250) return;
    viewport.frameMs = viewport.frameMs ? viewport.frameMs * 0.98 + ms * 0.02 : ms;
    if (viewport.locked) return;
    this.wait -= ms / 1000;
    if (this.wait > 0) return;
    this.sum += ms;
    this.count++;
    if (this.count < 80) return;
    const avg = this.sum / this.count;
    this.sum = 0;
    this.count = 0;
    const next = steps.find((s) => s < viewport.dpr - 0.01);
    if (avg < slowFrameMs || !next) return;
    viewport.dpr = next;
    this.wait = 3;
    apply(this.game);
    this.onChange(next);
  }
}
