import { idaCorners, vueltaCorners } from './routeCorners.js';
// Líneas de En La Que Viene.
// Recorridos reales relevados el 29/12/2026: Transit (paradas), Revista Colectibondi (itinerario de ida y regreso de la 60),
// OpenStreetMap vía tracestrack (ramales) y el mapa (ubicación de cada lugar).
// La distancia entre paradas está comprimida para el juego; los kilómetros para cobrar salen de las coordenadas reales.

export const lineCatalog = [
  {
    id: '60',
    tagline: 'Tantos ramales que ni el chofer sabe adónde va.',
    playable: true,
    livery: { body: 0x2f6fd6, stripe: 0xf2c14e, roof: 0xdfe7f2 },
    terminals: ['Constitución', 'Tigre / Escobar'],
    corridor: 'Desde 1931. Ida por Callao, Las Heras, Santa Fe, Luis M. Campos, Juramento y Cabildo; vuelta por Cabildo, Juramento, Luis M. Campos, Santa Fe, Las Heras, Junín, Corrientes y Rivadavia',
    note: 'Primer recorrido jugable: tramo porteño Constitución - Puente Saavedra.'
  },
  {
    id: '203',
    tagline: 'La Panamericana te espera. Y te espera. Y te espera.',
    playable: false,
    livery: { body: 0x1f8a5b, stripe: 0xf4f1de, roof: 0xd8eadf },
    terminals: ['Puente Saavedra', 'Moreno / Pilar'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Balbín; ramales x Panamericana, x Virreyes y x Hospital Houssay - Del Viso',
    note: 'Pronto'
  },
  {
    id: '365',
    tagline: 'Pasa una vez al año, como dice su número.',
    playable: false,
    livery: { body: 0xd9482b, stripe: 0xfaf3dd, roof: 0xf1dcd5 },
    terminals: ['Puente Saavedra', 'José C. Paz / Stefani'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Sesquicentenario, Ruta 24; x Carupá',
    note: 'Pronto'
  },
  {
    id: '228',
    tagline: 'Hasta Del Viso, que queda más lejos que el aguinaldo.',
    playable: false,
    livery: { body: 0x7a3fb0, stripe: 0xffd166, roof: 0xe6dcef },
    terminals: ['Puente Saavedra', 'Del Viso / Estación Toro'],
    corridor: 'Panamericana (Melo, Malaver, Ugarte, Edison, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes; ramal Zárate x Pilar y Escobar',
    note: 'Pronto'
  },
  {
    id: '520',
    tagline: 'De Pilar a Derqui. Si llegás, contalo.',
    playable: false,
    livery: { body: 0xe08a1e, stripe: 0x1e2a44, roof: 0xf6e7cf },
    terminals: ['Terminal Pilar', 'Terminal Derqui'],
    corridor: 'Línea municipal de Pilar',
    note: 'Pronto'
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

// Paradas reales de la ida (Constitución > Puente Saavedra). lat/lng: ubicación del lugar principal.
// side: lado de la avenida donde está el lugar (la parada siempre es a la derecha). note: dato que aparece en el juego.
const idaStops = [
  {
    id: 'constitucion', name: 'Constitución', street: 'Av. Brasil', lat: -34.6278, lng: -58.3812,
    tags: ['terminal', 'station'],
    places: [
      { kind: 'station', label: 'Estación Constitución', side: 'left', note: 'La torre del reloj de la estación marca la hora de salida.' },
      { kind: 'kiosco', label: 'Kiosco', side: 'right' }
    ]
  },
  {
    id: 'congreso', name: 'Congreso', street: 'Av. Callao', lat: -34.6090, lng: -58.3921,
    tags: ['plaza'],
    places: [
      { kind: 'congreso', label: 'Congreso Nacional', side: 'left', note: 'La cúpula verde del Congreso se ve desde toda la plaza.' },
      { kind: 'molino', label: 'Confitería El Molino', side: 'right', note: 'El Molino, art nouveau, era la confitería de los legisladores.' }
    ]
  },
  {
    id: 'corrientes', name: 'Callao y Corrientes', street: 'Av. Callao', lat: -34.6043, lng: -58.3923,
    tags: ['nightlife', 'shops'],
    places: [
      { kind: 'theater', label: 'Teatro Presidente Alvear', side: 'left', note: 'Corrientes es la calle de los teatros: a la salida sube la gente del espectáculo.' },
      { kind: 'pizzeria', label: 'Pizzerías de Corrientes', side: 'right' },
      { kind: 'kiosco', label: 'Kiosco 24 hs', side: 'right' }
    ]
  },
  {
    id: 'rivadavia', name: 'Hospital Rivadavia', street: 'Av. Las Heras', lat: -34.5848, lng: -58.4017,
    tags: ['hospital'],
    places: [
      { kind: 'hospital', label: 'Hospital Rivadavia', side: 'left', note: 'Hospital Rivadavia, sobre Las Heras: abierto las 24 horas.' },
      { kind: 'plazaLasHeras', label: 'Plaza Las Heras', side: 'right' }
    ]
  },
  {
    id: 'plazaItalia', name: 'Plaza Italia', street: 'Av. Santa Fe', lat: -34.5812, lng: -58.4209,
    tags: ['park', 'subway', 'tourism'],
    places: [
      { kind: 'ecoparque', label: 'Ecoparque (ex Zoológico)', side: 'left', note: 'El Ecoparque era el viejo Zoológico de Buenos Aires.' },
      { kind: 'botanico', label: 'Jardín Botánico', side: 'right', note: 'El Botánico tiene más de 5.500 especies de plantas.' },
      { kind: 'rural', label: 'La Rural', side: 'left', note: 'En La Rural se hace la Feria del Libro.' }
    ]
  },
  {
    id: 'pacifico', name: 'Pacífico', street: 'Av. Santa Fe', lat: -34.5788, lng: -58.4266,
    tags: ['bridge', 'station', 'shops'],
    places: [
      { kind: 'railBridge', label: 'Puente Pacífico', side: 'over', note: 'Por arriba pasa el tren San Martín, en la estación Palermo.' },
      { kind: 'shop', label: 'Comercios', side: 'left' }
    ]
  },
  {
    id: 'hospitalMilitar', name: 'Hospital Militar', street: 'Av. Luis M. Campos', lat: -34.5705, lng: -58.4359,
    tags: ['hospital'],
    places: [{ kind: 'hospital', label: 'Hospital Militar Central', side: 'left', note: 'Hospital Militar Central, en Luis María Campos 726.' }]
  },
  {
    id: 'barrancas', name: 'Barrancas de Belgrano', street: 'Av. Juramento', lat: -34.5590, lng: -58.4500,
    tags: ['park', 'shops', 'tourism'],
    places: [
      { kind: 'chinaArch', label: 'Barrio Chino', side: 'over', note: 'El arco de Arribeños es la entrada al Barrio Chino.' },
      { kind: 'barrancas', label: 'Barrancas de Belgrano', side: 'left', note: 'En las Barrancas hay una réplica chica de la Estatua de la Libertad.' }
    ]
  },
  {
    id: 'cabildoCongreso', name: 'Cabildo y Congreso', street: 'Av. Cabildo', lat: -34.5560, lng: -58.4621,
    tags: ['subway', 'shops'],
    places: [
      { kind: 'subte', label: 'Subte D: Congreso de Tucumán', side: 'right', note: 'Cabecera de la línea D del subte.' },
      { kind: 'shop', label: 'Comercios de Cabildo', side: 'left' }
    ]
  },
  {
    id: 'puenteSaavedra', name: 'Puente Saavedra', street: 'Av. Cabildo', lat: -34.5396, lng: -58.4758,
    tags: ['terminal', 'bridge'],
    places: [
      { kind: 'highwayBridge', label: 'Puente Saavedra', side: 'over', note: 'El Puente Saavedra cruza la General Paz: del otro lado empieza la provincia.' },
      { kind: 'kiosco', label: 'Kiosco', side: 'right' }
    ]
  }
];

// Vuelta real (Puente Saavedra > Constitución): baja por Cabildo, Juramento, Luis M. Campos, Santa Fe,
// rodea Plaza Italia, Las Heras, Junín, Corrientes, Rodríguez Peña, Rivadavia y Av. Brasil.
const byId = Object.fromEntries(idaStops.map((s) => [s.id, s]));
const vueltaStops = [
  byId.puenteSaavedra,
  byId.cabildoCongreso,
  byId.barrancas,
  byId.hospitalMilitar,
  byId.pacifico,
  byId.plazaItalia,
  byId.rivadavia,
  {
    id: 'recoleta', name: 'Recoleta', street: 'Junín', lat: -34.5876, lng: -58.3925,
    tags: ['tourism', 'park'],
    places: [
      { kind: 'cementerio', label: 'Cementerio de la Recoleta', side: 'left', note: 'El Cementerio de la Recoleta es famoso por sus mausoleos.' },
      { kind: 'basilica', label: 'Basílica del Pilar', side: 'right', note: 'La Basílica del Pilar se terminó en 1732.' }
    ]
  },
  {
    id: 'rodriguezPena', name: 'Corrientes y Rodríguez Peña', street: 'Av. Corrientes', lat: -34.6042, lng: -58.3890,
    tags: ['nightlife', 'shops'],
    places: [
      { kind: 'theater', label: 'Teatro Presidente Alvear', side: 'left' },
      { kind: 'pizzeria', label: 'Pizzería Güerrín', side: 'right', note: 'Güerrín hace pizza al molde en Corrientes desde 1932.' }
    ]
  },
  {
    id: 'congresoVuelta', name: 'Congreso', street: 'Av. Rivadavia', lat: -34.6097, lng: -58.3903,
    tags: ['plaza'],
    places: [
      { kind: 'congreso', label: 'Congreso Nacional', side: 'right', note: 'Frente al Congreso está la plaza con sus fuentes.' },
      { kind: 'molino', label: 'Confitería El Molino', side: 'left' }
    ]
  },
  byId.constitucion
];

export const route60 = { lineId: '60', ida: idaStops, vuelta: vueltaStops };

export function getRouteForLeg(leg) {
  const stops = leg === 'vuelta' ? route60.vuelta : route60.ida;
  const corners = leg === 'vuelta' ? vueltaCorners : idaCorners;
  return {
    lineId: route60.lineId,
    leg,
    title: `Línea 60 · ${leg === 'vuelta' ? 'Vuelta' : 'Ida'}`,
    from: stops[0].name,
    to: stops[stops.length - 1].name,
    stops,
    corners,
    startStreet: leg === 'vuelta' ? 'Av. Cabildo' : 'Pres. Luis Sáenz Peña',
    linePoints: stops.flatMap((s, i) => [s, ...corners.filter((c) => c.after === i)]),
    kmAt: cumulativeKm(stops)
  };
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
