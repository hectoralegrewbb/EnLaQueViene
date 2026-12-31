// Piezas para armar pasajeros al azar: edad, nombre, motivo del viaje, equipaje y una manía a bordo.
// Lo que dicen al subir está en data/dialogues/boarding.js.
export const ages = { teen: 12, young: 34, adult: 34, old: 20 };

export const namesByAge = {
  teen: ['Benja', 'Mili', 'Bauti', 'Martu', 'Valen', 'Joaco', 'Zoe', 'Thiago', 'Abril', 'Lolo', 'Jaz', 'Isma', 'Pili', 'Tobi', 'Cata', 'Uma', 'Ciro', 'Juli', 'Dante', 'Emi'],
  young: ['Nico', 'Sofi', 'Agus', 'Male', 'Juanma', 'Rocío', 'Fede', 'Chiara', 'Lucía', 'Vale', 'Mica', 'Brian', 'Lauti', 'Cami', 'Tomi', 'Santi', 'Flor', 'Ailén', 'Maxi', 'Yanina', 'Ezequiel', 'Belu', 'Gonza', 'Noe', 'Rama', 'Dai'],
  adult: ['Claudia', 'Marcelo', 'Gustavo', 'Silvina', 'Daniel', 'Laura', 'Sergio', 'Patricia', 'Fernando', 'Andrea', 'Pablo', 'Carolina', 'Diego', 'Romina', 'Javier', 'Mariela', 'Wálter', 'Analía', 'Gabriel', 'Viviana', 'Darío', 'Karina', 'Rosendo', 'Marisa'],
  old: ['Mirta', 'Rubén', 'Cacho', 'Hugo', 'Graciela', 'Beto', 'Tito', 'Raúl', 'Chela', 'Elsa', 'Osvaldo', 'Nélida', 'Ramón', 'Delia', 'Alicia', 'Coco', 'Aurora', 'Néstor', 'Teresa', 'Elvira', 'Porota', 'Hilario']
};

const women = new Set(['Mili', 'Martu', 'Zoe', 'Abril', 'Jaz', 'Pili', 'Cata', 'Uma', 'Juli', 'Emi', 'Sofi', 'Male', 'Rocío', 'Chiara', 'Lucía', 'Vale', 'Mica', 'Cami', 'Flor', 'Ailén', 'Yanina', 'Belu', 'Noe', 'Dai',
  'Claudia', 'Silvina', 'Laura', 'Patricia', 'Andrea', 'Carolina', 'Romina', 'Mariela', 'Analía', 'Viviana', 'Karina', 'Marisa', 'Mirta', 'Graciela', 'Chela', 'Elsa', 'Nélida', 'Delia', 'Alicia', 'Aurora', 'Teresa', 'Elvira', 'Porota']);
export const noBeard = (name) => women.has(name);

// Motivo del viaje: cambia adónde va (tags de las paradas) y cómo lo muestra el panel.
export const reasons = {
  trabajo: { w: 28, label: 'Va al laburo', tags: { station: 1.6, industrial: 2.4, shops: 1.4 } },
  turno: { w: 6, label: 'Sale del turno', tags: { station: 1.8 }, sleepy: true },
  facu: { w: 11, label: 'Va a la facu', tags: { school: 3, station: 1.5, subway: 1.8 } },
  colegio: { w: 6, label: 'Va al colegio', ages: ['teen'], tags: { school: 3.4, park: 1.3 } },
  medico: { w: 8, label: 'Va al médico', tags: { hospital: 5 } },
  compras: { w: 12, label: 'De compras', tags: { shops: 2.6 } },
  visita: { w: 10, label: 'Visita familiar', tags: { station: 1.2 } },
  tramite: { w: 7, label: 'Hace un trámite', tags: { plaza: 1.8, shops: 1.2 } },
  paseo: { w: 8, label: 'De paseo', tags: { park: 2.4, tourism: 2.6 } },
  cita: { w: 4, label: 'Tiene una cita', ages: ['young', 'adult'], tags: { nightlife: 2.4, park: 1.4 } },
  mudanza: { w: 2, label: 'Se está mudando', ages: ['young', 'adult'], tags: {} }
};

// Equipaje: tarda más en subir o bajar.
export const bags = { none: 54, mochila: 18, bolsas: 10, cochecito: 4, valija: 4, guitarra: 3, perro: 4, planta: 2, termo: 4 };
export const bagSlow = { none: 1, mochila: 1, bolsas: 1.4, cochecito: 2.2, valija: 1.8, guitarra: 1.2, perro: 1.3, planta: 1.3, termo: 1 };

// Manías a bordo: cada tanto hacen algo. Las que molestan suben el estrés y se calman tocándolos.
export const quirks = {
  telefono: { w: 10, every: [14, 22], stress: 1.5, calmFor: 24, icon: 'phone',
    lines: ['¡NO, MA, YA TE DIJE QUE ESTOY EN EL BONDI!', '¡¿ME ESCUCHÁS?! ¡SE CORTA!', '¡Pasame con el Tano, dale!', '¡SÍ, SÍ, ESTOY LLEGANDO! (sube recién)', '¡PONÉ EL AGUA PARA LOS FIDEOS! ¡LOS FIDEOS!', '¡TE LO CUENTO PERO NO SE LO DIGAS A NADIE!'],
    calmed: ['Uh, perdón. Hablo más bajo.', 'Te corto, ma. Después te llamo.', 'Me miraron todos, ¿no?'] },
  musica: { w: 7, every: [16, 24], stress: 2, calmFor: 26, icon: 'note',
    lines: ['♪ (cumbia a todo volumen desde el celular) ♪', '♪ (reggaetón sin auriculares) ♪', '♪ (el mismo tema, por quinta vez) ♪'],
    calmed: ['Ah, ¿molesta? Me pongo los auriculares.', 'Bueno, bueno. La bajo.', '¿No le gusta? Es un temazo.'] },
  comida: { w: 5, every: [20, 30], stress: 1, calmFor: 30, icon: 'food',
    lines: ['(abre un sánguche de milanesa)', '(come papas fritas de una bolsa ruidosa)', '(pela una mandarina: ahora todos huelen a mandarina)', '(destapa un tupper con guiso)'],
    calmed: ['Perdón, lo guardo para después.', '¿Quiere un pedacito? Ah, no. Bueno.'] },
  perdido: { w: 5, every: [15, 25], stress: 0.5, calmFor: 40, icon: 'ask',
    lines: ['¿Este pasa por la cancha?', '¿Falta mucho para mi parada?', 'Chofer, ¿yo dónde me bajaba?', '¿Estamos yendo o volviendo?', '¿No era para el otro lado?'],
    calmed: ['Ah, gracias. Me quedo tranquilo.', 'Menos mal que pregunté.', 'Me lo anoto en la mano.'] },
  selfie: { w: 4, every: [22, 34], stress: 1, calmFor: 40, icon: 'phone', ages: ['teen', 'young'],
    lines: ['(graba un video caminando por el pasillo)', 'Hola gente, ¿cómo andan? Hoy estamos en un BONDI.', '¿Me sostiene la luz, señora?'],
    calmed: ['Corto acá. Dejen su like.', 'Uh, el chofer salió en cámara. Genial.'] },
  charla: { w: 9, every: [18, 28], stress: 0,
    lines: ['Antes este viaje salía la mitad, ¿eh?', 'Mi sobrino también es chofer. Bah, de Uber.', 'Qué calor hace acá adentro, ¿no?', '¿Usted sabe si mañana hay paro?', 'Yo le digo: el problema es la gente que se queda en la puerta.', 'Esta línea la tomaba mi viejo. Con sombrero.', 'Le van a hacer un edificio a esa casa. Una pena.', 'Mi rodilla dice que llueve. No falla.'] },
  amable: { w: 7, every: [20, 30], stress: -1,
    lines: ['Muy bien que maneja usted, eh.', 'Gracias por esperarme en la parada.', 'Qué lindo día para viajar, ¿no?', 'Se nota que le gusta lo que hace.', '¿Quiere un caramelo? Son de miel.', 'Mañana lo espero a usted, no al otro.'] },
  vendedor: { w: 4, every: [16, 26], stress: 0, ages: ['young', 'adult'],
    lines: ['Damas y caballeros, disculpen la molestia: tres pares de medias.', 'Lapicera, linterna y encendedor: todo en uno, y ninguno anda mal.', 'Turrones, señores, turrones. El que no compra, sonríe.', 'El sorprendente pelapapas alemán. Fabricado acá a la vuelta.', '¡Gracias al chofer por dejarme trabajar!'] },
  poeta: { w: 3, every: [24, 36], stress: -1,
    lines: ['"Avenida que nunca duerme, / semáforo que nunca cambia." Lo escribí recién.', 'Un colectivo es un living que se mueve.', 'Todos miramos por la ventanilla cosas distintas.', 'Anoto esto. Es para una novela. O para la lista del súper.'] },
  cantor: { w: 3, every: [18, 28], stress: 0, ages: ['young', 'adult'],
    lines: ['♪ (templa la guitarra) Un temita y los dejo tranquilos, lo prometo. ♪', '♪ (canta bajito, y canta bien) ♪', '♪ (pasa la gorra: dos monedas y un caramelo) ♪'] }
};
