// Números de diseño. Todo lo que se ajusta probando va acá.

export const tuning = {
  // Espacio de calle: x lateral (nuestra calzada va de roadLeft a roadRight), y = -distancia. 8 unidades = 1 metro real.
  world: {
    width: 224,
    roadLeft: 64,
    roadRight: 160,
    laneCenters: [80, 112, 144],
    // carriles del costado izquierdo: mano contraria o el resto de una avenida ancha
    sideLane: 27,
    divider: 4,
    unitsPerMeter: 8,
    // cuánta calle entra a lo ancho de la pantalla
    viewWidth: 318
  },
  bus: {
    width: 26,
    length: 66,
    // en semi y auto anda solo hasta la velocidad de crucero; en manual manda el pedal
    cruiseSpeed: 176,
    // con ACELERAR apretado: cuántas veces el crucero, en la calle y en ruta o autopista
    boost: 1.5,
    boostFlow: 1.25,
    // marcha atrás: mantener el freno parado
    reverseSpeed: 45,
    reverseAccel: 60,
    reverseDelay: 0.9,
    accel: 88,
    brake: 230,
    drag: 16,
    // en manual, lo que se va frenando al soltar el acelerador
    coast: 44,
    steerRate: 100,
    kmhPerUnit: 0.25,
    capacity: 32,
    seats: 18,
    dockMinX: 132,
    dockSpeed: 10,
    dockRange: 46,
    // ventana para abrir las puertas: más allá de dockRange se cobra como mal estacionado
    dockWindow: 120,
    // parada perfecta: el centro del colectivo a menos de esto del cartel, pegado al cordón y sin frenazo
    perfectRange: 18,
    // cambio de carril con un toque
    laneGain: 4.2,
    laneMax: 92,
    // asistencia de carril con volante: al soltarlo el colectivo se acomoda solo
    assistGain: 2.6,
    assistMax: 60,
    steerDeadZone: 0.12
  },
  boarding: {
    alightTime: 0.45,
    walkInTime: 0.4,
    fareTimeout: 9,
    doorOpenDelay: 0.25
  },
  fare: {
    // Secciones reales con SUBE registrada (argentina.gob.ar/redsube, diciembre de 2026).
    // Las líneas nacionales (60) y las de la provincia (203, 365, 228) tienen cuadros distintos;
    // la página no trae un cuadro municipal aparte, así que la 520 usa el provincial.
    // Sin registrar se paga el doble.
    tables: {
      national: [
        { id: '0-3 km', maxKm: 3, price: 742.81 },
        { id: '3-6 km', maxKm: 6, price: 861.66 },
        { id: '6-12 km', maxKm: 12, price: 1002.80 },
        { id: '12-27 km', maxKm: 27, price: 1151.36 },
        { id: '+27 km', maxKm: 999, price: 1337.06 }
      ],
      provincial: [
        { id: '0-3 km', maxKm: 3, price: 1348.71 },
        { id: '3-6 km', maxKm: 6, price: 1517.29 },
        { id: '6-12 km', maxKm: 12, price: 1685.88 },
        { id: '12-27 km', maxKm: 27, price: 2023.06 },
        { id: '+27 km', maxKm: 999, price: 2378.46 }
      ]
    },
    unregisteredMultiplier: 2,
    unregisteredChance: 0.15,
    fine: 3000,
    cleanBonus: 1500
  },
  stress: {
    max: 100,
    start: 10,
    calmDecayPerSec: 0.45,
    calmAfterSec: 5,
    // lo que tarda en volver a su nivel cuando un mimo lo bajó de más
    driftPerSec: 0.035,
    cornerFast: 6,
    badParking: 4,
    collision: 14,
    pedestrianHit: 12,
    pedestrianClose: 4,
    redLight: 3,
    curbScrape: 4,
    hardBrake: 3,
    leftWithDoorsOpen: 9,
    skippedStop: 2,
    forgotPassenger: 12,
    leftPeopleWaiting: 3,
    lateRatePerSec: 0.25,
    lateAfterSec: 25,
    honkRelief: 2,
    honkSpam: 4,
    honkInQuiet: 7,
    mateRelief: 18,
    mateCooldown: 40,
    stopServed: 2,
    perfectStop: 3,
    perfectStreakBonus: 1,
    cleanInspection: 15,
    finePerInfraction: 8,
    overcharge: 3,
    insistAggressive: 8,
    kickOut: 6,
    highThreshold: 70
  },
  temper: {
    // desde este estrés, cada queja de un pasajero puede terminar en pelea
    from: 65,
    span: 45,
    maxChance: 0.8,
    cooldown: 7,
    snapEverySec: 14,
    complaintFine: 1000
  },
  // Esquinas reales: el colectivo dobla solo y levanta el pie antes de cada una.
  corners: {
    minTurn: 0.6,
    lateralGrip: 190,
    minSpeed: 88,
    easeBrake: 92,
    announceAhead: 560
  },
  // Manejo automático: maneja solo, pero lo que calma y la experiencia rinden menos.
  autoDrive: {
    reliefFactor: 0.5,
    xpPenalty: 0.4
  },
  // Autos estacionados en la mano derecha entre paradas: obligan a cambiar de carril.
  parked: {
    chance: 0.62,
    groupMin: 1,
    groupMax: 3,
    gap: 40,
    x: 150
  },
  traffic: {
    spawnAhead: 980,
    despawnBehind: 520,
    population: 10,
    density: 0.0042,
    speedMin: 110,
    speedMax: 190,
    // en ruta y autopista: ritmo de cada carril, de izquierda a derecha
    flowPace: [1.2, 1.02, 0.84],
    badDriverChance: 0.28
  },
  // Horario de llegada: según los metros reales del tramo, las paradas y los semáforos que cortan.
  schedule: {
    unitsPerSecond: 128,
    secondsPerStop: 11.5,
    secondsPerRed: 2.4,
    margin: 14,
    lateFinePer10s: 500
  },
  // Semáforos: la mayoría va en onda verde; estos son los que cortan por kilómetro.
  lights: {
    cutsPerKm: 1.6,
    green: 7,
    yellow: 2,
    red: 5.5
  },
  // El que viene corriendo el colectivo cuando ya cerrabas.
  runner: { chance: 0.2, seconds: 3.4 },
  // Propinas y charlas con pasajeros
  talk: { firstDelay: 9, every: [17, 27], answerSeconds: 7 },
  events: { ambulanceChance: 0.5, stopBusChance: 0.35 }
};

export function kmh(speed) {
  return Math.round(speed * tuning.bus.kmhPerUnit);
}
