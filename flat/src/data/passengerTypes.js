// Tipos de pasajero. Cada uno define cómo sube, cómo paga y qué hace a bordo.
// face: cómo se dibuja la cara en el panel del interior (ver art/faceArt.js).

export const passengerTypes = {
  normal: {
    label: 'Pasajero',
    face: 'normal',
    lines: ['Hasta {stop}, jefe.', '{stop}, por favor.', 'Me deja en {stop}.', '¿Va a {stop}? Uno, gracias.'],
    noBalance: 0.08,
    ringsBell: true
  },
  distraido: {
    label: 'Distraído',
    face: 'distraido',
    lines: ['Avisame en {stop}, ¿sí? Me duermo enseguida.', 'Voy a {stop}. Si me duermo, me chiflás.'],
    noBalance: 0.04,
    ringsBell: false,
    needsReminder: true
  },
  borracho: {
    label: 'Borracho',
    face: 'borracho',
    lines: ['Hassta... ¿{stop}? Ssí, eso.', '¡Maestro! A {stop}... o por ahí.'],
    noBalance: 0.45,
    ringsBell: true,
    onboard: { every: [7, 11], stress: 4, calmFor: 16, falls: true }
  },
  agresivo: {
    label: 'Agresivo',
    face: 'agresivo',
    lines: ['{stop}. Y apurate que llego tarde.', '¡{stop}! ¿Vas a tardar mucho?'],
    noBalance: 0.15,
    ringsBell: true,
    arguesFare: true,
    onboard: { every: [12, 18], stress: 3, calmFor: 20, onHardBrake: 3 }
  },
  colado: {
    label: 'Colado',
    face: 'colado',
    lines: ['...'],
    noBalance: 1,
    ringsBell: true,
    sneaks: true
  },
  inspector: {
    label: 'Inspector',
    face: 'inspector',
    lines: ['Inspección. Buenas tardes a todos.'],
    noBalance: 0,
    ringsBell: false
  }
};

// Peso base de cada tipo al armar la cola de una parada (los lugares lo modifican).
export const passengerWeights = { normal: 79, distraido: 7, agresivo: 4, borracho: 0 };

export const firstNames = ['Marta', 'Raúl', 'Sofi', 'Nico', 'Graciela', 'Tito', 'Lucía', 'Beto', 'Mirta', 'Juanma', 'Rocío', 'Cacho', 'Vale', 'Hugo', 'Agus', 'Norma', 'Fede', 'Chiara', 'Rubén', 'Male'];
