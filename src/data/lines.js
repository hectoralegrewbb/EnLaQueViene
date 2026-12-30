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
    // amarilla con la banda de ventanillas negra y el aire blanco en el techo (foto de Hector, 30/12/2026)
    livery: { body: 0xf2c21c, stripe: 0x1c1c22, roof: 0xf2c21c, ac: 0xeeece6 },
    terminals: ['Puente Saavedra', 'Pilar'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, San Fernando, Ruta 197 y Panamericana ramal Pilar',
    note: 'Ramal Puente Saavedra - Pilar.'
  },
  {
    id: '365',
    tagline: 'Pasa una vez al año, como dice su número.',
    playable: true,
    // Metropol: blanca con una franja azul oscuro y la rosa (foto de Hector, 30/12/2026)
    livery: { body: 0xf1f0ea, stripe: 0x1f2f66, roof: 0xe9eaec },
    terminals: ['Puente Saavedra', 'Stefani'],
    corridor: 'Maipú, Santa Fe (Martínez), Centenario, Carupá, Ruta 197, Hipólito Yrigoyen y Ruta 24',
    note: 'Ramal Puente Saavedra - Stefani x Carupá.'
  },
  {
    id: '228',
    tagline: 'Hasta Derqui, que queda más lejos que el aguinaldo.',
    playable: true,
    // La Central: azul con franja blanca y techo turquesa, como la 520 (foto de Hector de la 228F, 30/12/2026)
    livery: { body: 0x2f6fc8, stripe: 0xf1f0ea, roof: 0x34b39b },
    terminals: ['Puente Saavedra', 'Derqui'],
    corridor: 'Panamericana (Melo, Unicenter, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Del Viso y Derqui',
    note: 'Ramal 228F Puente Saavedra - Derqui, de La Central.'
  },
  {
    id: '520',
    tagline: 'De Pilar a Derqui. Si llegás, contalo.',
    playable: true,
    // La Central: azul con franja blanca y techo turquesa (Hector: "azul con verde"; foto de la 228F, 30/12/2026)
    livery: { body: 0x2f6fc8, stripe: 0xf1f0ea, roof: 0x34b39b },
    terminals: ['Estación Pilar', 'Estación Derqui'],
    corridor: 'Nazarre, Vergani, Lagomarsino (Ruta 8), Av. Perón y Av. de Mayo',
    note: 'Línea municipal de Pilar, recorrido 1.'
  },
  {
    id: '57',
    tagline: 'Diecinueve ramales y vos justo agarraste el que no era.',
    playable: true,
    // Pilar Express: blanca con franjas azules y rojas (foto de Hector; eligió esta versión y no la de Atlántida, 30/12/2026)
    livery: { body: 0xf1f0ea, stripe: 0x2f5fb8, roof: 0xe9eaec, ac: 0xd8322e },
    terminals: ['Plaza Italia', 'Luján'],
    corridor: 'Av. San Martín, Balbín, Camino del Buen Ayre, San Miguel, Ruta 23, Moreno, Gral. Rodríguez y Ruta 7',
    note: 'Recorrido D: Plaza Italia - Terminal de Luján.'
  },
  {
    id: '510',
    tagline: 'Al Parque Industrial, con el turno de las seis encima.',
    playable: true,
    // Pilar Bus: blanca con detalles bordó (foto de Hector, 30/12/2026)
    livery: { body: 0xf1f0ea, stripe: 0xa8243a, roof: 0xe9eaec, ac: 0xa8243a },
    terminals: ['Estación Pilar', 'Parque Industrial'],
    corridor: 'Tomás Márquez, Gamboa, San Martín, Ferrarotti, Ruta 8 y Arturo Frondizi',
    note: 'Ramal 1: Estación Pilar - Parque Industrial por Ruta 8.'
  },
  {
    id: '90',
    tagline: 'Ahora le dicen 151, pero para el barrio sigue siendo la 90.',
    playable: true,
    // Metropol: blanca con franja gris oscura y la rosa (foto de Hector, 30/12/2026)
    livery: { body: 0xf1f0ea, stripe: 0x4a4f5e, roof: 0xe9eaec },
    terminals: ['Barrio 21-24', 'Vicente López'],
    corridor: 'Osvaldo Cruz, Caseros, Brasil, Entre Ríos, Av. de Mayo, Córdoba, Elcano, García del Río y Cabildo',
    note: 'Desde agosto de 2025 sigue como 151 ramal B.'
  },
  {
    id: '325',
    tagline: 'Ruta 3: el bache viene incluido en el boleto.',
    playable: true,
    // blanca con franja roja arriba y faldón azul con franja roja (foto de Hector, 30/12/2026)
    livery: { body: 0x2f5fb8, stripe: 0xd8322e, roof: 0xf1f0ea },
    terminals: ['Don Juan', 'Liniers'],
    corridor: 'Av. Luro, El Mirador, Ruta 3 (Metrobús), San Justo, Ramos Mejía y Rivadavia',
    note: 'Don Juan - Liniers por El Mirador y Ruta 3.'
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
  industrial: { crowd: 1.5, label: 'Parque Industrial', hint: 'Cambio de turno: los operarios suben todos juntos y con sueño.' },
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
