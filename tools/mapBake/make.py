"""Genera data/map: un archivo por línea (paradas y tramos) y uno por tramo (la ciudad alrededor)."""
import sys, time
from around import *
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else list(LINES)
FARE = {'60': 'national', '57': 'national', '90': 'national'}
SMALL = {'de','del','la','las','los','y','e','el','al','a'}
def nice(n):
    n = re.sub(r'\s+', ' ', (n or '').replace('Avenida ', 'Av. ').replace('Estación de Trasbordo ', '').replace('Centro de Trasbordo ', '').replace('Estación de Transferencia ', '')).strip()
    n = re.sub(r' y Av\. ', ' y ', spell(n)); n = re.sub(r'(?<=[a-zñáéíóú.] )(De|Del|La|Las|Los|Y|E)(?= )', lambda m: m.group(1).lower(), n)
    # la calle que se llama "Las Heras" o "de Mayo" lleva mayúscula donde empieza su nombre
    n = re.sub(r'^de Mayo\b', 'Av. de Mayo', n); n = re.sub(r'(?:^|(?<= y )|(?<= e ))(del|la|las|los) ', lambda m: m.group(0).capitalize(), n)
    return re.sub(r' y (?=[IiÍí]|[Hh][ií](?!e))', ' e ', n.replace('Terminal la ', 'Terminal La '))
def hwclass(L, i): return (L.meta[L.segi[i]].get('highway') or '')
def is_fast(L, i): return hwclass(L, i).startswith(('motorway', 'trunk'))

def zones(L, W):
    """Tipo de zona cada 25 m: 0 ciudad, 1 barrio, 2 centro comercial de pueblo, 3 ruta, 4 autopista, 5 industrial."""
    n = len(L.W); z = []; ind = STRtree([g for g, p in zip(W.U, W.Up) if p.get('class') in ('industrial', 'works')])
    shp = STRtree([g for g, p in zip(W.P, W.Pp) if CAT.get(p.get('basic_category') or '')])
    for i in range(0, n, 25):
        x, y = L.W[i]; H, T, gx, gy = W.grid.window(x - 34, y - 34, x + 34, y + 34); built = float((H >= 3).mean()); tall = float(np.percentile(H[H >= 3], 80)) if built > .02 else 0; pt = Point(x, y)
        if is_fast(L, i): c = 4
        elif CABA.contains(pt): c = 0
        elif len(ind.query(pt, predicate='dwithin', distance=22)) and built > .08: c = 5
        elif built < .10: c = 3
        elif tall > 11 or len(shp.query(pt, predicate='dwithin', distance=60)) >= 9: c = 2
        else: c = 1
        z.append(c)
    z = np.array(z); out = z.copy()
    for k in range(len(z)): w = z[max(0, k - 3):k + 4]; out[k] = np.bincount(w).argmax()
    runs = np.flatnonzero(np.r_[True, out[1:] != out[:-1], True])
    for a, b in zip(runs[:-1], runs[1:]):
        if b - a < 5 and a > 0: out[a:b] = out[a - 1]
    return np.repeat(out, 25)[:n]

def infer_stops(L, G, Z):
    """Donde OSM no tiene la parada cargada, se usa la esquina real cada ~420 m (nunca en autopista)."""
    end = float(L.q[-1]) - 145; have = [s['s'] for s in L.stops]; add = []
    marks = have + ([end] if end - have[-1] > 500 else [])
    for a, b in zip(marks[:-1], marks[1:]):
        if b - a < 900: continue
        k = max(1, int(round((b - a) / 430)) - 1); last = a
        for t in range(1, k + 1):
            want = a + (b - a) * t / (k + 1); c = [g for g in G if short(g['name']) and g['cls'] != 'ped' and abs(g['a'] - want) < 150 and g['a'] - last > 260 and b - g['a'] > 230]
            if not c: continue
            g = min(c, key=lambda g: abs(g['a'] - want) - 40 * g['light']); m = g['b'] + 16
            if Z[L.at(m)] == 4: continue
            own = short(L.street(m)); nm = f"{own} y {short(g['name'])}" if own and own != short(g['name']) else short(g['name']); nm = re.sub(r' y (?=[IiÍí])', ' e ', nm)
            add.append({'name': nm, 's': m, 'side': 1, 'tags': {}, 'll': ll(*L.W[L.at(m)]), 'inf': 1}); last = m
    if end - have[-1] > 500: add.append({'name': nice(L.info['rel'].get('to') or L.info['rel']['name'].split('→')[-1].strip()), 's': end, 'side': 1, 'tags': {}, 'll': ll(*L.W[L.at(end)]), 'inf': 1})
    L.stops = sorted(L.stops + add, key=lambda s: s['s'])

def fix_stops(L, G):
    """La parada queda a media cuadra: nunca sobre un cruce o una senda."""
    for s in L.stops:
        for g in G:
            a, b = min([g['a']] + g['z']) - 6.6, max([g['b']] + g['z']) + 6.6
            if a < s['s'] < b: s['s'] = a if s['s'] - a <= b - s['s'] else b
        s['name'] = nice(s['name'])
    L.stops.sort(key=lambda s: s['s']); out = []
    for s in L.stops:
        if out and s['s'] - out[-1]['s'] < 95: continue
        out.append(s)
    L.stops = out

def cut(L, Z, target=180, lo=95, hi=285):
    st = L.stops; n = len(st); leg = [0.0] * n; bad = [False] * n
    for i in range(1, n):
        g = st[i]['s'] - st[i - 1]['s']; m = Z[L.at(st[i - 1]['s']):L.at(st[i]['s']) + 1]; fast = float((m == 4).mean()) if len(m) else 0
        leg[i] = g * U / (150 + 130 * fast) + 9; bad[i] = g > 5600 or (np.abs(L.k[L.at(st[i - 1]['s']):L.at(st[i]['s'])]) > 1 / 8.4).any()
    INF = 1e18; best = [INF] * n; prev = [-1] * n; skip = [False] * n; best[0] = 0
    for j in range(1, n):
        if bad[j] and best[j - 1] < INF: best[j] = best[j - 1] + 4000; prev[j] = j - 1; skip[j] = True   # ese hueco no se juega
        t = 0
        for i in range(j - 1, -1, -1):
            if bad[i + 1]: break
            t += leg[i + 1]
            if t > hi * 1.4: break
            k = j - i + 1
            if best[i] >= INF: continue
            c = (t - target) ** 2 + (40000 if t < lo else 0) + (30000 if t > hi else 0) + (20000 if k < 4 else 0)
            if best[i] + c < best[j]: best[j] = best[i] + c; prev[j] = i; skip[j] = False
    out = []; j = n - 1
    while j > 0: 
        i = prev[j]
        if i < 0: break
        if not skip[j]: out.append((i, j))
        j = i
    return out[::-1]

def tags(L, W, s, G):
    i = L.at(s['s']); pt = Point(*L.W[i]); t = set()
    near = lambda tr, d: tr.query(pt, predicate='dwithin', distance=d)
    for j in near(W.tU, 75):
        c, sb = W.Up[j].get('class'), W.Up[j].get('subtype')
        if sb == 'medical': t.add('hospital')
        if c == 'park' and W.U[j].area > 2500: t.add('park')
        if c in ('industrial', 'works'): t.add('industrial')
        if sb == 'education': t.add('school')
        if c == 'stadium': t.add('stadium')
        if c == 'zoo': t.add('tourism')
    for j in near(W.tB, 60):
        if W.Bp[j].get('subtype') == 'medical' and W.B[j].area > 900: t.add('hospital')
        if W.Bp[j].get('subtype') == 'education': t.add('school')
    for j in near(W.tI, 45):
        if W.Ip[j].get('class') == 'subway_station': t.add('subway')
    n = s['name'].lower()
    if 'hospital' in n: t.add('hospital')
    if n.startswith('estación') or 'estación' in n or 'constitución' in n or 'terminal' in n: t.add('station')
    if 'facultad' in n or 'universidad' in n: t.add('school')
    if 'plaza congreso' in n or n == 'congreso' and CABA.contains(pt) and pt.y > 2000: t.add('plaza')
    if any(k in n for k in ('barrancas', 'zoológico', 'botánico', 'plaza italia', 'hipódromo', 'luján')): t.add('tourism')
    c = collections.Counter(CAT.get(W.Pp[j].get('basic_category') or '') for j in near(W.tP, 70)); shops = sum(v for k, v in c.items() if k)
    if shops >= 14: t.add('shops')
    if c['bar'] + c['theater'] + c['food'] * .5 >= 7: t.add('nightlife')
    return sorted(t)

def enc(P, o, k=U):
    P = np.round((np.asarray(P) - o) * k).astype(int); d = np.diff(P, axis=0); d = d[(d != 0).any(1)]; return [int(P[0][0]), int(P[0][1])] + [int(v) for v in d.ravel()]
def simplify_path(P, tol): return np.asarray(LineString(P).simplify(tol).coords)

def tramo(L, W, G, over, rail, Z, i, j):
    st = L.stops; a, b = st[i]['s'] - 95, st[j]['s'] + 95; o = around(L, W, a, b, G); C, N, s0 = o['C'], o['N'], o['s0']; org = C[0].copy(); sU = lambda m: int(round((m - s0) * U))
    tree = STRtree([Point(*p) for p in C[::3]]); sof = lambda p: int(tree.nearest(Point(*p))) * 3 * U
    zi = Z[L.at(a):L.at(a) + len(C)]; streets, last = [], None
    for k in range(len(C)):
        q = L.at(s0 + k); cur = (spell(L.street(s0 + k)), int(L.kind[q]), int(L.ln[q]), int(zi[min(k, len(zi) - 1)]), int(L.prof[L.segi[q]]['metro']))
        if cur != last: streets.append([k * U, *cur]); last = cur
    # cambios que duran menos de 12 m no cuentan
    streets = [x for n, x in enumerate(streets) if n == 0 or n == len(streets) - 1 or streets[n + 1][0] - x[0] > 96]
    cr = []
    for g in G:
        if g['b'] < s0 + 4 or g['a'] > s0 + len(C) - 5: continue
        cr.append([sU(g['a']), sU(g['b']), g['light'], sU(g['line']), [sU(z) for z in g['z']], short(g['name']) if g['cls'] != 'ped' else '', 0 if g['cls'] == 'ped' else (2 if g['full'] else 1)])
    rc = []
    for r in sorted(rail, key=lambda r: r['s']):
        if not (s0 + 20 < r['s'] < s0 + len(C) - 20) or r['sin'] < .35: continue
        geo = W.S[r['j']]; cl = shapely.intersection(geo, Point(*L.W[L.at(r['s'])]).buffer(75)); cl = max(getattr(cl, 'geoms', [cl]), key=lambda q: q.length)
        if cl.is_empty or cl.length < 40: continue
        if rc and sU(r['s']) - rc[-1][1] < 26 * U: rc[-1][1] = sU(r['s']); rc[-1][2].append(enc(simplify_path(cl.coords, .3), org)); continue
        rc.append([sU(r['s']), sU(r['s']), [enc(simplify_path(cl.coords, .3), org)]])
    bd = []
    for q in o['blds']:
        ar = q['g'].area; c = q['g'].centroid; s = sof((c.x, c.y)); z = int(zi[min(len(zi) - 1, s // U)]); rect = ar / max(1, q['g'].minimum_rotated_rectangle.area); hsh = int(abs(c.x * 13 + c.y * 7)) % 100
        t = 0
        if ar > 700 and q['h'] < 13 and (z in (3, 4, 5) or q['sub'] == 'industrial'): t = 2
        elif z in (1, 2, 3, 5) and 26 < ar < 210 and q['h'] < 7.6 and rect > .74 and hsh < (72 if z != 2 else 35): t = 1
        elif q['sub'] == 'religious' or q['cls'] in ('church', 'cathedral'): t = 3
        bd.append([s, int(round(q['h'] * 10)), t] + enc(list(q['g'].exterior.coords)[:-1], org))
    bd.sort(key=lambda r: r[0])
    rd = [[int(round(hw * U)), {'motorway': 3, 'trunk': 3, 'service': 0, 'pedestrian': 4, 'living_street': 1, 'residential': 1, 'unclassified': 1, 'tertiary': 1}.get(cls, 2) + (10 if same else 0)] + enc(simplify_path(q.coords, .25), org) for hw, cls, q, same, n in o['roads']]
    line = {'v': 1, 'o': [round(v, 6) for v in ll(*org)], 'len': (len(C) - 1) * U, 'path': enc(simplify_path(C, .03), org, U * 10), 'st': streets,
            'stops': [[k, sU(st[k]['s'])] for k in range(i, j + 1)], 'cr': cr, 'rc': rc, 'bd': bd, 'rd': rd,
            'wk': [enc(simplify_path(q.coords, .3), org) for q in o['walk']], 'rl': [enc(simplify_path(q.coords, .3), org) for _, _, q in o['rails']],
            'dk': [[int(hw * U), k] + enc(simplify_path(q.coords, .3), org) for hw, k, q in o['decks']],
            'gr': [[k] + enc(list(q.exterior.coords)[:-1], org) for k, q, n, ar in sorted(o['green'], key=lambda t: -t[3])], 'wt': [enc(list(q.exterior.coords)[:-1], org) for q in o['water']],
            'tr': [v for x, y, r, h in sorted(o['trees'], key=lambda t: sof(t[:2])) for v in (int(round((x - org[0]) * U)), int(round((y - org[1]) * U)), int(round(r * U)), int(h))],
            'sh': [[sU(s), sd, int(round(f * U)), cat, n] for s, sd, cat, n, f in o['shops']]}
    best = {}
    for m in o['marks']:
        if m['k'] != 'subway' and re.search(r'farma|suc\b|cajero|garage|cochera|parking|consult|sanatorio priv', m['n'], re.I): continue
        k = m['n'].lower()
        if k not in best or m['d'] < best[k]['d']: best[k] = m
    line['lm'] = [[sU(m['s']), m['side'], int(round((m['x'] - org[0]) * U)), int(round((m['y'] - org[1]) * U)), m['k'], m['n']] for m in sorted(best.values(), key=lambda m: m['s'])]
    return line

if __name__ == '__main__':
    W = World(); os.makedirs(OUT, exist_ok=True); total = 0
    for ln in ONLY:
        doc = {'line': ln, 'fare': FARE.get(ln, 'provincial'), 'legs': {}}
        for sd in ('ida', 'vuelta'):
            t0 = time.time(); L = Leg(ln, sd); name_metro(L, W); G, over, rail = crossings(L, W); Z = zones(L, W); infer_stops(L, G, Z); fix_stops(L, G); cuts = cut(L, Z); st = L.stops; T = []; size = 0
            for n, (i, j) in enumerate(cuts):
                d = tramo(L, W, G, over, rail, Z, i, j); f = f'{OUT}/{ln}-{sd}-{n}.json'; txt = json.dumps(d, ensure_ascii=False, separators=(',', ':')); open(f, 'w').write(txt); size += len(txt.encode())
                T.append([i, j, round((st[j]['s'] - st[i]['s']) / 1000, 2)])
            keep = simplify_path(L.W[140:-140], 9); s0 = st[0]['s']
            doc['legs'][sd] = {'stops': [[s['name'], round(s['ll'][0], 5), round(s['ll'][1], 5), round((s['s'] - s0) / 1000, 2), s['inf'], 1 if s['tags'].get('shelter') == 'yes' else 0, tags(L, W, s, G), int(Z[L.at(s['s'])])] for s in st], 'tramos': T,
                               'pts': [round(v, 5) for p in keep for v in ll(*p)]}
            total += size; print(f"{ln} {sd}: {len(st)} paradas ({sum(s['inf'] for s in st)} inferidas), {len(T)} tramos, {size/1024:.0f} KB, {size/1024/max(1,len(T)):.0f} KB/tramo, {time.time()-t0:.0f} s | " + ' · '.join(f"{st[a]['name']}>{st[b]['name']}" for a, b, _ in T[:3]), flush=True)
        open(f'{OUT}/{ln}.json', 'w').write(json.dumps(doc, ensure_ascii=False, separators=(',', ':')))
    print('TOTAL', round(total / 1e6, 2), 'MB')
