import { ages, namesByAge, reasons, greetings, destPhrases, oldDest, teenDest, bags, bagSlow, bagLines, quirks } from '../data/passengerTraits.js';

// Arma la persona detrás de cada pasajero: edad, nombre, motivo del viaje, carácter,
// equipaje y manía. Todo sale al azar con la semilla de la partida, así que nunca se repite igual.
export function createProfile(rng, type, mood) {
  const age = type === 'inspector' ? 'adult' : type === 'borracho' ? rng.pick(['young', 'adult', 'adult', 'old']) : rng.weighted(ages);
  const reasonKey = pickReason(rng, age, type);
  const reason = reasons[reasonKey];
  const patience = clamp(rng.range(0.1, 1) - (type === 'agresivo' ? 0.4 : 0) + (age === 'old' ? 0.1 : 0), 0, 1);
  const politeness = clamp(rng.range(0, 1) + (age === 'old' ? 0.3 : 0) - (type === 'agresivo' ? 0.5 : 0), 0, 1);
  const bag = type === 'inspector' || type === 'colado' ? 'none' : rng.weighted(bags);
  const special = ['borracho', 'agresivo', 'colado', 'inspector'].includes(type);
  const quirk = !special && rng.chance(0.3) ? rng.weighted(Object.fromEntries(Object.entries(quirks).map(([k, q]) => [k, q.w]))) : null;
  return {
    age,
    name: rng.pick(namesByAge[age]),
    reason: reasonKey,
    patience,
    politeness,
    bag,
    slow: bagSlow[bag] * (age === 'old' ? 1.35 : age === 'teen' ? 0.85 : 1),
    quirk,
    label: special ? null : reason.label,
    sleepy: !!reason.sleepy,
    startMood: startMood(rng, patience, mood)
  };
}

function pickReason(rng, age, type) {
  if (type === 'inspector') return 'trabajo';
  if (type === 'borracho') return rng.pick(['paseo', 'visita', 'cita', 'turno']);
  const weights = {};
  Object.entries(reasons).forEach(([key, r]) => {
    if (r.ages && !r.ages.includes(age)) return;
    let w = r.w;
    if (age === 'old' && (key === 'trabajo' || key === 'facu')) w *= 0.2;
    if (age === 'old' && (key === 'medico' || key === 'tramite')) w *= 2.5;
    if (age === 'teen' && key === 'trabajo') w *= 0.1;
    weights[key] = w;
  });
  return rng.weighted(weights);
}

// El ánimo con el que sube: el clima tira su dado y la paciencia de cada uno lo corrige.
function startMood(rng, patience, weatherMood) {
  if (weatherMood && weatherMood !== 'ok') return patience > 0.75 && rng.chance(0.5) ? 'ok' : weatherMood;
  if (patience < 0.25 && rng.chance(0.4)) return 'annoyed';
  if (patience > 0.8 && rng.chance(0.25)) return 'happy';
  return 'ok';
}

// Lo que dice al subir. Los tipos con frase propia (borracho, agresivo...) usan la suya.
export function boardingLine(rng, profile, typeLines, type) {
  if (type !== 'normal') return rng.pick(typeLines);
  const tone = profile.politeness > 0.6 ? 'polite' : profile.politeness < 0.25 ? 'rude' : 'plain';
  const dest = profile.age === 'old' && rng.chance(0.6) ? rng.pick(oldDest) : profile.age === 'teen' && rng.chance(0.6) ? rng.pick(teenDest) : rng.pick(destPhrases);
  let line = rng.pick(greetings[tone]) + dest;
  if (bagLines[profile.bag] && rng.chance(0.6)) line += ' ' + bagLines[profile.bag];
  else if (rng.chance(0.45)) line += ' ' + rng.pick(reasons[profile.reason].tails);
  return line;
}

// Peso de cada parada como destino según el motivo del viaje.
export function reasonBias(profile, tags) {
  const r = reasons[profile.reason];
  let k = 1;
  tags.forEach((tag) => { k *= r.tags[tag] || 1; });
  return k;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
