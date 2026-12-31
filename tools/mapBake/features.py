"""Capas alrededor de un camino: cruces reales, puentes, vías, edificios, árboles, comercios y lugares."""
from bake import *
import unicodedata
HALF = {'motorway':5.6,'trunk':5.6,'primary':7.4,'secondary':6.2,'tertiary':4.6,'residential':4.2,'unclassified':4.0,'living_street':3.4,'pedestrian':3.4,'service':2.4,'unknown':3.0}
ROADS = set(HALF)
def fl(p, key, name):   # ¿algún tramo del segmento tiene la marca? devuelve lista de rangos
    out = []
    for f in p.get(key) or []:
        if name in (f.get('values') or []): out.append(f.get('between') or [0, 1])
    return out
def level_at(p, t):
    v = 0
    for r in p.get('level_rules') or []:
        b = r.get('between') or [0, 1]
        if b[0] - 1e-6 <= t <= b[1] + 1e-6: v = r.get('value') or 0
    if v == 0:
        for key in ('road_flags', 'rail_flags'):
            for b in fl(p, key, 'is_bridge'):
                if b[0] <= t <= b[1]: v = 1
            for b in fl(p, key, 'is_tunnel'):
                if b[0] <= t <= b[1]: v = -1
    return v
def own_level(meta):
    try: return int(float(meta.get('layer') or 0)) if (meta.get('bridge') or meta.get('tunnel')) else 0
    except ValueError: return 0
KEEP = {'San','Santa','Santo','Los','Las','La','El','Del','De','Nuestra','Puente','Plaza','Ruta','Camino','Parque','Cruz','Buen','Río','Barrio'}
TYPOS = {'Colon': 'Colón', 'Hipòlito': 'Hipólito', 'Ituzaingo': 'Ituzaingó', 'Jose': 'José', 'Julian': 'Julián', 'Junin': 'Junín', 'Maipu': 'Maipú', 'Marmol': 'Mármol', 'Marquez': 'Márquez', 'Mexico': 'México',
         'Nestor': 'Néstor', 'Nuñez': 'Núñez', 'Olavarria': 'Olavarría', 'Ortíz': 'Ortiz', 'Paraisos': 'Paraísos', 'Parana': 'Paraná', 'Peron': 'Perón', 'Pueyrredon': 'Pueyrredón', 'Sarsfield': 'Sársfield', 'Saenz': 'Sáenz',
         'Vertiz': 'Vértiz', 'Victor': 'Víctor', 'Goénzajez': 'González', 'Elulaila': 'Eulalia', 'Curupayti': 'Curupaytí', 'Alamos': 'Álamos', 'julio': 'Julio', 'mayo': 'Mayo'}
def spell(n):
    """Corrige tildes y errores de tipeo que vienen de la fuente."""
    return re.sub(r'[A-Za-zÁÉÍÓÚÜÑáéíóúüñòèàìù]+', lambda m: TYPOS.get(m.group(0), m.group(0)), n or '')
def short(n):
    """Nombre corto de calle, como la nombra la gente: 'General Martín Miguel de Güemes' -> 'Güemes'."""
    n = spell((n or '').strip())
    if re.search(r'General Paz$', n): return 'General Paz'
    if re.match(r'^[\d\s\-/.]+[A-Za-z]?$', n) and not re.match(r'^\d+$', n): return ''
    av = bool(re.match(r'^(Avenida|Av\.)\s', n)); n = re.sub(r'^(Avenida|Av\.|Calle|Pasaje|Bulevar|Boulevard|Diagonal)\s+(?=\S{2,})', '', n)
    n = re.sub(r'^\d+\s*-\s*', '', n)
    n = re.sub(r'^((Presidente|General|Doctora?|Coronel|Intendente|Teniente|Almirante|Capitán|Sargento|Cabo|Gobernador|Ingeniero|Monseñor|Brigadier|Comodoro|Concejal|Vicealmirante|Contraalmirante|Mayor|Soldado|Profesora?|Padre|Virrey(?= Juan))\s+)+(?=\S)', '', n)
    w = n.split()
    if len(w) >= 3 and w[0] not in KEEP and not any(c.isdigit() for c in n):
        k = len(w) - 1
        while k > 1 and w[k - 1].lower() in ('de', 'del', 'la', 'las', 'los', 'san', 'santa'): k -= 1
        while k < len(w) - 1 and w[k].lower() in ('de', 'del'): k += 1
        if k > 0 and w[k - 1] in ('Sáenz', 'Rodríguez', 'López', 'Ruiz', 'Díaz', 'Bernal', 'Pérez', 'Martínez', 'Lisandro'): k -= 1
        n = ' '.join(w[k:])
    return n

class World:
    def __init__(s):
        g = lambda th, d: load(th, None, d, 'all')
        s.B, s.Bp = g('building', 56); s.S, s.Sp = g('segment', 60); s.I, s.Ip = g('infrastructure', 45)
        s.P, s.Pp = g('place', 34); s.U, s.Up = g('land_use', 60); s.D, s.Dp = g('land', 60); s.A, s.Ap = g('water', 60)
        s.tB, s.tS, s.tI, s.tP, s.tU, s.tD, s.tA = (STRtree(x) for x in (s.B, s.S, s.I, s.P, s.U, s.D, s.A))
        from raster import Grid; s.grid = Grid()

def edge_l(L, i): return ROAD + left_w({'ln': int(L.ln[i])}) / U    # del centro propio al cordón izquierdo, en metros

def name_metro(L, W):
    """En el Metrobús y en tramos sin nombre se usa el nombre de la avenida que corre al lado."""
    L.alias = {}
    for b in range(0, len(L.W) // 40 + 1):
        i = min(len(L.W) - 1, b * 40 + 20); n = L.meta[L.segi[i]].get('name') or ''
        if n and 'metrob' not in n.lower() and 'trasbordo' not in n.lower(): continue
        c = []
        for j in W.tS.query(Point(*L.W[i]), predicate='dwithin', distance=19):
            p = W.Sp[j]; nm = name_of(p.get('names')) or ''
            if p['subtype'] != 'road' or not nm or 'metrob' in nm.lower() or 'trasbordo' in nm.lower() or p.get('class') not in ('primary', 'secondary', 'tertiary', 'trunk', 'motorway', 'residential'): continue
            g = W.S[j]; d = shapely.line_locate_point(g, Point(*L.W[i])); u, v = g.interpolate(max(0, d - 6)), g.interpolate(min(g.length, d + 6)); q = math.hypot(v.x - u.x, v.y - u.y) or 1
            if abs(L.T[i][0] * (v.x - u.x) + L.T[i][1] * (v.y - u.y)) / q > .85: c.append((g.distance(Point(*L.W[i])), nm))
        if c: L.alias[b] = min(c)[1]
    for b in range(1, len(L.W) // 40 + 1):
        if b not in L.alias and b - 1 in L.alias: L.alias[b] = L.alias[b - 1]

# ---------- cruces ----------
def crossings(L, W):
    """Cruces de calle a nivel, puentes por arriba y pasos a nivel a lo largo de toda la línea."""
    ids = W.tS.query(L.lineStr, predicate='dwithin', distance=12); X, over, rail = [], [], []
    for j in ids:
        p, g = W.Sp[j], W.S[j]; cls = p.get('class') or 'unknown'
        if g.geom_type != 'LineString': continue
        if p['subtype'] == 'road' and (cls not in ROADS or cls == 'unknown'): continue
        if p['subtype'] not in ('road', 'rail') or (p['subtype'] == 'rail' and cls == 'subway'): continue
        if p['subtype'] == 'road' and cls == 'service': continue
        pts = shapely.intersection(L.lineStr, g); pts = [q for q in getattr(pts, 'geoms', [pts]) if q.geom_type == 'Point']
        name = name_of(p.get('names')) or ''
        co = np.asarray(g.coords); ln = g.length or 1
        ends = []
        if p['subtype'] == 'road' and not pts:   # calle que termina contra la avenida (cruce en T)
            for e, inner in ((co[0], co[min(1, len(co) - 1)]), (co[-1], co[max(0, len(co) - 2)])):
                d = shapely.distance(L.lineStr, Point(e))
                if d < 11: ends.append((e, inner))
        for q in pts:
            t = shapely.line_locate_point(g, q) / ln; lv = level_at(p, t); a = shapely.line_interpolate_point(g, max(0, t * ln - 4)); b = shapely.line_interpolate_point(g, min(ln, t * ln + 4))
            for sm in near_s(L, (q.x, q.y)):
                i = L.at(sm); dx, dy = b.x - a.x, b.y - a.y; n = math.hypot(dx, dy) or 1; sin = abs(L.T[i][0] * dy - L.T[i][1] * dx) / n
                ol = own_level(L.meta[L.segi[i]])
                if p['subtype'] == 'rail':
                    (over if lv > ol else rail if lv == ol else []).append({'s': sm, 'sin': sin, 'j': j, 'name': name, 'rail': 1, 'hw': 2.2}); continue
                if sin < .42: continue
                if lv > ol: over.append({'s': sm, 'sin': sin, 'j': j, 'name': name, 'rail': 0, 'hw': HALF[cls]}); continue
                if lv < ol: continue
                if name and name == L.street(sm): continue
                X.append({'s': sm, 'hw': HALF[cls] / max(.6, sin), 'cls': cls, 'name': name, 'full': 1})
        for e, inner in ends:
            for sm in near_s(L, e):
                i = L.at(sm); lat = float((np.asarray(e) - L.W[i]) @ L.N[i]); v = np.asarray(inner) - np.asarray(e); n = math.hypot(*v) or 1
                sin = abs(L.T[i][0] * v[1] - L.T[i][1] * v[0]) / n; far = float((np.asarray(inner) - L.W[i]) @ L.N[i])
                if sin < .42 or level_at(p, .5) != own_level(L.meta[L.segi[i]]): continue
                if name and name == L.street(sm): continue
                X.append({'s': sm, 'hw': HALF[cls] / max(.6, sin), 'cls': cls, 'name': name, 'full': 0, 'dir': 1 if far > lat else -1})
    X.sort(key=lambda c: c['s']); G = []
    for c in X:
        if G and c['s'] - c['hw'] < G[-1]['b'] + 9: g = G[-1]; g['b'] = max(g['b'], c['s'] + c['hw']); g['a'] = min(g['a'], c['s'] - c['hw']); g['m'].append(c)
        else: G.append({'a': c['s'] - c['hw'], 'b': c['s'] + c['hw'], 'm': [c]})
    G = [g for g in G if g['b'] - g['a'] < 70]
    for g in G:
        rank = ['trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'pedestrian', 'motorway']
        g['m'].sort(key=lambda c: (rank.index(c['cls']) if c['cls'] in rank else 9, -c['full'])); g['name'] = next((c['name'] for c in g['m'] if c['name']), ''); g['cls'] = g['m'][0]['cls']; g['full'] = max(c['full'] for c in g['m']); g['light'] = 0; g['z'] = []
    # semáforos y sendas cargados en OSM
    for j in W.tI.query(L.lineStr, predicate='dwithin', distance=14):
        p = W.Ip[j]; c = p.get('class')
        if c not in ('traffic_signals', 'crossing'): continue
        q = W.I[j]; q = q if q.geom_type == 'Point' else q.centroid
        for sm in near_s(L, (q.x, q.y)):
            i = L.at(sm); lat = float((np.array([q.x, q.y]) - L.W[i]) @ L.N[i])
            if lat > ROAD + 2 or lat < -edge_l(L, i) - 2: continue
            k = min(G, key=lambda g: max(g['a'] - sm, sm - g['b'], 0), default=None)
            d = max(k['a'] - sm, sm - k['b'], 0) if k else 99
            if c == 'traffic_signals':
                if d < 22: k['light'] = 1
                else: G.append({'a': sm - .5, 'b': sm + .5, 'm': [], 'name': '', 'cls': 'ped', 'full': 0, 'light': 1, 'z': [sm]}); G.sort(key=lambda g: g['a'])
            elif d < 16: k['z'].append(sm)
            elif not any(abs(sm - z) < 10 for g in G for z in g['z']): G.append({'a': sm - .5, 'b': sm + .5, 'm': [], 'name': '', 'cls': 'ped', 'full': 0, 'light': 0, 'z': [sm]}); G.sort(key=lambda g: g['a'])
    for g in G:  # una senda antes y otra después, donde corresponda
        ped = g['cls'] == 'ped'; before = [z for z in g['z'] if z <= (g['a'] + g['b']) / 2]; after = [z for z in g['z'] if z > (g['a'] + g['b']) / 2]
        zs = []
        if ped: zs = [g['z'][0]] if g['z'] else [g['a'] + .5]
        else:
            if before or g['light']: zs.append(g['a'] - 2.6)
            if after or g['light']: zs.append(g['b'] + 2.6)
        g['z'] = zs; g['line'] = (min(zs) if zs else g['a']) - 2.9
    return G, over, rail
def near_s(L, p, d=16):
    """Todos los pasos del camino a menos de d metros del punto (el recorrido puede pasar dos veces)."""
    r = np.hypot(*(L.W - np.asarray(p)).T); i = np.flatnonzero(r < d)
    if not len(i): return []
    out = []
    for grp in np.split(i, np.flatnonzero(np.diff(i) > 30) + 1): k = grp[np.argmin(r[grp])]; out.append(float(L.q[k] + (np.asarray(p) - L.W[k]) @ L.T[k]))
    return out
