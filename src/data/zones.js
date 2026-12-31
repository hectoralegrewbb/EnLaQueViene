// Tipos de zona del mapa real (el número sale del horneado, ver tools/mapBake) y qué cambian en el juego.
// crossings: hay peatones y vereda. parked: autos estacionados. speed: cuánto más rápido se circula.
// flow: el tránsito va ordenado por carril (los lentos a la derecha, los apurados a la izquierda).
export const zones = [
  { id: 'city', name: 'Ciudad', crossings: true, parked: true, speed: 1, birds: true },
  { id: 'suburb', name: 'Barrio', crossings: true, parked: true, speed: 1, birds: true },
  { id: 'town', name: 'Centro', crossings: true, parked: true, speed: 0.95, birds: true },
  { id: 'route', name: 'Ruta', crossings: false, parked: false, flow: true, speed: 1.4, birds: false },
  { id: 'highway', name: 'Autopista', crossings: false, parked: false, flow: true, speed: 1.9, birds: false },
  { id: 'industrial', name: 'Zona industrial', crossings: true, parked: true, speed: 1.05, birds: false }
];
