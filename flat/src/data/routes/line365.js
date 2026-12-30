import { reverseLeg } from './legTools.js';
import { puenteSaavedraNorte, olivos, martinez, sanIsidro, ruta197Panamericana } from './northStops.js';

// Línea 365 (La Nueva Metropol) · ramal Puente Saavedra ↔ Stefani x Carupá.
// Corredor según Transit y OpenStreetMap (tracestrack), relevado el 30/12/2026: Maipú, Santa Fe (Martínez),
// Centenario, Carupá, Ruta 197, Ruta 24 e Hipólito Yrigoyen (José C. Paz).
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  puenteSaavedraNorte,
  olivos,
  martinez,
  sanIsidro,
  {
    id: 'carupa', name: 'Carupá', street: 'Av. Pte. Perón', lat: -34.4452, lng: -58.5868,
    zone: 'suburb',
    tags: ['station'],
    places: [
      { kind: 'station', label: 'Estación Carupá', side: 'left', note: 'Carupá es una estación del Mitre, ramal Tigre, que da nombre a este ramal.' }
    ]
  },
  ruta197Panamericana,
  {
    id: 'losPolvorines', name: 'Los Polvorines', street: 'Ruta 197', lat: -34.5002, lng: -58.6955,
    zone: 'route',
    tags: ['station', 'shops'],
    places: [
      { kind: 'station', label: 'Estación Los Polvorines', side: 'right', note: 'Los Polvorines tiene estación del Belgrano Norte.' },
      { kind: 'shop', label: 'Comercios', side: 'left' }
    ]
  },
  {
    id: 'joseCPaz', name: 'José C. Paz', street: 'Av. Hipólito Yrigoyen', lat: -34.5150, lng: -58.7680,
    zone: 'town',
    tags: ['station', 'shops'],
    places: [
      { kind: 'station', label: 'Estación José C. Paz', side: 'left', note: 'José C. Paz: estación del San Martín y centro comercial del partido.' },
      { kind: 'kiosco', label: 'Kiosco', side: 'right' }
    ]
  },
  {
    id: 'stefani', name: 'Stefani', street: 'Ruta 24', lat: -34.5470, lng: -58.7915,
    zone: 'route',
    tags: ['terminal'],
    places: [
      { kind: 'kiosco', label: 'Kiosco de la cabecera', side: 'right', note: 'Cabecera Stefani, en José C. Paz.' }
    ]
  }
];

const idaCorners = [
  { after: 1, street: 'Av. Santa Fe', lat: -34.5030, lng: -58.4935 },
  { after: 2, street: 'Av. Centenario', lat: -34.4840, lng: -58.5055 },
  { after: 3, street: 'Av. Pte. Perón', lat: -34.4560, lng: -58.5400 },
  { after: 4, street: 'Ruta 197', lat: -34.4470, lng: -58.6010 },
  { after: 6, street: 'Av. Hipólito Yrigoyen', lat: -34.5090, lng: -58.7350 },
  { after: 7, street: 'Ruta 24', lat: -34.5260, lng: -58.7790 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Av. Maipú' };

export const line365 = { lineId: '365', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Ruta 24') };
