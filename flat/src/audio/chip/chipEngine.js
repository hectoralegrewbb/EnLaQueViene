// Lo mínimo del motor de audio de Iluminary que necesita ChipPlayer: ondas de pulso y ruidos,
// armados sobre el contexto de audio que ya usa En La Que Viene.

function makePulse(ctx, duty) {
  const size = 48;
  const real = new Float32Array(size);
  const imag = new Float32Array(size);
  for (let n = 1; n < size; n++) {
    real[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty);
    imag[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty));
  }
  return ctx.createPeriodicWave(real, imag);
}

function makeNoise(ctx, seconds, hold = 1) {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let w = 0;
  for (let i = 0; i < n; i++) {
    if (i % hold === 0) w = Math.random() * 2 - 1;
    d[i] = w;
  }
  return buf;
}

export function setWave(e, osc, wave) {
  const pulse = e.pulses[wave];
  if (pulse) osc.setPeriodicWave(pulse);
  else osc.type = wave;
}

export function makeChipEngine(ctx) {
  return {
    ctx,
    noiseWhite: makeNoise(ctx, 2),
    noiseCrunch: makeNoise(ctx, 2, 4),
    pulses: { p12: makePulse(ctx, 0.125), p25: makePulse(ctx, 0.25), p50: makePulse(ctx, 0.5) }
  };
}
