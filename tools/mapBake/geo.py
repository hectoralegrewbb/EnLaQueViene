"""Proyección común (metros, x al este, y al sur) y carga de capas recortadas al corredor de todas las líneas."""
import glob, json, math, os, pickle, numpy as np, pyarrow.parquet as pq, shapely
from shapely import STRtree
LAT0, LNG0, R = -34.58, -58.40, 6371008.8
K = math.cos(math.radians(LAT0))
def xy(lat, lng): return (math.radians(lng - LNG0) * R * K, -math.radians(lat - LAT0) * R)
def ll(x, y): return (LAT0 - math.degrees(y / R), LNG0 + math.degrees(x / (R * K)))
def to_xy(arr):   # arr Nx2 (lng, lat) -> metros
    out = np.empty_like(arr); out[:, 0] = np.radians(arr[:, 0] - LNG0) * R * K; out[:, 1] = -np.radians(arr[:, 1] - LAT0) * R; return out
def name_of(n): return (n or {}).get('primary') if isinstance(n, dict) else None
COLS = {
 'building': ['geometry','names','height','num_floors','subtype','class','is_underground','sources','level'],
 'segment': ['geometry','names','subtype','class','subclass','road_flags','rail_flags','level_rules','access_restrictions','sources','width_rules'],
 'infrastructure': ['geometry','names','subtype','class','source_tags'],
 'place': ['geometry','names','confidence','basic_category','taxonomy','brand','operating_status'],
 'land_use': ['geometry','names','subtype','class'],
 'land': ['geometry','names','subtype','class'],
 'water': ['geometry','names','subtype','class'],
}
def corridor(lines, dist):
    pieces = []
    for P in lines:
        P = np.asarray(P)
        for i in range(0, len(P) - 1, 12): pieces.append(shapely.linestrings(P[i:i + 13]))
    return STRtree(pieces)
def load(theme, tree, dist, cache):
    f = f'cache/{cache}_{theme}.pkl'
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    seen, G, props = set(), [], []
    for fn in sorted(glob.glob(f'pq/{theme}_*.parquet')):
        t = pq.read_table(fn, columns=['id'] + COLS[theme])
        g = shapely.from_wkb(t.column('geometry').to_numpy(zero_copy_only=False))
        g = shapely.transform(g, to_xy)
        hit = np.unique(tree.query(g, predicate='dwithin', distance=dist)[0])
        if not len(hit): continue
        sub = t.take(hit).drop(['geometry']).to_pylist()
        for j, p in zip(hit, sub):
            if p['id'] in seen: continue
            seen.add(p['id']); G.append(g[j]); props.append(p)
    os.makedirs('cache', exist_ok=True); pickle.dump((G, props), open(f, 'wb')); return G, props
