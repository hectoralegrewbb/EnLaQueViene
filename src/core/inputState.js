// Estado de entrada unificado: teclado, botones y gestos escriben acá, el colectivo lo lee.
export const inputState = {
  touchGas: false,
  touchBrake: false,
  holdBrake: false,
  touchSteer: 0,
  shift: 0,
  // pide pasar un carril a la izquierda (-1) o a la derecha (1)
  shiftLane(dir) {
    this.shift = Math.max(-2, Math.min(2, this.shift + dir));
  },
  takeShift() {
    const d = Math.sign(this.shift);
    this.shift -= d;
    return d;
  },
  reset() {
    this.touchGas = false;
    this.touchBrake = false;
    this.holdBrake = false;
    this.touchSteer = 0;
    this.shift = 0;
  }
};

export function isTouchDevice() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('touch')) return true;
  if (params.has('pc')) return false;
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}
