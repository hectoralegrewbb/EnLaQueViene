"""Paso 2: baja las capas de Overture Maps que tocan los recorridos. Se puede cortar y volver a lanzar."""
import json, os, subprocess, sys, time

RELEASE = '2026-12-16.0'
THEMES = ['building', 'segment', 'infrastructure', 'place', 'land_use', 'land', 'water']
part, parts = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1)
rects = json.load(open('osm/rects.json'))
os.makedirs('pq', exist_ok=True)

def fetch(theme, i, r):
    out = f'pq/{theme}_{i}.parquet'
    if os.path.exists(out) and os.path.getsize(out): return True
    tmp = out + '.tmp'
    for attempt in range(8):
        p = subprocess.run(['overturemaps', 'download', '-r', RELEASE, f'--bbox={",".join(map(str, r))}', '-f', 'geoparquet', f'--type={theme}', '-o', tmp], capture_output=True, text=True)
        if p.returncode == 0 and os.path.exists(tmp): os.replace(tmp, out); return True
        time.sleep(5 * (attempt + 1))
    print('FALLÓ', theme, i, p.stderr[-200:], flush=True)
    return False

jobs = [(t, i, r) for t in THEMES for i, r in enumerate(rects)]
for k, job in enumerate(jobs):
    if k % parts == part: print(k, job[0], job[1], 'listo' if fetch(*job) else 'pendiente', flush=True)
