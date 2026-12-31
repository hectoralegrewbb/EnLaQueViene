"""Arma el camino continuo de una relación de colectivo de OSM y ubica sus paradas sobre él."""
import math
from osmapi import relation_full
R = 6371008.8
class Proj:
    def __init__(s, lat0, lng0): s.lat0, s.lng0, s.k = lat0, lng0, math.cos(math.radians(lat0))
    def xy(s, lat, lng): return (math.radians(lng - s.lng0) * R * s.k, -math.radians(lat - s.lat0) * R)  # metros, y hacia el sur
    def ll(s, x, y): return (s.lat0 - math.degrees(y / R), s.lng0 + math.degrees(x / (R * s.k)))
def build(rid):
    d = relation_full(rid); els = {(e['type'], e['id']): e for e in d['elements']}; rel = els[('relation', rid)]
    nodes = {i: (e['lat'], e['lon']) for (t, i), e in els.items() if t == 'node'}
    ways = [els[('way', m['ref'])] for m in rel['members'] if m['type'] == 'way' and m['role'] in ('', 'forward', 'backward', 'route') and ('way', m['ref']) in els]
    ways = [w for w in ways if w.get('tags', {}).get('public_transport') != 'platform' and len(w['nodes']) > 1]
    path, meta, gaps = [], [], 0   # nodos en orden, y para cada tramo (i -> i+1) las etiquetas de la calle
    def push(seq, tags):
        for n in seq:
            if path and path[-1] == n: continue
            if path: meta.append(tags)
            path.append(n)
    for i, w in enumerate(ways):
        ns, tags = w['nodes'], w.get('tags', {})
        closed = ns[0] == ns[-1]
        nxt = set(ways[i + 1]['nodes']) if i + 1 < len(ways) else set()
        if not path:
            seq = ns if (ns[-1] in nxt or not (ns[0] in nxt)) else ns[::-1]
            if closed and nxt:
                k = next((j for j, n in enumerate(ns) if n in nxt), 0); seq = ns[:k + 1]
            push(seq, tags); continue
        last = path[-1]
        if closed:   # rotonda: del nodo de entrada al de salida, en el sentido de la calle
            ring = ns[:-1]
            if last in ring:
                a = ring.index(last); order = ring[a:] + ring[:a] + [ring[a]]
                out = next((j for j, n in enumerate(order) if j > 0 and n in nxt), len(order) - 1); push(order[:out + 1], tags); continue
        if ns[0] == last: push(ns, tags)
        elif ns[-1] == last: push(ns[::-1], tags)
        elif last in ns:
            a = ns.index(last); ends = [j for j in (0, len(ns) - 1) if ns[j] in nxt]; e = ends[0] if ends else len(ns) - 1
            push(ns[a:e + 1] if e > a else ns[e:a + 1][::-1], tags)
        else:        # no toca: se une con el extremo más cercano y se anota
            gaps += 1
            f = lambda n: math.hypot(nodes[n][0] - nodes[last][0], (nodes[n][1] - nodes[last][1]) * .82)
            push(ns if f(ns[0]) <= f(ns[-1]) else ns[::-1], tags)
    stops = []
    for m in rel['members']:
        if m['type'] != 'node': continue
        e = els.get(('node', m['ref'])); t = (e or {}).get('tags', {})
        if m['role'].startswith('stop'): stops.append({'id': m['ref'], 'name': t.get('name'), 'll': nodes[m['ref']], 'plat': None, 'tags': {}})
        elif m['role'].startswith('platform'):
            ll = nodes[m['ref']]
            if stops and stops[-1]['plat'] is None and stops[-1].get('auto') is None and abs(stops[-1]['ll'][0] - ll[0]) < .0009 and abs(stops[-1]['ll'][1] - ll[1]) < .0011:
                stops[-1]['plat'] = ll; stops[-1]['tags'] = t; stops[-1]['name'] = stops[-1]['name'] or t.get('name')
            else: stops.append({'id': m['ref'], 'name': t.get('name'), 'll': ll, 'plat': ll, 'tags': t, 'auto': True})
    return {'rel': rel, 'll': [nodes[n] for n in path], 'meta': meta, 'stops': stops, 'gaps': gaps, 'nodeIds': path}
def cumlen(P):
    s = [0.0]
    for a, b in zip(P, P[1:]): s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    return s
def project(P, S, p, smin=-1e9, smax=1e9):
    best = (1e18, 0, 0)
    for i in range(len(P) - 1):
        if S[i + 1] < smin or S[i] > smax: continue
        ax, ay = P[i]; bx, by = P[i + 1]; dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
        t = 0 if L == 0 else max(0, min(1, ((p[0] - ax) * dx + (p[1] - ay) * dy) / L))
        qx, qy = ax + dx * t, ay + dy * t; d = math.hypot(p[0] - qx, p[1] - qy)
        if d < best[0]:
            side = dx * (p[1] - ay) - dy * (p[0] - ax)
            best = (d, S[i] + t * math.sqrt(L), 1 if side > 0 else -1)   # 1 = derecha (y hacia el sur)
    return best
