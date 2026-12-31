# Licencia de los datos del mapa

Los archivos de esta carpeta son una base de datos derivada de mapas abiertos y se distribuyen bajo la
**Open Database License (ODbL) 1.0**: https://opendatacommons.org/licenses/odbl/1-0/

El resto del repositorio (código, textos, arte y sonido) no está alcanzado por esta licencia.

## Fuentes y créditos

- **© Colaboradores de OpenStreetMap** (ODbL 1.0): recorridos, paradas, calles, edificios, semáforos, vías, plazas y agua. https://www.openstreetmap.org/copyright
- **Overture Maps Foundation**, versión 2026-12-16.0: edificios, transporte y usos del suelo (ODbL 1.0); lugares y comercios (CDLA Permissive 2.0). https://docs.overturemaps.org/attribution/
- **Google Open Buildings**: contornos (CC BY 4.0 / ODbL) y alturas del conjunto 2.5D Temporal, junio de 2023 (CC BY 4.0). https://sites.research.google/gr/open-buildings/
- **Microsoft Global ML Building Footprints** (ODbL 1.0), a través de Overture.
- **High Resolution Canopy Height**, Meta y World Resources Institute (CC BY 4.0): árboles.

## Cambios hechos

Se recortó lo que está a pocos metros de cada recorrido, se partió por tramos, se simplificaron los contornos,
se corrigieron tildes en nombres, se ubicaron paradas que faltaban y se completaron frentes sin edificio cargado.
El procedimiento completo está en `tools/mapBake`.
