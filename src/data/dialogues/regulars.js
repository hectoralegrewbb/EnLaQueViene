// Habitués: gente que vuelve. Cada uno tiene una historia en capítulos que avanza de viaje en viaje.
// Un capítulo: lo que dice al subir (board), la charla (text) y dos respuestas [botón, réplica, efecto].
// look y style: la cara, siempre la misma. gift: lo que deja al terminar la historia.
export const regulars = [
  {
    id: 'norma', name: 'Norma', age: 'old', look: 4101, style: { facial: null, hairStyle: 'bun', hair: 0xdedad2, glasses: 0xc0504a, shirt: 0x6b8f3a, top: 'collar', hat: null }, title: 'La del potus',
    about: 'Muda su jardín a lo de su hija, una maceta por viaje.',
    gift: 'Un gajo de Ricardo, que ahora vive al lado del espejo.',
    chapters: [
      { board: 'A {stop}, querido. Somos dos: yo y Ricardo.', text: 'Ricardo es el potus. Lo saludo todas las mañanas. Usted también podría.', a: ['Hola, Ricardo', '¡Mire, levantó una hoja! Bueno, fue el viento.', { stress: -5 }], b: ['¿Ricardo paga boleto?', 'Él viaja en falda, no ocupa asiento.', { stress: -5 }] },
      { board: 'Hasta {stop}. Hoy traje el helecho, que es un delicado.', text: 'Me mudo a lo de mi hija. Cuarenta años en la misma casa. Llevo una maceta por viaje.', a: ['¿Cuántas le faltan?', 'Diecinueve. Y el limonero, que no entra por la puerta.', { stress: -5 }], b: ['¿Y cómo está usted?', 'Rara. Pero la nena me hizo lugar en el balcón.', { stress: -6, mood: 'happy' }] },
      { board: '{stop}, mi amor. Ricardo está de mal humor.', text: 'A Ricardo se le puso una hoja amarilla. ¿Será que extraña?', a: ['Háblele', 'Eso hago. Le cuento de usted.', { stress: -5 }], b: ['Póngalo cerca de la luz', 'Mire usted, chofer y jardinero.', { stress: -5 }] },
      { board: 'A {stop}, por última vez con maceta. Traje la última.', text: 'Terminé la mudanza. Diecinueve viajes. Todos con usted, ¿se dio cuenta?', a: ['Ya la extraño', 'Vengo a verlo igual. Me quedó la costumbre.', { stress: -8, tip: 1500 }], b: ['Le traigo a Ricardo saludos', 'Tome. Es un gajito. Con agua y paciencia, sale.', { stress: -8, tip: 1500 }] }
    ]
  },
  {
    id: 'anselmo', name: 'Don Anselmo', age: 'old', look: 7703, style: { facial: 'mustache', hairStyle: 'side', hair: 0xbab4ab, hat: 'cap', shirt: 0x5b7fae, top: 'collar', glasses: null }, title: 'El chofer de antes',
    about: 'Manejó treinta y ocho años. Ahora viaja para mirar cómo manejan los demás.',
    gift: 'Su vieja boletera de metal. Todavía hace clac.',
    chapters: [
      { board: 'A {stop}, colega.', text: 'Treinta y ocho años arriba de uno de estos. Sin dirección hidráulica, ¿eh? Tenía unos brazos...', a: ['¿Algún consejo?', 'Frene con la cabeza, no con el pie. El pie llega tarde.', { stress: -6 }], b: ['Ahora es más fácil', 'Ahora es más rápido. Fácil no fue nunca.', { stress: -5 }] },
      { board: 'Uno hasta {stop}. Déjeme el asiento de adelante, que miro.', text: 'Antes manejaba, cobraba, cortaba boleto, daba vuelto y ponía el espejito con flecos. Todo junto.', a: ['Un malabarista', 'Y sin que se cayera una moneda. Bueno, algunas.', { stress: -6 }], b: ['¿Extraña?', 'El ruido, sobre todo. En casa hay mucho silencio.', { stress: -6, mood: 'happy' }] },
      { board: '{stop}. Hoy no critico, lo juro.', text: 'Le dije a mi señora: hay uno que frena como nosotros. No me creyó. Vengo a tomar nota.', a: ['Mire esta frenada', 'Anotado. Un ocho. No le doy diez a nadie.', { stress: -6 }], b: ['Aprendí de los viejos', 'De los buenos, querrá decir.', { stress: -7, mood: 'happy' }] },
      { board: 'A {stop}. Le traje algo.', text: 'Es mi boletera. Hace clac todavía. Mis hijos la querían vender por internet. Prefiero que ande en la calle.', a: ['No sé qué decirle', 'No diga nada. Póngala donde la vea.', { stress: -10, tip: 1000 }], b: ['La cuido, Anselmo', 'Ya sé. Por eso se la traje a usted.', { stress: -10, tip: 1000 }] }
    ]
  },
  {
    id: 'jimena', name: 'Jimena', age: 'young', look: 2210, style: { facial: null, hairStyle: 'ponytail', hair: 0x4a2f1e, glasses: 0x2a2d3e, shirt: 0xf3efe4, top: 'jacket', hat: null }, title: 'La que rinde Anatomía',
    about: 'Estudia medicina arriba del colectivo porque en la casa no la dejan.',
    gift: 'Un resumen de los huesos de la mano, plastificado.',
    chapters: [
      { board: 'Hasta {stop}. Voy repasando, no me hable. Bueno, hábleme.', text: 'Rindo Anatomía. ¿Me pregunta un hueso? El que sea.', a: ['El de la risa', 'Epicóndilo medial del húmero... técnicamente es un nervio.', { stress: -5 }], b: ['¿Está nerviosa?', 'Dormí tres horas. Estoy en paz con el universo.', { stress: -4 }] },
      { board: '{stop}. No me pregunte cómo me fue.', text: 'Me fue mal. Me preguntaron el esfenoides y dije "gracias".', a: ['Se rinde de nuevo', 'Sí. En un mes. Me lo sé de memoria al esfenoides, ahora.', { stress: -6, mood: 'happy' }], b: ['¿Quiere un mate?', 'Por favor. Es lo más medicinal que hay.', { stress: -6, mood: 'happy' }] },
      { board: 'Hasta {stop}. Traje fichas. Muchas fichas.', text: 'Escafoides, semilunar, piramidal, pisiforme. ¿Le molesta si los digo en voz alta?', a: ['Los aprendo con vos', 'Trapecio, trapezoide, grande, ganchoso. ¡Ya es medio médico!', { stress: -7 }], b: ['Al fondo hay lugar', 'Al fondo hay un señor que los sabe. Es traumatólogo. ¡Mire qué suerte!', { stress: -5 }] },
      { board: '¡{stop}! ¡Pregúnteme cómo me fue!', text: '¡APROBÉ! ¡Ocho! El primero que se entera es usted. Mi vieja está sin señal.', a: ['¡Un aplauso, señores!', '(aplaude todo el colectivo) Ay, no, me pongo a llorar.', { stress: -12, tip: 1500 }], b: ['¡Sabía!', 'Yo no. ¡Gracias por aguantarme los huesos!', { stress: -12, tip: 1500 }] }
    ]
  },
  {
    id: 'colo', name: 'El Colo', age: 'young', look: 3307, style: { facial: 'stubble', hairStyle: 'curly', hair: 0xc8542a, freckles: true, shirt: 0x2f6fd6, top: 'collar', hat: null, glasses: null }, title: 'El de la cita',
    about: 'Conoció a alguien. Hay novedades cada semana.',
    gift: 'Dos entradas viejas de cine con la fecha de la primera cita.',
    chapters: [
      { board: 'A {stop}. ¿Huelo bien? Sea sincero.', text: 'Primera cita. Le dije que era "espontáneo" y vengo ensayando hace dos días.', a: ['Sé vos mismo', 'Ese es justo el riesgo.', { stress: -5 }], b: ['No hables de tu ex', 'Anotado. Tampoco del fútbol. Me quedo sin temas.', { stress: -5 }] },
      { board: '{stop}. Segunda cita. SEGUNDA.', text: 'Le conté que viajo siempre con el mismo chofer. Le pareció lindo. Me salvó la charla.', a: ['Me debés una', 'Dos, porque también le conté lo del freno.', { stress: -6 }], b: ['¿Cómo se llama?', 'Sol. Se llama Sol. ¿No es un montón?', { stress: -6, mood: 'happy' }] },
      { board: 'Hasta {stop}. Conozco a los suegros. Rece.', text: 'Llevo un postre y un vino. ¿Se dice "un gusto" o "encantado"?', a: ['Un gusto', 'Un gusto. Un gusto. Un gusto. Listo, ya suena raro.', { stress: -5 }], b: ['Comé todo lo que te den', 'Esa es la mejor estrategia que escuché en mi vida.', { stress: -6 }] },
      { board: '{stop}. Hoy somos dos. Sol, él es el chofer.', text: 'Nos vamos a vivir juntos. Y elegimos el barrio por el recorrido del colectivo. En serio.', a: ['¡Que vivan los novios!', 'Shhh, que Sol se pone colorada. ¡Gracias por todo!', { stress: -10, tip: 1800 }], b: ['Yo pongo el colectivo', 'Hecho. El {linea} es nuestro auto de casados.', { stress: -10, tip: 1800 }] }
    ]
  },
  {
    id: 'pocha', name: 'Pocha', age: 'adult', look: 5560, style: { facial: null, hairStyle: 'curly', hair: 0x2a1d17, shirt: 0xe86aa6, top: 'tee', hat: 'headband', blush: true, glasses: null }, title: 'La de los pastelitos',
    about: 'Vende pastelitos en la parada. Tiene planes.',
    gift: 'Un pastelito de vidriera, de yeso. No lo muerda.',
    chapters: [
      { board: 'A {stop}, y cuidado con la bandeja.', text: 'Pastelitos. Membrillo o batata. Diga una y le digo quién es.', a: ['Membrillo', 'Clásico. Leal. Llora en los casamientos.', { stress: -6 }], b: ['Batata', 'Un incomprendido. Como todos los de batata.', { stress: -6 }] },
      { board: '{stop}. Hoy hice el doble y no quedó ninguno.', text: 'Me dijeron que ponga un local. ¿Y si me va mal?', a: ['Peor es no saber', 'Eso mismo dijo mi vieja. En sueños, pero lo dijo.', { stress: -6, mood: 'happy' }], b: ['Empiece chiquito', 'Una ventana. Una ventanita con pastelitos. Me gusta.', { stress: -6 }] },
      { board: 'Hasta {stop}. Traigo pintura, no pastelitos.', text: 'Alquilé la ventanita. Dos metros por uno. Ya tiene más cola que el banco.', a: ['¿Cómo se llama?', '"La Parada". ¿Se imagina por qué?', { stress: -7 }], b: ['Paso a comprar', 'Usted no compra. Usted retira.', { stress: -7, mood: 'happy' }] },
      { board: '¡{stop}! ¡Traje para todos!', text: 'Hay un pastelito nuevo. Membrillo Y batata. Se llama "El Chofer".', a: ['No sé si llorar o comer', 'Las dos. Así se hace.', { stress: -12, tip: 1500 }], b: ['Invento argentino', 'Como el colectivo. ¡Tome, reparta!', { stress: -12, tip: 1500 }] }
    ]
  },
  {
    id: 'bruno', name: 'Bruno', age: 'teen', look: 6612, style: { facial: null, hairStyle: 'bangs', hair: 0x2a1d17, shirt: 0xe8604a, shirt2: 0xf2c14e, top: 'stripes', hat: 'cap', glasses: 0x4a6ad8 }, title: 'El que sabe de colectivos',
    about: 'Se sabe todos los ramales. Dibuja frentes de colectivos en la carpeta.',
    gift: 'Un dibujo de tu colectivo, con el número bien puesto.',
    chapters: [
      { board: '{stop}. ¿Este es el que tiene la puerta del medio distinta?', text: 'Me sé todos los ramales. Diga uno. El que sea.', a: ['El más largo', 'Fácil. Y el más corto también, pero ese es secreto.', { stress: -5 }], b: ['¿Por qué te gustan?', 'Porque siempre vienen. A veces de a tres, pero vienen.', { stress: -6, mood: 'happy' }] },
      { board: 'Hasta {stop}. ¡Me tocó este! Lo esperé a propósito.', text: 'Estoy dibujando el suyo. ¿El espejo de afuera es así o más redondo?', a: ['Más redondo', '¡Sabía! Borro y lo hago bien.', { stress: -5 }], b: ['Así está perfecto', 'Faltan los tornillos. Tiene seis.', { stress: -6 }] },
      { board: '{stop}. Llevo la maqueta. No frene, por favor.', text: 'Para la feria del colegio: "El colectivo, un invento de 1928". Tiene luces y todo.', a: ['¿Anda la bocina?', 'Hace "bip". Le falta carácter.', { stress: -6 }], b: ['¿Te ayudó alguien?', 'Mi abuelo. Él pegó las ruedas. Yo, todo lo demás.', { stress: -6, mood: 'happy' }] },
      { board: 'A {stop}. Gané. Primer premio.', text: 'La maestra me preguntó qué quiero ser. Le dije: el que maneja ese. Y lo señalé a usted.', a: ['Va a ser un honor', 'Tome el dibujo. Atrás le puse la fecha, para cuando sea famoso.', { stress: -12, tip: 800 }], b: ['Primero, terminá el colegio', 'Eso dijo mi mamá. Con la misma cara. Tome, es para usted.', { stress: -12, tip: 800 }] }
    ]
  },
  {
    id: 'walter', name: 'Walter', age: 'adult', look: 8154, style: { facial: 'beard', hairStyle: 'side', hair: 0x4a2f1e, shirt: 0x4a6f8a, top: 'jacket', hat: null, glasses: null, blush: false }, title: 'El del asiento de atrás',
    about: 'Anduvo en una mala racha. De a poco vuelve a mirar por la ventanilla.',
    gift: 'Una correa vieja de perro. La nueva la usa el Pulga.',
    chapters: [
      { board: 'Hasta {stop}. Perdón, vengo medio callado.', text: 'Me separé hace poco. No sé por qué se lo cuento. Usted tiene cara de escuchar.', a: ['Cuente tranquilo', 'Bueno... ya con decirlo pesa menos. Gracias.', { stress: -6, mood: 'happy' }], b: ['Lleva tiempo', 'Eso dicen. Hoy es un día menos, entonces.', { stress: -5, mood: 'happy' }] },
      { board: '{stop}. Hoy un poco mejor, eh.', text: 'Llamé a un amigo que no veía hace años. Fuimos a caminar. Hablamos tres horas.', a: ['¡Qué bueno, Walter!', '¿Se acuerda de mi nombre? Mire usted.', { stress: -7, mood: 'happy' }], b: ['Los amigos salvan', 'Y los choferes que preguntan, también.', { stress: -7, mood: 'happy' }] },
      { board: 'A {stop}. Somos dos. Él es Pulga.', text: 'Lo encontré en la plaza. O él a mí. Tiene una oreja para cada lado.', a: ['Hola, Pulga', 'Le movió la cola. No hace eso con cualquiera.', { stress: -7, mood: 'happy' }], b: ['¿Quién saca a quién?', 'Él a mí. A las siete de la mañana. Todos los días.', { stress: -7, mood: 'happy' }] },
      { board: '¡{stop}! Buen día, chofer. Buen día de verdad.', text: 'Quería decirle una cosa. Ese primer viaje, que me escuchó... me vino muy bien. Eso.', a: ['Me alegro mucho', 'Yo también. Pulga dice lo mismo, pero en perro.', { stress: -12, tip: 1200 }], b: ['Para eso estamos', 'Para eso estamos. Me la guardo.', { stress: -12, tip: 1200 }] }
    ]
  },
  {
    id: 'yesica', name: 'Yésica y Thiago', age: 'young', look: 9042, style: { facial: null, hairStyle: 'long', hair: 0x9a6a38, shirt: 0x7a3fb0, top: 'hoodie', hat: null, glasses: null, earring: true }, title: 'La mamá del que pregunta',
    about: 'Thiago tiene cinco años y una pregunta por cuadra.',
    gift: 'Una figurita de Thiago: "El mejor bondi". La B está al revés.',
    chapters: [
      { board: 'A {stop}. Uno y medio. El medio pregunta.', text: 'Thiago quiere saber por qué los colectivos no tienen cinturón.', a: ['Porque van abrazados', '(Thiago lo piensa) "Tiene razón, ma."', { stress: -6 }], b: ['Pregunta difícil', '"Ma, no sabe." Perdón. Tiene cinco.', { stress: -5 }] },
      { board: '{stop}. Hoy viene con lista.', text: 'Pregunta dos: si el colectivo va lleno, ¿pesa más el aire?', a: ['Pesan más los suspiros', '"Anotalo, ma, anotalo."', { stress: -6 }], b: ['Eso es física', '"¿La física viaja gratis?"', { stress: -6 }] },
      { board: 'Hasta {stop}. Ensayó la pregunta en casa.', text: 'Dice: ¿usted sabe volver, o solo ir?', a: ['Vuelvo siempre', '"Entonces no es ir, es dar vueltas." No sé de dónde lo saca.', { stress: -7 }], b: ['A veces dudo', '"Yo también, pero mi mamá me espera en la puerta."', { stress: -7, mood: 'happy' }] },
      { board: '¡{stop}! Hoy no trae pregunta, trae respuesta.', text: 'Le hizo una figurita. Dice que usted es "el mejor bondi". No el chofer: el bondi.', a: ['Es un ascenso', '"¡Tocá bocina!" No, Thiago, hay reglas.', { stress: -12, tip: 900 }], b: ['La pego en el tablero', '"¡Arriba de todo, que se vea!"', { stress: -12, tip: 900 }] }
    ]
  },
  {
    id: 'marta', name: 'Marta', age: 'adult', look: 1477, style: { facial: null, hairStyle: 'long', hair: 0x7a2f5a, shirt: 0x8a5ad6, scarf: 0xf2c14e, hat: 'headband', earring: true, glasses: null }, title: 'La vidente',
    about: 'Ve el futuro. Con alguna demora, como el colectivo.',
    gift: 'Una carta con un colectivo dibujado. Sale siempre primera.',
    chapters: [
      { board: '{stop}. Pero eso usted ya lo sabía.', text: 'Veo un rojo. Y después... otro rojo. Las cartas son claras.', a: ['Eso no es adivinar', 'Es estadística con pañuelo.', { stress: -5 }], b: ['¿Y el número?', 'El sesenta. Siempre sale el sesenta. Es sospechoso.', { stress: -5 }] },
      { board: 'A {stop}. No, espere... sí, a {stop}.', text: 'Usted va a hacer una parada perfecta. No sé si hoy.', a: ['Hoy mismo', 'Eso es fe. Me gusta.', { stress: -5 }], b: ['¿Cobra por eso?', 'Al que le va bien. O sea, casi nadie.', { stress: -5 }] },
      { board: '{stop}. Soñé con este viaje.', text: 'En el sueño usted llegaba a horario. Me desperté sobresaltada.', a: ['Fue un sueño', 'Con música y todo. Muy irreal.', { stress: -6 }], b: ['Se va a cumplir', '(anota en una libretita) Lo dejo registrado.', { stress: -6 }] },
      { board: 'Hasta {stop}. Hoy no cobro.', text: 'Le tiro la última: veo gente que lo saluda por el nombre, en todas las paradas.', a: ['Ojalá', 'No es ojalá. Mire: ya empezó.', { stress: -10, tip: 1300 }], b: ['¿Seguro que soy yo?', 'Con esa frenada y esa bocina, no hay dos.', { stress: -10, tip: 1300 }] }
    ]
  },
  {
    id: 'ledesma', name: 'Ing. Ledesma', age: 'old', look: 3868, style: { facial: 'mustache', hairStyle: 'bald', hair: 0x8c8780, glasses: 0x2a2d3e, shirt: 0xe08a1e, top: 'jacket', hat: null }, title: 'El censista de baches',
    about: 'Mide los baches y les pone nombre. Lleva cuatrocientos doce.',
    gift: 'El mapa de baches, versión de bolsillo. Pesa un kilo.',
    chapters: [
      { board: 'A {stop}. Traje el metro.', text: 'Relevo baches. Van cuatrocientos doce. Al de recién le puse "Graciela".', a: ['¿Por qué Graciela?', 'Por mi cuñada: aparece cuando uno menos la espera.', { stress: -6 }], b: ['¿Y los tapan?', 'No, pero ahora tienen identidad.', { stress: -6 }] },
      { board: '{stop}. Tengo novedades de Graciela.', text: 'Graciela creció. Treinta y dos centímetros. Ya casi es laguna.', a: ['Pongan patos', 'Lo propuse. Me pidieron el plano del pato.', { stress: -7 }], b: ['¿Mandó la nota?', 'Diecisiete notas. Me contestaron con un almanaque.', { stress: -6 }] },
      { board: 'Hasta {stop}. Vengo de la oficina de Vialidad.', text: 'Me recibieron. Me dieron un café, una silla y un turno para otro café.', a: ['Es un avance', 'La silla era buena. Lo puse en el informe.', { stress: -6 }], b: ['No afloje', 'Nunca. Graciela me necesita.', { stress: -7, mood: 'happy' }] },
      { board: '¡{stop}! ¡La taparon!', text: 'Asfaltaron a Graciela. Quedó lisa. Fui a despedirme y me emocioné un poco.', a: ['Misión cumplida', 'Quedan cuatrocientos once. ¡A trabajar!', { stress: -11, tip: 1400 }], b: ['Usted hizo eso', 'Con un metro y mala letra. ¿Vio que se puede?', { stress: -11, tip: 1400 }] }
    ]
  }
];

export const regularById = (id) => regulars.find((r) => r.id === id);
