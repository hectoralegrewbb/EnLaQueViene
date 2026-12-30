# En La Que Viene

Juego de manejo, gestión y algo de RPG: sos chofer de colectivo en Buenos Aires y sacás el colectivo de la base y completás el recorrido real de ida y vuelta sin perder la paciencia. Frenar en todas las paradas, cobrar el tramo justo, no olvidarte de nadie, esquivar a los que manejan mal y bancarte a los pasajeros difíciles, mientras pasa una inspección sorpresa.

Primer recorrido jugable: **Línea 60, Constitución ↔ Puente Saavedra**, con el recorrido real de ida y de vuelta, sus lugares (Estación Constitución, Congreso, Callao y Corrientes, Hospital Rivadavia, Plaza Italia, Pacífico, Hospital Militar, Barrancas de Belgrano y su Barrio Chino, Cabildo y Congreso, Recoleta, Güerrín, Puente Saavedra) y la tarifa real de la SUBE.

## Jugar

Es un sitio estático: no necesita compilación.

```
python3 -m http.server 8765
```

y abrir `http://localhost:8765`. Anda en celular (vertical y apaisado) y en PC.

| Acción | Celular | PC |
|---|---|---|
| Acelerar / frenar | Pedales | ↑ / ↓ o W / S |
| Doblar | Flechas | ← / → o A / D |
| Marcar sección | Botones de sección | 1-4 |
| Hablar con un pasajero | Tocar su cara | Clic en su cara |
| Bocina / Mate | Botones | Espacio / M |

## Diseño

Todo el diseño está en [docs/GDD.md](docs/GDD.md).

## Técnica

- Phaser 3.90 (en `lib/`), JavaScript con módulos ES, sin dependencias de build.
- Arte pixel y sonido chiptune generados por código.
- Fuentes Tiny5 y Pixelify Sans bajo licencia SIL OFL 1.1 (ver `fonts/`).
