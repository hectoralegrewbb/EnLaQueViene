// Números de diseño. Todo lo que se ajusta probando va acá.

export const tuning = {
  world: {
    width: 224,
    roadLeft: 64,
    roadRight: 160,
    laneCenters: [80, 112, 144],
    stopSpacing: 1500,
    introLength: 640,
    outroLength: 420,
    blockLength: 300,
    // Avenida derecha: el recorrido real se recorre en línea recta y las calles cambian de nombre en cada cruce.
    straightAvenue: true
  },
  bus: {
    width: 26,
    length: 66,
    maxSpeed: 240,
    // marcha atrás: mantener el freno parado
    reverseSpeed: 45,
    reverseAccel: 60,
    reverseDelay: 0.45,
    accel: 78,
    brake: 230,
    drag: 16,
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
    // asistencia de carril: al soltar el volante el colectivo se acomoda solo al carril más cercano
    assistGain: 2.6,
    assistMax: 60,
    // volante analógico (táctil): zona muerta al centro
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
  // Playón de la línea al costado de la calle, antes de la primera parada (en distancia desde el inicio).
  base: {
    sFrom: 250,
    sTo: 650,
    gateFrom: 470,
    gateTo: 650,
    x0: 186,
    x1: 300,
    busX: 212,
    busS: 320,
    parkedX: 264,
    speedCap: 80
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
  corners: {
    radius: 110,
    // giros menores a ~26 grados son curvitas: no se anuncian ni frenan a nadie
    minTurn: 0.45,
    safeSpeed: 120,
    fastSpeed: 165,
    // empuje hacia afuera en la curva (px/s por velocidad² × curvatura)
    drift: 0.2,
    secondsPerTurn: 3,
    announceAhead: 520
  },
  // Manejo automático: maneja solo, pero lo que calma y la experiencia rinden menos.
  autoDrive: {
    reliefFactor: 0.5,
    xpPenalty: 0.4
  },
  // Autos estacionados en la mano derecha entre paradas: obligan a cambiar de carril.
  parked: {
    chance: 0.75,
    groupMin: 2,
    groupMax: 4,
    gap: 36,
    x: 150
  },
  traffic: {
    spawnAhead: 760,
    despawnBehind: 420,
    population: 8,
    density: 0.0042,
    speedMin: 110,
    speedMax: 190,
    badDriverChance: 0.28
  },
  schedule: {
    secondsPerStop: 26,
    secondsPerBoarding: 2.2,
    // Horario de llegada a la terminal: segundos por parada más un margen.
    deadlinePerStop: 20,
    deadlineBase: 20,
    lateFinePer10s: 500
  }
};

export function kmh(speed) {
  return Math.round(speed * tuning.bus.kmhPerUnit);
}
