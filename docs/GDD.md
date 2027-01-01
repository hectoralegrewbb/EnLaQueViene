# En La Que Viene · Documento de diseño (v2.3)

Juego de manejo, gestión y algo de RPG. Sos chofer de colectivo en Buenos Aires: manejás por el mapa real de cada línea, frenás en sus paradas, cobrás el boleto justo, charlás con la gente y tratás de llegar en horario sin perder la paciencia.

Estado: v2.3 (01/01/2027), lista para una prueba con un grupo chico de jugadores. Lo marcado con **[validar]** sigue abierto.

---

## 1. Pilares

1. **Dos cabezas a la vez.** Mitad de la atención en la calle, mitad adentro del colectivo. El juego vive de esa tensión.
2. **Buenos Aires de verdad.** Las cuadras, los edificios, los comercios y las paradas son los del mapa real. Que quien toma esa línea reconozca su esquina.
3. **Humor porteño, sin crueldad.** Los pasajeros difíciles son personajes, no blancos de burla.
4. **Partidas cortas y con una mano.** Un tramo dura entre 2 y 5 minutos y se juega con el pulgar.

## 2. Estructura de la partida

Cada línea tiene ida y vuelta, y cada sentido se corta en **tramos** de unos 2 a 2,5 km (los de autopista son más largos, pero se hacen más rápido). Un tramo es la partida. El siguiente empieza en la parada donde terminó el anterior, con la misma gente arriba, el mismo clima y la mitad del estrés.

```
Elegir tramo → manejar → frenar en la parada → bajan, suben y cobrás → … → fin del tramo
     ↑                                                                          │
     └────────── estrellas, sueldo, figuritas, historias → tramo siguiente ←────┘
```

| Línea | Recorrido | Tramos ida / vuelta | Se abre con |
|---|---|---|---|
| 60 | Plaza Constitución ↔ San Isidro | 11 / 11 | 0 estrellas |
| 520 | Pilar ↔ Derqui | 5 / 5 | 2 |
| 510 | Pilar ↔ Parque Industrial | 5 / 5 | 4 |
| 203 | Puente Saavedra ↔ Pilar | 25 / 26 | 7 |
| 90 | Barrio 21-24 ↔ Vicente López (hoy es la 151 ramal B) | 11 / 11 | 11 |
| 57 | Plaza Italia ↔ Luján | 13 / 12 | 15 |
| 365 | Puente Saavedra ↔ Stefani | 19 / 19 | 20 |
| 325 | Don Juan ↔ Liniers | 12 / 12 | 25 |
| 228 | Puente Saavedra ↔ Derqui | 17 / 17 | 30 |

Total: 9 líneas, 236 tramos, 1.473 paradas. Ocho líneas se juegan enteras o casi (89 a 100 % de cada sentido). En la 57 se saltean dos trechos de autopista de 15 a 25 km sin ninguna parada.

## 3. El mapa real

El escenario no está inventado: sale de mapas abiertos, tramo por tramo, con una herramienta propia (`tools/mapBake`). El colectivo recorre la geometría real de la calle y dobla en las esquinas donde dobla la línea.

| Qué se ve | De dónde sale | Exactitud |
|---|---|---|
| Recorrido, esquinas, mano, carriles | OpenStreetMap | La del mapa |
| Contorno de cada edificio | OpenStreetMap, Google Open Buildings, Microsoft | La del mapa |
| Altura de cada edificio | Google Open Buildings 2.5D (junio de 2023) | Estimación satelital, error de algunos metros |
| Árboles | Meta y World Resources Institute | Ubicación y copa aproximadas por satélite |
| Comercios y lugares con su nombre | Overture Maps Places | La base puede tener locales viejos o faltantes |
| Semáforos, sendas, vías, pasos a nivel, plazas, agua | OpenStreetMap | La del mapa |
| Paradas | OpenStreetMap | 1.092 están cargadas; 381 no, y se ubicaron en la esquina o la cabecera que corresponde |

Contrastado con foto aérea en seis puntos (Congreso, Belgrano, Almagro, San Isidro, Derqui y Ruta 3): calles, esquinas, manzanas y edificios grandes coinciden. Lo que más se aparta son los árboles: el dato satelital no registra muchos de los que hay en las veredas.

Decisiones:

- El ancho de la calzada del juego es fijo (tres carriles) para que se maneje siempre igual; los carriles que sobran de una avenida, o la mano contraria, se dibujan a la izquierda con su tránsito.
- Los colores de techos y paredes son de la paleta del juego, no los de la foto aérea.
- Un puente que cruza por arriba tapa al colectivo; una autopista que corre al lado se dibuja en el piso.
- 38 lugares tienen ficha propia (dato histórico, frases de los pasajeros y figurita).

## 4. Manejo

**Conducción.** Tres opciones, en Ajustes y en la pausa (se aplican en el momento). El botón del volante chico muestra cuál está puesta.

| | Acelera | Frena | Carril | Para qué |
|---|---|---|---|---|
| Manual | Vos, con el pedal verde. Al soltarlo se va frenando solo | Vos, sin asistencia | Vos | El que quiere manejar todo |
| **Semi** (por defecto) | Solo, a 44 km/h. ACELERAR lo lleva a 66 | Vos; acompaña al auto de adelante y espera el verde | Vos | Jugar con una mano |
| Auto | Solo | Solo | Solo | Atender a la gente. La experiencia, lo que calma y el puntaje rinden menos |

- El botón del volante chico prende y apaga el automático en cualquier momento. Tocar un pedal, una flecha o la calle devuelve el mando en el acto, a manual o semi según lo elegido.
- En automático se arrima al cordón con tiempo y, si el carril derecho está ocupado, espera el hueco: nunca abre las puertas en el medio de la calle. Deja más distancia con el de adelante.

**Controles.**

- ◀ ▶, o deslizar el dedo por la calle: un toque, un carril. Con volante (Ajustes → Dirección) se gira a mano, con asistencia de carril.
- FRENO, o apoyar el dedo en la calle: entra suave y se endurece si lo mantenés.
- ACELERAR: en semi va un 50 % más rápido que el crucero (25 % en ruta y autopista). Atrás de un auto no alcanza: titila la flecha del lado libre.
- El colectivo dobla solo en las esquinas reales y levanta el pie antes de cada una, en los tres modos.
- Con los estacionados, los peatones y las paradas frenás vos (salvo en auto).
- La marcha atrás aparece solo cuando sirve: te pasaste un poco de la parada o quedaste contra algo.

**Ruta y autopista.** Se circula a unos 80 km/h, la cámara se aleja y el tránsito va ordenado: lentos a la derecha, apurados a la izquierda. Antes de una parada con gente el colectivo afloja solo.

**Guía de frenado.** Una silueta en la calle muestra dónde quedarías si frenás ahora: verde perfecta, amarillo bien, rojo te pasás, celeste te quedás corto.

**Frenazo.** Freno a fondo viniendo rápido con gente arriba: molesta a todos, corta los favores y suma estrés.

## 5. Paradas y horario

- Se debería parar en todas, pero **el jugador elige** (decisión de Hector). El cartel de arriba muestra la próxima parada, la distancia, cuántos esperan y cuántos bajan.
- Pasar de largo una parada vacía no se castiga. Con gente, cada uno que dejás cuenta; los que querían bajar quedan olvidados.
- **Parada perfecta:** centrado en el cartel, pegado al cordón y sin frenazo. Hacen racha.
- **Puertas:** se abren solas al quedar arrimado y a menos de 6 m del cartel. Más corrido o en otro carril, solo si el jugador frenó a propósito (se cobra como mal estacionado); parado por el tránsito o por un rojo, no.
- A veces alguien viene corriendo cuando ya cerrabas: lo esperás o arrancás.
- El horario sale de los metros reales de cada calle, su velocidad, las paradas y los semáforos. Llegar tarde pierde la estrella y descuenta plata.

## 6. Cobro con la SUBE

El pasajero dice adónde va, el chofer marca la sección y la SUBE paga. Los kilómetros salen del recorrido real.

- Tarifas con SUBE registrada (argentina.gob.ar/redsube, diciembre de 2026). Nacional: 742,81 / 861,66 / 1.002,80 / 1.151,36 / 1.337,06. Provincial: 1.348,71 / 1.517,29 / 1.685,88 / 2.023,06 / 2.378,46. Secciones 0-3, 3-6, 6-12, 12-27 y más de 27 km. La página no trae cuadro municipal: la 520 usa el provincial **[validar]**. Hay que actualizarlas en `src/data/tuning.js` cuando cambien.
- 15 % de SUBE sin registrar (paga el doble), saldo insuficiente, el que discute el precio y el que sube por la puerta de atrás.
- **Inspección sorpresa:** limpia da premio; con evasores, multa.

## 7. Pasajeros y diálogos

Cada pasajero se arma al azar: cara, edad, nombre, motivo del viaje, equipaje, paciencia y manías. El motivo define adónde va.

Más de 900 frases en `src/data/dialogues/`, en estas capas:

| Capa | Qué es |
|---|---|
| Al subir | Saludo según la edad, la hora y el clima; pide el destino; comenta su equipaje |
| En viaje | Frases según el lugar por el que pasan, la velocidad, el tránsito, el clima, el motivo del viaje; charlas entre dos pasajeros |
| Preguntas (37) | El pasajero pregunta y hay dos respuestas. Cambian su humor, tu estrés o la propina |
| Favores (11) | "Llevo una torta, ¿vamos despacito?". Se acepta o no; cumplirlo paga |
| Habitués (10) | Personajes fijos con una historia de cuatro capítulos que sigue de viaje en viaje |
| Radio | Noticias que cambian el ánimo, el tránsito o la cantidad de gente |

Problemáticos: el que se duerme (hay que despertarlo en su parada), el borracho, el agresivo, el colado. Un toque en su cara los atiende; con el colectivo en marcha también se los ve en el espejo.

Pendiente: turista perdido, hinchas en día de partido, boleto estudiantil, asiento para quien lo necesita. **Un pasajero triste** al que ayudar, tratado con cuidado **[validar tono]**.

## 8. Estrés

Es la paciencia del chofer. Tiende a un nivel de base que depende de cuánta gente va arriba, la lluvia, la noche y el atraso; los problemas lo suben y las cosas bien hechas lo bajan.

- **Sube:** choque +14, peatón +12, olvidar a alguien +12, arrancar con gente subiendo +9, rojo +3, frenazo +3, dejar gente +3 por persona, bocina en zona de hospital +7.
- **Baja:** mate −18, inspección limpia −15, parada perfecta −3 (hasta −7 en racha), parada bien atendida −2, calmar a un pasajero −2.
- Desde 65, cada queja puede terminar en pelea. En 100 **no se pierde** (decisión de Hector): te peleás con cualquiera, y cada pelea se paga.

## 9. Tránsito, peatones y eventos

- Cada auto respeta al de adelante, los semáforos y su carril; pone el giro, deja salir al colectivo, esquiva estacionados. Los taxis levantan gente, las motos se filtran, algunos manejan mal: el que se te mete, el que clava los frenos, el que zigzaguea.
- Si te chocan de atrás o se te tiran encima, no cuenta como choque tuyo.
- El tránsito de las calles que cruzan y el de la mano contraria también se mueve y respeta los semáforos.
- Pasos a nivel reales, con barrera, campana y tren.
- Ambulancia que pide paso. Colega de la misma línea al que se saluda con la bocina.
- Los peatones cruzan por la senda; muy cada tanto alguien cruza mal, siempre con tiempo de frenar. Nadie sale lastimado: saltan a la vereda.
- La bocina corre al de adelante. Repetida o frente a un hospital, molesta.

## 10. Clima, luces y efectos

- Sol, nublado, lluvia, atardecer y noche. La lluvia alarga la frenada; el sol calma más rápido; de noche sube menos gente y más trasnochados.
- **Noche:** ventanas que se prenden, faroles con halo, faros con haz, vidrieras iluminadas, luces de freno que se intensifican. Con lluvia el asfalto refleja las luces y hay relámpagos.
- **Día:** sombras según la hora, sombras de nubes, árboles que se mecen, palomas, humo de los escapes, gente en la vereda.
- Línea roja o amarilla en el piso cuando el semáforo de adelante corta.
- Paradas perfectas, llegada, figuritas y propinas con papelitos y monedas; la pantalla se tiñe de rojo con mucho estrés; la cámara se acerca en la parada y se sacude en los choques.

## 11. Objetivos y retención

Qué hace volver al jugador, del más corto al más largo plazo:

| Plazo | Sistema | Cómo funciona |
|---|---|---|
| Segundos | Parada perfecta y racha | Guía de frenado, sonido, vibración y menos estrés |
| Un tramo | **3 estrellas** | Servicio cumplido, en horario, manejo limpio |
| Un tramo | **3 misiones** | Al azar entre 16; pagan plata y experiencia |
| Una sesión | **Tramo siguiente** | Botón principal del resumen: seguís con la misma gente |
| Cada día | **Servicio del día** | El mismo tramo, clima y regla para todos en esa fecha. Racha de días y resultado para compartir |
| Varios días | **Taller** | 5 mejoras de 3 niveles y 6 adornos, con el sueldo y las propinas |
| Varios días | **Habitués** | 10 historias de 4 capítulos |
| Varios días | **Álbum** | 38 lugares reales: se consiguen al pasar por la puerta |
| Semanas | **Líneas nuevas** | Se abren con estrellas |
| Semanas | **Carrera** | 8 metas largas y 7 rangos, de Suplente a Leyenda de la línea |

**Nueva partida** (menú y Ajustes): borra lo ganado, avisando qué se pierde, y deja los ajustes. "Empezar de nuevo", en la pausa, repite solo el tramo.

La mejor marca de cada tramo queda guardada. Repetir un tramo para sacar la tercera estrella siempre suma.

## 12. Interfaz y controles

| Acción | Celular | PC |
|---|---|---|
| Cambiar de carril | ◀ ▶ o deslizar | ← → o A D |
| Frenar | FRENO o apoyar el dedo en la calle | ↓ o S |
| Acelerar | ACELERAR | ↑ o W |
| Cobrar y contestar | Tocar | 1 a 5 |
| Cerrar puertas y arrancar | Botón grande | Enter o ↑ |
| Atender a un pasajero | Tocar su cara | Clic |
| Bocina, mate, radio, automático | Botones redondos | Espacio, M, R, T |
| Pausa | Botón | Esc o P |

- **Vertical:** tablero arriba, controles abajo al alcance del pulgar, la calle siempre libre en el medio.
- **Apaisado:** controles en las dos puntas, globos a la izquierda y cobro a la derecha; en la parada la vista se corre para que se vean el colectivo y la gente.
- Los consejos del primer viaje aparecen de a uno, la primera vez que hacen falta.
- Multitáctil real, vibración corta y zonas seguras del teléfono respetadas.

## 13. Técnica

**Phaser 3.90 y JavaScript con módulos ES, sin compilación.** La ciudad se dibuja con WebGL propio dentro de Phaser; el tablero y los menús son HTML y CSS. Arte y sonido por código.

```
src/
  main.js        arranque
  core/          resolución y calidad, guardado, estado del viaje, progreso, informe de prueba
  data/          líneas, mapa, lugares, misiones, taller, servicio del día, diálogos, números de diseño
  world/         camino real, mallas de la ciudad, sombreadores, carteles, cámara
  systems/       colectivo, tránsito, paradas, pasajeros, cobro, charlas, estrés, clima, eventos
  scenes/        boot, carga, menú, viaje, manejo, efectos, resumen
  ui/            piezas del tablero y páginas del menú
  art/, audio/   texturas y sonido por código
data/map/        el mapa ya armado: un archivo por línea y uno por tramo (unos 35 KB cada uno)
tools/mapBake/   la herramienta que arma data/map
```

- **Espacio de calle:** la simulación corre en una avenida recta (x lateral, y avance; 8 unidades = 1 metro). `worldView` lleva todo al mapa real justo antes de dibujar. Así el tránsito y los choques no saben de esquinas.
- **Rendimiento:** solo se manda a la placa lo que está cerca. Se dibuja hasta 2x de resolución y baja sola si el celular no llega; en Ajustes se puede fijar. El tablero no pierde nitidez.
- **Diseño:** todos los números que se ajustan probando están en `src/data/tuning.js`.

Parámetros para probar: `?play` (salta el menú), `?line=60&leg=ida&tramo=3`, `?seed=7`, `?clima=sol|nublado|lluvia|atardecer|noche|noche-lluvia`, `?auto` (piloto de pruebas; `?auto=apurado` va acelerando y `?auto=manual` sin crucero), `?conduccion=manual|semi|auto`, `?speed=4`, `?todo` (abre todo), `?dia=2027-01-05` (servicio de otra fecha), `?page=lines|workshop|album|settings`, `?dpr=1`, `?touch`, `?pc`.

## 14. Prueba con jugadores

- **Qué pasarles:** el link y nada más. Que nadie les explique los controles.
- **Qué mirar:** si entienden solos cómo cambiar de carril y frenar; en qué parada cobran sin mirar los kilómetros; si tocan "tramo siguiente"; si vuelven al otro día por el servicio del día.
- **Qué pedirles:** al terminar, Ajustes → "Copiar informe de prueba". Trae el equipo, la resolución, la fluidez y los últimos viajes, sin datos personales.
- **Modo tester** (Ajustes): abre todas las líneas y tramos.

Preguntas abiertas para la prueba:

1. ¿El horario aprieta lo justo? El piloto automático llega con un 20 a 25 % de sobra cobrando al instante.
2. ¿Hay demasiadas cosas a la vez en el primer viaje?
3. ¿Anda fluido en celulares de gama baja? Solo se midió en una computadora **[validar]**.
4. ¿Reconocen su barrio? Qué falta o qué está mal en el mapa.

## 15. Decisiones

De Hector:

1. Parar en todas es lo correcto, pero elige el jugador.
2. El pasajero paga con la SUBE; el chofer marca la sección. Precios reales.
3. Recorrido siempre real, también a la vuelta. En v2.0, además, el mapa entero.
4. Sin paciencia no se pierde la partida.
5. La 520 es la de Pilar.
6. Conducción manual, semi o auto, con semi por defecto (31/12/2026).
7. Colores de cada línea según sus fotos (30/12/2026); la 57 es la de Pilar Express.

De la v2.0, para revisar:

- **Vuelven las esquinas reales** que se habían sacado en la v0.5: sin ellas el mapa no podía ser el de verdad. Para que no compliquen, el colectivo dobla solo.
- **Se sacó el playón** de salida: con el mapa real, el tramo arranca en la parada.
- **Flechas en lugar de volante** por defecto, por comodidad en el celular. El volante quedó en Ajustes.
- **La tabla de posiciones** del servicio del día queda para después: hoy se comparte el resultado a mano, no hay servidor.

## 16. Historia

- **v0.1 a v0.5** (29/12/2026): prototipo de la 60, horario y SUBE, volante táctil, guía de frenado, paradas perfectas.
- **v0.6 a v0.9** (30/12/2026): menú, radio y música, armador de pasajeros, cinco líneas, escenario por zona.
- **v1.0 a v1.2** (30/12/2026): arte flat, clima, nueve líneas, peatones y semáforos, misiones y cierre de la alpha.
- **v2.2** (31/12/2026, pedido de Hector): conducción manual, semi y auto, botón de nueva partida y gestos que no se pierden en celulares lentos.
- **v2.3** (01/01/2027, pedido de Hector): el mapa ya no se pierde lejos del comienzo del recorrido en celulares (la ciudad desactiva atributos de Phaser antes de dibujar); los autos de la mano contraria doblan o se acomodan de carril cuando la calle cambia, en vez de desaparecer; rayos X al pasar debajo de un puente (el puente se vuelve vidrio celeste, casi no se inclina y deja ver el colectivo); 6 luces de neón en el Taller (se ven de noche, al atardecer, nublado y con lluvia); 6 casetes chiptune originales (2 de cumbia, 2 de reggaetón, 2 de rock) que se ganan con metas y suman estaciones a la radio.
- **v2.3.1** (01/01/2027, pedido de Hector): los autos que salen de las calles transversales doblan hacia la avenida (los de la derecha a nuestra mano, los de la izquierda a la mano contraria o, si no hay, a nuestro carril izquierdo) y siguen como tránsito normal, en vez de cruzar hasta donde la calle del mapa se corta.
- **v2.3.2** (01/01/2027, pedido de Hector): las calles laterales que se cortan donde termina el mapa (o sin salida) se van volviendo pasto y terminan en una arboleda, en vez de cortarse en seco (world/streetEnds.js).
- **v2.1** (31/12/2026, consultas de Hector después de probarla): los pedales cortan el automático, ACELERAR rinde de verdad, el automático siempre para arrimado al cordón, choques ajenos que no cuentan y gente solo donde hay vereda.
- **v2.0** (31/12/2026): mapa real, manejo por carriles, tablero nuevo para celular, diálogos con respuesta, favores y habitués, estrellas por tramo, taller, álbum, servicio del día, luces y eventos.
