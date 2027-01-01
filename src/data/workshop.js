// El taller: mejoras del colectivo (tres niveles) y adornos. Se pagan con el sueldo y las propinas.
export const upgrades = [
  { id: 'motor', icon: 'engine', name: 'Motor', text: 'Sale más rápido de la parada', prices: [6000, 18000, 42000], effect: (n) => ({ accel: 1 + n * 0.13, top: 1 + n * 0.02 }) },
  { id: 'frenos', icon: 'brake', name: 'Frenos', text: 'Frena en menos metros', prices: [5000, 15000, 36000], effect: (n) => ({ brake: 1 + n * 0.09 }) },
  { id: 'suspension', icon: 'spring', name: 'Suspensión', text: 'Perdona más los frenazos', prices: [5000, 14000, 34000], effect: (n) => ({ soft: 1 - n * 0.07 }) },
  { id: 'termo', icon: 'mate', name: 'Termo', text: 'El mate se recarga antes', prices: [3500, 10000, 24000], effect: (n) => ({ mate: 1 - n * 0.2 }) },
  { id: 'tapizado', icon: 'seats', name: 'Tapizado', text: 'Pasajeros más cómodos: mejores propinas', prices: [4500, 13000, 30000], effect: (n) => ({ tips: 1 + n * 0.2 }) }
];

export const decorations = [
  { id: 'filete', name: 'Fileteado', text: 'Volutas de color en el techo', price: 4000 },
  { id: 'bandera', name: 'Banderín', text: 'Celeste y blanco, cruzado', price: 3000 },
  { id: 'rayas', name: 'Rayas de barrio', text: 'Con los colores de la línea', price: 3500 },
  { id: 'estrella', name: 'Estrella', text: 'Una sola, grande y dorada', price: 5000 },
  { id: 'luces', name: 'Luces de colores', text: 'De noche se ven de lejos', price: 9000 },
  { id: 'bocina', name: 'Bocina musical', text: 'Cinco notas que no se olvidan', price: 7000 }
];

const neutral = { accel: 1, brake: 1, soft: 1, top: 1, mate: 1, tips: 1 };

// Junta los efectos de todas las mejoras compradas.
export function upgradeMods(save) {
  return upgrades.reduce((mods, u) => {
    const level = save.upgrades[u.id] || 0;
    return level ? { ...mods, ...u.effect(level) } : mods;
  }, { ...neutral });
}

export const upgradePrice = (u, save) => u.prices[save.upgrades[u.id] || 0] ?? null;

// Luces de neón debajo del colectivo: una puesta a la vez. Se ven de noche, al atardecer,
// con el cielo nublado y con lluvia (de día con sol apenas se notan).
export const neonColors = [
  { id: 'celeste', name: 'Neón celeste', text: 'Frío como la mañana de invierno', rgb: 0x4fd4ff, price: 6000 },
  { id: 'rosa', name: 'Neón rosa', text: 'Para el bondi más fachero', rgb: 0xff5fc8, price: 6000 },
  { id: 'verde', name: 'Neón verde', text: 'Verde de semáforo que te deja pasar', rgb: 0x5dff8a, price: 6000 },
  { id: 'violeta', name: 'Neón violeta', text: 'Boliche sobre ruedas', rgb: 0xa46bff, price: 8000 },
  { id: 'naranja', name: 'Neón naranja', text: 'Como los faroles de la avenida', rgb: 0xff9a3c, price: 8000 },
  { id: 'arcoiris', name: 'Neón arcoíris', text: 'Va cambiando de color solo', rgb: null, price: 15000 }
];

export const neonById = (id) => neonColors.find((n) => n.id === id) || null;
