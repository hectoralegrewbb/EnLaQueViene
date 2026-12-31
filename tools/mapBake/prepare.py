"""Paso 1: recorridos de OSM, manifiesto de alturas y rectángulos a bajar (osm/rects.json)."""
import json, os, subprocess
os.makedirs('osm', exist_ok=True)
from lines import LINES
from legs import leg
from geo import ll

STEP = 0.03          # grados de cada celda
MARGIN = 0.0012      # ~120 m a cada lado del recorrido
MANIFEST = 'https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/95_EPSG_32721_2023_06_30.json'

def cells():
    """Celdas de STEP grados que toca algún recorrido, con su margen."""
    out = set()
    for line in LINES:
        for side in ('ida', 'vuelta'):
            for x, y in leg(line, side)['P']:
                lat, lng = ll(x, y)
                for a in (-MARGIN, MARGIN):
                    for b in (-MARGIN, MARGIN): out.add((int((lng + a) // STEP), int((lat + b) // STEP)))
    return sorted(out)

def rects():
    """Une celdas vecinas de la misma fila para bajar menos archivos."""
    rows = {}
    for i, j in cells(): rows.setdefault(j, []).append(i)
    out = []
    for j, cols in sorted(rows.items()):
        start = prev = cols[0]
        for i in cols[1:] + [None]:
            if i is not None and i == prev + 1 and i - start < 6: prev = i; continue
            out.append([round(start * STEP, 4), round(j * STEP, 4), round((prev + 1) * STEP, 4), round((j + 1) * STEP, 4)])
            start = prev = i
    return out

if __name__ == '__main__':
    if not os.path.exists('osm/man95.json'):
        subprocess.run(['curl', '-sS', '-f', '-o', 'osm/man95.json', MANIFEST], check=True)
    r = rects(); json.dump(r, open('osm/rects.json', 'w')); print(len(r), 'rectángulos')
