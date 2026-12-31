import { gameBus } from '../core/gameBus.js';
import { radio } from '../audio/radio.js';

// Noticias y frases de la radio: con la radio prendida, cada tanto el locutor dice algo
// que cambia el humor del pasaje, la paciencia del chofer o el tránsito. Salen al azar y no se repiten.
const news = [
  { text: 'Aumenta el boleto desde mañana. El pasaje ya viene calentito.', stress: 5, mood: 'annoyed' },
  { text: 'Corte total en la avenida por una marcha: se viene el embotellamiento.', stress: 3, traffic: 1.5 },
  { text: 'Ola de calor: 38 de térmica, y el aire del colectivo en el taller.', stress: 4, mood: 'annoyed' },
  { text: 'Paro de trenes: los colectivos van a ir explotados.', stress: 3, crowd: 1.5 },
  { text: 'Se cortó la luz en media ciudad: semáforos apagados y todos a la buena de Dios.', stress: 2, traffic: 1.3 },
  { text: 'La empresa recuerda a sus choferes cumplir el horario. Sin excusas.', stress: 3 },
  { text: 'Se viene una lluvia fuerte. Paraguas mojados arriba del colectivo.', stress: 2, mood: 'annoyed' },
  { text: '¡Ganó la Selección! Bocinazos de alegría en todas las avenidas.', stress: -9, mood: 'happy' },
  { text: 'Aguinaldo depositado: hoy todos tienen saldo en la SUBE.', stress: -5, mood: 'happy' },
  { text: 'Confirmado: se viene fin de semana largo. Todos de buen humor.', stress: -6, mood: 'happy' },
  { text: 'Llamado de una oyente: "Saludo a mi hijo, que maneja un colectivo".', stress: -4 },
  { text: 'Pronóstico: 50 % de chances de que el colectivo venga lleno. El otro 50 también.', stress: 0 },
  { text: 'Dato del día: el colectivo nació en Buenos Aires en 1928, como taxi compartido.', stress: -1 },
  { text: 'Buscan al dueño de un paraguas olvidado en un colectivo. Hace tres años.', stress: -1 },
  { text: 'Tránsito liviano en la zona: buen momento para recuperar el horario.', stress: -2, traffic: 0.6 },
  { text: 'Un oyente pregunta si el colectivo "viene o no viene". La respuesta: en la que viene.', stress: -2 },
  { text: 'Nos escribe Beto, de Lanús: "Me bajé en la parada equivocada y conocí a mi mujer".', stress: -3, mood: 'happy' },
  { text: 'Receta de hoy: guiso de lo que haya. Paso uno: ver qué hay.', stress: -1 },
  { text: 'Se perdió un loro que dice "corriéndose al fondo". Se ofrece recompensa.', stress: -3 },
  { text: 'Encuesta: el 90 % dice que se corre al fondo. El 10 % dice la verdad.', stress: -2 },
  { text: 'Tránsito: hay demoras donde siempre. Y donde nunca, también.', stress: 1, traffic: 1.2 },
  { text: 'Horóscopo para choferes: hoy el rojo no es su color.', stress: -1 },
  { text: 'Oferta: milanesas al precio de antes. El precio de antes de ayer.', stress: 0, crowd: 1.2 },
  { text: 'Un vecino denuncia un bache. El bache pide derecho a réplica.', stress: -2 },
  { text: 'Cumple cien años una pasajera: dice que el secreto es no apurarse nunca.', stress: -3, mood: 'happy' }
];

const firstDelay = [10, 16];
const every = [32, 50];
const effectSeconds = 40;

export class RadioNews {
  constructor(state, rng, stress, passengers, traffic) {
    this.state = state;
    this.rng = rng;
    this.stress = stress;
    this.passengers = passengers;
    this.traffic = traffic;
    // orden al azar para esta partida, sin repetir
    this.queue = news.map((n) => ({ n, k: rng.next() })).sort((a, b) => a.k - b.k).map((x) => x.n);
    this.timer = rng.range(...firstDelay);
    this.effectTimer = 0;
  }

  update(dt) {
    const s = this.state;
    if (this.effectTimer > 0) {
      this.effectTimer -= dt;
      if (this.effectTimer <= 0) this.clearEffects();
    }
    if (!radio.station || s.phase !== 'route' || s.finished) return;
    this.timer -= dt;
    if (this.timer > 0 || !this.queue.length) return;
    this.timer = this.rng.range(...every);
    this.announce(this.queue.shift());
  }

  announce(item) {
    const s = this.state;
    gameBus.emit('radioNews', { station: radio.station, text: item.text, tone: item.stress > 0 ? 'bad' : item.stress < 0 ? 'good' : 'info' });
    if (item.stress > 0) this.stress.add(item.stress, 'La radio');
    if (item.stress < 0) this.stress.relieve(-item.stress, 'La radio');
    if (item.mood) {
      s.onboard.forEach((p) => {
        if (p.type === 'inspector') return;
        if (item.mood === 'happy') {
          p.mood = 'ok';
          p.calm = Math.max(p.calm || 0, 20);
        } else if (p.mood === 'ok') {
          p.mood = 'annoyed';
        }
      });
    }
    if (item.traffic) {
      this.traffic.populationFactor = item.traffic;
      this.effectTimer = effectSeconds;
    }
    if (item.crowd) {
      s.crowdBoost = item.crowd;
      this.effectTimer = effectSeconds;
    }
  }

  clearEffects() {
    this.traffic.populationFactor = 1;
    this.state.crowdBoost = 1;
  }
}
