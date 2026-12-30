import { reverseLeg } from './legTools.js';

// Línea 90 · Barrio 21-24 ↔ Vicente López. Desde agosto de 2025 la 90 se fusionó con la 151
// y este recorrido sigue como 151 ramal B (Gobierno de la Ciudad, noticia del 22/8/2025).
// Calles del ramal B según buenosaires.gob.ar (línea 151), relevado el 30/12/2026: Osvaldo Cruz, Iriarte,
// Vélez Sarsfield, Entre Ríos, Caseros, Salta, Brasil, Garay, Entre Ríos, Hipólito Yrigoyen, Av. de Mayo,
// Rivadavia, Salguero, Córdoba, Concepción Arenal, Elcano, Cramer, García del Río, Cabildo y Maipú.
// Las paradas son una selección para el juego; lat/lng aproximadas.

const idaStops = [
  {
    id: 'barrio2124', name: 'Barrio 21-24', street: 'Av. Osvaldo Cruz', lat: -34.6460, lng: -58.3920,
    zone: 'suburb',
    tags: ['terminal'],
    places: [{ kind: 'kiosco', label: 'Almacén', side: 'right' }]
  },
  {
    id: 'caseros90', name: 'Caseros y Entre Ríos', street: 'Av. Caseros', lat: -34.6355, lng: -58.3890,
    zone: 'city',
    tags: ['shops'],
    places: [{ kind: 'shop', label: 'Comercios de Parque Patricios', side: 'right' }]
  },
  {
    id: 'constitucion90', name: 'Constitución', street: 'Av. Brasil', lat: -34.6275, lng: -58.3810,
    zone: 'city',
    tags: ['station', 'shops'],
    places: [{ kind: 'station', label: 'Estación Constitución', side: 'left', note: 'Constitución: el Roca, el subte C y media ciudad caminando apurada.' }]
  },
  {
    id: 'congreso90', name: 'Congreso', street: 'Av. Entre Ríos', lat: -34.6092, lng: -58.3920,
    zone: 'city',
    tags: ['plaza', 'subway'],
    places: [{ kind: 'congreso', label: 'Congreso de la Nación', side: 'left', note: 'Plaza del Congreso: marchas, palomas y gente apurada.' }]
  },
  {
    id: 'salguero90', name: 'Córdoba y Salguero', street: 'Av. Córdoba', lat: -34.5965, lng: -58.4180,
    zone: 'city',
    tags: ['shops'],
    places: [{ kind: 'pizzeria', label: 'Pizzería', side: 'right' }]
  },
  {
    id: 'colegiales90', name: 'Elcano y Cramer', street: 'Av. Elcano', lat: -34.5735, lng: -58.4560,
    zone: 'city',
    tags: ['station'],
    places: [{ kind: 'station', label: 'Estación Colegiales', side: 'left' }]
  },
  {
    id: 'saavedra90', name: 'Parque Saavedra', street: 'Av. García del Río', lat: -34.5540, lng: -58.4790,
    zone: 'suburb',
    tags: ['park'],
    places: [{ kind: 'plaza', label: 'Parque Saavedra', side: 'right' }]
  },
  {
    id: 'vicenteLopez90', name: 'Estación de transferencia Vicente López', street: 'Av. Maipú', lat: -34.5370, lng: -58.4790,
    zone: 'city',
    tags: ['terminal', 'bridge'],
    places: [{ kind: 'highwayBridge', label: 'Av. General Paz', side: 'over', note: 'Cruza la General Paz por el Metrobús de Cabildo y Maipú.' }]
  }
];

const idaCorners = [
  { after: 0, street: 'Av. Caseros', lat: -34.6400, lng: -58.3950 },
  { after: 1, street: 'Av. Brasil', lat: -34.6300, lng: -58.3860 },
  { after: 2, street: 'Av. Entre Ríos', lat: -34.6230, lng: -58.3900 },
  { after: 3, street: 'Av. Córdoba', lat: -34.6000, lng: -58.4100 },
  { after: 4, street: 'Av. Elcano', lat: -34.5800, lng: -58.4450 },
  { after: 5, street: 'Av. García del Río', lat: -34.5620, lng: -58.4700 },
  { after: 6, street: 'Av. Maipú', lat: -34.5440, lng: -58.4890 }
];

const ida = { stops: idaStops, corners: idaCorners, startStreet: 'Av. Osvaldo Cruz' };

export const line90 = { lineId: '90', fare: 'national', ida, vuelta: reverseLeg(ida, 'Av. Maipú') };
