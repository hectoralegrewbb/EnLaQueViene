# En La Que Viene · Documento de diseño (v1.0)

Juego de manejo, gestión y algo de RPG. Sos chofer de colectivo en Buenos Aires y sacás el colectivo de la base y completás el recorrido de ida y vuelta sin perder la paciencia: frenar en todas las paradas, cobrar bien, no olvidarte de nadie, esquivar a los que manejan mal y bancarte a los pasajeros difíciles.

Estado: prototipo jugable del primer recorrido (Línea 60, Constitución ↔ Puente Saavedra) en la rama `prototipo-recorrido-1`, publicado para pruebas desde `gh-pages`. v0.2 (29/12/2026) incorpora las decisiones de Hector: paradas opcionales contra reloj, cobro con SUBE, recorrido y precio reales, 520 de Pilar. v0.3 (29/12/2026, después de probarlo): giros reales en las esquinas con la cámara girando en 2.5D, tránsito alrededor todo el tiempo y estrés que baja solo si no pasa nada. v0.4 (29/12/2026): manejo más fluido, autos que no se enciman, salida desde la base sin pasajeros, sin paciencia no se pierde (te peleás) y estacionar mal se cobra. v0.5 (29/12/2026, pedido de Hector: "volvamos atrás, con el colectivo yendo hacia delante, mejoremos los controles y el gameplay" y "saca el doblar"): avenida derecha sin esquinas, volante táctil analógico, asistencia de carril, guía de frenado, paradas perfectas con racha y seguir de largo sin castigo si la parada está vacía. Se dejó de lado el mapa estilo Google Maps. v0.6 (30/12/2026, pedido de Hector por partes): pantalla de carga, menú limpio, selector de líneas en carrusel con el colectivo en pseudo 3D, juego menos cargado, manejo automático, autos estacionados, marcha atrás, música chiptune y radio con noticias (sección 17). v0.7 (30/12/2026, pedido de Hector): botones solo con íconos y un único estilo de tablero, asientos curvos con personalidad y un armador de pasajeros (sección 18). v0.8 (30/12/2026, pedido de Hector): las cinco líneas jugables con ida y vuelta, colores reales y mapa de cada recorrido en pixel art (sección 19). v0.9 (30/12/2026, pedido de Hector): escenario por tramo, con ruta de cuatro carriles, colectora de autopista, barrios y pueblos (sección 20); la 520 es azul con verde. v1.0 (30/12/2026, pedido de Hector): arte flat con vida en la calle (sección 21) y clima que cambia el manejo y el ánimo (sección 22). v1.1 (30/12/2026, pedido de Hector antes de probar con jugadores reales): pasajeros y autos armados al azar en cada partida, peatones en las sendas y alguno que cruza mal, líneas 57, 510, 90 y 325, y dados de peluche en el menú (sección 23). Lo marcado con **[validar]** sigue abierto.

---

## 1. Pilares

1. **Dos cabezas a la vez.** La mitad de tu atención está en la calle y la otra mitad adentro del colectivo. El juego vive de esa tensión.
2. **Buenos Aires de verdad.** Líneas, calles y lugares reales. Cada lugar cambia qué pasa en la parada (un hospital pide silencio, una estación trae una ola de gente).
3. **Humor porteño, sin crueldad.** Los pasajeros difíciles son personajes, no blancos de burla. Se resuelven con paciencia, no castigándolos.
4. **Partidas cortas.** Un tramo dura 3 a 5 minutos: entra en un viaje real en colectivo.

## 2. Motor y tecnología

**Phaser 3.90 + JavaScript (módulos ES), estático para GitHub Pages.** Por qué:

- Es lo mismo que usan Tower of Pasta y Don't Kill the Supervisor: mismo flujo de publicación (Pages + web de juegos), mismas pruebas con navegador headless.
- Vista cenital 2D, sin físicas complejas: Phaser alcanza y sobra. No hace falta build (ni npm en el repo): se abre `index.html` y anda.
- Todo el arte y el sonido salen por código (texturas en canvas, chiptune con Web Audio). Cero archivos de terceros salvo dos fuentes OFL.

Fuentes: **Tiny5** para la interfaz (legible a tamaños chicos) y **Pixelify Sans** solo para títulos. Licencias en `fonts/`.

## 3. Loop principal

```
Cabecera → manejar → frenar en la parada → bajan → suben y cobrás → arrancar → … → terminal
       ↑                                                                          │
       └──────────────── resumen + XP → vuelta (mismo recorrido al revés) ←───────┘
```

Una **vuelta completa** = ida + vuelta. Al final: estrellas, XP y progreso del chofer.

## 4. Manejo

- **Manejo:** el acelerador entra de a poco (motor diésel), el volante gira y vuelve al centro con inercia y el colectivo apunta hacia donde va. La cámara sigue suave y en las rectas queda clavada al rumbo para que el pixel art no tiemble.
- Vista cenital: el colectivo maneja siempre hacia adelante (hacia arriba) por una **avenida derecha**. Los edificios tienen altura falsa (la terraza se corre hacia afuera del centro de la pantalla, como en los GTA viejos). Tres carriles; el de la derecha tiene borde amarillo (carril de colectivos) y las dársenas de las paradas.
- **Sin esquinas (v0.5, decisión de Hector).** El recorrido real se recorre en línea recta: las paradas, los lugares y los nombres de las calles son los reales, y cada esquina donde dobla la 60 de verdad es un cruce con el cartel de la calle nueva ("AV. CALLAO"). Al pasarlo aparece "Seguís por Av. Callao" y arriba cambia el nombre de la calle. El sistema de esquinas (v0.3) quedó en el código detrás de `tuning.world.straightAvenue`, por si se vuelve a usar.
- **Volante táctil (v0.5).** En el celular, a la izquierda hay un volante: apoyás el dedo y la posición horizontal gira el volante en proporción (centro = derecho, bordes = todo el giro, con una zona muerta al medio). Al soltar vuelve solo. Se ve girar y se ilumina mientras lo tocás; vibra corto al llegar al tope.
- **Asistencia de carril (v0.5).** Con el volante suelto, el colectivo se acomoda solo al carril más cercano hacia donde iba. Si en ese carril hay un auto al lado, se queda en el suyo. Así se corrige menos y el manejo se siente menos tosco.
- **Guía de frenado (v0.5).** A menos de ~560 px de la parada aparece en la calle una silueta del colectivo: es donde quedarías parado si frenás ahora (tiene en cuenta que el freno se endurece). Verde = parada perfecta, amarillo = bien, celeste = te quedás corto, rojo = te pasás. En el carril derecho se marca en verde la zona de parada perfecta, y abajo dice "Si frenás ahora, queda justo".
- **Acelerar / frenar / doblar.** El freno entra suave y se endurece si lo mantenés: frenar con tiempo no molesta a nadie; un **frenazo** (freno a fondo arriba de ~35 km/h con gente arriba) tira a los que van parados y enoja al agresivo.
- **Rozar el cordón** suma estrés.
- Con estrés alto (+70 %) la dirección se pone nerviosa: el colectivo culebrea un poco.

## 5. Medidor de estrés

Es la paciencia del chofer. **Llegar a 100 % no termina el juego** (decisión de Hector): aparece "SIN PACIENCIA" y desde ahí saltás por cualquier cosa.

- Desde 65 % de estrés, cada queja de un pasajero puede terminar en **pelea** (la chance crece con el estrés, hasta 80 %).
- Con la paciencia en cero, además, cada 14 s te peleás con alguien aunque nadie diga nada.
- Cada pelea es una **queja a la empresa: −$1.000**, el pasajero queda enojado, y más de una pelea en el tramo resta una estrella.

| Sube | Puntos | Baja | Puntos |
|---|---|---|---|
| Choque | +14 | Si no pasa nada por 5 s, baja solo (cartel "SE CALMA") | −0,45/s (−0,18/s con un problemático sin atender) |
| Pasarte una parada sin gente | +2 | Parada limpia (subieron todos) | −2 |
| Olvidarte un pasajero | +12 | Calmar a un pasajero | −2 |
| Arrancar con gente subiendo | +9 | Inspección limpia | −15 |
| Cada persona que dejás esperando | +3 | Mate (con el colectivo parado, cada 40 s) | −18 |
| Insistirle al agresivo | +8 | Bocinazo útil (el auto se corre) | −2 |
| Bajar a alguien sin saldo | +6 (×1,6 si es problemático) | | |
| Cobrar de más | +3 | | |
| Multa en inspección | +8 por evasor | | |
| Bocina en zona de hospital / bocina repetida | +7 / +4 | | |
| Atraso de más de 25 s respecto del ritmo (no corta la calma) | +1 cada 4 s | | |
| Parada perfecta (racha) | | | −3, y −1 más por cada parada seguida (hasta −7) |
| Estacionar mal en la parada (lejos del cordón o corrido) | +4 (+6 si las dos) | | |
| Borracho o agresivo sin atender | +3 a +4 cada tanto | | |

Señales: barra con cara del chofer, viñeta roja que late arriba de 70 %, latido y vibración arriba de 85 %.

## 6. Paradas y reloj

Decisión de Hector: **se debería parar en todas, pero el jugador elige**, porque tiene que cumplir el recorrido en un horario.

- **Arranque:** cada tramo empieza en el playón de la línea (ida: "Base Línea 60"; vuelta: "Playón Puente Saavedra"), con el colectivo vacío entre otros colectivos guardados. Hay que avanzar y doblar a la izquierda por el portón para salir a la calle. El reloj del recorrido arranca recién cuando el colectivo está en la calle.
- **Dónde frenar:** se abren las puertas si frenás hasta ~120 px antes o después del cartel (antes era muy justo). Lo que importa es no pasarse de largo. **Estacionar mal** se cobra: lejos del cordón la gente sube por la calle, muy corrido tienen que caminar (+4 de estrés y aviso).

- Cada tramo tiene un **horario de llegada a la terminal** (18 s por parada + 20 s de margen: 3:20 la ida, 3:38 la vuelta; sin esquinas desde v0.5). Arriba a la derecha se ve la cuenta regresiva ("llegada en 1:32"); se pone amarilla con menos de 30 s y roja si ya vas tarde.
- **Llegar tarde:** la empresa descuenta $500 cada 10 s y se pierde una estrella.
- **Frenar** en una parada cuesta tiempo (abrir, bajar, cobrar). **Pasarla** ahorra tiempo pero:
  - si no había nadie esperando ni nadie para bajar: **no pasa nada** (v0.5): aparece "Nadie en Congreso: seguiste de largo". Al acercarte, abajo dice "Nadie espera ni baja: podés seguir";
  - cada persona que quedó esperando suma estrés y cuenta como "dejado en la parada" (pierde estrella);
  - los que tenían que bajar quedan **olvidados** (+12 de estrés, se bajan enojados en la próxima).
- El jugador ve la gente en la vereda y los timbres (♫) para decidir.
- **Parada perfecta (v0.5):** frenar con el centro del colectivo a menos de 18 px del cartel, pegado al cordón y sin frenazo en los últimos 2,5 s. Sale el cartel "¡PARADA PERFECTA!", suena una moneda, vibra y baja el estrés. Seguidas forman racha ("x3"); cualquier parada que no sea perfecta la corta (pasar de largo una vacía no la corta). En el resumen: paradas perfectas y mejor racha.
- Para que cuente como parada: estar en la dársena, pegado al cordón y casi detenido. Las puertas se abren solas. Primero bajan, después suben. Si arrancás antes de "¡Listo! Arrancá", los que no subieron se quedan.

Prueba del piloto automático (para en todas, con paradas perfectas, y cobra al instante; v0.5): ida en ~2:55, vuelta en ~3:14. Una persona real, cobrando a mano, tiene que elegir dónde no parar.

## 7. Cobro con la SUBE

Como en la realidad: el pasajero dice adónde va, **el chofer marca la sección** en la máquina y **el pasajero apoya la SUBE**.

- Secciones y precios reales de las líneas nacionales del AMBA (la 60 es nacional), con SUBE registrada, publicados por argentina.gob.ar/redsube (página actualizada el 01/12/2026; en diciembre las nacionales no aumentaron):

| Sección | Registrada | Sin registrar |
|---|---|---|
| 0-3 km | $742,81 | $1.485,62 |
| 3-6 km | $861,66 | $1.723,32 |
| 6-12 km | $1.002,80 | $2.005,60 |
| 12-27 km | $1.151,36 | $2.302,72 |

- Los kilómetros salen de las coordenadas reales de cada parada (en línea recta × 1,15 por el trazado de calles). Cuando alguien pide boleto, la tira del recorrido muestra cuántos km hay hasta cada parada y resalta el destino.
- El 15 % de los pasajeros tiene **SUBE sin registrar**: la máquina cobra el doble (se avisa en la máquina).
- Resultados: sección justa (pip y monto en la pantalla del validador), sección menor (evasión, la ve el inspector), sección mayor ("¡me cobraste de más!"), **saldo insuficiente** ("Pasá igual" = evasión, o "Bajate"), **agresivo** que discute ("Insistir" o "Cobrarle menos").
- Hay que actualizar los precios cuando cambien (están en `src/data/tuning.js`).

## 8. Pasajeros

| Tipo | Cómo se reconoce | Qué hace | Cómo se maneja |
|---|---|---|---|
| Normal | — | Paga, toca timbre, baja solo | — |
| Distraído | Pelo blanco, auriculares | Te pide que le avises. Se duerme (z). No toca timbre ni baja solo | Tocarlo en su parada para despertarlo. Si te vas, queda **olvidado** |
| Borracho | Cachetes rojos, se tambalea en la vereda | Canta, molesta, se cae con los frenazos (♪) | Tocarlo para calmarlo un rato |
| Agresivo | Remera roja, cejas fruncidas | Discute el tramo, grita si tardás o frenás fuerte (#) | Tocarlo para calmarlo; frenar suave |
| Colado | Capucha | Sube por la puerta de atrás mientras cobrás (!) | Tocarlo: paga o se baja en la próxima. Si no, es evasión |
| Inspector | Uniforme azul, gorra | Sube sin aviso (se lo puede ver esperando) y revisa boletos | Llegar con todo cobrado |

Pendientes para el diseño (no están en el prototipo):

- **Depresivo / triste:** no molesta, pero si lo ignorás se queda arriba hasta la terminal. Hablarle (una frase, sin sermón) le cambia el día y da un bonus de "buen chofer". Tratarlo con cuidado: nada de chistes a su costa **[validar el tono]**.
- **Embarazada / persona mayor / con bastón:** necesitan asiento. Si el colectivo está lleno, tenés que pedir que alguien le dé el lugar (minijuego de una frase).
- **Hinchas:** días de partido (River, Platense, Tigre en la 60): suben de a muchos, cantan, golpean el techo.
- **Estudiantes:** boleto estudiantil en horario escolar.
- **Turistas:** preguntan "¿este va a…?" y a veces no.
- **Carteristas:** un pasajero se queja de que le robaron; si lo viste subir…

## 9. Inspecciones sorpresa

- Un inspector espera en una parada al azar (de la mitad del recorrido en adelante). Si prestás atención, lo ves en la vereda.
- Sube, revisa 3 s y da el resultado:
  - **Limpia:** premio de $1.500 y −15 de estrés.
  - **Con evasores:** multa de $3.000 por cada uno y +8 de estrés cada uno; los evasores se bajan en la próxima.
- Cuentan como evasión: colados sin cobrar, "pasá igual" y tramos cobrados de menos.

## 10. Tránsito

- Autos, taxis negros y amarillos, camionetas y motos. Siempre hay unos 8 alrededor: aparecen fuera de pantalla adelante y también vienen de atrás y te pasan cuando vas parado o despacio. Si quedan atrás tuyo en la parada, cambian de carril. En las esquinas también frenan. Cada auto respeta la distancia con el de adelante (nunca se enciman), cambia de carril suave y solo si hay lugar.
- **Malos conductores** (28 %):
  - **Se te mete:** cambia de carril encima tuyo sin giro.
  - **Taxi que clava los frenos** para levantar a alguien.
  - **Moto que zigzaguea** entre carriles.
- **Bocina:** el auto de adelante se corre o acelera. Bien usada baja un poco el estrés; abusada molesta a los pasajeros; en zona de hospital está prohibida.
- Pendientes: semáforos con onda verde, auto estacionado en la parada, manifestación que corta Callao (desvío), ambulancia que pide paso (te tenés que correr), colectivo de otra línea que te gana la parada.

## 11. Lugares reales: qué cambian en el juego

Cada parada tiene etiquetas que vienen de los lugares que la rodean:

| Etiqueta | Ejemplos | Efecto (prototipo) | Ideas siguientes |
|---|---|---|---|
| Estación | Constitución, Pacífico | Más gente (×1,6) | Olas cuando llega el tren; horario pico |
| Hospital | Rivadavia, Militar | Zona de silencio (bocina castigada) | Ambulancias; pacientes que necesitan asiento |
| Teatros y kioscos | Callao y Corrientes | Puede subir un borracho | De noche más; el kiosco 24 h te deja reponer el termo |
| Comercios | Pacífico, Cabildo | Más gente y colados | Bolsas que ocupan lugar; ofertas de shopping |
| Plaza del Congreso | Congreso | Más agresivos | Marchas que cortan la calle |
| Subte | Plaza Italia, Cabildo y Congreso | Más gente | Combinación: si el subte está cortado, se llena todo |
| Plaza / parque | Plaza Italia, Barrancas | Paseantes y familias | Turistas, perros, cochecitos |
| Puente | Pacífico, Puente Saavedra | Pasás por abajo | Subidas que frenan al colectivo cargado |

### Línea 60 (jugable), tramo Constitución ↔ Puente Saavedra

Recorrido real según Revista Colectibondi y Transit, y lugares ubicados en el mapa. En pantalla hay un **mapa chico** con las paradas en su posición real y el colectivo avanzando; en apaisado está junto a la tarjeta de la próxima parada, en vertical arriba a la derecha de la calle.

**Ida** (Constitución, Sáenz Peña, Av. de Mayo, Rivadavia, Callao, Tucumán, Ayacucho, Las Heras, Plaza Italia, Pacífico, Santa Fe, Luis M. Campos, Virrey Vértiz, Juramento, Cabildo):

| # | Parada | Km | Lugares y dato |
|---|---|---|---|
| 1 | Constitución | 0 | Estación Constitución y su torre del reloj |
| 2 | Congreso | 2,7 | Congreso (cúpula verde), Confitería El Molino (art nouveau, la de los legisladores) |
| 3 | Callao y Corrientes | 3,3 | Teatro Presidente Alvear, pizzerías, kiosco 24 h |
| 4 | Hospital Rivadavia | 5,9 | Hospital Rivadavia (Las Heras 2670, 24 h), Plaza Las Heras |
| 5 | Plaza Italia | 8,0 | Ecoparque (ex Zoológico), Jardín Botánico (5.500 especies), La Rural (Feria del Libro) |
| 6 | Pacífico | 8,7 | Puente del tren San Martín sobre Santa Fe, estación Palermo |
| 7 | Hospital Militar | 10,1 | Hospital Militar Central (Luis M. Campos 726) |
| 8 | Barrancas de Belgrano | 12,2 | Arco del Barrio Chino (Arribeños), réplica de la Estatua de la Libertad |
| 9 | Cabildo y Congreso | 13,6 | Subte D, cabecera Congreso de Tucumán |
| 10 | Puente Saavedra | 16,1 | Puente sobre la General Paz: empieza la provincia |

**Vuelta** (Cabildo, Juramento, Virrey Vértiz, Luis M. Campos, Santa Fe, vuelta a Plaza Italia, Las Heras, Junín, Juncal, Corrientes, Rodríguez Peña, Rivadavia, Solís, Hipólito Yrigoyen, Santiago del Estero, Av. Brasil):

| # | Parada | Lugares y dato |
|---|---|---|
| 1-7 | Puente Saavedra … Hospital Rivadavia | Las mismas que la ida, al revés |
| 8 | Recoleta (Junín) | Cementerio de la Recoleta (mausoleos), Basílica del Pilar (terminada en 1732) |
| 9 | Corrientes y Rodríguez Peña | Teatro Presidente Alvear, Pizzería Güerrín (desde 1932) |
| 10 | Congreso (Rivadavia) | Plaza del Congreso, Congreso, El Molino |
| 11 | Constitución | Terminal |

Las distancias de manejo están comprimidas (una parada cada ~25 s). Desde v0.3 el trazado dobla en las esquinas reales (ver sección 4). Pendiente: peatones cruzando en las esquinas y exigir el carril correcto antes de doblar **[validar]**.

### Las otras líneas (próximas)

| Línea | Cabeceras | Corredor y lugares para trabajar |
|---|---|---|
| 203 | Puente Saavedra ↔ Moreno / Pilar | Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Balbín. Ramales x Panamericana, x Virreyes, x Hospital Houssay - Del Viso |
| 365 | Puente Saavedra ↔ José C. Paz / Stefani | Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Sesquicentenario, Ruta 24; x Carupá |
| 228 | Puente Saavedra ↔ Del Viso / Estación Toro | Panamericana entera (Melo, Malaver, Ugarte, Edison, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes; ramal a Zárate por Pilar y Escobar. Mucha autopista: más velocidad, menos paradas, colectoras |
| 520 | Derqui ↔ Zelaya | Línea municipal de Pilar (confirmado por Hector) |

Para cada línea: elegir un tramo de 8-10 paradas, ubicar en el mapa sus lugares importantes o con anécdota (hospitales, escuelas, shoppings, estaciones, puentes, canchas, kioscos conocidos) y asignar etiquetas. Objetivo de Hector: que quien la usa sienta que es su colectivo.

Fuentes (relevadas el 29/12/2026): Transit (paradas de 60, 203, 228 y 365), Revista Colectibondi (itinerario de ida y regreso de la 60), OpenStreetMap vía tracestrack (ramales de 203, 365 y 520), Wikipedia (lugares de la 60) y el mapa (ubicación de cada lugar). Hay que volver a revisarlos antes de dar cada línea por cerrada.

## 12. Ida y vuelta

- Cada tramo termina en la terminal: bajan todos (a los dormidos se los despierta), resumen parcial.
- La vuelta arranca con la plata y las estadísticas acumuladas y con el estrés a la mitad (un respiro en la terminal).
- Al terminar la vuelta: nota final de 1 a 3 estrellas y la mejor nota queda guardada por línea.

Estrellas: se arranca con 3 y se pierde una por cada cosa: olvidados o gente dejada en la parada, llegar tarde, más de un choque, más de 2 evasiones o alguna multa, estrés máximo arriba de 85 %.

## 13. Progresión RPG

Prototipo: **XP** por tramo (más con estrellas e inspecciones limpias) y **rango**: Suplente → Chofer de franco → Chofer titular → Chofer de confianza → Leyenda de la línea.

Propuesta para después **[validar]**:

- **Rasgos del chofer** (uno por nivel): *Paciencia de santo* (los problemáticos tardan más en molestar), *Ojo de inspector* (ves a los colados al subir), *Pie de pluma* (frenazos más tolerantes), *Termo grande* (dos mates por recarga), *Memoria de elefante* (los distraídos se marcan en la tira).
- **Líneas que se desbloquean:** empezás en la 60, después la 203 y la 365, después la 228 (autopista) y la 520.
- **Colectivos:** de un modelo viejo (dirección dura, sin aire) a uno nuevo con rampa y aire (los pasajeros se enojan menos en verano).
- **Horarios y clima:** turno mañana (estudiantes), tarde, noche (más borrachos, menos tránsito), lluvia (frenado más largo, todos apurados).
- **Reputación con la línea:** los pasajeros fijos te reconocen y te saludan; si los tratás mal, te bajan la reputación.

## 14. Controles

| Acción | Celular | PC |
|---|---|---|
| Acelerar / frenar | Pedales a la derecha | ↑ / ↓ o W / S |
| Doblar | Volante a la izquierda (arrastrar) | ← / → o A / D |
| Marcha atrás | Parado, mantener FRENO (dice ATRÁS) | Parado, mantener ↓ |
| Manejo automático | Botón AUTO | T |
| Radio | Botón RADIO | R |
| Marcar sección | Botones de sección (0-3 km … 12-27 km) | Teclas 1-4 |
| Hablar con un pasajero | Tocar su cara | Clic en su cara |
| Bocina / Mate | Botones del medio | Espacio / M |

- Multitáctil real: se leen todos los dedos apoyados en cada cuadro (ningún botón queda trabado si se pierde un toque).
- Vibración en choques, frenadas, timbre y estrés alto (se puede apagar).
- **Pantallas:** vertical (calle arriba, interior y controles abajo), apaisada (calle a la izquierda, próxima parada + interior a la derecha) y PC.

## 15. Estructura del código

```
src/
  main.js                 configuración de Phaser
  core/                   bus de eventos, entrada, azar con semilla, guardado, vibración, estado de la partida
  data/                   líneas y paradas reales, tipos de pasajero, números de diseño (tuning.js)
  art/                    texturas pixel art por código (colectivo, tránsito, gente, ciudad, lugares)
  audio/sfx.js            sonidos chiptune por código
  systems/                colectivo, ciudad, trazado real (routePath), cámara 2.5D (worldView), tránsito, paradas, pasajeros, cobro, estrés, inspección, piloto de prueba
  ui/                     tablero, interior, máquina de cobro, controles táctiles, tarjeta de próxima parada
  scenes/                 boot, título, manejo, interfaz, resumen
```

La simulación vive en "espacio de calle" (una avenida recta: x lateral, y avance) y `routePath` la dobla sobre el trazado real. `worldView` lleva al mapa lo que se mueve justo antes de dibujar, gira la cámara con el rumbo del colectivo, levanta las terrazas y solo dibuja lo que está cerca.

Parámetros de prueba: `?seed=7` (partida repetible), `?leg=vuelta`, `?play` (salta el título), `?auto` (piloto automático), `?speed=4` (simulación acelerada), `?touch` / `?pc` (forzar controles), `?canvas` / `?gl` (forzar renderizador).

## 16. Decisiones

Tomadas por Hector (29/12/2026):

1. **Paradas:** se debería parar en todas, pero el jugador decide, porque tiene que cumplir el horario.
2. **Cobro:** el pasajero paga con la SUBE; el chofer marca la sección.
3. **Recorrido:** siempre el real, también a la vuelta.
4. **Precios:** los reales.
5. **520:** la de Pilar. Usar el mapa y resaltar lugares importantes o con anécdota: que la gente sienta que es su colectivo.

Abiertas:

- **Esquinas:** decidido en v0.5: se sacan, avenida derecha.
- **Tarifa social y boleto estudiantil** como tipos de pasajero.
- **Tono de los pasajeros difíciles:** humor con cariño; el depresivo como personaje para ayudar, no para reírse.



## 17. Menús, radio y música (v0.6)

Pedido de Hector (30/12/2026), por partes.

- **Pantalla de carga:** colectivo de la 60 de costado, con ruedas que giran, sobre una calle y una ciudad que pasan (parallax). La barra de LEDs llega rápido al 90 % (0,6 s) y el último 10 % tarda 2 s, con frases cortas ("Cargando la SUBE..."). Al llegar: "¡Listo! Arriba." y pasa al menú.
- **Menú:** cartel LED con el nombre y tres botones: Jugar, Opciones (sonido y vibración) y FAQ (preguntas cortas). Sin cuadros de diálogo.
- **Selector de línea:** carrusel. El colectivo elegido gira en pseudo 3D sobre una plataforma con foco (capas apiladas, "sprite stacking", dibujadas a 1x y agrandadas para que el pixel art quede nítido). Los de las otras líneas esperan a los costados, más chicos. Flechas, teclado o deslizar. Abajo: cartel con el número, terminales y una frase con humor ácido por línea (por ejemplo la 365: "Pasa una vez al año, como dice su número."). Las no jugables dicen PRONTO.
- **Juego menos cargado:** en vertical no está el mapa chico (la tira de paradas ya muestra el recorrido); el estrés chico aparece solo como número al lado de la barra y con motivo solo desde 6 puntos; máximo dos avisos a la vez y más cortos; el nombre de la parada ya no sale como aviso (está en el cartel).
- **Manejo automático (AUTO / T):** el colectivo maneja solo, frena en las paradas que hace falta y sigue de largo en las vacías. El jugador cobra y atiende a los pasajeros. Mientras está prendido, todo lo que calma rinde la mitad, no hay paradas perfectas y la experiencia baja hasta 40 % según el tiempo que estuvo prendido (el resumen muestra el porcentaje).
- **Autos estacionados:** en la mano derecha, entre parada y parada (75 % de los tramos, de 2 a 4 autos), nunca en la parada ni en los cruces. Hay que cambiar de carril para pasarlos; chocarlos es choque. El tránsito también los esquiva. La cámara muestra un poco más de calle adelante cuanto más rápido vas.
- **Marcha atrás:** parado, mantener el freno 0,45 s: el colectivo retrocede hasta ~11 km/h, con pitido y luces. Sirve si te pasaste un poco de la parada. No funciona con las puertas abiertas.
- **Música:** motor chiptune de Iluminary (chipSong + chipPlayer). Tres temas originales: cumbia (96 bpm, güiro y bajo), cuarteto (124 bpm, "tunga-tunga" de piano) y rock (144 bpm, guitarras saturadas).
- **Radio (RADIO / R):** apagada > FM Bondi 98.1 (cumbia) > Radio Fernet 102.3 (cuarteto) > Rock del Puente 95.5 (rock). Se prende sola la primera vez que salís a la calle. Con la radio prendida, cada 32 a 50 s el locutor tira una noticia o frase al azar, sin repetir en la partida: aumentos y calor estresan y enojan al pasaje, cortes y paros traen más tránsito o más gente en las paradas por 40 s, y las buenas (ganó la Selección, fin de semana largo) calman a todos.
- **Horario:** 20 s por parada + 20 s (3:40 la ida, 4:00 la vuelta), por los estacionados y las noticias de tránsito.

## 18. Tablero, asientos y pasajeros (v0.7)

- **Botones:** sin texto en la manija. Un solo estilo para todo el juego: plástico oscuro con bisel, como los pulsadores del tablero de un colectivo, e ícono en ámbar. Pedales de goma con estrías (freno con el testigo de freno; cambia a flecha cuando va en marcha atrás). Bocina, mate, AUTO y radio son pulsadores redondos con anillo de LED que se prende si están activos; el del mate se vacía mientras se recarga el termo. Los botones de menú usan el mismo plástico; la acción principal lleva el borde en ámbar.
- **Asientos:** 20x20, respaldo curvo con manija cromada y almohadón. Cada partida elige una tela de colectivo (zigzag, rombos, lunares, rayas) y cada asiento tiene su desgaste fijo: parche, cinta, chicle, tajo o calcomanía. Los lugares para ir parado son caño con agarradera.
- **Armador de pasajeros** (`src/art/passengerMaker.js`): cada pasajero combina cabeza (4 formas), 6 tonos de piel, 11 peinados, color de pelo (natural, canas o teñido), ropa (remera, camisa, buzo, rayas, campera), gorra o gorro, anteojos o lentes de sol, bigote o barba, pecas, cachetes y aro. El azar usa la semilla de la partida, así que cada partida trae gente nueva, y va aparte del azar del juego (no cambia quién sube ni adónde va). Cada tipo conserva su señal: el inspector con gorra y placa, el colado con la capucha puesta, el borracho colorado, el distraído con auriculares. La figura en la vereda sale del mismo armador.
- **Expresión:** ojos de un píxel, cejas y boca. Ánimos: normal, contento, molesto, enojado, dormido. Parpadean cada tanto a destiempo y respiran un píxel.

## 19. Las cinco líneas, sus colores y el mapa (v0.8)

Recorridos (relevados el 30/12/2026; las paradas son una selección para el juego y las coordenadas son aproximadas):

| Línea | Tramo jugable | Corredor | Fuente | Tarifa |
|---|---|---|---|---|
| 60 | Constitución ↔ Puente Saavedra | Callao, Las Heras, Santa Fe, Luis M. Campos, Juramento, Cabildo | Transit, Revista Colectibondi, OSM | nacional |
| 203 | Puente Saavedra ↔ Estación Pilar | Maipú, Santa Fe (Martínez), Centenario, San Fernando, Ruta 197, Panamericana ramal Pilar | Transit, OSM (tracestrack) | provincial |
| 365 | Puente Saavedra ↔ Stefani x Carupá | Maipú, Santa Fe, Centenario, Carupá, Ruta 197, Hipólito Yrigoyen, Ruta 24 | Transit, OSM (tracestrack) | provincial |
| 228F | Puente Saavedra ↔ Derqui | Zufriategui, Panamericana (Melo, Unicenter, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes, Del Viso | Transit, OSM (tracestrack), foto de Hector | provincial |
| 520 | Estación Pilar ↔ Estación Pte. Derqui | Nazarre, Vergani, Lagomarsino (Ruta 8), Av. Perón, Av. de Mayo | Decreto 1799/19 de Pilar (SIBOM), recorrido 1 | provincial |

- La vuelta de 203, 365, 228 y 520 se arma con las mismas paradas al revés (`data/routes/legTools.js`); la 60 tiene su vuelta real distinta.
- **[validar]** 228: El Cronista (22/04/2025) contó que dejó de funcionar el servicio hasta Zárate; Transit sigue mostrando la línea. 520: La Izquierda Diario (29/03/2024) contó un corte en barrios de Derqui.
- Tarifas con SUBE registrada (argentina.gob.ar/redsube, diciembre 2026): nacional 742,81 / 861,66 / 1.002,80 / 1.151,36 / 1.337,06; provincial 1.348,71 / 1.517,29 / 1.685,88 / 2.023,06 / 2.378,46 (secciones 0-3, 3-6, 6-12, 12-27 y más de 27 km). La página no trae cuadro municipal: la 520 usa el provincial **[validar]**.

Colores:

- **60:** amarillo crema abajo, franja roja y techo azul noche (BusARG; Wikipedia lo llama "viejo corte" y menciona un "nuevo corte" rojo y blanco sin fecha) **[validar]**.
- **365 (Metropol):** blanca con una franja azul oscuro y la rosa (foto de Hector, 30/12/2026).
- **228F y 520 (La Central):** azules con franja blanca y techo turquesa (foto de Hector de la 228F, cuyo cartel dice 291-228F-520). La 228 no es de Metropol, como decía la v0.8.
- **203 (Azul S.A.T.A.):** amarilla con la banda de ventanillas negra y el equipo de aire blanco en el techo (foto de Hector, 30/12/2026).

Mapa en pixel art (`art/routeMapArt.js`): se dibuja desde las coordenadas, a píxel entero, con el río y la costa, la General Paz, la Panamericana con sus ramales y las rutas 197, 8 y 24 como referencia, y encima el trazado de la línea en su color con las paradas. Se ve en el selector de líneas (debajo de la frase, o a la derecha en apaisado) y en el panel del mapa durante el viaje, con la próxima parada, el destino del pasajero que paga y el colectivo moviéndose.

## 20. Escenario por tramo (v0.9)

Cada parada dice en qué tipo de tramo está (`zone` en `data/routes`); el cambio se hace a mitad de camino entre dos paradas. Los tipos están en `data/zones.js` y las texturas en `art/zoneArt.js`.

| Tramo | Costado izquierdo | Costado derecho | Edificios | Cruces | Tránsito extra |
|---|---|---|---|---|---|
| Ciudad | vereda | vereda | terrazas altas | sendas peatonales | estacionados |
| Barrio | vereda con pasto | vereda con pasto | casas con techo de tejas o chapa, jardín, pileta, auto en la entrada | sí | estacionados |
| Pueblo | vereda | vereda | locales bajos con toldos y casas atrás | sí | estacionados |
| Ruta de 4 carriles | mano contraria (dos carriles) y cantero central | banquina de ripio | campos (soja, trigo, pasto con vacas, arado), galpones, estación de servicio, eucaliptos | no | autos de frente en la mano contraria |
| Colectora de autopista | autopista con guardarraíl | vereda | galpones, locales, estación de servicio | no | autos más rápidos en la autopista |

- En la ruta, nuestra mano tiene dos carriles y el tercero es banquina pavimentada: los autos van por los dos de la izquierda y el colectivo para en la banquina.
- La cámara se queda cerca del centro de la calle para que se vea lo que pasa del otro lado del cantero.
- Asignación: la 60 es ciudad todo el recorrido; Olivos, Martínez, San Isidro y Carupá son barrio; San Fernando, José C. Paz, Pilar, Derqui y Del Viso son pueblo; Ruta 197, Los Polvorines, Stefani y la 520 entre Lagomarsino y la Ruta 234 son ruta; la Panamericana de la 228, Tortugas y el Hospital Austral de la 203 son colectora.

## 21. Arte flat (rama de prueba `arte-flat`)

Pedido de Hector (30/12/2026): probar un estilo flat en una rama aparte, con referencias de caras sin contorno, colectivos, edificios, botones de mando y árboles, y darle vida al mundo.

- **Dibujo:** las texturas se siguen dibujando por código, pero a 4 veces su tamaño y con suavizado (`artScale` en `src/art/pixelCanvas.js`); el juego mide todo en las mismas unidades de antes. Sin contornos: el volumen sale de un tono claro arriba, uno oscuro abajo y sombras suaves.
- **Paleta:** colores planos y cálidos, sin negro puro; fondo azul pizarra. Fuente Rubik (OFL) en lugar de las fuentes pixel.
- **Personajes:** caras geométricas con ojos de punto y sonrisa grande; el armador de pasajeros sigue igual.
- **Interfaz:** paneles como tarjetas redondeadas con sombra, botones de color pleno, avisos en píldoras que rebotan y globos de diálogo con colita.
- **Vida en la calle (`src/systems/streetLife.js`):** humo de los escapes (más al arrancar), semáforos en los cruces con onda verde delante del colectivo (los autos frenan en rojo), sombras de nubes, palomas que vuelan cuando pasás o tocás bocina, gente caminando por la vereda y árboles que se mecen.
- **Garaje y carga:** el colectivo se ve de costado, como en las referencias, con ruedas que giran.
- **Rendimiento:** sin multisampling (`?aa` lo prende para comparar); las formas ya vienen suavizadas.
- Publicada aparte en `gh-pages/flat/`; `main` no cambia hasta que Hector decida.

## 22. Clima (v1.0)

Pedido de Hector (30/12/2026): "un sistema de clima, día, noche, lluvia, sol, que afecte el manejar y estado de ánimo". Vive en `src/systems/weatherSystem.js`; la lluvia de la pantalla en `src/ui/rainLayer.js`.

- **Hora:** día, atardecer (se va haciendo de noche a lo largo del recorrido) o noche. Si el que juega está de noche en su reloj, es más fácil que toque noche. La vuelta sigue con el clima de la ida.
- **Cielo:** sol, nublado o lluvia. La lluvia puede empezar o parar a mitad del recorrido, con aviso.
- **Manejo con lluvia:** el freno rinde un 28 % menos y el volante un 15 % menos; los autos van más despacio. La guía de frenado y el manejo automático ya cuentan el piso mojado.
- **Ánimo:** con lluvia sube un 30 % más de gente y 3 de cada 10 suben de mal humor; la paciencia del chofer vuelve más lento. Con sol de día la paciencia vuelve un 30 % más rápido y 2 de cada 10 suben contentos.
- **Noche:** menos gente y menos tránsito, más borrachos. La calle se oscurece y se ve con los faros del colectivo y de los autos y con los faroles de la vereda. Como manda el reglamento, todos llevan las luces traseras rojas prendidas, y al frenar se intensifican (pedido de Hector). Los autos estacionados van apagados.
- **Pantalla:** el clima se ve en una pastilla debajo del estrés. `?clima=sol|nublado|lluvia|atardecer|noche|noche-lluvia` elige uno para probar.


## 23. Cada partida distinta (v1.1)

Pedido de Hector (30/12/2026): "que cada partida se sienta única, que la generación de los pasajeros y autos durante la partida sea 100% procedural", peatones en los semáforos y, muy rara vez, cruzando por donde no deben.

- **Pasajeros.** Cada uno sale de combinar edad (adolescente, joven, adulto, mayor), nombre acorde a la edad, motivo del viaje (laburo, salida de turno, facultad, colegio, médico, compras, visita, trámite, paseo, cita), paciencia, educación, equipaje (mochila, bolsas, cochecito, valija, guitarra, perro) y, a veces, una manía a bordo (teléfono a los gritos, música sin auriculares, charla con el chofer, come algo, pregunta dónde se baja, buena onda). El motivo cambia adónde va (el que va al médico busca el hospital, el operario el Parque Industrial), qué dice al subir y cómo aparece en el panel. El equipaje y la edad hacen más lento subir y bajar. Las manías que molestan suben el estrés y se calman tocando al pasajero. Un mayor que queda parado a veces recibe el asiento de un joven. Aspecto: colores de ropa y piel continuos, bufandas y gorros con frío o lluvia, vincha, piercing.
- **Humor de la ciudad por partida.** Cada partida sortea cuánta gente sube, cuántos agresivos o distraídos hay, y si aparecen el inspector, el colado, el borracho o el agresivo de turno, y en qué parada (antes eran fijos).
- **Autos.** En cada tramo se arma una flota nueva: sedán, hatchback, coupé, rural, camioneta y pick-up con colores, techo, barras, techo solar, franjas, alerón, puerta de otro color; taxis, utilitarios con su marca y motos con caja de delivery. Cada conductor tiene su ritmo (lentos y apurados), hay uno nuevo que cambia de carril cada tanto y el tránsito llega en olas.
- **Peatones y semáforos.** Algunos semáforos van en onda verde con el colectivo y otros cortan. Cuando cortan, la gente cruza por las sendas; si se pone verde antes de bajar a la calle, se quedan en la vereda. Muy de vez en cuando alguien cruza por la mitad de la cuadra (con el celular, corriendo, entre los estacionados o en diagonal) justo a tiempo para que se pueda frenar. Asustar a un peatón de frente o pasar en rojo suben el estrés; el peatón siempre se salva de un salto. La bocina los apura. Los semáforos que cortan suman 2 s al horario.
- **Líneas nuevas.** 57 (recorrido D, Plaza Italia - Luján), 510 (ramal 1, Estación Pilar - Parque Industrial por Ruta 8, con tramo industrial nuevo), 90 (Barrio 21-24 - Vicente López; desde agosto de 2025 sigue como 151 ramal B) y 325 (Don Juan - Liniers por Ruta 3). Colores de las fotos de Hector (30/12/2026): 57 de Pilar Express (blanca con azul y rojo; eligió esta y no la de Atlántida), 510 de Pilar Bus (blanca con bordó), 90 de Metropol (blanca con franja gris) y 325 (blanca, franja roja y faldón azul). La 14 queda afuera (Hector: es barrial). Esta versión es la alpha que sale a probarse con jugadores reales.
- **Menú.** Dos dados de peluche cuelgan del cartel y se mecen como con una brisa.

## 24. Cierre de la alpha (v1.2)

Pedido de Hector (30/12/2026) para cerrar la alpha y testearla varios días: objetivos, metas y misiones; IA del entorno que actúe según lo que es y entienda dónde está; choques trabajados a fondo, sin sprites encimados.

- **Misiones.** Cada tramo sortea tres: una de cantidad (paradas perfectas, pasajeros llevados, boletos bien cobrados, pasajeros calmados), una de "sin" (sin choques, sin pasar en rojo, sin asustar peatones, sin olvidar a nadie, sin bocina) y una de llegada (en horario, con el estrés debajo de 40). Se anuncian al salir del playón, una pastilla debajo del clima muestra cuántas van y el avance de la que sigue, y cada una cumplida paga $1.200 y 50 XP. El resumen las lista con ✓ o ✗.
- **Metas de carrera.** Se guardan entre partidas: manejar las 9 líneas, cumplir 30 misiones, 60 paradas perfectas y llevar 1000 pasajeros. Dan XP al cumplirse; el resumen muestra la más cercana.
- **IA del entorno.** Los autos ponen el giro antes de cambiar de carril y lo abortan si aparece alguien al lado; se abren con tiempo ante los estacionados; muchos dejan salir al colectivo de la parada cuando pone el giro; arrancan con un pequeño retraso distinto cada uno cuando se pone verde. Los taxis libres levantan a gente que les hace señas en la vereda: se arriman al cordón con balizas y vuelven al carril. Las motos se meten entre carriles cuando el tránsito está lento. Los peatones miran antes de pisar cada carril y esperan si viene un auto (el colectivo lo tiene que ver el chofer).
- **Choques.** Nada se superpone: el colectivo, los autos y los estacionados se separan por el lado más corto y se reparten el golpe según la velocidad. Un toque suave es un raspón (poco estrés); un choque fuerte sacude la cámara, salta vidrio y el estrés depende de la fuerza. Si te chocan de atrás casi no suma. Los autos chocados quedan con balizas y un poco girados. Medido con el piloto automático: cero superposiciones entre autos y con el colectivo.
