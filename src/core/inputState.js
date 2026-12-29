// Estado de entrada unificado: teclado y botones táctiles escriben acá, el colectivo lo lee.
export const inputState = {
  gas: false,
  brake: false,
  left: false,
  right: false,
  touchGas: false,
  touchBrake: false,
  touchLeft: false,
  touchRight: false,
  touchSteer: 0,
  usingTouch: false,
  reset() {
    this.gas = this.brake = this.left = this.right = false;
    this.touchGas = this.touchBrake = this.touchLeft = this.touchRight = false;
    this.touchSteer = 0;
  }
};

export function isTouchDevice() {
  const params = new URLSearchParams(window.location.search);
  if (params.has('touch')) return true;
  if (params.has('pc')) return false;
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}
