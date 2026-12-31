# mapBake: cómo se arma el mapa real

Convierte mapas abiertos en los archivos de `data/map/` que lee el juego: uno por línea (paradas y tramos)
y uno por tramo (calles, edificios con su altura, árboles, comercios, semáforos, vías, plazas y agua).
El juego no necesita esto para funcionar; sirve para sumar líneas o actualizar el mapa.

## De dónde sale cada cosa

| Dato | Fuente | Licencia |
|---|---|---|
| Recorrido y paradas | Relaciones de OpenStreetMap | ODbL 1.0 |
| Edificios | Overture Maps (OpenStreetMap, Google Open Buildings, Microsoft) | ODbL 1.0 |
| Calles, semáforos, sendas, vías, agua, plazas | Overture Maps (OpenStreetMap) | ODbL 1.0 |
| Comercios y lugares | Overture Maps Places | CDLA Permissive 2.0 |
| Altura de edificios | Google Open Buildings 2.5D Temporal, junio de 2023 | CC BY 4.0 |
| Árboles | High Resolution Canopy Height, Meta y World Resources Institute | CC BY 4.0 |

## Pasos

```
pip install numpy shapely pyarrow pyproj rasterio affine overturemaps
cd tools/mapBake
python prepare.py                        # recorridos y zonas a bajar
python download.py                       # capas de Overture (unos 300 MB)
python bake.py                           # se queda con lo que está cerca de los recorridos
python raster.py                         # alturas y árboles alrededor de los recorridos
python make.py ../../data/map 60,203     # arma las líneas pedidas (sin lista: todas)
```

Las descargas quedan en `osm/`, `pq/`, `cells/` y `cache/`, que no se suben al repo.
Si cambia algún recorrido, borrar `cache/` y repetir desde `prepare.py`.

## Sumar una línea

1. Buscar en openstreetmap.org la relación de cada sentido del ramal (`route=bus`) y anotar los números.
2. Agregarla en `lines.py`: relación de ida, relación de vuelta y, si hace falta, dónde se corta. Si OSM no tiene
   cargada la cabecera como parada, nombrarla en `HEADS` o `TAILS`.
3. Correr los cinco pasos.
4. Agregar la línea a `src/data/lines.js` con su pintura, terminales y estrellas para abrirla.

## Formato de un tramo

Distancias en unidades del juego (8 = 1 metro) desde el origen `o`; las listas de puntos guardan la
diferencia con el punto anterior. `path` va en décimas de unidad para que las curvas salgan suaves.

- `path`: por dónde va el colectivo. `st`: calles que recorre, con mano, carriles y tipo de zona.
- `stops`: paradas. `cr`: cruces con su semáforo, línea de frenado y sendas. `rc`: pasos a nivel.
- `bd`: edificios `[distancia, altura en decímetros, tipo, x, y, dx, dy…]`. `tr`: árboles.
- `rd`, `wk`, `rl`, `dk`: calles, senderos, vías y puentes. `gr`, `wt`: verde y agua.
- `sh`: comercios con su lado y su nombre. `lm`: lugares con nombre.

## Qué es exacto y qué es estimado

- Trazado, esquinas, cuadras, contornos de edificios, plazas, vías y semáforos: tal como están en el mapa.
- Altura de los edificios: estimación satelital, con error de algunos metros.
- Donde OpenStreetMap no tiene cargada una parada, se ubica en la esquina que corresponde al recorrido y se marca como inferida.
- Los huecos de más de 5,6 km sin ninguna parada (dos en la 57) no se juegan: el tramo siguiente arranca después.
- Donde falta el contorno de algún edificio en el medio de una cuadra, se completa con lotes de frente típico
  (nunca en plazas, canchas, vías ni playas de estacionamiento).
