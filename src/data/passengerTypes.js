// Tipos de pasajero: cómo sube, cómo paga y qué hace a bordo. Lo que dicen está en data/dialogues.
export const passengerTypes = {
  normal: { label: 'Pasajero', noBalance: 0.07, ringsBell: true },
  distraido: { label: 'Se duerme', noBalance: 0.04, ringsBell: false, needsReminder: true },
  borracho: { label: 'Pasado de copas', noBalance: 0.4, ringsBell: true, onboard: { every: [8, 13], stress: 3.5, calmFor: 18, falls: true } },
  agresivo: { label: 'Apurado', noBalance: 0.12, ringsBell: true, arguesFare: true, onboard: { every: [13, 20], stress: 3, calmFor: 22, onHardBrake: 3 } },
  colado: { label: 'Colado', noBalance: 1, ringsBell: true, sneaks: true },
  inspector: { label: 'Inspector', noBalance: 0, ringsBell: false },
  habitue: { label: 'Habitué', noBalance: 0, ringsBell: true }
};

// Peso base de cada tipo al armar la cola de una parada (los lugares lo modifican).
export const passengerWeights = { normal: 80, distraido: 7, agresivo: 4, borracho: 0 };
