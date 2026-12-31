"""Caminos y paradas de cada línea en metros globales, con los cortes de cada tramo jugable."""
import math, re
from geo import xy
from route import build, cumlen, project
from lines import LINES, HEADS, TAILS, EXTRA, RENAME
def leg(line, side):
    rid, a, b = LINES[line][side]
    r = build(rid); P = [xy(*p) for p in r['ll']]; S = cumlen(P); last = 0; stops = []
    for st in r['stops']:
        d, s, sd = project(P, S, xy(*st['ll']), last - 60, last + 12000)
        if s < last + 25 and stops: # parada repetida o desordenada: se queda la que tiene nombre
            if not stops[-1]['name']: stops[-1]['name'] = st['name']
            continue
        pside = project(P, S, xy(*st['plat']), s - 80, s + 80)[2] if st['plat'] else 1
        last = s; stops.append({'name': st['name'], 's': s, 'side': pside, 'tags': st['tags'], 'id': st['id'], 'll': st['ll']})
    # lo que falta en OSM: paradas de la otra mano y las cabeceras
    key = (line, side)
    for name, at in EXTRA.get(key, {}).items():
        d, s, sd = project(P, S, xy(*at), last - 60, 1e9)
        if d < 60: stops.append({'name': name, 's': s, 'side': 1, 'tags': {}, 'id': None, 'll': at, 'inf': 1})
    if key in HEADS: stops.append({'name': HEADS[key], 's': 0, 'side': 1, 'tags': {}, 'id': None, 'll': r['ll'][0], 'inf': 1})
    if key in TAILS: stops.append({'name': TAILS[key], 's': S[-1], 'side': 1, 'tags': {}, 'id': None, 'll': r['ll'][-1], 'inf': 1})
    stops.sort(key=lambda t: t['s'])
    for t in stops: t['name'] = RENAME.get(t['name'], t['name'])
    return {'line': line, 'side': side, 'P': P, 'S': S, 'meta': r['meta'], 'stops': stops, 'rel': r['rel']['tags'], 'cut': (a, b)}
