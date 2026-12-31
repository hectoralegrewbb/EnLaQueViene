"""Grilla de 1 m (alturas de edificios y copas de árboles) en celdas de 250 m alineadas con la proyección común."""
import os, sys, threading, time, zlib, numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from rasterio.windows import Window
from geo import *; import heights as ht, canopy as cp
C = 250; loc = threading.local(); os.makedirs('cells', exist_ok=True)
def ds(url):
    d = getattr(loc, 'd', None)
    if d is None: d = loc.d = {}
    if url not in d: d[url] = rasterio.open(url)
    return d[url]
def path(i, j): return f'cells/{i}_{j}.npz'
def fetch(ij):
    i, j = ij; f = path(i, j)
    if os.path.exists(f): return 0
    gx, gy = np.meshgrid(i * C + np.arange(C) + .5, j * C + np.arange(C) + .5)
    lat = LAT0 - np.degrees(gy / R); lng = LNG0 + np.degrees(gx / (R * K))
    for att in range(5):
        try:
            ux, uy = ht.to_utm.transform(lng.ravel(), lat.ravel()); ux, uy = np.asarray(ux), np.asarray(uy); H = np.zeros(C * C, np.uint8)
            urls = {u for cx, cy in ((ux.min(), uy.min()), (ux.max(), uy.min()), (ux.min(), uy.max()), (ux.max(), uy.max())) for u in ht.tiles_at(cx, cy)}
            for u in urls:
                r = ds(u); t = r.transform; c = ((ux - t.c) / t.a).astype(int); w = ((uy - t.f) / t.e).astype(int)
                ok = (c >= 0) & (w >= 0) & (c < r.width) & (w < r.height)
                if not ok.any(): continue
                c0, c1, w0, w1 = c[ok].min(), c[ok].max(), w[ok].min(), w[ok].max()
                a = r.read(2, window=Window(c0, w0, c1 - c0 + 1, w1 - w0 + 1)); v = np.clip(np.nan_to_num(a[w[ok] - w0, c[ok] - c0], nan=0), 0, 250).astype(np.uint8)
                H[ok] = np.maximum(H[ok], v)
            mx, my = cp.to_merc.transform(lng.ravel(), lat.ravel()); mx, my = np.asarray(mx), np.asarray(my); T = np.zeros(C * C, np.uint8)
            for q in {cp.quadkey(float(a), float(b)) for a, b in ((lat.min(), lng.min()), (lat.max(), lng.max()), (lat.min(), lng.max()), (lat.max(), lng.min()))}:
                r = ds(cp.BASE.format(q)); t = r.transform; c = ((mx - t.c) / t.a).astype(int); w = ((my - t.f) / t.e).astype(int)
                ok = (c >= 0) & (w >= 0) & (c < r.width) & (w < r.height)
                if not ok.any(): continue
                c0, c1, w0, w1 = c[ok].min(), c[ok].max(), w[ok].min(), w[ok].max(); a = r.read(1, window=Window(c0, w0, c1 - c0 + 1, w1 - w0 + 1)); v = a[w[ok] - w0, c[ok] - c0]; v = np.where(v > 60, 0, v)
                T[ok] = np.maximum(T[ok], v)
            np.savez_compressed(f, h=H.reshape(C, C), t=T.reshape(C, C)); return 1
        except Exception as e:
            err = e; loc.d = {}; time.sleep(2 * (att + 1))
    print('FALLO', ij, repr(err)[:120], flush=True); return -1
def cells_for(legs, m=50):
    s = set()
    for L in legs:
        for x, y in L.W[::20]:
            for dx in (-m, m):
                for dy in (-m, m): s.add((int((x + dx) // C), int((y + dy) // C)))
    return sorted(s)
class Grid:
    def __init__(s): s.c = {}
    def cell(s, i, j):
        if (i, j) not in s.c:
            try: z = np.load(path(i, j)); s.c[(i, j)] = (z['h'], z['t'])
            except FileNotFoundError: s.c[(i, j)] = (np.zeros((C, C), np.uint8),) * 2
        return s.c[(i, j)]
    def window(s, x0, y0, x1, y1):
        x0, y0, x1, y1 = int(np.floor(x0)), int(np.floor(y0)), int(np.ceil(x1)), int(np.ceil(y1)); H = np.zeros((y1 - y0, x1 - x0), np.uint8); T = H.copy()
        for i in range(x0 // C, (x1 - 1) // C + 1):
            for j in range(y0 // C, (y1 - 1) // C + 1):
                h, t = s.cell(i, j); a, b = max(x0, i * C), min(x1, (i + 1) * C); c, d = max(y0, j * C), min(y1, (j + 1) * C)
                H[c - y0:d - y0, a - x0:b - x0] = h[c - j * C:d - j * C, a - i * C:b - i * C]; T[c - y0:d - y0, a - x0:b - x0] = t[c - j * C:d - j * C, a - i * C:b - i * C]
        return H, T, x0, y0
if __name__ == '__main__':
    from bake import all_legs
    cs = cells_for(all_legs()); print('celdas', len(cs), flush=True); t = time.time(); n = 0
    with ThreadPoolExecutor(16) as ex:
        for k, r in enumerate(ex.map(fetch, cs)):
            n += r > 0
            if k % 200 == 0: print(k, n, round(time.time() - t), 's', flush=True)
    print('FIN', n, round(time.time() - t))
