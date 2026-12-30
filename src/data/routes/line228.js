import { reverseLeg } from './legTools.js';
import { puenteSaavedraNorte, ruta197Panamericana, tortugas } from './northStops.js';
import { derquiStation } from './line520.js';

// Línea 228F (La Central, según el cartel de la foto de Hector: 291-228F-520) · Puente Saavedra ↔ Derqui x Panamericana.
// Corredor según Transit, relevado el 30/12/2026: Zufriategui, Panamericana (Melo, Malaver, Ugarte, Paraná,
// Edison, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes y Del Viso hasta Derqui.
// Ojo: en abril de 2025 El Cronista contó que se suspendió el ramal a Zárate; Transit lo sigue mostrando.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  { ...puenteSaavedraNorte, street: 'Zufriategui' },
  {
    id: 'panamericanaMelo', name: 'Panamericana y Melo', street: 'Panamericana', lat: -34.5268, lng: -58.4930,
    zone: 'highway',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Colectora de Florida', side: 'right' }]
  },
  {
    id: 'unicenter', name: 'Unicenter', street: 'Panamericana', lat: -34.5088, lng: -58.5236,
    zone: 'highway',
    tags: ['shops'],
    places: [
      { kind: 'mall', label: 'Unicenter', side: 'right', note: 'Unicenter, sobre la Panamericana en Martínez, es de los shoppings más grandes del país.' }
    ]
  },
  {
    id: 'fondoLegua', name: 'Fondo de la Legua', street: 'Panamericana', lat: -34.4928, lng: -58.5525,
    zone: 'highway',
    tags: ['bridge'],
    places: [
      { kind: 'highwayBridge', label: 'Puente Fondo de la Legua', side: 'over', note: 'Fondo de la Legua cruza la Panamericana entre San Isidro y Boulogne.' }
    ]
  },
  {
    id: 'ruta202', name: 'Panamericana y Ruta 202', street: 'Panamericana', lat: -34.4755, lng: -58.6195,
    zone: 'highway',
    tags: ['shops'],
    places: [{ kind: 'kiosco', label: 'Kiosco de la colectora', side: 'right' }]
  },
  { ...ruta197Panamericana, street: 'Panamericana', zone: 'highway' },
  tortugas,
  {
    id: 'delViso', name: 'Del Viso', street: 'Av. Constituyentes', lat: -34.4385, lng: -58.7860,
    zone: 'town',
    tags: ['station'],
    places: [
      { kind: 'station', label: 'Estación Del Viso', side: 'left', note: 'Del Viso tiene estación del Belgrano Norte.' },
      { kind: 'plaza', label: 'Plaza de Del Viso', side: 'right' }
    ]
  },
  derquiStation
];

const idaCorners = [
  { after: 0, street: 'Panamericana', lat: -34.5330, lng: -58.4850 },
  { after: 6, street: 'Av. Constituyentes', lat: -34.4345, lng: -58.7620 },
  { after: 7, street: 'Av. de Mayo', lat: -34.4700, lng: -58.8200 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Zufriategui' };

export const line228 = { lineId: '228', fare: 'provincial', ida, vuelta: reverseLeg(ida, 'Av. de Mayo') };
