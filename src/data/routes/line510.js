import { reverseLeg } from './legTools.js';

// Línea 510 (Pilar Bus, municipal de Pilar) · ramal 1, Estación Pilar ↔ Parque Industrial por Ruta 8.
// Calles según Wikipedia (Línea 510 Pilar), relevado el 30/12/2026: ida por Tomás Márquez, Fermín Gamboa,
// San Martín, Ismael Ferrarotti, Ruta 8 y Arturo Frondizi hasta la Calle 3 del Parque Industrial;
// vuelta por Ruta 8, 11 de Septiembre, Moreno y Nazarre. El juego vuelve por el mismo corredor.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  {
    id: 'pilar510', name: 'Estación Pilar', street: 'Tomás Márquez', lat: -34.4585, lng: -58.9140,
    zone: 'town',
    tags: ['terminal', 'station'],
    places: [
      { kind: 'station', label: 'Estación Pilar', side: 'left', note: 'Estación Pilar, del San Martín.' },
      { kind: 'plaza', label: 'Plaza 12 de Octubre', side: 'right' }
    ]
  },
  {
    id: 'sanMartin510', name: 'San Martín y Gamboa', street: 'San Martín', lat: -34.4610, lng: -58.9210,
    zone: 'town',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Comercios del centro', side: 'right' }]
  },
  {
    id: 'ferrarotti', name: 'Ferrarotti', street: 'Ismael Ferrarotti', lat: -34.4530, lng: -58.9320,
    zone: 'suburb',
    tags: [],
    places: [{ kind: 'kiosco', label: 'Kiosco', side: 'right' }]
  },
  {
    id: 'ruta8km55', name: 'Ruta 8 km 55', street: 'Ruta 8', lat: -34.4400, lng: -58.9530,
    zone: 'route',
    tags: [],
    places: [{ kind: 'kiosco', label: 'Parador', side: 'right' }]
  },
  {
    id: 'frondizi', name: 'Ruta 8 y Frondizi', street: 'Arturo Frondizi', lat: -34.4250, lng: -58.9750,
    zone: 'industrial',
    tags: ['industrial'],
    places: [{ kind: 'factory', label: 'Entrada al Parque Industrial', side: 'left', note: 'El Parque Industrial Pilar: cientos de fábricas y los turnos que entran todos juntos.' }]
  },
  {
    id: 'parqueIndustrial', name: 'Parque Industrial, Calle 3', street: 'Calle 3', lat: -34.4180, lng: -58.9850,
    zone: 'industrial',
    tags: ['terminal', 'industrial'],
    places: [{ kind: 'factory', label: 'Fábricas', side: 'left' }]
  }
];

const idaCorners = [
  { after: 0, street: 'Fermín Gamboa', lat: -34.4600, lng: -58.9170 },
  { after: 1, street: 'Ismael Ferrarotti', lat: -34.4580, lng: -58.9260 },
  { after: 2, street: 'Ruta 8', lat: -34.4480, lng: -58.9400 },
  { after: 3, street: 'Arturo Frondizi', lat: -34.4300, lng: -58.9680 },
  { after: 4, street: 'Calle 3', lat: -34.4210, lng: -58.9800 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Tomás Márquez' };

export const line510 = { lineId: '510', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Calle 3') };
