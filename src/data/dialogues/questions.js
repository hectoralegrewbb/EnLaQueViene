// Preguntas de los pasajeros con dos respuestas del chofer.
// when: any, rain, night, late, traffic, morning, weekend, crowded. ages: quién puede preguntarla.
// Cada opción: [texto del botón, lo que contesta el pasajero, efecto]. Efecto: stress (baja o sube), tip (propina), mood, radio.
const good = { stress: -4, mood: 'happy' };
const tipS = { stress: -3, tip: 600, mood: 'happy' };
const tipM = { stress: -4, tip: 1200, mood: 'happy' };
const meh = { stress: 1 };
const bad = { stress: 3, mood: 'annoyed' };

export const questions = [
  { id: 'mucho', when: 'any', text: '¿Hace mucho que maneja?', a: ['Toda la vida', 'Se nota. Uno viaja tranquilo.', good], b: ['Empecé hoy', '¿Me lo dice en serio? ...Me agarro.', { stress: -2 }] },
  { id: 'rapido', when: 'late', text: '¿No puede ir un poquito más rápido?', a: ['Hago lo que puedo', 'Bueno, tiene razón. Prefiero llegar.', good], b: ['¿Quiere manejar?', '¡Epa! Qué carácter.', bad] },
  { id: 'aire', when: 'any', text: '¿Hay aire acondicionado o es la imaginación?', a: ['Es la imaginación', '¡Ja! Al menos es sincero.', good], b: ['Abra la ventanilla', 'Está trabada. Como todas.', meh] },
  { id: 'pizza', when: 'any', text: 'Zanjemos esto: ¿fugazzeta o napolitana?', a: ['Fugazzeta', 'Sabía que era de los nuestros.', good], b: ['Napolitana', 'Bueno. Igual lo respeto.', { stress: -2 }] },
  { id: 'mateDulce', when: 'morning', text: '¿Mate amargo o con azúcar?', a: ['Amargo', '¡Bien! Le cebo uno en la próxima.', good], b: ['Con azúcar', 'Mi abuela también. Y vivió 98 años.', { stress: -3 }] },
  { id: 'facturas', when: 'morning', text: 'Me sobró una factura. ¿Medialuna o vigilante?', a: ['Medialuna', 'De manteca. Tome, no le diga a nadie.', { stress: -7, mood: 'happy' }], b: ['No puedo, manejo', 'Se la guardo para la terminal.', { stress: -4, tip: 300 }] },
  { id: 'volver', when: 'night', text: '¿Hasta qué hora pasa a la vuelta?', a: ['Hasta tarde', 'Me salvó. Pensé que volvía caminando.', good], b: ['Mire el cartel', 'El cartel está tapado por otro cartel.', meh] },
  { id: 'miedo', when: 'night', text: 'Me deja un poquito antes, ¿sí? Es más iluminado.', a: ['Quédese tranquila', 'Gracias. De verdad.', tipS], b: ['No puedo parar ahí', 'Está bien. Llamo a mi hermano.', meh], ages: ['teen', 'young', 'old'] },
  { id: 'lluvia', when: 'rain', text: 'Me empapé esperando. ¿Tiene una toalla?', a: ['Tengo servilletas', 'De las que no secan nada. Perfecto.', good], b: ['Acá no es spa', '¡Ja! Y yo que traje las ojotas.', { stress: -1 }] },
  { id: 'paraguas', when: 'rain', text: 'Alguien se olvidó este paraguas. ¿Se lo dejo?', a: ['Sí, lo guardo', 'Ya tiene siete ahí. Es una colección.', good], b: ['Quédeselo', '¿En serio? Mire cómo llueve. ¡Gracias!', { stress: -5, mood: 'happy' }] },
  { id: 'apps', when: 'any', text: 'La aplicación dice que usted pasó hace cinco minutos.', a: ['La app miente', 'Le creo más a usted.', good], b: ['Ese era mi hermano', 'Son igualitos, eh.', { stress: -4 }] },
  { id: 'apodo', when: 'any', text: '¿Tiene nombre el colectivo?', a: ['Todavía no', 'Póngale Rosita. Tiene cara de Rosita.', good], b: ['Se llama Pasión', 'Pasión de multitudes. Mire cómo vamos.', good] },
  { id: 'cambio', when: 'any', text: '¿Me cambia un billete de veinte mil?', a: ['Ni el kiosco puede', 'Ya sé. Lo paseo hace una semana.', good], b: ['¿Me vio cara de banco?', 'De banco no. De banquito.', { stress: -1 }] },
  { id: 'signo', when: 'any', text: 'No me diga nada. Usted es de Tauro.', a: ['¿Cómo sabía?', 'La paciencia. Y cómo agarra el volante.', good], b: ['Soy de Boedo', 'Ese signo no lo tengo.', { stress: -4 }] },
  { id: 'nene', when: 'any', text: 'Mi nene quiere saber si usted duerme en el colectivo.', a: ['En el último asiento', '¡Le dije, ma! ¡Le dije!', { stress: -6, mood: 'happy' }], b: ['Duermo en mi casa', 'Uh, se le cayó un ídolo.', { stress: -1 }], ages: ['adult', 'young'] },
  { id: 'atras', when: 'crowded', text: '¿Les dice que se corran? No entra ni un alfiler.', a: ['¡Al fondo hay lugar!', '¡Mágico! Aparecieron dos metros.', good], b: ['Empuje usted', 'Con permiso. Con permiso. Con per... ¡ay!', meh] },
  { id: 'asiento', when: 'crowded', text: 'Hace veinte minutos que nadie me da el asiento.', a: ['¡Asiento para la señora!', '¡Tres se pararon! Qué autoridad.', tipS], b: ['Mire feo a alguien', 'Ya probé. Están todos dormidos de mentira.', { stress: -2 }], ages: ['old'] },
  { id: 'futbol', when: 'any', text: '¿Vio el partido? No me cuente el final.', a: ['No lo vi', '¡Mejor! Lo estoy esquivando desde ayer.', good], b: ['Fue un robo', '¡No me diga nada! ...¿Para quién?', { stress: -3 }] },
  { id: 'cumbia', when: 'any', text: '¿Y si pone un poco de cumbia?', a: ['¡Sale cumbia!', '¡Eeeso! Ahora sí que viajo.', { stress: -4, mood: 'happy', radio: 'cumbia' }], b: ['Prefiero silencio', 'Se respeta. Es un gusto raro, pero se respeta.', meh] },
  { id: 'cuarteto', when: 'any', text: 'Soy cordobés. Con eso le digo todo.', a: ['¡Pongo cuarteto!', '¡Vamos todavía! Me largo a llorar de alegría.', { stress: -5, mood: 'happy', radio: 'cuarteto' }], b: ['¿Trajo fernet?', 'Setenta-treinta. En la valija. No diga nada.', { stress: -4 }] },
  { id: 'rock', when: 'any', text: '¿Le molesta si pone algo con guitarras?', a: ['Rock al palo', '¡Ese es mi chofer!', { stress: -4, mood: 'happy', radio: 'rock' }], b: ['Otro día', 'Bueno. Silbo yo, entonces.', { stress: 2 }], ages: ['young', 'adult', 'teen'] },
  { id: 'consejo', when: 'any', text: '¿Le escribo a mi ex? Sea honesto.', a: ['Ni se te ocurra', 'Gracias. Ya guardé el celular.', tipS], b: ['Mandale', 'Listo. Me clavó el visto. Hermoso.', { stress: -2, mood: 'annoyed' }], ages: ['young', 'adult'] },
  { id: 'trabajo', when: 'morning', text: 'Tengo una entrevista. ¿Qué digo si me preguntan mis defectos?', a: ['Que llegás tarde', '¡Ja! Hoy justo sería verdad.', good], b: ['Que sos perfeccionista', 'Eso dicen todos. Bueno, me sirve.', { stress: -3, tip: 400 }], ages: ['young', 'adult'] },
  { id: 'examen', when: 'any', text: '¿Me toma la lección? Capital de Mongolia.', a: ['Ulán Bator', '¡Eh! ¿Cómo sabe eso?', { stress: -5, mood: 'happy' }], b: ['Ni idea', 'Yo tampoco. Ese es el problema.', { stress: -3 }], ages: ['teen'] },
  { id: 'propina', when: 'any', text: 'Mi abuelo era chofer. Tome, para un café.', a: ['No hace falta', 'Insisto. Él se iba a enojar.', tipM], b: ['Muchas gracias', 'Saludos de parte del abuelo Pedro.', tipM], w: 0.5 },
  { id: 'foto', when: 'any', text: '¿Me deja sacarle una foto al tablero? Colecciono.', a: ['Sí, sin flash', '¡Un clásico! Este no lo tenía.', good], b: ['Mejor no', 'Entiendo. Secreto profesional.', meh] },
  { id: 'turista', when: 'any', text: 'Sorry... ¿"bondi" is this one?', a: ['Yes, welcome', '¡Bondi! ¡Gracias, che!', tipM], b: ['Este es el bondi', '¡Este es el bon-di! I love it.', tipS], ages: ['young', 'adult'], w: 0.7 },
  { id: 'bache', when: 'traffic', text: '¿Ese bache tenía nombre?', a: ['Se llama Alberto', 'Le mando saludos a la vuelta.', good], b: ['Es patrimonio histórico', 'Habría que ponerle una placa.', good] },
  { id: 'atajo', when: 'traffic', text: 'Yo que usted doblaba en la anterior.', a: ['El recorrido es fijo', 'Claro, claro. Uno opina gratis.', { stress: -2 }], b: ['¿Usted es GPS?', 'Recalculando... recalculando...', { stress: -4 }], ages: ['old', 'adult'] },
  { id: 'dormir', when: 'any', text: '¿Falta mucho? Le prometí a mi señora llegar a comer.', a: ['Ya casi estamos', 'Le digo que ponga el agua.', good], b: ['Depende del rojo', 'Le digo que ponga el horno. Lento.', { stress: -3 }], ages: ['adult', 'old'] },
  { id: 'plata', when: 'any', text: 'Encontré esta billetera en el asiento.', a: ['La dejo en la terminal', 'Hace bien. Todavía queda gente así.', { stress: -5, tip: 500, mood: 'happy' }], b: ['¿Tiene documento?', 'Sí. ¡Es del que se bajó recién! Le grito.', { stress: -4, mood: 'happy' }], w: 0.6 },
  { id: 'bebe', when: 'any', text: 'Se durmió recién. Hace tres días que no dormimos.', a: ['Voy despacito', 'Usted no sabe lo que es esto. Gracias.', tipS], b: ['Felicitaciones', 'Gracias. ¿Qué día es hoy?', good], ages: ['young', 'adult'] },
  { id: 'jubilado', when: 'morning', text: 'Voy hasta la terminal y vuelvo. Me gusta el paseo.', a: ['Siéntese adelante', 'Es el mejor palco de la ciudad.', { stress: -6, mood: 'happy' }], b: ['¿No se aburre?', '¿Con esta gente? Es mejor que la tele.', good], ages: ['old'] },
  { id: 'feriado', when: 'weekend', text: '¿Laburando hoy? ¿A quién le debe plata?', a: ['A todos', '¡Ja! Colega.', good], b: ['Me gusta manejar', 'Entonces no es trabajo. Bueno, un poco.', { stress: -4 }] },
  { id: 'chiste', when: 'any', text: '¿Le cuento un chiste? Es cortito.', a: ['A ver', '—¿Va al centro? —No, voy al volante.', { stress: -5, mood: 'happy' }], b: ['Manejo mejor sin chistes', 'Se lo cuento a la señora, entonces.', meh] },
  { id: 'perroViaja', when: 'any', text: 'El perro no molesta. Es más educado que yo.', a: ['Que viaje tranquilo', 'Dale la pata al señor, Colectivo.', good], b: ['¿Pagó boleto?', 'Lleva la SUBE en el collar.', { stress: -5, mood: 'happy' }] },
  { id: 'silencio', when: 'any', text: '¿Puedo ir acá adelante sin hablar? Fue un día largo.', a: ['Claro, vaya tranquilo', '...Gracias.', { stress: -5, mood: 'happy' }], b: ['Cuénteme si quiere', 'Capaz en otro viaje. Pero gracias.', { stress: -4, mood: 'ok' }] }
];
