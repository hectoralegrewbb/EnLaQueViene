// Misiones de cada tramo: salen tres al azar al arrancar. Cada una mira una estadística del viaje.
// kind: count (llegar a n), clean (que no pase nunca), end (se revisa al llegar a la terminal).
export const missionPool = [
  { id: 'perfect', kind: 'count', stat: 'perfectStops', n: [2, 4], text: (n) => `Hacé ${n} paradas perfectas` },
  { id: 'carry', kind: 'count', stat: 'carried', n: [12, 22], perStop: 2.4, text: (n) => `Llevá ${n} pasajeros` },
  { id: 'fares', kind: 'count', stat: 'fareCount', n: [6, 12], perStop: 1.6, text: (n) => `Cobrá bien ${n} boletos` },
  { id: 'calm', kind: 'count', stat: 'calmed', n: [1, 2], text: (n) => (n > 1 ? `Calmá a ${n} pasajeros` : 'Calmá a un pasajero') },
  { id: 'talk', kind: 'count', stat: 'talks', n: [2, 3], text: (n) => `Contestale a ${n} pasajeros` },
  { id: 'favor', kind: 'count', stat: 'favors', n: [1, 1], text: () => 'Cumplí un favor' },
  { id: 'tips', kind: 'count', stat: 'tips', n: [1500, 3000], step: 500, money: true, text: (n) => `Juntá $${n.toLocaleString('es-AR')} de propina` },
  { id: 'streak', kind: 'max', stat: 'bestStreak', n: [2, 3], text: (n) => `Racha de ${n} paradas perfectas` },
  { id: 'noCrash', kind: 'clean', stat: 'collisions', text: () => 'Terminá sin choques' },
  { id: 'noRed', kind: 'clean', stat: 'redLights', text: () => 'No pases ningún rojo' },
  { id: 'noScare', kind: 'clean', stat: 'pedestrianScares', text: () => 'No asustes a ningún peatón' },
  { id: 'noForget', kind: 'clean', stat: 'forgotten', text: () => 'No te olvides a nadie' },
  { id: 'noHonk', kind: 'clean', stat: 'honks', text: () => 'No toques bocina en todo el viaje' },
  { id: 'onTime', kind: 'end', text: () => 'Llegá en horario', check: (s) => s.elapsed <= s.deadline },
  { id: 'cool', kind: 'end', text: () => 'Llegá con el estrés debajo de 30', check: (s) => s.stress < 30 },
  { id: 'nobody', kind: 'end', text: () => 'No dejes a nadie en la parada', check: (s) => s.stats.leftWaiting === 0 }
];

export const missionReward = { money: 1200, xp: 50 };

// Las tres estrellas de un tramo: una por cada cosa que un buen chofer hace.
export const starRules = [
  { id: 'service', title: 'Servicio cumplido', hint: 'Dejá como mucho a 2 personas en la vereda o pasadas de su parada', check: (s) => s.stats.leftWaiting + s.stats.forgotten <= 2 },
  { id: 'onTime', title: 'En horario', hint: 'Llegá antes de que el reloj se ponga en cero', check: (s) => s.lateSeconds <= 0 },
  { id: 'clean', title: 'Manejo limpio', hint: 'Sin choques, rojos, sustos ni peleas', check: (s) => !s.stats.collisions && !s.stats.redLights && !s.stats.pedestrianScares && !s.stats.fights }
];

// Metas de carrera: se guardan entre partidas. Cada una da experiencia y plata al cumplirse.
export const careerGoals = [
  { id: 'lines', text: 'Manejá las 9 líneas', target: 9, xp: 400, money: 20000 },
  { id: 'missions', text: 'Cumplí 30 misiones', target: 30, xp: 400, money: 12000 },
  { id: 'perfect', text: 'Hacé 60 paradas perfectas', target: 60, xp: 300, money: 10000 },
  { id: 'carried', text: 'Llevá 1000 pasajeros', target: 1000, xp: 500, money: 15000 },
  { id: 'album', text: 'Juntá 30 figuritas', target: 30, xp: 400, money: 15000 },
  { id: 'stories', text: 'Terminá 5 historias de habitués', target: 5, xp: 400, money: 15000 },
  { id: 'route60', text: 'Completá la ida entera de una línea', target: 1, xp: 300, money: 10000 },
  { id: 'streak', text: 'Hacé el servicio del día 7 días seguidos', target: 7, xp: 500, money: 20000 }
];
