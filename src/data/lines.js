import { routesByLine } from './routes/index.js';
// Líneas de En La Que Viene.
// Los recorridos están en data/routes (uno por línea). La distancia entre paradas está comprimida
// para el juego; los kilómetros para cobrar salen de las coordenadas reales.
// Colores relevados el 30/12/2026 (ver docs/GDD.md, sección 19).

export const lineCatalog = [
  {
    id: '60',
    tagline: 'Tantos ramales que ni el chofer sabe adónde va.',
    playable: true,
    // amarillo crema abajo, franja roja y techo azul noche (BusARG y Wikipedia, "viejo corte")
    livery: { body: 0xe8cf7a, stripe: 0xc8322a, roof: 0x1f2a4a },
    terminals: ['Constitución', 'Tigre / Escobar'],
    corridor: 'Desde 1931. Ida por Callao, Las Heras, Santa Fe, Luis M. Campos, Juramento y Cabildo; vuelta por Cabildo, Juramento, Luis M. Campos, Santa Fe, Las Heras, Junín, Corrientes y Rivadavia',
    note: 'Primer recorrido jugable: tramo porteño Constitución - Puente Saavedra.'
  },
  {
    id: '203',
    tagline: 'La Panamericana te espera. Y te espera. Y te espera.',
    playable: true,
    // colores de La Independencia: los de la 60 invertidos (BusARG). Los de Azul S.A.T.A. hoy, sin confirmar.
    livery: { body: 0x1f2a4a, stripe: 0xc8322a, roof: 0xe8cf7a },
    terminals: ['Puente Saavedra', 'Pilar'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, San Fernando, Ruta 197 y Panamericana ramal Pilar',
    note: 'Ramal Puente Saavedra - Pilar.'
  },
  {
    id: '365',
    tagline: 'Pasa una vez al año, como dice su número.',
    playable: true,
    // Metropol desde 2021: todo blanco con la rosa en los costados (Revista Colectibondi)
    livery: { body: 0xefeee8, stripe: 0xd94f86, roof: 0xdfe3ea },
    terminals: ['Puente Saavedra', 'Stefani'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Carupá, Ruta 197, Hipólito Yrigoyen y Ruta 24',
    note: 'Ramal Puente Saavedra - Stefani x Carupá.'
  },
  {
    id: '228',
    tagline: 'Hasta Del Viso, que queda más lejos que el aguinaldo.',
    playable: true,
    // también es de Metropol: mismo blanco con la rosa
    livery: { body: 0xefeee8, stripe: 0xd94f86, roof: 0xdfe3ea },
    terminals: ['Puente Saavedra', 'Del Viso'],
    corridor: 'Panamericana (Melo, Unicenter, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall y Constituyentes',
    note: 'Ramal Puente Saavedra - Del Viso x Panamericana.'
  },
  {
    id: '520',
    tagline: 'De Pilar a Derqui. Si llegás, contalo.',
    playable: true,
    // colores de La Central de Escobar sin confirmar: se mantienen los del prototipo
    livery: { body: 0xe08a1e, stripe: 0x1e2a44, roof: 0xf6e7cf },
    terminals: ['Estación Pilar', 'Estación Derqui'],
    corridor: 'Nazarre, Vergani, Lagomarsino (Ruta 8), Av. Perón y Av. de Mayo',
    note: 'Línea municipal de Pilar, recorrido 1.'
  }
];

// Etiquetas de lugar que mueven el gameplay. Ver docs/GDD.md, sección "Lugares reales".
export const placeTags = {
  station: { crowd: 1.6, label: 'Estación', hint: 'Llega el tren: sube mucha gente de golpe.' },
  hospital: { crowd: 0.9, quiet: true, label: 'Hospital', hint: 'Zona de silencio: la bocina te juega en contra.' },
  nightlife: { crowd: 1.1, drunk: 0.55, label: 'Teatros y pizzerías', hint: 'Teatros, pizzerías y kioscos: puede subir alguien pasado de copas.' },
  park: { crowd: 1.0, label: 'Plaza', hint: 'Paseantes, turistas y familias.' },
  bridge: { crowd: 1.0, label: 'Puente', hint: 'Pasás por abajo de un puente.' },
  shops: { crowd: 1.3, colado: 0.35, label: 'Comercios', hint: 'Mucha gente y puertas llenas: ojo con los colados.' },
  plaza: { crowd: 1.1, aggressive: 0.25, label: 'Plaza del Congreso', hint: 'Gente apurada y con poca paciencia.' },
  subway: { crowd: 1.4, label: 'Subte', hint: 'Combinación con el subte.' },
  terminal: { crowd: 1.5, label: 'Cabecera', hint: 'Cabecera del recorrido.' },
  tourism: { crowd: 1.1, label: 'Turismo', hint: 'Turistas que preguntan si este va para donde ellos van.' }
};

// Recorrido de una línea en un sentido, listo para manejar.
export function getRouteForLeg(lineId, leg) {
  const line = routesByLine[lineId] || routesByLine['60'];
  const data = leg === 'vuelta' ? line.vuelta : line.ida;
  const { stops, corners } = data;
  return {
    lineId: line.lineId,
    leg,
    fare: line.fare,
    title: `Línea ${line.lineId} · ${leg === 'vuelta' ? 'Vuelta' : 'Ida'}`,
    from: stops[0].name,
    to: stops[stops.length - 1].name,
    stops,
    corners,
    startStreet: data.startStreet,
    linePoints: stops.flatMap((s, i) => [s, ...corners.filter((c) => c.after === i)]),
    kmAt: cumulativeKm(stops)
  };
}

export function lineById(id) {
  return lineCatalog.find((l) => l.id === id) || lineCatalog[0];
}

// Kilómetros reales acumulados: distancia en línea recta entre paradas por un factor de calles.
const streetFactor = 1.15;
export function cumulativeKm(stops) {
  const km = [0];
  for (let i = 1; i < stops.length; i++) km.push(km[i - 1] + haversineKm(stops[i - 1], stops[i]) * streetFactor);
  return km;
}

function haversineKm(a, b) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
