// Números de diseño. Todo lo que se ajusta probando va acá.

export const tuning = {
  world: {
    width: 224,
    roadLeft: 64,
    roadRight: 160,
    laneCenters: [80, 112, 144],
    stopSpacing: 1500,
    introLength: 260,
    outroLength: 420,
    blockLength: 300
  },
  bus: {
    width: 26,
    length: 66,
    maxSpeed: 240,
    reverseSpeed: 0,
    accel: 78,
    brake: 230,
    drag: 16,
    steerRate: 100,
    kmhPerUnit: 0.25,
    capacity: 32,
    seats: 18,
    dockMinX: 132,
    dockSpeed: 10,
    dockRange: 46
  },
  boarding: {
    alightTime: 0.45,
    walkInTime: 0.4,
    fareTimeout: 9,
    doorOpenDelay: 0.25
  },
  fare: {
    // Secciones reales de las líneas nacionales del AMBA con SUBE registrada
    // (argentina.gob.ar/redsube, vigente en diciembre de 2026). Sin registrar se paga el doble.
    sections: [
      { id: '0-3 km', maxKm: 3, price: 742.81 },
      { id: '3-6 km', maxKm: 6, price: 861.66 },
      { id: '6-12 km', maxKm: 12, price: 1002.80 },
      { id: '12-27 km', maxKm: 27, price: 1151.36 }
    ],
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
    collision: 14,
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
    cleanInspection: 15,
    finePerInfraction: 8,
    overcharge: 3,
    insistAggressive: 8,
    kickOut: 6,
    highThreshold: 70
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
    deadlinePerStop: 15,
    deadlineBase: 20,
    lateFinePer10s: 500
  }
};

export function kmh(speed) {
  return Math.round(speed * tuning.bus.kmhPerUnit);
}
