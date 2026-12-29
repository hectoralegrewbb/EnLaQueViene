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
    // Tramos por cantidad de paradas hasta el destino.
    sections: [
      { id: 'T1', maxStops: 2, price: 100, label: '1-2 par.' },
      { id: 'T2', maxStops: 4, price: 120, label: '3-4 par.' },
      { id: 'T3', maxStops: 6, price: 140, label: '5-6 par.' },
      { id: 'T4', maxStops: 99, price: 160, label: '7+ par.' }
    ],
    fine: 300
  },
  stress: {
    max: 100,
    start: 10,
    calmDecayPerSec: 0.55,
    calmAfterSec: 4,
    collision: 14,
    curbScrape: 4,
    hardBrake: 3,
    leftWithDoorsOpen: 9,
    skippedStop: 10,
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
  traffic: {
    spawnAhead: 520,
    despawnBehind: 260,
    density: 0.0042,
    speedMin: 110,
    speedMax: 190,
    badDriverChance: 0.28
  },
  schedule: {
    secondsPerStop: 26,
    secondsPerBoarding: 2.2
  }
};

export function kmh(speed) {
  return Math.round(speed * tuning.bus.kmhPerUnit);
}
