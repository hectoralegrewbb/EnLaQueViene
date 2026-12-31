import { noteFor } from './places.js';

// Carga del mapa real horneado: un archivo por línea (paradas y tramos) y uno por tramo (la ciudad alrededor).
const base = 'data/map/';
const lines = new Map();
const tramos = new Map();

async function getJson(path) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(base + path);
      if (res.ok) return await res.json();
      last = new Error(`${path}: ${res.status}`);
    } catch (e) {
      last = e;
    }
    await new Promise((ok) => setTimeout(ok, 400 * (i + 1)));
  }
  throw last;
}

export function loadLine(id) {
  if (!lines.has(id)) lines.set(id, getJson(`${id}.json`).catch((e) => { lines.delete(id); throw e; }));
  return lines.get(id);
}

export function loadTramo(id, leg, n) {
  const key = `${id}-${leg}-${n}`;
  if (!tramos.has(key)) {
    // en memoria quedan los últimos: cada uno pesa poco, pero una sesión larga recorre muchos
    if (tramos.size > 4) tramos.delete(tramos.keys().next().value);
    tramos.set(key, getJson(`${key}.json`).catch((e) => { tramos.delete(key); throw e; }));
  }
  return tramos.get(key);
}

const stopFrom = ([name, lat, lng, km, inferred, shelter, tags, zone]) => ({ name, lat, lng, km, inferred: !!inferred, shelter: !!shelter, tags, zone });

// Lista corta de los tramos de una línea en un sentido, para el mapa y el menú.
export function legInfo(doc, leg) {
  const data = doc.legs[leg];
  // dos paradas seguidas con el mismo nombre (pasa en las grandes cabeceras): la segunda se numera
  const stops = data.stops.map(stopFrom).map((s, i, all) => (i && all[i - 1].name === s.name ? { ...s, name: `${s.name} 2` } : s));
  const points = [];
  for (let i = 0; i < data.pts.length; i += 2) points.push({ lat: data.pts[i], lng: data.pts[i + 1] });
  const list = data.tramos.map(([a, b, km], n) => ({ n, a, b, km, from: stops[a].name, to: stops[b].name, stops: b - a + 1 }));
  return { stops, points, tramos: list, from: list[0].from, to: list[list.length - 1].to };
}

// Recorrido listo para manejar: las paradas del tramo, y las que siguen para los que viajan más lejos.
export function buildRoute(doc, leg, n, data) {
  const info = legInfo(doc, leg);
  const t = info.tramos[n];
  const stops = info.stops.slice(t.a, t.b + 1).map((stop, i) => ({ ...stop, s: data.stops[i][1], places: placesNear(data, data.stops[i][1]) }));
  return {
    lineId: doc.line, leg, tramo: n, tramoCount: info.tramos.length, fare: doc.fare,
    from: t.from, to: t.to, km: t.km, stops, first: t.a, last: t.b,
    beyond: info.stops.slice(t.b + 1).map((stop, i) => ({ name: stop.name, km: stop.km, tags: stop.tags, g: t.b + 1 + i })),
    kmAt: stops.map((stop) => stop.km), points: info.points
  };
}

// Lugares con nombre cerca de una parada: el dato curioso sale de data/places.js.
function placesNear(data, s) {
  return data.lm
    .filter((m) => Math.abs(m[0] - s) < 760)
    .sort((a, b) => Math.abs(a[0] - s) - Math.abs(b[0] - s))
    .slice(0, 3)
    .map((m) => ({ kind: m[4], label: m[5], side: m[1] > 0 ? 'right' : 'left', note: noteFor(m[5]) }));
}
