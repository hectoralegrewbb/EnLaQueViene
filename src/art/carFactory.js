import { makeTexture, shade, mix, palette } from './pixelCanvas.js';

// Fábrica de autos al azar: en cada partida se arma una flota nueva combinando modelo, color y detalles.
// Vista desde arriba, el frente mira hacia arriba, mismo estilo flat que el resto.

const commonColors = [0xf3efe4, 0xc9ccd4, 0x8d929e, 0x4a4f5e, 0x2a2d3a, 0xe8e2d0];
const models = {
  sedan: { w: 16, h: 28, w8: 30, hood: 7, glass: 4.2, rear: 3.2 },
  hatch: { w: 15, h: 24, w8: 22, hood: 6, glass: 4, rear: 3 },
  coupe: { w: 15, h: 26, w8: 10, hood: 8, glass: 4.4, rear: 2.6 },
  wagon: { w: 16, h: 30, w8: 12, hood: 7, glass: 4.2, rear: 3.2, long: true },
  suv: { w: 17, h: 30, w8: 16, hood: 6.5, glass: 4.6, rear: 3.6, tall: true },
  pickup: { w: 17, h: 32, w8: 10, hood: 7, glass: 4.4, rear: 0, bed: true }
};

function hsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return (f(0) << 16) | (f(8) << 8) | f(4);
}

function carColor(rng) {
  if (rng.chance(0.55)) return rng.pick(commonColors);
  return hsl(rng.range(0, 360), rng.range(0.35, 0.75), rng.range(0.35, 0.62));
}

function drawBody(p, m, body, roof, o) {
  const { w, h } = m;
  p.round(shade(body, -36), 0.5, 0.5, w - 1, h - 1, m.tall ? 3 : 4);
  p.round(body, 1.2, 0.8, w - 2.4, h - 2, m.tall ? 2.6 : 3.5);
  p.round(mix(body, 0xffffff, 0.18), 2.5, 2, w - 5, m.hood - 3, 2);
  // parabrisas
  p.round(palette.glass, 2, m.hood, w - 4, m.glass, [2, 2, 0.5, 0.5]);
  p.poly(palette.glassLight, [3.5, m.hood + 0.6, 6.5, m.hood + 0.6, 5, m.hood + m.glass - 0.6, 3, m.hood + m.glass - 0.6]);
  const roofTop = m.hood + m.glass;
  const roofEnd = m.bed ? h * 0.55 : h - 4 - m.rear - (m.long ? 1 : 2);
  p.round(roof, 2.2, roofTop, w - 4.4, roofEnd - roofTop, 1.5);
  if (o.sunroof) p.round(palette.glass, w / 2 - 2.5, roofTop + 2, 5, 3.4, 0.8);
  if (o.rack) {
    p.rect(0x3a3f52, 3, roofTop + 2, w - 6, 0.8);
    p.rect(0x3a3f52, 3, roofEnd - 3, w - 6, 0.8);
  }
  if (o.box) p.round(shade(roof, -40), 3.5, roofTop + 1.5, w - 7, (roofEnd - roofTop) * 0.7, 2);
  if (o.stripes) {
    p.rect(o.stripes, w / 2 - 2.2, 1, 1.2, m.hood - 1);
    p.rect(o.stripes, w / 2 + 1, 1, 1.2, m.hood - 1);
    p.rect(o.stripes, w / 2 - 2.2, roofTop, 1.2, roofEnd - roofTop);
    p.rect(o.stripes, w / 2 + 1, roofTop, 1.2, roofEnd - roofTop);
  }
  if (m.bed) {
    p.round(shade(body, -30), 2, roofEnd + 0.8, w - 4, h - roofEnd - 3, 1);
    p.round(shade(body, -48), 3, roofEnd + 1.8, w - 6, h - roofEnd - 5, 0.8);
    if (o.cargo) p.round(o.cargo, 3.5, roofEnd + 2.8, w - 7, (h - roofEnd - 7) * 0.7, 1);
  } else {
    p.round(palette.glass, 2, roofEnd, w - 4, m.rear, [0.5, 0.5, 2, 2]);
  }
  // puerta de otro color: un clásico de la calle
  if (o.patch) p.rect(o.patch, o.patchSide ? w - 2.4 : 1.2, roofTop + 1, 1.2, 6);
  if (o.spoiler) p.round(shade(body, -50), 2, h - 3, w - 4, 1.2, 0.5);
  p.round(0xfff1b8, 2, 0.6, 2.6, 1.2, 0.6);
  p.round(0xfff1b8, w - 4.6, 0.6, 2.6, 1.2, 0.6);
  p.round(0xf0584a, 2, h - 1.8, 2.6, 1.2, 0.6);
  p.round(0xf0584a, w - 4.6, h - 1.8, 2.6, 1.2, 0.6);
  // espejos
  p.round(shade(body, -40), -0.2, m.hood + 0.5, 1.4, 1.6, 0.5);
  p.round(shade(body, -40), w - 1.2, m.hood + 0.5, 1.4, 1.6, 0.5);
}

function makeCar(scene, key, rng) {
  const kind = rng.weighted(Object.fromEntries(Object.entries(models).map(([k, m]) => [k, m.w8])));
  const m = models[kind];
  const body = carColor(rng);
  const roof = rng.chance(0.15) ? rng.pick([0x2a2d3a, 0xf3efe4]) : shade(body, -22);
  const o = {
    sunroof: !m.bed && rng.chance(0.15),
    rack: rng.chance(kind === 'suv' || kind === 'wagon' ? 0.45 : 0.08),
    box: rng.chance(0.05),
    stripes: rng.chance(kind === 'coupe' ? 0.35 : 0.04) ? rng.pick([0xf3efe4, 0x2a2d3a, 0xf2c21c]) : null,
    patch: rng.chance(0.08) ? carColor(rng) : null,
    patchSide: rng.chance(0.5),
    spoiler: rng.chance(kind === 'coupe' || kind === 'hatch' ? 0.25 : 0.03),
    cargo: rng.chance(0.6) ? rng.pick([0x8a6a3c, 0x6b8f3a, 0x3f6fa8, 0xc9ccd4]) : null
  };
  makeTexture(scene, key, m.w, m.h, (p) => drawBody(p, m, body, roof, o));
  return key;
}

function makeTaxi(scene, key, rng) {
  const m = rng.chance(0.7) ? models.sedan : models.hatch;
  makeTexture(scene, key, m.w, m.h, (p) => {
    drawBody(p, m, 0x2f3242, 0xf6c453, {});
    const y = m.hood + m.glass + 2.5;
    p.round(0x2a2d3e, m.w / 2 - 3, y, 6, 2.4, 1);
    p.round(rng.chance(0.5) ? 0xfff1b8 : 0xf0584a, m.w / 2 - 2.2, y + 0.6, 4.4, 1.2, 0.6);
  });
  return key;
}

const vanBrands = [[0xf3efe4, 0xe8604a], [0xf3efe4, 0x2f6fd6], [0xf2c21c, 0x2a2d3a], [0xe8e2d0, 0x2f9a5c], [0xc9ccd4, 0xc94f7c]];
function makeVan(scene, key, rng) {
  const [body, band] = rng.chance(0.6) ? rng.pick(vanBrands) : [carColor(rng), carColor(rng)];
  const h = rng.pick([34, 36, 40]);
  makeTexture(scene, key, 18, h, (p, w) => {
    p.round(shade(body, -30), 0.5, 0.5, w - 1, h - 1, 4);
    p.round(body, 1.2, 0.8, w - 2.4, h - 2, 3.5);
    p.round(palette.glass, 2, 3, w - 4, 4.2, [2, 2, 0.5, 0.5]);
    p.round(shade(body, -12), 2.5, 9, w - 5, h - 12, 2);
    p.rect(band, 2.5, 16, w - 5, 2.2);
    if (rng.chance(0.5)) p.rect(band, 2.5, h - 10, w - 5, 1.4);
    p.round(0xf0584a, 2, h - 1.8, 3, 1.2, 0.6);
    p.round(0xf0584a, w - 5, h - 1.8, 3, 1.2, 0.6);
  });
  return key;
}

function makeMoto(scene, key, rng) {
  const bike = rng.chance(0.5) ? 0x2a2d3e : carColor(rng);
  const helmet = carColor(rng);
  const box = rng.chance(0.35) ? rng.pick([0xe8604a, 0xf2c21c, 0x2f9a5c, 0xf3efe4]) : null;
  makeTexture(scene, key, 8, 16, (p) => {
    p.round(0x2a2d3e, 3, 0, 2, 16, 1);
    p.round(bike, 2, 3, 4, 10, 2);
    // caja del delivery atrás
    if (box) p.round(box, 1, 10.5, 6, 5, 1);
    p.circle(helmet, 4, 7.5, 3);
    p.circle(mix(helmet, 0xffffff, 0.4), 3.3, 6.6, 1.2);
    p.round(0xfff1b8, 3, 0, 2, 1, 0.5);
  });
  return key;
}

// Arma la flota de la partida. Devuelve las claves agrupadas por tipo.
export function makeCarFleet(scene, rng) {
  const fleet = { car: [], taxi: [], van: [], moto: [] };
  for (let i = 0; i < 24; i++) fleet.car.push(makeCar(scene, `fleetCar${i}`, rng));
  for (let i = 0; i < 5; i++) fleet.taxi.push(makeTaxi(scene, `fleetTaxi${i}`, rng));
  for (let i = 0; i < 5; i++) fleet.van.push(makeVan(scene, `fleetVan${i}`, rng));
  for (let i = 0; i < 6; i++) fleet.moto.push(makeMoto(scene, `fleetMoto${i}`, rng));
  return fleet;
}
