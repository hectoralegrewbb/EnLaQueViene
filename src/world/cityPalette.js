import { palette } from '../art/pixelCanvas.js';

// Colores de la ciudad real, en la misma línea flat del juego.
export const zoneIds = { city: 0, suburb: 1, town: 2, route: 3, highway: 4, industrial: 5 };

// Color del suelo que queda entre edificios, por tipo de zona.
export const zoneBase = [0xc4b9a6, 0x8dbf74, 0xc9bea9, 0x9cc47a, 0x93bd78, 0xb4ada0];

export const ground = {
  asphalt: palette.asphalt,
  sideAsphalt: 0x545968,
  sidewalk: palette.sidewalk,
  curb: palette.curb,
  verge: 0x86b96e,
  gravel: 0xb0a493,
  white: palette.laneWhite,
  yellow: palette.laneYellow,
  path: 0xe9e0cf,
  ballast: 0x9c9184,
  rail: 0x6b6f7e,
  tie: 0x7a6452,
  water: 0x6fb4dc
};

// Tipos de suelo que vienen del mapa (ver tools/mapBake).
export const landColors = {
  1: 0x86bf6c, 2: 0x6fae62, 3: 0xe2bd8c, 4: 0xaebf9a, 5: 0xdfd3b8, 6: 0xe6d5cd, 7: 0x5f9f58, 8: 0xdcd2c1, 9: 0xdcbc66, 10: 0xa89f92, 11: 0xc3bdb1
};

// Fachadas: revoques claros, ladrillo a la vista y algún gris de oficina.
export const wallColors = [0xf1e6d2, 0xe6d6bd, 0xdccab2, 0xcfd6dd, 0xeadfce, 0xc9a68a, 0xb9856b, 0xf4efe6, 0xd9bd95, 0xaebac6, 0xe3c9b4, 0xc98f72];
export const glassWalls = [0x7f98b8, 0x6f8aa8, 0x8aa6b8];

// Terrazas vistas de arriba: mucha membrana rojiza y gris, como en la foto aérea.
export const roofColors = [0xd9735a, 0xcf7d62, 0xc9634e, 0xaeb7c4, 0x9fb3c8, 0xc8c2b6, 0xe0a86b, 0xd8cdb9, 0xb79c88, 0xa38bc0, 0x7fb6ad, 0xf0c98a];
export const tileRoofs = [0xd9735a, 0xc9634e, 0xe08a66, 0xb85a48];
export const sheetRoofs = [0xaab4c2, 0xc6ced8, 0x93a0b2, 0x9db3a8];

export const shopColors = {
  food: 0xe8604a, pizza: 0xe0503a, cafe: 0x9a6346, ice: 0xf08ab0, bar: 0x8f63c9, market: 0x3aa37a, butcher: 0xc9423a, kiosk: 0xf6a53a,
  cloth: 0xd9628f, health: 0x2f9a5c, bank: 0x3a76d0, home: 0xc98a3c, tech: 0x3f8fb0, book: 0x5a6fb8, toy: 0xf08a3c, gym: 0x4a4f5e, hotel: 0x4a5fa8,
  gas: 0x2f6fd6, car: 0x6f7486, shop: 0x4a86d8, beauty: 0xc06aa8, pet: 0x7fa04a, travel: 0x3fa0a8, laundry: 0x5fa8d8, church: 0xb89a5a, theater: 0xb0407a
};

export const treeTones = [
  [0x3d7f52, 0x4f9a5a, 0x8cc96a], [0x3a7a55, 0x559f5a, 0x9bd06f], [0x467f48, 0x64a552, 0xa6d36a], [0x35735a, 0x4c927a, 0x86c2a0]
];
// lapachos y jacarandás: alguno que otro en flor
export const bloomTones = [[0x7a5fae, 0x9a7fd0, 0xc3aeea], [0xb85a8a, 0xd97aa8, 0xf2b0cc]];

export function shadeRgb(rgb, k) {
  const c = (s) => Math.max(0, Math.min(255, Math.round(((rgb >> s) & 255) * k)));
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

export function mixRgb(a, b, t) {
  const c = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
}

// Azar fijo a partir de una posición: el mismo edificio sale siempre igual.
export function hash(a, b = 0, c = 0) {
  let h = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((b | 0) + 0x7f4a7c15, 0xc2b2ae35) ^ Math.imul((c | 0) + 77, 0x27d4eb2f);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
