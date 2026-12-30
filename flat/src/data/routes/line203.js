import { reverseLeg } from './legTools.js';
import { puenteSaavedraNorte, olivos, martinez, sanIsidro, ruta197Panamericana, tortugas } from './northStops.js';

// Línea 203 (Azul S.A.T.A.) · ramal Puente Saavedra ↔ Pilar.
// Corredor según Transit y OpenStreetMap (tracestrack, ramales x Ruta 9 y x Fábrica Ford), relevado el 30/12/2026:
// Maipú, Santa Fe (Martínez), Centenario, San Fernando, Ruta 197 y Panamericana ramal Pilar.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  puenteSaavedraNorte,
  olivos,
  martinez,
  sanIsidro,
  {
    id: 'sanFernando', name: 'San Fernando', street: 'Av. Pte. Perón', lat: -34.4428, lng: -58.5585,
    zone: 'town',
    tags: ['station', 'shops'],
    places: [
      { kind: 'station', label: 'Estación San Fernando', side: 'left', note: 'San Fernando: la estación del Mitre y el río a pocas cuadras.' },
      { kind: 'kiosco', label: 'Kiosco', side: 'right' }
    ]
  },
  ruta197Panamericana,
  tortugas,
  {
    id: 'hospitalAustral', name: 'Hospital Austral', street: 'Panamericana ramal Pilar', lat: -34.4560, lng: -58.8640,
    zone: 'highway',
    tags: ['hospital'],
    places: [
      { kind: 'hospital', label: 'Hospital Universitario Austral', side: 'right', note: 'El Hospital Austral queda entre Pilar y Derqui.' }
    ]
  },
  {
    id: 'estacionPilar', name: 'Estación Pilar', street: 'Nazarre', lat: -34.4585, lng: -58.9140,
    zone: 'town',
    tags: ['terminal', 'station'],
    places: [
      { kind: 'station', label: 'Estación Pilar', side: 'left', note: 'Estación Pilar, del San Martín: acá termina el viaje largo.' },
      { kind: 'plaza', label: 'Plaza 12 de Octubre', side: 'right', note: 'Frente a la plaza está la parroquia Nuestra Señora del Pilar.' }
    ]
  }
];

const idaCorners = [
  { after: 1, street: 'Av. Santa Fe', lat: -34.5030, lng: -58.4935 },
  { after: 2, street: 'Av. Centenario', lat: -34.4840, lng: -58.5055 },
  { after: 3, street: 'Av. Pte. Perón', lat: -34.4560, lng: -58.5400 },
  { after: 4, street: 'Ruta 197', lat: -34.4490, lng: -58.5780 },
  { after: 5, street: 'Panamericana ramal Pilar', lat: -34.4610, lng: -58.6560 },
  { after: 7, street: 'Nazarre', lat: -34.4520, lng: -58.8960 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Av. Maipú' };

export const line203 = { lineId: '203', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Nazarre') };
