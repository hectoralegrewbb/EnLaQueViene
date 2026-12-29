# En La Que Viene · Documento de diseño (v0.1)

Juego de manejo, gestión y algo de RPG. Sos chofer de colectivo en Buenos Aires y tenés que completar el recorrido de ida y vuelta sin quemarte: frenar en todas las paradas, cobrar bien, no olvidarte de nadie, esquivar a los que manejan mal y bancarte a los pasajeros difíciles.

Estado: prototipo jugable del primer recorrido (Línea 60, Constitución ↔ Puente Saavedra) en la rama `prototipo-recorrido-1`. Las decisiones marcadas con **[validar]** son propuestas para charlar.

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

- Vista cenital, la avenida corre hacia arriba. Tres carriles; el de la derecha tiene borde amarillo (carril de colectivos) y las dársenas de las paradas.
- **Acelerar / frenar / doblar.** El freno entra suave y se endurece si lo mantenés: frenar con tiempo no molesta a nadie; un **frenazo** (freno a fondo arriba de ~35 km/h con gente arriba) tira a los que van parados y enoja al agresivo.
- **Rozar el cordón** suma estrés.
- Con estrés alto (+70 %) la dirección se pone nerviosa: el colectivo culebrea un poco.

## 5. Medidor de estrés

Es la vida del juego. Si llega a 100 % **te quemaste**: el chofer deja el colectivo en la parada y sale a tomar aire (fin de partida).

| Sube | Puntos | Baja | Puntos |
|---|---|---|---|
| Choque | +14 | Manejo tranquilo sin incidentes | −0,55/s |
| Pasarte una parada | +10 | Parada limpia (subieron todos) | −2 |
| Olvidarte un pasajero | +12 | Calmar a un pasajero | −2 |
| Arrancar con gente subiendo | +9 | Inspección limpia | −15 |
| Cada persona que dejás esperando | +3 | Mate (con el colectivo parado, cada 40 s) | −18 |
| Insistirle al agresivo | +8 | Bocinazo útil (el auto se corre) | −2 |
| Bajar a alguien sin saldo | +6 (×1,6 si es problemático) | | |
| Cobrar de más | +3 | | |
| Multa en inspección | +8 por evasor | | |
| Bocina en zona de hospital / bocina repetida | +7 / +4 | | |
| Atraso de más de 25 s | +1 cada 4 s | | |
| Borracho o agresivo sin atender | +3 a +4 cada tanto | | |

Señales: barra con cara del chofer, viñeta roja que late arriba de 70 %, latido y vibración arriba de 85 %.

## 6. Paradas

- Hay que **frenar en todas** (regla del juego, más estricta que la realidad): dársena amarilla + refugio + cartel azul.
- Para que cuente: estar en la dársena, pegado al cordón y casi detenido. Se abren las puertas solas.
- Orden: **primero bajan, después suben**. Cuando no queda nadie: "¡Listo! Arrancá".
- Si arrancás antes, los que no subieron se quedan (estrés por cada uno).
- Si te pasás la parada: estrés, la gente queda esperando y los que tenían que bajar quedan **olvidados** (se bajan enojados en la próxima).
- **Timbre:** los pasajeros que bajan en la próxima tocan el timbre (♫ en su cara).

## 7. Cobro (máquina SUBE)

- Cada pasajero dice adónde va. Vos marcás el **tramo** según cuántas paradas viaja: T1 (1-2), T2 (3-4), T3 (5-6), T4 (7 o más).
- Ayuda visual: en la tira del recorrido aparece el destino resaltado y cada parada numerada (+1, +2…). En dificultades altas se puede sacar esa ayuda **[validar]**.
- Resultados:
  - **Tramo justo:** pip de la SUBE, plata.
  - **Tramo menor:** paga menos = **evasión** (la ve el inspector).
  - **Tramo mayor:** "¡me cobraste de más!" (+estrés).
  - **Saldo insuficiente:** "Pasá igual" (evasión) o "Bajate" (estrés, se enoja).
  - **Agresivo:** discute el tramo. "Insistir" (+estrés) o "Cobrarle menos" (riesgo de multa).
- Si tardás en cobrar, el pasajero se impacienta.
- Los precios son del juego, no los reales (cambian todo el tiempo) **[validar]**.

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
  - **Limpia:** premio de $200 y −15 de estrés.
  - **Con evasores:** multa por cada uno y +8 de estrés cada uno; los evasores se bajan en la próxima.
- Cuentan como evasión: colados sin cobrar, "pasá igual" y tramos cobrados de menos.

## 10. Tránsito

- Autos, taxis negros y amarillos, camionetas y motos. Van más lento que tu velocidad máxima: hay que pasarlos o esperar.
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

Corredor real: Montes de Oca, Callao, Las Heras, Santa Fe, Luis M. Campos, Juramento, Cabildo, Puente Saavedra (después sigue por Maipú, Centenario, Libertador y Cazón hasta Tigre y Escobar).

| # | Parada | Calle | Lugares |
|---|---|---|---|
| 1 | Constitución | Av. Brasil | Estación Constitución (torre del reloj), kiosco |
| 2 | Congreso | Av. Callao | Congreso Nacional (cúpula verde), Confitería El Molino |
| 3 | Callao y Corrientes | Av. Callao | Teatros, pizzería, kiosco 24 h |
| 4 | Hospital Rivadavia | Av. Las Heras | Hospital Rivadavia, Plaza Las Heras |
| 5 | Plaza Italia | Av. Santa Fe | Ecoparque, Jardín Botánico, La Rural |
| 6 | Pacífico | Av. Santa Fe | Puente ferroviario sobre Santa Fe, comercios |
| 7 | Hospital Militar | Av. Luis M. Campos | Hospital Militar Central |
| 8 | Barrancas de Belgrano | Av. Juramento | Arco del Barrio Chino, glorieta de Barrancas |
| 9 | Cabildo y Congreso | Av. Cabildo | Subte D, comercios |
| 10 | Puente Saavedra | Av. Cabildo | Puente de la General Paz, kiosco |

Las distancias están comprimidas (una parada cada ~30 s de manejo). La vuelta usa las mismas paradas al revés **[validar]**: en la realidad la 60 vuelve por otras calles en algunos tramos.

### Las otras líneas (próximas)

| Línea | Cabeceras | Corredor y lugares para trabajar |
|---|---|---|
| 203 | Puente Saavedra ↔ Moreno / Pilar | Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Balbín. Ramales x Panamericana, x Virreyes, x Hospital Houssay - Del Viso |
| 365 | Puente Saavedra ↔ José C. Paz / Stefani | Maipú, Santa Fe (Martínez), Centenario, Ruta 197, Hipólito Yrigoyen, Sesquicentenario, Ruta 24; x Carupá |
| 228 | Puente Saavedra ↔ Del Viso / Estación Toro | Panamericana entera (Melo, Malaver, Ugarte, Edison, Fondo de la Legua, Ruta 202, Ruta 197), Tortugas Open Mall, Constituyentes; ramal a Zárate por Pilar y Escobar. Mucha autopista: más velocidad, menos paradas, colectoras |
| 520 | Derqui ↔ Zelaya | Línea municipal de Pilar **[validar: ¿es esta? hay otra 520 en La Plata]** |

Para cada línea: elegir un tramo de 8-10 paradas, listar sus lugares (hospitales, escuelas, shoppings, estaciones, puentes, canchas) y asignar etiquetas. Lo ideal es que me marques los lugares que vos conocés de cada recorrido: eso le da el sabor real **[validar]**.

Fuentes de recorridos (relevadas el 29/12/2026): Transit (listados de paradas de 60, 203, 228 y 365), OpenStreetMap vía tracestrack (ramales de 203, 365 y 520) y Wikipedia (lugares de la 60). Hay que volver a revisarlos antes de dar cada línea por cerrada.

## 12. Ida y vuelta

- Cada tramo termina en la terminal: bajan todos (a los dormidos se los despierta), resumen parcial.
- La vuelta arranca con la plata y las estadísticas acumuladas y con el estrés a la mitad (un respiro en la terminal).
- Al terminar la vuelta: nota final de 1 a 3 estrellas y la mejor nota queda guardada por línea.

Estrellas: se arranca con 3 y se pierde una por cada cosa: olvidados o paradas salteadas, más de un choque, más de 2 evasiones o alguna multa, estrés máximo arriba de 85 %.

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
| Doblar | Flechas a la izquierda | ← / → o A / D |
| Cobrar tramo | Botones T1-T4 | Teclas 1-4 |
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
  systems/                colectivo, avenida, tránsito, paradas, pasajeros, cobro, estrés, inspección, piloto de prueba
  ui/                     tablero, interior, máquina de cobro, controles táctiles, tarjeta de próxima parada
  scenes/                 boot, título, manejo, interfaz, resumen
```

Parámetros de prueba: `?seed=7` (partida repetible), `?leg=vuelta`, `?play` (salta el título), `?auto` (piloto automático), `?speed=4` (simulación acelerada), `?touch` / `?pc` (forzar controles), `?canvas` / `?gl` (forzar renderizador).

## 16. Decisiones para validar

1. **Frenar en todas las paradas** aunque no haya nadie (lo pediste así; en la realidad se para a pedido). ¿Lo dejamos como regla dura o solo en las que tienen gente o timbre?
2. **Tramos por cantidad de paradas** con ayuda visual en la tira. ¿Te gusta como mecánica de cobro?
3. **Vuelta por las mismas paradas** al revés, o recorrido real de vuelta.
4. **La 520:** ¿la de Pilar (Derqui ↔ Zelaya)?
5. **Precios inventados** en vez de los reales de la SUBE.
6. **Tono de los pasajeros difíciles:** humor con cariño; el depresivo como personaje para ayudar, no para reírse.
7. **Lugares de cada línea:** ¿me pasás los que conocés para la 203, 365, 228 y 520?
