// Lo que dicen al subir: saludo + destino + un comentario según por qué viajan.
export const greetings = {
  polite: ['Buenas, ', 'Hola, jefe. ', 'Buen día. ', '¿Qué tal? ', 'Permiso. ', 'Buenas y santas. ', '¿Cómo le va, maestro? ', 'Gracias por parar, eh. '],
  plain: ['', '', 'Hola. ', 'Qué hacés. ', 'Buenas. '],
  rude: ['', 'Eh. ', 'A ver... ', 'Por fin. ', 'Veinte minutos esperando. ', 'Pensé que no venía más. ']
};

export const destPhrases = [
  '{stop}, por favor.', 'Hasta {stop}.', 'Me deja en {stop}.', '¿Va a {stop}? Uno.', 'Uno hasta {stop}.', 'A {stop}, maestro.', '¿Me cobra a {stop}?',
  'Dale hasta {stop}.', 'Hasta {stop}, lo de siempre.', 'A {stop}, si el tránsito quiere.', 'Uno a {stop}, y que sea lo que Dios quiera.'
];
export const oldDest = [
  'Hasta {stop}, querido.', '{stop}, mi amor.', '¿Este me deja en {stop}?', 'A {stop}, nene, pero esperá que me agarre.', '¿Cuánto está a {stop}? No me diga, no me diga.',
  '{stop}. Yo iba en tranvía, mire si habré viajado.'
];
export const teenDest = ['{stop}, porfa.', 'Hasta {stop}, gracias.', '¿Va a {stop}?', '{stop}. Llego re tarde.', 'Hola, {stop}. ¿Tenés cargador?', 'A {stop}, bro. Digo, señor.'];

export const tails = {
  trabajo: ['Si llego tarde me matan.', 'Primer día en el laburo nuevo.', 'Entro a las nueve. Son las nueve.', 'Otra vez a remarla, ¿no?', 'Hoy pido el aumento. O el alta.', 'Mi jefe me mandó un "¿venís?" con punto.', 'Traje el tupper, eso ya es un triunfo.'],
  turno: ['Vengo de doce horas.', 'Me caigo de sueño.', 'Si me duermo, déjeme.', 'Vi salir el sol dos veces con el mismo uniforme.'],
  facu: ['Rindo en una hora.', 'Llego al parcial raspando.', 'Hoy no hay clases, pero voy igual.', 'Es la tercera vez que curso esta materia. Ya soy de la casa.', 'Me faltan dos finales. Hace cuatro años.', 'Voy leyendo el resumen del resumen.'],
  colegio: ['¿Me fía hasta mañana? Mentira, tengo SUBE.', 'Llego tarde a Educación Física. Qué pena.', 'No traje la carpeta. Rece por mí.', 'Hoy hay prueba oral. Espero que se corte la luz.'],
  medico: ['Tengo turno. Lo saqué en marzo.', 'Voy a buscar unos estudios.', 'Voy en ayunas, no me hable de facturas.', 'El doctor atiende a las diez. Me va a ver a la una.'],
  compras: ['Voy a ver unas ofertas.', 'Me olvidé la lista en casa.', 'Voy a mirar nomás. Eso dije la última vez.', 'Hay tres cuotas sin interés, vuelvo con un sillón.'],
  visita: ['Voy a ver a mi vieja.', 'Hoy hay asado en lo de mi hermano.', 'Llevo el postre. Era más grande cuando salí.', 'Mi suegra hizo ñoquis. Es 29.', 'Me toca llevar el hielo, así que apure.'],
  tramite: ['Voy al banco, deséeme suerte.', 'Tercera vez que voy por el mismo papel.', 'Me falta una fotocopia, seguro.', 'Saqué turno por la app. La app se cayó. Voy igual.', 'Traje original, copia, y copia de la copia.'],
  paseo: ['¿Me avisa cuando lleguemos?', 'Primera vez que vengo para este lado.', 'Me dijeron que hay una pizza que te cambia la vida.', 'Voy sin rumbo. Es un plan.'],
  cita: ['Tengo una cita. ¿Estoy bien peinado?', 'Si sale mal, vuelvo con usted.', 'Nos conocimos por una app. Dice que le gustan los colectivos.', 'Me puse el perfume bueno. Perdón si es mucho.'],
  mudanza: ['Me estoy mudando de a un viaje.', 'Es la última caja. Dije eso ayer.']
};

export const bagLines = {
  bolsas: ['Perdón, vengo cargado.', 'Cuidado con los huevos, que están carísimos.', 'Una bolsa por asiento, ¿no?'],
  cochecito: ['¿Me ayuda con el cochecito?', 'Recién se durmió. Nadie respire.'],
  valija: ['Perdón por la valija.', 'Me voy de viaje. O me echaron, según a quién le pregunte.'],
  guitarra: ['Cuidado con la viola.', 'No, no voy a tocar. Tranquilo.'],
  perro: ['Es mansito, no muerde.', 'Se llama Colectivo. Es una larga historia.', 'Él también tiene SUBE. Mentira.'],
  planta: ['Es un potus, no ocupa lugar.', 'La planta va parada, yo me siento.'],
  termo: ['¿Un mate? Está recién cambiado.', 'Voy con el termo, no frene fuerte.']
};

export const typeLines = {
  distraido: ['Avisame en {stop}, ¿sí? Me duermo enseguida.', 'Voy a {stop}. Si me duermo, me chiflás.', 'A {stop}. ¿Me despertás? Ya me pasé tres veces este mes.', '{stop}. Ayer amanecí en la terminal.'],
  borracho: ['Hassta... ¿{stop}? Ssí, eso.', '¡Maestro! A {stop}... o por ahí.', '¿Este es mi living? Ah, no. A {stop}.', 'A {stop}, capitán. Suelte amarras.'],
  agresivo: ['{stop}. Y apurate que llego tarde.', '¡{stop}! ¿Vas a tardar mucho?', '{stop}. Media hora esperé, media hora.', 'A {stop}, y sin frenar en todas, si puede ser.'],
  colado: ['...'],
  inspector: ['Inspección. Buenas tardes a todos.', 'Boletos a mano, por favor. Buenas tardes, chofer.'],
  triste: ['Hasta {stop}... Perdón, vengo medio en otra.', '{stop}, por favor. Hoy no fue mi día.']
};

// Lo que hacen a bordo los que dan trabajo.
export const trouble = {
  borracho: ['♪ Oooh, el bondi es un sentimiento... ♪', '¿Me prestás el volante, maestro? Una cuadra.', 'Hic... ¿ya llegamos? ¿Y ahora?', '¡Chofer, sos mi ídolo!', 'Yo a este colectivo lo conocí cuando era un taxi.', '¡Un brindis por la línea! ¿Quién trajo vasos?', 'Se mueve todo. ¿Es usted o soy yo?', 'Señora, le voy a contar mi vida. Es corta.'],
  agresivo: ['¡Dale que no llego!', '¿Aprendiste a manejar ayer?', '¡Esto es una vergüenza!', '¡En bici ya estaba en casa!', '¡Pisalo un poco, que no es un velorio!', '¡Voy a escribir a la empresa! ¡Con copia!', '¿Vas juntando gente o vas manejando?']
};

export const calmed = {
  borracho: ['Tenés razón, maestro. Me quedo piola.', 'Ssshh... ya me callo.', 'Me siento acá y miro la ventana. Qué linda ventana.'],
  agresivo: ['Bueno, está bien. Perdón.', 'Ok, ok. Es que vengo de un día largo.', 'Tenés razón. No es con vos.', 'Disculpá. Hace tres noches que no duermo.']
};

export const reactions = {
  overcharged: ['¡Eh! Me cobraste de más.', '¿Tanto hasta acá? Me vio cara de turista.', 'Eso no me lo cobran ni en taxi.'],
  undercharged: ['Gracias.', 'Shhh, no digo nada. Gracias.', 'Qué grande, maestro.'],
  letPass: ['Gracias, jefe. Sos un capo.', 'Le debo una. Mañana cargo, en serio.', 'Dios se lo pague, porque la SUBE no.'],
  kicked: ['¡Qué mal tipo! Espero el que viene.', '¡Voy caminando y llego antes!', 'En la que viene me va a rogar que suba.'],
  waiting: ['¿Me cobrás o qué?', 'Apoyo la tarjeta y no pasa nada, ¿eh?', 'Tengo el brazo acalambrado, jefe.', '¿Está pensando o se colgó?'],
  missed: ['¡Era acá! ¡Me pasé!', '¡Nooo, la mía era esa!', '¡Chofer! ¡Toqué timbre tres veces!'],
  wokeAtStop: ['¡Ah, es acá! Gracias, querido.', '¡Uy, me salvaste! Bajo, bajo.'],
  wokeEarly: ['¿Eh? ¿Ya llegamos? Ah, no...', 'Cinco minutos más, ma.'],
  caught: ['Uh, bueno... ahí apoyo la SUBE.', 'Justo iba a pagar. Casualidad.'],
  caughtNo: ['Ufa... me bajo en la próxima.', 'Bueno, che. Era una cuadra.'],
  seat: ['Siéntese, por favor.', 'Tome mi lugar, señora.', 'Venga, siéntese tranquilo.', 'Yo bajo en un ratito, siéntese.'],
  braked: ['¡Pero frená despacio!', '¡Epa! ¡Que llevo gente!', '¡Me tragué el asiento de adelante!'],
  brakedDrunk: ['¡Uuuh! Me fui al piso...', '¡Otra vez! ¡Otra vez!'],
  runnerOn: ['¡Graciaaas! Sos un santo.', 'Uf... uf... gracias... uf.', 'Corrí más que en todo el año.'],
  runnerOff: ['¡Te vi, eh! ¡Me viste y te fuiste!', '¡Paraaaá! ... Bueno. En la que viene.'],
  fight: ['¡¿Y a mí qué me gritás?!', '¡Qué mal humor, chofer!', '¡Te voy a denunciar a la empresa!', '¡Tomate un té de tilo, papá!', '¡Andá a gritarle a tu jefe!']
};
