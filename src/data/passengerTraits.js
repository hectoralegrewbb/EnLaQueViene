// Piezas para armar pasajeros al azar: nombre según la edad, motivo del viaje, carácter,
// equipaje y una manía a bordo. Cada pasajero sale de combinar estas piezas con la semilla de la partida.

export const ages = { teen: 12, young: 34, adult: 34, old: 20 };

export const namesByAge = {
  teen: ['Benja', 'Mili', 'Bauti', 'Martu', 'Valen', 'Joaco', 'Zoe', 'Thiago', 'Abril', 'Lolo', 'Jaz', 'Isma', 'Pili', 'Tobi', 'Cata', 'Uma'],
  young: ['Nico', 'Sofi', 'Agus', 'Male', 'Juanma', 'Rocío', 'Fede', 'Chiara', 'Lucía', 'Vale', 'Mica', 'Brian', 'Lauti', 'Cami', 'Tomi', 'Santi', 'Flor', 'Ailén', 'Maxi', 'Yanina', 'Ezequiel', 'Belu'],
  adult: ['Claudia', 'Marcelo', 'Gustavo', 'Silvina', 'Daniel', 'Laura', 'Sergio', 'Patricia', 'Fernando', 'Andrea', 'Pablo', 'Carolina', 'Diego', 'Romina', 'Javier', 'Mariela', 'Walter', 'Analía', 'Gabriel', 'Viviana', 'Darío', 'Karina'],
  old: ['Norma', 'Mirta', 'Rubén', 'Cacho', 'Hugo', 'Graciela', 'Beto', 'Tito', 'Marta', 'Raúl', 'Chela', 'Elsa', 'Osvaldo', 'Nélida', 'Ramón', 'Delia', 'Alicia', 'Coco', 'Pocha', 'Aurora', 'Néstor', 'Teresa']
};

// Motivo del viaje: cambia adónde va (tags de las paradas), qué dice al subir y cómo lo muestra el panel.
export const reasons = {
  trabajo: { w: 30, label: 'Va al laburo', tags: { station: 1.6, industrial: 2.4, shops: 1.4 }, tails: ['Si llego tarde me matan.', 'Primer día en el laburo nuevo.', 'Entro a las nueve.', 'Otra vez el lunes, ¿no?'] },
  turno: { w: 6, label: 'Sale del turno', tags: { station: 1.8, terminal: 1.6 }, tails: ['Vengo de doce horas.', 'Me caigo de sueño.'], sleepy: true },
  facu: { w: 12, label: 'Estudiante', tags: { station: 1.5, subway: 1.8 }, tails: ['Rindo en una hora.', 'Llego al parcial raspando.', 'Hoy no hay clases, pero voy igual.'] },
  colegio: { w: 6, label: 'Va al colegio', ages: ['teen'], tags: { shops: 1.2, park: 1.3 }, tails: ['¿Me fía hasta mañana? Mentira, tengo SUBE.', 'Llego tarde a Educación Física.'] },
  medico: { w: 8, label: 'Va al médico', tags: { hospital: 4 }, tails: ['Tengo turno en el médico.', 'Voy a buscar unos estudios.'] },
  compras: { w: 12, label: 'De compras', tags: { shops: 2.4 }, tails: ['Voy a ver unas ofertas.', 'Me olvidé la lista en casa.'] },
  visita: { w: 10, label: 'Visita familiar', tags: { terminal: 1.2 }, tails: ['Voy a ver a mi vieja.', 'Hoy hay asado en lo de mi hermano.'] },
  tramite: { w: 6, label: 'Hace un trámite', tags: { plaza: 1.8, shops: 1.2 }, tails: ['Voy al banco, deseame suerte.', 'Tercera vez que voy por el mismo papel.'] },
  paseo: { w: 8, label: 'De paseo', tags: { park: 2.2, tourism: 2.4 }, tails: ['¿Me avisa cuando lleguemos?', 'Primera vez que vengo para este lado.'] },
  cita: { w: 4, label: 'Tiene una cita', ages: ['young', 'adult'], tags: { nightlife: 2, park: 1.4 }, tails: ['Tengo una cita. ¿Estoy bien peinado?', 'Si sale mal, vuelvo con usted.'] }
};

export const greetings = {
  polite: ['Buenas, ', 'Hola, jefe. ', 'Buen día. ', '¿Qué tal? ', 'Permiso. '],
  plain: ['', '', 'Hola. '],
  rude: ['', 'Eh. ', 'A ver... ']
};

export const destPhrases = ['{stop}, por favor.', 'Hasta {stop}.', 'Me deja en {stop}.', '¿Va a {stop}? Uno.', 'Uno hasta {stop}.', 'A {stop}, maestro.'];
export const oldDest = ['Hasta {stop}, querido.', '{stop}, mi amor.', '¿Este me deja en {stop}?'];
export const teenDest = ['{stop}, porfa.', 'Hasta {stop}, gracias.', '¿Va a {stop}?'];

// Equipaje: tarda más en subir o bajar.
export const bags = { none: 58, mochila: 18, bolsas: 10, cochecito: 4, valija: 4, guitarra: 3, perro: 3 };
export const bagSlow = { none: 1, mochila: 1, bolsas: 1.4, cochecito: 2.2, valija: 1.8, guitarra: 1.2, perro: 1.3 };
export const bagLines = {
  bolsas: 'Perdón, vengo cargado.',
  cochecito: '¿Me ayuda con el cochecito?',
  valija: 'Perdón por la valija.',
  guitarra: 'Cuidado con la viola.',
  perro: 'Es mansito, no muerde.'
};

// Manías a bordo: cada tanto hacen algo. Las que molestan suben el estrés y se calman tocándolos.
export const quirks = {
  telefono: { w: 10, every: [14, 22], stress: 1.5, calmFor: 24, lines: ['¡NO, MA, YA TE DIJE QUE ESTOY EN EL BONDI!', '¡¿ME ESCUCHÁS?! ¡SE CORTA!', '¡Pasame con el Tano, dale!'], calmed: ['Uh, perdón. Hablo más bajo.', 'Te corto, ma. Después te llamo.'] },
  musica: { w: 7, every: [16, 24], stress: 2, calmFor: 26, lines: ['♪ (cumbia a todo volumen desde el celular) ♪', '♪ (reggaetón sin auriculares) ♪'], calmed: ['Ah, ¿molesta? Me pongo los auriculares.', 'Bueno, bueno. La bajo.'] },
  charla: { w: 9, every: [18, 28], stress: 0, lines: ['¿Viste el partido de ayer?', 'Antes este viaje salía la mitad, ¿eh?', 'Mi sobrino también es chofer. Bah, de Uber.', 'Qué calor hace acá adentro, ¿no?', '¿Usted sabe si mañana hay paro?'] },
  comida: { w: 5, every: [20, 30], stress: 1, calmFor: 30, lines: ['(abre un sánguche de milanesa)', '(come papas fritas de una bolsa ruidosa)'], calmed: ['Perdón, lo guardo para después.'] },
  perdido: { w: 5, every: [15, 25], stress: 0.5, calmFor: 40, lines: ['¿Este pasa por la cancha?', '¿Falta mucho para mi parada?', 'Chofer, ¿yo dónde me bajaba?'], calmed: ['Ah, gracias. Me quedo tranquilo.'] },
  amable: { w: 6, every: [20, 30], stress: -1, lines: ['Muy bien que maneja usted, eh.', 'Gracias por esperarme en la parada.', 'Qué lindo día para viajar, ¿no?'] }
};
