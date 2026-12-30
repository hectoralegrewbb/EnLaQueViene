import { reverseLeg } from './legTools.js';

// Línea 520 (La Central de Escobar, municipal de Pilar) · Estación Pilar ↔ Estación Pte. Derqui.
// Recorrido 1 del Decreto 1799/19 de Pilar (SIBOM): Nazarre, Braschi, Vergani, Lagrave, Av. Lagomarsino (Ruta 8),
// Av. Juan Domingo Perón y Av. de Mayo hasta la estación Derqui. Sigue hasta Estación Toro; el juego corta en Derqui.
// Ojo: en marzo de 2024 La Izquierda Diario contó un corte de servicio en barrios de Derqui.
// Las paradas son una selección para el juego; lat/lng aproximadas.

export const derquiStation = {
  id: 'derqui', name: 'Estación Pte. Derqui', street: 'Av. de Mayo', lat: -34.4925, lng: -58.8435,
  zone: 'town',
  tags: ['terminal', 'station'],
  places: [
    { kind: 'station', label: 'Estación Presidente Derqui', side: 'left', note: 'Derqui tiene estación del San Martín.' }
  ]
};

const idaStops = [
  {
    id: 'pilar520', name: 'Estación Pilar', street: 'Nazarre', lat: -34.4585, lng: -58.9140,
    zone: 'town',
    tags: ['terminal', 'station'],
    places: [
      { kind: 'station', label: 'Estación Pilar', side: 'left', note: 'Estación Pilar, del San Martín.' },
      { kind: 'plaza', label: 'Plaza 12 de Octubre', side: 'right', note: 'Frente a la plaza está la parroquia Nuestra Señora del Pilar.' }
    ]
  },
  {
    id: 'pilarCentro', name: 'Pilar centro', street: 'Víctor Vergani', lat: -34.4560, lng: -58.9070,
    zone: 'town',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Comercios del centro', side: 'right' }]
  },
  {
    id: 'lagomarsino', name: 'Lagomarsino y Panamericana', street: 'Av. Lagomarsino', lat: -34.4505, lng: -58.8905,
    zone: 'route',
    tags: ['bridge', 'shops'],
    places: [
      { kind: 'highwayBridge', label: 'Panamericana', side: 'over', note: 'Lagomarsino es la vieja Ruta 8 y cruza la Panamericana en el kilómetro 50.' }
    ]
  },
  {
    id: 'austral520', name: 'Hospital Austral', street: 'Av. Pte. Perón', lat: -34.4560, lng: -58.8640,
    zone: 'route',
    tags: ['hospital'],
    places: [
      { kind: 'hospital', label: 'Hospital Universitario Austral', side: 'left', note: 'El Hospital Austral queda entre Pilar y Derqui.' }
    ]
  },
  {
    id: 'ruta234', name: 'Perón y Ruta 234', street: 'Av. Pte. Perón', lat: -34.4745, lng: -58.8530,
    zone: 'route',
    tags: ['shops'],
    places: [{ kind: 'kiosco', label: 'Kiosco', side: 'right' }]
  },
  derquiStation
];

const idaCorners = [
  { after: 0, street: 'Víctor Vergani', lat: -34.4575, lng: -58.9100 },
  { after: 1, street: 'Av. Lagomarsino', lat: -34.4540, lng: -58.9010 },
  { after: 2, street: 'Av. Pte. Perón', lat: -34.4520, lng: -58.8800 },
  { after: 4, street: 'Av. de Mayo', lat: -34.4880, lng: -58.8460 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Nazarre' };

export const line520 = { lineId: '520', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Av. de Mayo') };
