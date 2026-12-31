"""Hornea los tramos jugables: camino suavizado, edificios, calles, semáforos, sendas, árboles, comercios y lugares."""
import json, math, os, re, sys, collections, hashlib, numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, Polygon, Point, MultiPolygon, box
from geo import *; from legs import leg; from lines import LINES
U = 8                      # unidades del juego por metro
ROAD = 96 / U / 2          # media calzada propia (3 carriles), en metros
SIDE_R, SIDE_L = 2.7, 1.9  # vereda mínima libre a cada lado, en metros
RMIN = 12.5                # radio mínimo de curva, en metros
CABA = Polygon([xy(*p) for p in [(-34.7052,-58.4633),(-34.6930,-58.4740),(-34.6640,-58.5040),(-34.6530,-58.5285),(-34.6340,-58.5300),(-34.6155,-58.5315),(-34.5975,-58.5215),(-34.5740,-58.5095),(-34.5500,-58.4930),(-34.5400,-58.4755),(-34.5335,-58.4640),(-34.5400,-58.4400),(-34.5700,-58.3900),(-34.6000,-58.3500),(-34.6500,-58.3400),(-34.6630,-58.3750),(-34.6560,-58.3900),(-34.6620,-58.4150)]])

# ---------- calles ----------
DEFL = {'motorway':3,'trunk':3,'primary':4,'secondary':4,'tertiary':2,'residential':2,'unclassified':2,'service':1,'busway':1,'living_street':1}
def lane_profile(t):
    hw = (t.get('highway') or '').replace('_link', '')
    one = t.get('oneway') in ('yes', '-1', '1') or t.get('junction') in ('roundabout', 'circular') or hw == 'motorway'
    try: n = int(re.findall(r'\d+', t.get('lanes') or '')[0])
    except IndexError: n = DEFL.get(hw, 2) if one else max(2, DEFL.get(hw, 2))
    metro = 'metrob' in (t.get('name') or '').lower() or hw == 'busway'
    if one:
        extra = n * 25 - 96
        ln = min(3, round(extra / 27)) if extra >= 20 and not metro else 0
        return dict(kind=2 if ln else 0, ln=ln, hw=hw, metro=metro)
    ln = 1 if n <= 2 else min(3, max(1, round(n / 2)))
    if metro: ln = 1
    return dict(kind=1, ln=ln, hw=hw, metro=metro)
LANE_L = 27               # ancho de cada carril del costado izquierdo, en unidades
def left_w(p): return p['ln'] * LANE_L + (4 if p['ln'] else 0)
def resample(P, step=1.0):
    P = np.asarray(P, float); d = np.hypot(*np.diff(P, axis=0).T); s = np.r_[0, np.cumsum(d)]
    n = max(2, int(round(s[-1] / step)) + 1); q = np.linspace(0, s[-1], n)
    return np.c_[np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])], q
def smooth1(v, w):
    k = np.ones(2 * w + 1) / (2 * w + 1); return np.convolve(np.pad(v, w, mode='edge'), k, mode='valid')
def normals(P, w=6):
    T = np.empty_like(P); n = len(P)
    a = np.clip(np.arange(n) - w, 0, n - 1); b = np.clip(np.arange(n) + w, 0, n - 1); T = P[b] - P[a]
    L = np.hypot(T[:, 0], T[:, 1]); L[L == 0] = 1; T /= L[:, None]
    return T, np.c_[-T[:, 1], T[:, 0]]   # tangente y normal a la derecha (y hacia el sur)
def curvature(P, w=4):
    k = np.zeros(len(P)); a, b, c = P[:-2 * w], P[w:-w], P[2 * w:]
    u, v, z = b - a, c - b, c - a
    den = np.hypot(*u.T) * np.hypot(*v.T) * np.hypot(*z.T); den[den == 0] = 1e-9
    k[w:-w] = 2 * (u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]) / den; return k
def relax(P, rmin=RMIN, iters=2600):
    P = P.copy(); n = len(P)
    for it in range(iters):
        if it % 4 == 0:
            bad = np.abs(curvature(P)) > 1 / rmin
            if not bad.any(): break
            m = np.convolve(bad, np.ones(21), 'same') > 0; m[0] = m[-1] = False
        lap = np.zeros_like(P); lap[1:-1] = (P[:-2] + P[2:]) / 2 - P[1:-1]; P[m] += .92 * lap[m]
    return P

class Leg:
    """Una línea en un sentido: camino final (metros), paradas, perfil de la calle por metro."""
    def __init__(s, line, side):
        L = leg(line, side); s.line, s.side, s.info = line, side, L
        stops = L['stops']; a, b = L['cut']
        ia = next((i for i, t in enumerate(stops) if t['name'] == a), 0) if a else 0
        ib = next((i for i, t in enumerate(stops) if t['name'] == b and i > ia), None) if b else None
        if line == '57':   # el juego llega hasta la Terminal de Luján (el ramal sigue a Mercedes)
            k = next(i for i, t in enumerate(stops) if t['name'] and 'Terminal Luján' in t['name'] or t['name'] == 'Terminal de Ómnibus Luján') if side == 'vuelta' else None
            if side == 'ida': k = next((i for i, t in enumerate(stops) if t['name'] and 'Luján' in t['name'] and 'Terminal' in t['name']), len(stops) - 1); ib = k
            else: ia = k
        if ib is None: ib = len(stops) - 1
        stops = stops[ia:ib + 1]; s0, s1 = stops[0]['s'], stops[-1]['s']
        P, S, M = np.asarray(L['P']), np.asarray(L['S']), L['meta']
        ia2 = max(0, np.searchsorted(S, s0 - 110) - 1); ib2 = min(len(S) - 1, np.searchsorted(S, s1 + 110) + 1)
        Q, q = resample(P[ia2:ib2 + 1]); q = q + S[ia2]
        seg = np.clip(np.searchsorted(S, q, 'right') - 1, 0, len(M) - 1); prof = [lane_profile(m) for m in M]
        # sin pedazos de menos de 25 m: un perfil que dura poco toma el del vecino
        key = np.array([p['kind'] * 10 + p['ln'] for p in prof])[seg]
        runs = np.flatnonzero(np.r_[True, key[1:] != key[:-1], True])
        for i in range(1, len(runs) - 2):
            if runs[i + 1] - runs[i] < 28: key[runs[i]:runs[i + 1]] = key[runs[i] - 1]
        s.kind, s.ln = key // 10, key % 10
        off = smooth1((s.ln * LANE_L + 4 * (s.ln > 0)) / 2 / U, 22)
        # prolonga los extremos en línea recta para que siempre haya calle delante y detrás
        T, N = normals(Q); W = Q + N * off[:, None]
        pre = [W[0] - T[0] * d for d in range(140, 0, -1)]; post = [W[-1] + T[-1] * d for d in range(1, 141)]
        W = np.vstack([pre, W, post]); pad = 140
        s.kind = np.r_[[s.kind[0]] * pad, s.kind, [s.kind[-1]] * pad]; s.ln = np.r_[[s.ln[0]] * pad, s.ln, [s.ln[-1]] * pad]
        seg = np.r_[[seg[0]] * pad, seg, [seg[-1]] * pad]
        W = relax(W); d = np.hypot(*np.diff(W, axis=0).T); src = np.r_[0, np.cumsum(d)]; s.W, s.q = resample(W)
        pick = np.clip(np.searchsorted(src, s.q), 0, len(src) - 1)
        s.kind, s.ln, s.segi = s.kind[pick], s.ln[pick], seg[pick]; s.meta, s.prof = M, prof
        s.T, s.N = normals(s.W, 3); s.k = curvature(s.W); s.lineStr = LineString(s.W)
        s.tree = STRtree([LineString(s.W[i:i + 26]) for i in range(0, len(s.W) - 1, 25)])
        s.stops = []; last = 0
        for t in stops:
            m = s.locate(xy(*t['ll']), last, last + 14000 if s.stops else 700)
            last = max(m[1], last + 20); s.stops.append({'name': t['name'], 's': last, 'side': t['side'], 'tags': t['tags'], 'll': t['ll'], 'inf': t.get('inf', 0)})
    def locate(s, p, lo=0, hi=1e9):
        """(distancia, s, lateral con signo: + derecha) del punto más cercano del camino entre lo y hi."""
        a, b = max(0, int(lo)), min(len(s.W), int(min(hi, 1e8)) + 1); d = s.W[a:b] - p; i = int(np.argmin((d ** 2).sum(1))) + a
        v = np.asarray(p) - s.W[i]; return (float(np.hypot(*v)), float(s.q[i]) + float(v @ s.T[i]), float(v @ s.N[i]))
    def at(s, m):
        i = min(len(s.W) - 1, max(0, int(round(m)))); return i
    alias = None     # nombre de la avenida por la que corre el Metrobús (lo completa features.name_metro)
    def street(s, m):
        i = s.at(m); t = s.meta[s.segi[i]]; n = t.get('name') or t.get('ref') or ''
        if s.alias is not None and (not n or 'metrob' in n.lower() or 'trasbordo' in n.lower()): return s.alias.get(i // 40, n)
        return n

def all_legs(): return [Leg(line, side) for line in LINES for side in ('ida', 'vuelta')]

LAYERS = [('building', 56), ('segment', 60), ('infrastructure', 45), ('place', 34), ('land_use', 60), ('land', 60), ('water', 60)]
if __name__ == '__main__':
    # de todo lo bajado se queda solo con lo que está a pocos metros de algún recorrido (carpeta cache/)
    near = corridor([L.W for L in all_legs()], 62)
    for theme, dist in LAYERS: print(theme, len(load(theme, near, dist, 'all')[0]), flush=True)
