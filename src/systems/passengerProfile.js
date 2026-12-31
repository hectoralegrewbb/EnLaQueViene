import { ages, namesByAge, reasons, bags, bagSlow, quirks } from '../data/passengerTraits.js';
import { greetings, destPhrases, oldDest, teenDest, tails, bagLines, typeLines } from '../data/dialogues/boarding.js';

// Arma la persona detrás de cada pasajero: edad, nombre, motivo del viaje, carácter, equipaje y manía.
// Todo sale al azar con la semilla de la partida, así que nunca se repite igual.
export function createProfile(rng, type, mood) {
  const age = type === 'inspector' ? 'adult' : type === 'borracho' ? rng.pick(['young', 'adult', 'adult', 'old']) : rng.weighted(ages);
  const reasonKey = pickReason(rng, age, type);
  const reason = reasons[reasonKey];
  const patience = clamp(rng.range(0.1, 1) - (type === 'agresivo' ? 0.4 : 0) + (age === 'old' ? 0.1 : 0), 0, 1);
  const politeness = clamp(rng.range(0, 1) + (age === 'old' ? 0.3 : 0) - (type === 'agresivo' ? 0.5 : 0), 0, 1);
  const bag = type === 'inspector' || type === 'colado' ? 'none' : rng.weighted(bags);
  const special = ['borracho', 'agresivo', 'colado', 'inspector', 'habitue'].includes(type);
  return {
    age,
    name: rng.pick(namesByAge[age]),
    reason: reasonKey,
    patience,
    politeness,
    bag,
    slow: bagSlow[bag] * (age === 'old' ? 1.35 : age === 'teen' ? 0.85 : 1),
    quirk: !special && rng.chance(0.34) ? pickQuirk(rng, age) : null,
    label: special ? null : reason.label,
    sleepy: !!reason.sleepy,
    startMood: startMood(rng, patience, mood)
  };
}

function pickQuirk(rng, age) {
  const options = Object.entries(quirks).filter(([, q]) => !q.ages || q.ages.includes(age)).map(([k, q]) => [k, q.w]);
  return rng.weighted(Object.fromEntries(options));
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

// Lo que dice al subir: saludo, destino y un comentario. Cada tipo especial usa sus frases.
export function boardingLine(rng, profile, type) {
  if (typeLines[type]) return rng.pick(typeLines[type]);
  const tone = profile.politeness > 0.6 ? 'polite' : profile.politeness < 0.25 ? 'rude' : 'plain';
  const own = profile.age === 'old' ? oldDest : profile.age === 'teen' ? teenDest : null;
  const dest = own && rng.chance(0.6) ? rng.pick(own) : rng.pick(destPhrases);
  const line = (/^(Hola|Buen)/.test(dest) ? '' : rng.pick(greetings[tone])) + dest;
  if (bagLines[profile.bag] && rng.chance(0.6)) return `${line} ${rng.pick(bagLines[profile.bag])}`;
  return tails[profile.reason] && rng.chance(0.5) ? `${line} ${rng.pick(tails[profile.reason])}` : line;
}

// Peso de cada parada como destino según el motivo del viaje.
export function reasonBias(profile, tags) {
  const r = reasons[profile.reason];
  return tags.reduce((k, tag) => k * (r.tags[tag] || 1), 1);
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
