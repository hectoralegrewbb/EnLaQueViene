import { idaCorners, vueltaCorners } from '../routeCorners.js';

// Línea 60 · tramo porteño Constitución ↔ Puente Saavedra.
// Recorrido relevado el 29/12/2026: Transit (paradas), Revista Colectibondi (itinerario de ida y regreso)
// y OpenStreetMap vía tracestrack.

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

export const line60 = {
  lineId: '60',
  fare: 'national',
  ida: { stops: idaStops, corners: idaCorners, startStreet: 'Pres. Luis Sáenz Peña' },
  vuelta: { stops: vueltaStops, corners: vueltaCorners, startStreet: 'Av. Cabildo' }
};
