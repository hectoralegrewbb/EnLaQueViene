// Tipos de tramo del escenario. Cada parada dice en qué tramo está (zone); entre dos paradas
// el cambio se hace a mitad de camino. Sin zone, la parada es ciudad.
//
// ground: piso de cada franja (izquierda de la avenida, vereda derecha).
// strips: qué edificios van en cada franja (cerca y lejos), su altura y cuánto espacio vacío dejar.
// leftRoad: carriles al costado izquierdo (mano contraria o autopista), sin edificios ni veredas.

export const zones = {
  city: {
    leftGround: 'sidewalkTile', rightGround: 'sidewalkTile',
    near: { keys: 'roof', count: 10, h: [0.7, 1.4], gap: 0 },
    far: { keys: 'roof', count: 10, h: [0.7, 1.4], gap: 0 },
    crossings: true, trees: 0.75, treeKey: 'tree', parked: true
  },
  suburb: {
    leftGround: 'vergeTile', rightGround: 'vergeTile',
    near: { keys: 'house', count: 8, h: [0.25, 0.45], gap: 0.1 },
    far: { keys: 'house', count: 8, h: [0.25, 0.45], gap: 0.1 },
    crossings: true, trees: 0.95, treeKey: 'tree', parked: true
  },
  town: {
    leftGround: 'sidewalkTile', rightGround: 'sidewalkTile',
    near: { keys: 'lowShop', count: 6, h: [0.25, 0.5], gap: 0 },
    far: { keys: 'house', count: 8, h: [0.25, 0.4], gap: 0.15 },
    crossings: true, trees: 0.5, treeKey: 'tree', parked: true
  },
  // parque industrial: galpones a los dos lados, calles anchas y pocos árboles
  industrial: {
    leftGround: 'vergeTile', rightGround: 'vergeTile',
    near: { keys: 'galpon', count: 3, h: [0.4, 0.6], gap: 0.12, extra: [['lowShop', 2, 0.3]] },
    far: { keys: 'galpon', count: 3, h: [0.4, 0.6], gap: 0.1 },
    crossings: true, trees: 0.3, treeKey: 'tree', parked: true
  },
  // ruta de cuatro carriles: dos para cada mano con cantero en el medio
  route: {
    road: 'routeRoadTile', leftRoad: 'oncomingTile', divider: 'medianTile', rightGround: 'gravel',
    near: { keys: 'field', count: 4, h: [0, 0], gap: 0.25, extra: [['galpon', 3, 0.45], ['gasStation', 1, 0.3]] },
    far: { keys: 'field', count: 4, h: [0, 0], gap: 0.1, extra: [['galpon', 3, 0.45]] },
    crossings: false, trees: 0.55, treeKey: 'treeTall', parked: false, sideTraffic: 'oncoming'
  },
  // colectora de la Panamericana: la autopista corre al lado, separada por el guardarraíl
  highway: {
    leftRoad: 'highwayTile', divider: 'guardrailTile', rightGround: 'sidewalkTile',
    near: { keys: 'galpon', count: 3, h: [0.4, 0.6], gap: 0.15, extra: [['gasStation', 1, 0.3], ['lowShop', 6, 0.35]] },
    far: { keys: 'galpon', count: 3, h: [0.4, 0.6], gap: 0.2 },
    crossings: false, trees: 0.25, treeKey: 'tree', parked: false, sideTraffic: 'highway'
  }
};

export function zoneOf(stop) {
  return zones[stop.zone] || zones.city;
}
