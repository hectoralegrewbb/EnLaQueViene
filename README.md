# En La Que Viene

Juego de manejo, gestión y algo de RPG para el celular: sos chofer de colectivo en Buenos Aires. Manejás por el mapa real de cada línea, frenás en sus paradas, cobrás el boleto justo, charlás con los pasajeros y tratás de llegar en horario sin perder la paciencia.

**Jugar:** https://hectoralegrewbb.github.io/EnLaQueViene/

- 9 líneas (60, 57, 90, 203, 228, 325, 365, 510 y 520) con su ida y su vuelta, partidas en tramos de 2 a 5 minutos.
- La ciudad es la de verdad: cuadras, edificios con su altura, comercios, plazas, semáforos, vías y paradas salen de mapas abiertos.
- Tres estrellas y tres misiones por tramo, taller, álbum de lugares, pasajeros con historia y un servicio del día igual para todos.

## Controles

| Acción | Celular | PC |
|---|---|---|
| Cambiar de carril | ◀ ▶ o deslizar | ← → o A D |
| Frenar | FRENO o apoyar el dedo en la calle | ↓ o S |
| Acelerar | ACELERAR | ↑ o W |
| Cobrar y contestar | Tocar | 1 a 5 |
| Cerrar puertas y arrancar | Botón grande | Enter o ↑ |
| Bocina, mate, radio, automático | Botones redondos | Espacio, M, R, T |
| Pausa | Botón | Esc o P |

Hay tres formas de conducir, en Ajustes o en la pausa: **manual** (acelerás y frenás vos), **semi** (anda solo; viene así) y **auto** (maneja él y vos atendés a la gente).

## Para los que prueban

En **Ajustes**: "Modo tester" abre todas las líneas y "Copiar informe de prueba" arma un texto con el equipo, la fluidez y el último viaje para pegar en un chat.

## Correrlo en tu máquina

Es un sitio estático, no necesita compilación:

```
python3 -m http.server 8765
```

y abrir `http://localhost:8765`. Los parámetros de prueba (`?play`, `?line=60&leg=ida&tramo=3`, `?clima=noche-lluvia`, `?auto`…) están en el documento de diseño.

## Más

- Diseño, sistemas y decisiones: [docs/GDD.md](docs/GDD.md)
- Cómo se arma el mapa: [tools/mapBake](tools/mapBake/README.md)

## Técnica y licencias

- Phaser 3.90 (en `lib/`, licencia MIT), JavaScript con módulos ES. La ciudad se dibuja con WebGL propio y el tablero es HTML y CSS. Arte y sonido generados por código.
- Fuente Rubik, SIL OFL 1.1 (ver `fonts/`).
- Mapa: © colaboradores de OpenStreetMap, Overture Maps, Google Open Buildings, Microsoft, Meta y World Resources Institute. Detalle y licencia (ODbL) en [data/map/LICENSE.md](data/map/LICENSE.md).
- Es un proyecto de aficionado, sin relación con las empresas de transporte.
