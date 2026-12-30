import { tuning } from '../data/tuning.js';

// Cobro como en la realidad: el chofer marca la sección según los kilómetros que viaja
// cada uno y el pasajero apoya la SUBE.
let activeTable = tuning.fare.tables.national;

// Cada línea cobra con el cuadro de su jurisdicción.
export function useFareTable(name) {
  activeTable = tuning.fare.tables[name] || tuning.fare.tables.national;
}

export function fareSections() {
  return activeTable;
}

export function correctSectionIndex(km) {
  const sections = activeTable;
  const index = sections.findIndex((s) => km <= s.maxKm);
  return index < 0 ? sections.length - 1 : index;
}

export function sectionPrice(index, unregistered = false) {
  const base = activeTable[index].price;
  return unregistered ? base * tuning.fare.unregisteredMultiplier : base;
}

export function formatMoney(amount) {
  return `$ ${amount.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// Resultado de marcar un tramo. No cambia el estado: lo aplica quien llama.
// passenger.noBalanceRoll se decide al crear al pasajero.
export function evaluateFare(passenger, chosenIndex) {
  const correct = correctSectionIndex(passenger.km);
  passenger.correctSection = correct;
  if (passenger.noBalanceRoll) {
    return { kind: 'noBalance', correct, chosen: chosenIndex };
  }
  if (passenger.type === 'agresivo' && chosenIndex >= correct && !passenger.argued) {
    passenger.argued = true;
    return { kind: 'argue', correct, chosen: chosenIndex };
  }
  if (chosenIndex < correct) return { kind: 'under', correct, chosen: chosenIndex };
  if (chosenIndex > correct) return { kind: 'over', correct, chosen: chosenIndex };
  return { kind: 'ok', correct, chosen: chosenIndex };
}

export function isEvader(passenger) {
  return passenger.paid === 'none' || passenger.paid === 'under';
}
