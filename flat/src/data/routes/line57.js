import { reverseLeg } from './legTools.js';

// Línea 57 (Atlántida) · recorrido D, Plaza Italia ↔ Terminal de Luján, por Rutas 8, 23 y 7.
// Cabeceras y puntos de paso según la CNRT (argentina.gob.ar, cuadro L057), relevado el 30/12/2026:
// Plaza Italia, Av. San Martín y Gral. Paz, Balbín, Eva Perón y Camino del Buen Ayre, Illia (San Miguel),
// Ruta 23, Estación Moreno, Gral. Rodríguez y Terminal de Luján. Tiene 19 ramales; el juego usa este.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  {
    id: 'plazaItalia57', name: 'Plaza Italia', street: 'Av. Santa Fe', lat: -34.5810, lng: -58.4210,
    zone: 'city',
    tags: ['terminal', 'subway', 'park'],
    places: [
      { kind: 'subte', label: 'Subte D Plaza Italia', side: 'left', note: 'Plaza Italia: subte D, la Rural y el Botánico a un paso.' },
      { kind: 'botanico', label: 'Jardín Botánico', side: 'right' }
    ]
  },
  {
    id: 'sanMartinGralPaz', name: 'Av. San Martín y Gral. Paz', street: 'Av. San Martín', lat: -34.5975, lng: -58.5300,
    zone: 'city',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Comercios de Villa Devoto', side: 'right' }]
  },
  {
    id: 'balbin57', name: 'Balbín y Azopardo', street: 'Av. Ricardo Balbín', lat: -34.5600, lng: -58.5520,
    zone: 'suburb',
    tags: [],
    places: [{ kind: 'kiosco', label: 'Kiosco', side: 'right' }]
  },
  {
    id: 'sanMiguel57', name: 'San Miguel', street: 'Av. Pte. Illia', lat: -34.5430, lng: -58.7120,
    zone: 'town',
    tags: ['shops', 'station'],
    places: [{ kind: 'station', label: 'Estación San Miguel', side: 'left', note: 'San Miguel, del San Martín: siempre hay gente en el andén.' }]
  },
  {
    id: 'ruta23', name: 'Ruta 23 y Sargento Cabral', street: 'Ruta 23', lat: -34.6080, lng: -58.7560,
    zone: 'route',
    tags: [],
    places: [{ kind: 'kiosco', label: 'Parador', side: 'right' }]
  },
  {
    id: 'moreno57', name: 'Estación Moreno', street: 'Ruta 23', lat: -34.6500, lng: -58.7900,
    zone: 'town',
    tags: ['station', 'shops'],
    places: [{ kind: 'station', label: 'Estación Moreno', side: 'left', note: 'Moreno: cabecera del Sarmiento.' }]
  },
  {
    id: 'rodriguez57', name: 'General Rodríguez', street: 'Ruta 7', lat: -34.6080, lng: -58.9520,
    zone: 'town',
    tags: ['station'],
    places: [{ kind: 'station', label: 'Estación Gral. Rodríguez', side: 'left' }]
  },
  {
    id: 'lujan57', name: 'Terminal de Luján', street: 'Ruta 7', lat: -34.5680, lng: -59.1150,
    zone: 'town',
    tags: ['terminal', 'tourism'],
    places: [
      { kind: 'basilica', label: 'Basílica de Luján', side: 'left', note: 'Luján: la Basílica y los peregrinos de todos los fines de semana.' },
      { kind: 'shop', label: 'Santerías', side: 'right' }
    ]
  }
];

const idaCorners = [
  { after: 0, street: 'Av. San Martín', lat: -34.5900, lng: -58.4700 },
  { after: 1, street: 'Av. Ricardo Balbín', lat: -34.5800, lng: -58.5400 },
  { after: 2, street: 'Camino del Buen Ayre', lat: -34.5500, lng: -58.6300 },
  { after: 3, street: 'Ruta 23', lat: -34.5600, lng: -58.7300 },
  { after: 5, street: 'Ruta 7', lat: -34.6450, lng: -58.8200 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Av. Santa Fe' };

export const line57 = { lineId: '57', fare: 'national', ida, vuelta: reverseLeg(ida, 'Ruta 7') };
