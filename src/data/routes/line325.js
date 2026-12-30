import { reverseLeg } from './legTools.js';

// Línea 325 (Almafuerte) · Don Juan ↔ Liniers, por El Mirador y Ruta 3.
// Calles según Transit y OpenStreetMap (tracestrack), relevado el 30/12/2026: Savigny, Garmendia, Marcos Paz,
// Av. Luro, Comodoro Py, Av. Gral. Rojo, colectora y Metrobús de Ruta 3 (Arieta), Rosas, Zapiola,
// Formosa, Av. San Martín y Av. Rivadavia hasta Liniers.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  {
    id: 'donJuan', name: 'Don Juan', street: 'Savigny', lat: -34.7560, lng: -58.6120,
    zone: 'suburb',
    tags: ['terminal'],
    places: [{ kind: 'kiosco', label: 'Kiosco', side: 'right' }]
  },
  {
    id: 'laferrere325', name: 'Laferrere', street: 'Av. Luro', lat: -34.7480, lng: -58.5860,
    zone: 'town',
    tags: ['shops', 'station'],
    places: [{ kind: 'station', label: 'Estación Laferrere', side: 'left', note: 'Laferrere, del Belgrano Sur.' }]
  },
  {
    id: 'mirador325', name: 'El Mirador', street: 'Av. Gral. Rojo', lat: -34.7270, lng: -58.5920,
    zone: 'suburb',
    tags: [],
    places: [{ kind: 'kiosco', label: 'Kiosco', side: 'right' }]
  },
  {
    id: 'casanova325', name: 'Isidro Casanova', street: 'Ruta 3', lat: -34.7040, lng: -58.5850,
    zone: 'route',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Comercios de la Ruta 3', side: 'right', note: 'Ruta 3: el Metrobús de La Matanza.' }]
  },
  {
    id: 'sanJusto325', name: 'San Justo', street: 'Av. Arieta', lat: -34.6830, lng: -58.5600,
    zone: 'city',
    tags: ['shops', 'plaza'],
    places: [{ kind: 'church', label: 'Catedral de San Justo', side: 'left', note: 'San Justo: la plaza, la catedral y el Metrobús.' }]
  },
  {
    id: 'ramos325', name: 'Ramos Mejía', street: 'Av. San Martín', lat: -34.6440, lng: -58.5650,
    zone: 'city',
    tags: ['station', 'shops'],
    places: [{ kind: 'station', label: 'Estación Ramos Mejía', side: 'left' }]
  },
  {
    id: 'liniers325', name: 'Liniers', street: 'Av. Rivadavia', lat: -34.6400, lng: -58.5240,
    zone: 'city',
    tags: ['terminal', 'station', 'shops'],
    places: [
      { kind: 'station', label: 'Estación Liniers', side: 'left', note: 'Liniers: la terminal de colectivos más grande del oeste.' },
      { kind: 'church', label: 'San Cayetano', side: 'right' }
    ]
  }
];

const idaCorners = [
  { after: 0, street: 'Av. Luro', lat: -34.7520, lng: -58.6000 },
  { after: 1, street: 'Av. Gral. Rojo', lat: -34.7400, lng: -58.5900 },
  { after: 2, street: 'Ruta 3', lat: -34.7150, lng: -58.5880 },
  { after: 3, street: 'Av. Arieta', lat: -34.6930, lng: -58.5700 },
  { after: 4, street: 'Av. San Martín', lat: -34.6600, lng: -58.5620 },
  { after: 5, street: 'Av. Rivadavia', lat: -34.6420, lng: -58.5450 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Savigny' };

export const line325 = { lineId: '325', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Av. Rivadavia') };
