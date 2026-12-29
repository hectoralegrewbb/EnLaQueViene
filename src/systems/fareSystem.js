import { tuning } from '../data/tuning.js';

// Cobro con la máquina: el chofer marca el tramo según cuántas paradas viaja cada uno.
export function correctSectionIndex(stopsAhead) {
  const sections = tuning.fare.sections;
  return sections.findIndex((s) => stopsAhead <= s.maxStops);
}

export function sectionPrice(index) {
  return tuning.fare.sections[index].price;
}

// Resultado de marcar un tramo. No cambia el estado: lo aplica quien llama.
// passenger.noBalanceRoll se decide al crear al pasajero.
export function evaluateFare(passenger, chosenIndex) {
  const correct = correctSectionIndex(passenger.destIndex - passenger.boardIndex);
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
