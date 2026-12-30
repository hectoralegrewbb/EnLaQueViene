// Misiones de cada tramo: salen tres al azar al arrancar. Cada una mira una estadística del viaje.
// kind: count (llegar a n), clean (que no pase nunca), end (se revisa al llegar a la terminal).
export const missionPool = [
  { id: 'perfect', kind: 'count', stat: 'perfectStops', n: [2, 4], text: (n) => `Hacé ${n} paradas perfectas` },
  { id: 'carry', kind: 'count', stat: 'carried', n: [12, 22], perStop: 2.4, text: (n) => `Llevá ${n} pasajeros` },
  { id: 'fares', kind: 'count', stat: 'fares', n: [8, 16], perStop: 1.8, text: (n) => `Cobrá bien ${n} boletos` },
  { id: 'calm', kind: 'count', stat: 'calmed', n: [1, 2], text: (n) => (n > 1 ? `Calmá a ${n} pasajeros` : 'Calmá a un pasajero') },
  { id: 'noCrash', kind: 'clean', stat: 'collisions', text: () => 'Terminá sin choques' },
  { id: 'noRed', kind: 'clean', stat: 'redLights', text: () => 'No pases ningún rojo' },
  { id: 'noScare', kind: 'clean', stat: 'pedestrianScares', text: () => 'No asustes a ningún peatón' },
  { id: 'noForget', kind: 'clean', stat: 'forgotten', text: () => 'No te olvides a nadie' },
  { id: 'noHonk', kind: 'clean', stat: 'honks', text: () => 'No toques bocina en todo el viaje' },
  { id: 'onTime', kind: 'end', text: () => 'Llegá en horario', check: (s) => s.elapsed <= s.deadline },
  { id: 'cool', kind: 'end', text: () => 'Llegá con el estrés debajo de 40', check: (s) => s.stress < 40 }
];

export const missionReward = { money: 1200, xp: 50 };

// Metas de carrera: se guardan entre partidas. Cada una da experiencia al cumplirse.
export const careerGoals = [
  { id: 'lines', text: 'Manejá todas las líneas', target: 9, xp: 400 },
  { id: 'missions', text: 'Cumplí 30 misiones', target: 30, xp: 400 },
  { id: 'perfect', text: 'Hacé 60 paradas perfectas', target: 60, xp: 300 },
  { id: 'carried', text: 'Llevá 1000 pasajeros', target: 1000, xp: 500 }
];
