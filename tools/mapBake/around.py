"""Lo que se ve alrededor de un tramo: edificios con altura, árboles, verde, agua, otras calles, comercios y lugares."""
from features import *
from shapely.ops import substring, unary_union
CAT = {'restaurant':'food','casual_eatery':'food','fast_food_restaurant':'food','eatery':'food','coffee_shop':'cafe','bakery':'cafe','cafe':'cafe','ice_cream':'ice','bar':'bar','dance_club':'bar','food_and_beverage_store':'market','grocery_store':'market','supermarket':'market','convenience_store':'market','kiosk':'market','fashion_and_apparel_store':'cloth','pharmacy_and_drug_store':'health','bank_or_credit_union':'bank','atm':'bank','hardware_home_and_garden_store':'home','electronics_store':'tech','books_music_and_video_store':'book','toys_and_games_store':'toy','flowers_and_gifts_store':'toy','sporting_goods_store':'cloth','gym':'gym','hotel':'hotel','lodging':'hotel','gas_station':'gas','auto_dealer':'car','vehicle_parts_store':'car','automotive_service':'car','shopping':'shop','shopping_mall':'shop','department_store':'shop','discount_store':'shop','second_hand_store':'shop','personal_or_beauty_service':'beauty','animal_or_pet_service':'pet','pet_store':'pet','travel_service':'travel','laundry_service':'laundry','performing_arts_venue':'theater','movie_theater':'theater','theatre_venue':'theater','museum':'theater','arts_and_entertainment':'theater','art_gallery':'theater','library':'book'}
PRIO = {'gas':9,'market':8,'food':8,'cafe':8,'health':8,'bank':8,'bar':7,'ice':7,'theater':7,'hotel':6,'book':6,'cloth':5,'home':5,'tech':5,'toy':5,'shop':4,'car':4,'gym':4,'pet':4,'beauty':2,'laundry':3,'travel':3,'church':6,'hospital':6,'school':4}
BADW = re.compile(r'(https?:|www\.|\.com|\.ar\b|@|\d{6,}|sexo|escort|hot\b|casting|abogad|psic[oó]log|dr[a]?\.|lic\.|estudio jur|inmobil|propiedad|cerrado|test\b|estimulaci|consultor|cl[ií]nic|terapi|odont|podolog|kinesi|cardiolog|m[eé]dic|instituto)', re.I)
def clean(n):
    n = ''.join(c for c in unicodedata.normalize('NFC', n or '') if (c.isalnum() or c in " .,&'’+-/°!¡¿?#") and ord(c) < 0x250); n = re.sub(r'\s+', ' ', n).strip(' .,-/')
    if len(n) > 20:
        for sp in (' - ', ' / ', ', ', ' en ', ' Suc', ' suc'):
            if sp in n and len(n.split(sp)[0]) >= 4: n = n.split(sp)[0]; break
    letters = [c for c in n if c.isalpha()]
    if len(letters) > 5 and sum(c.isupper() for c in letters) > .8 * len(letters): n = ' '.join(w.capitalize() if len(w) > 3 else w for w in n.split(' ')).replace(' DE ', ' de ').replace(' LA ', ' la ')
    return n.strip()
LAND = {'medical':'hospital','education':'school','religious':'church','civic':'gov','entertainment':'theater','transportation':'station','military':'gov'}

OPEN_AIR = {'park', 'dog_park', 'garden', 'pitch', 'playground', 'recreation_ground', 'golf_course', 'cemetery', 'wood', 'scrub', 'wetland', 'pedestrian', 'grass', 'railway', 'parking', 'platform', 'plaza', 'fountain', 'track', 'meadow'}
def open_air(W, zone):
    """Plazas, canchas, vías y demás lugares sin construir: el satélite ve altura en un monumento o en una arboleda, pero ahí no hay casas."""
    out = []
    for tr, geo, pr in ((W.tU, W.U, W.Up), (W.tD, W.D, W.Dp), (W.tI, W.I, W.Ip)):
        for j in tr.query(zone, predicate='intersects'):
            g = geo[j]
            if pr[j].get('class') in OPEN_AIR and g.geom_type in ('Polygon', 'MultiPolygon') and g.area > 120: out.append((g if g.is_valid else g.buffer(0)).intersection(zone.buffer(8)))
    return unary_union(out) if out else None

def fill_lots(L, C, N, eL, H, gx, gy, blds, asphalt, zone, free_land, width=8.66):
    """Completa los frentes donde ninguna fuente tiene la huella pero el ráster satelital ve un edificio:
    lotes de 8,66 m (10 varas, el lote porteño) con la profundidad y la altura medidas ahí."""
    from rasterio.features import rasterize
    from affine import Affine
    ny, nx = H.shape; B = np.zeros((ny, nx), np.uint8)
    if blds: B = rasterize([(q['g'], 1) for q in blds], out_shape=(ny, nx), transform=Affine(1, 0, gx, 0, 1, gy), all_touched=False).astype(np.uint8)
    tree = STRtree([q['g'] for q in blds]) if blds else None; out = []; depth = np.arange(0, 34)
    for side in (1, -1):
        base = np.where(side > 0, ROAD + SIDE_R, eL + SIDE_L); grid = C[:, None, :] + N[:, None, :] * side * (base[:, None] + depth[None, :])[..., None]
        ix = np.clip((grid[..., 0] - gx).astype(int), 0, nx - 1); iy = np.clip((grid[..., 1] - gy).astype(int), 0, ny - 1); h = H[iy, ix]; b = B[iy, ix] > 0
        first = np.where(b[:, :14].any(1), b[:, :14].argmax(1), -1)
        n = int(len(C) // width)
        for k in range(n):
            i0 = int(round(k * width)); i1 = min(len(C) - 1, int(round((k + 1) * width)));
            if i1 - i0 < 6: continue
            occ = b[i0:i1 + 1].mean(0); free = ((h[i0:i1 + 1] >= 3) & ~b[i0:i1 + 1]).mean(0) >= .5; run = np.convolve(free, [1, 1, 1], 'valid') >= 3
            if not run.any(): continue
            d0 = int(run.argmax())
            if d0 > 13: continue
            d1 = d0
            while d1 + 1 < len(free) and (free[d1 + 1] or (d1 + 3 < len(free) and free[d1 + 2:d1 + 4].any() and occ[d1 + 1] < .5)): d1 += 1
            f = first[max(0, i0 - 34):i1 + 34]; f = f[f >= 0]
            if len(f) > 6 and abs(np.median(f) - d0) <= 3.2: d0 = float(np.median(f))
            if d1 - d0 < 5: continue
            d1 = min(d1 + 1, d0 + 24)
            a0, a1 = C[i0] + N[i0] * side * (base[i0] + d0), C[i1] + N[i1] * side * (base[i1] + d0); z1, z0 = C[i1] + N[i1] * side * (base[i1] + d1), C[i0] + N[i0] * side * (base[i0] + d1)
            q = Polygon([a0, a1, z1, z0]); q = q if q.is_valid else q.buffer(0)
            if tree is not None:
                hit = tree.query(q, predicate='intersects')
                if len(hit): q = q.difference(unary_union([blds[j]['g'] for j in hit]).buffer(.05))
            if q.intersects(asphalt): q = q.difference(asphalt)
            if free_land is not None and q.area and q.intersection(free_land).area > .3 * q.area: continue
            hh = h[i0:i1 + 1, int(d0):int(d1) + 1]; hh = hh[hh >= 3]
            for p in poly_list(q):
                p = p.simplify(.3)
                if p.geom_type == 'Polygon' and p.area > 24 and p.intersects(zone) and p.minimum_rotated_rectangle.area < p.area * 2.2: out.append({'g': shapely.geometry.polygon.orient(Polygon(p.exterior)), 'h': float(np.percentile(hh, 72)) if len(hh) else 4.0, 'n': None, 'sub': None, 'cls': None, 'src': 2})
    return out
def poly_list(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]
def around(L, W, a, b, G):
    """a, b en metros sobre el camino (con margen incluido). Devuelve todas las capas en metros globales."""
    ia, ib = L.at(a), L.at(b); C = L.W[ia:ib + 1]; line = LineString(C); s0 = float(L.q[ia]); out = {}
    turn = np.abs(L.k[ia:ib + 1]) > 1 / 60
    near = [line.buffer(29, cap_style='flat')] + [Point(*C[i]).buffer(50) for i in np.flatnonzero(turn)[::12]] + [Point(*C[0]).buffer(52), Point(*C[-1]).buffer(52)]
    zone = unary_union(near); shapely.prepare(zone)
    # calzada propia + veredas mínimas: ahí no puede haber edificios
    eL = np.array([edge_l(L, i) for i in range(ia, ib + 1)]); N = L.N[ia:ib + 1]
    lft = C - N * (eL + SIDE_L)[:, None]; rgt = C + N * (ROAD + SIDE_R)
    strip = unary_union([Polygon(np.vstack([lft[i:i + 13], rgt[i:i + 13][::-1]])).buffer(.05) for i in range(0, len(C) - 1, 12) if len(C[i:i + 13]) > 1])
    # otras calles
    def split_deck(q):
        """Un puente solo pasa por arriba donde de verdad cruza el recorrido; lo que va al lado (la autopista junto a la colectora) queda en el piso."""
        hit = q.intersection(line); spans = []
        for h in getattr(hit, 'geoms', [hit]):
            if h.is_empty or h.geom_type != 'Point': continue
            t, s = q.project(h), line.project(h); a, b = q.interpolate(max(0, t - 6)), q.interpolate(min(q.length, t + 6)); c, d = line.interpolate(max(0, s - 6)), line.interpolate(min(line.length, s + 6))
            la, lb = math.hypot(b.x - a.x, b.y - a.y), math.hypot(d.x - c.x, d.y - c.y); sin = abs((b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x)) / max(1e-6, la * lb)
            if sin >= .42: spans.append((max(0, t - 32 / sin - 8), min(q.length, t + 32 / sin + 8)))
        over, floor, at = [], [], 0
        for a, b in sorted(spans):
            if a > at + 1: floor.append(substring(q, at, a))
            if b > max(a, at): over.append(substring(q, max(a, at), b)); at = b
        if q.length > at + 1: floor.append(substring(q, at, q.length))
        return over, floor
    own = {m for m in (L.meta[k].get('name') for k in set(L.segi[ia:ib + 1])) if m}
    roads, walk, rails, decks = [], [], [], []
    for j in W.tS.query(zone, predicate='intersects'):
        p, g = W.Sp[j], W.S[j]; cls = p.get('class') or 'unknown'; sub = p['subtype']
        if sub == 'rail':
            if cls in ('subway', 'unknown', 'tram', 'narrow_gauge') or level_at(p, .5) < 0 or fl(p, 'rail_flags', 'is_abandoned') or fl(p, 'rail_flags', 'is_disused'): continue
            br = level_at(p, .5) > 0; c = g.intersection(zone.buffer(25))
            for q in getattr(c, 'geoms', [c]):
                if q.geom_type != 'LineString' or q.length <= 2: continue
                over, floor = split_deck(q) if br else ([], [q])
                decks += [(2.4, 1, o) for o in over]; rails += [(2.4, 1, o) for o in floor if o.length > 2]
            continue
        if sub != 'road' or cls in ('unknown', 'steps', 'cycleway', 'track', 'bridleway'): continue
        c = g.intersection(zone.buffer(14 if cls not in ('motorway', 'trunk') else 30))
        if c.is_empty: continue
        hw = HALF.get(cls); lv = level_at(p, .5)
        for q in getattr(c, 'geoms', [c]):
            if q.geom_type != 'LineString' or q.length < 2: continue
            if cls in ('footway', 'path'): walk.append(q); continue
            if lv < 0: continue
            if lv > 0 and q.distance(line) < 30:
                over, floor = split_deck(q); decks += [(hw, 0, o) for o in over]
                roads += [(hw, cls, o, False, '') for o in floor if o.length > 2]; continue
            mid = q.interpolate(.5, normalized=True); same = name_of(p.get('names')) in own and mid.distance(line) < 5.5 + 3.5 * (cls in ('primary', 'secondary'))
            roads.append((hw, cls, q, same, name_of(p.get('names')) or ''))
    asphalt = unary_union([q.buffer(hw + .3, cap_style='flat') for hw, cls, q, same, _ in roads if not same and cls != 'service'] + [strip]); shapely.prepare(asphalt)
    # edificios
    x0, y0, x1, y1 = zone.bounds; H, T, gx, gy = W.grid.window(x0 - 2, y0 - 2, x1 + 2, y1 + 2); blds = []
    for j in W.tB.query(zone, predicate='intersects'):
        p, g = W.Bp[j], W.B[j]
        if p.get('is_underground') or (p.get('level') or 0) < 0: continue
        if p.get('class') == 'roof' and g.area < 40: continue
        g = g if g.is_valid else g.buffer(0); was = g.area
        if g.intersects(asphalt): g = g.difference(asphalt)
        for q in poly_list(g):
            q = q.simplify(.45)
            if q.is_empty or q.geom_type != 'Polygon' or q.area < 14 or (q.area < 30 and was > 60) or not q.intersects(zone): continue
            q = Polygon(q.exterior)  # sin patios internos: a esta escala no se notan
            bx = [int(v) for v in (q.bounds[0] - gx, q.bounds[1] - gy, q.bounds[2] - gx + 1, q.bounds[3] - gy + 1)]
            yy, xx = np.mgrid[max(0, bx[1]):min(H.shape[0], bx[3]), max(0, bx[0]):min(H.shape[1], bx[2])]
            h = 0
            if xx.size:
                ins = shapely.contains_xy(q, xx.ravel() + gx + .5, yy.ravel() + gy + .5); v = H[yy.ravel()[ins], xx.ravel()[ins]]
                if len(v): h = float(np.percentile(v, 78))
            src = 0
            if p.get('height'): h, src = float(p['height']), 1
            elif p.get('num_floors'): h, src = p['num_floors'] * 3.1 + .6, 1
            blds.append({'g': shapely.geometry.polygon.orient(q), 'h': max(3.0, h), 'n': name_of(p.get('names')), 'sub': p.get('subtype'), 'cls': p.get('class'), 'src': src})
    free_land = open_air(W, zone)
    blds += fill_lots(L, C, N, eL, H, gx, gy, blds, asphalt, zone, free_land)
    # copas: máximos locales de la grilla de vegetación (los más chicos solo cuentan sobre la vereda)
    trees = []; cand = np.argwhere(T >= 2)
    if len(cand):
        cand = cand[np.argsort(-T[cand[:, 0], cand[:, 1]].astype(int), kind='stable')]; taken = np.zeros_like(T, bool)
        px = cand[:, 1] + gx + .5; py = cand[:, 0] + gy + .5; ok = shapely.contains_xy(zone, px, py); cand = cand[ok]
        for r, c in cand:
            if taken[r, c]: continue
            h = int(T[r, c]); rad = min(4.6, max(1.7, .9 + h * .19)); k = int(math.ceil(rad * 1.35)); taken[max(0, r - k):r + k + 1, max(0, c - k):c + k + 1] = True
            trees.append([c + gx + .5, r + gy + .5, rad, h])
    for j in W.tD.query(zone, predicate='intersects'):   # árboles cargados en OSM
        if W.Dp[j].get('class') == 'tree': trees.append([W.D[j].x, W.D[j].y, 2.3, 8])
        elif W.Dp[j].get('class') == 'tree_row' and W.D[j].geom_type == 'LineString':
            for d in np.arange(3, W.D[j].length, 8.5): q = W.D[j].interpolate(d); trees.append([q.x, q.y, 2.3, 8])
    tb = STRtree([q['g'] for q in blds]) if blds else None; keep = []
    for x, y, rad, h in trees:
        i = int(np.argmin(((C - (x, y)) ** 2).sum(1))); lat = float((np.array([x, y]) - C[i]) @ N[i])
        if h < 4 and not (0 < lat - ROAD < 5.5 or 0 < -lat - eL[i] < 5.5): continue
        if -eL[i] - 1.0 < lat < ROAD + 1.0:    # copa sobre la calzada: el tronco va a la vereda más cercana
            side = 1 if lat > (ROAD - eL[i]) / 2 else -1; d = (ROAD + 1.5) if side > 0 else -(eL[i] + 1.3); x, y = C[i] + N[i] * d; rad = min(rad, 2.6)
        elif abs(lat - ROAD) < 4: rad = min(rad, 2.7)
        else:      # copa sobre otra calzada: el árbol se corre al borde más cercano de esa calle
            pt = Point(x, y)
            for hw, cls, q, same, _ in roads:
                if same or q.distance(pt) >= hw + .6: continue
                f = q.interpolate(q.project(pt)); vx, vy = x - f.x, y - f.y; n_ = math.hypot(vx, vy)
                if n_ < .05: vx, vy, n_ = N[i][0], N[i][1], 1
                x, y = f.x + vx / n_ * (hw + 1.5), f.y + vy / n_ * (hw + 1.5); rad = min(rad, 3.0); pt = Point(x, y); break
            if asphalt.contains(pt): continue
        if any((x - u) ** 2 + (y - v) ** 2 < ((rad + r2) * .62) ** 2 for u, v, r2, _ in keep[-60:]): continue
        if tb is not None and len(tb.query(Point(x, y), predicate='within')): 
            if h < 12: continue
        keep.append((float(x), float(y), rad, h))
    # comercios sobre la línea de frente
    shops = []; front = STRtree([q['g'] for q in blds]) if blds else None
    for j in W.tP.query(line, predicate='dwithin', distance=24):
        p = W.Pp[j]; cat = CAT.get(p.get('basic_category') or '')
        tx = (p.get('taxonomy') or {}).get('primary') or ''
        if 'pizza' in tx: cat = 'pizza'
        elif 'ice_cream' in tx: cat = 'ice'
        elif 'bakery' in tx or 'patisserie' in tx: cat = 'cafe'
        elif 'butcher' in tx: cat = 'butcher'
        elif 'kiosk' in tx or 'convenience' in tx: cat = 'kiosk'
        if not cat or (p.get('confidence') or 0) < .45 or (p.get('operating_status') or 'open') != 'open': continue
        raw = name_of(p.get('names')) or ''; brand = name_of((p.get('brand') or {}).get('names')); n = clean(brand or raw)
        if not (3 <= len(n) <= 24) or BADW.search(raw): continue
        q = W.P[j]; i = int(np.argmin(((C - (q.x, q.y)) ** 2).sum(1))); lat = float((np.array([q.x, q.y]) - C[i]) @ N[i])
        side = 1 if lat > (ROAD - eL[i]) / 2 else -1; shops.append([s0 + i, side, cat, n, (3 if brand else 0) + PRIO.get(cat, 5) + (p.get('confidence') or 0) * 3])
    shops.sort(key=lambda t: -t[4]); pick = []; used = {}
    for sm, side, cat, n, pr in shops:
        if any(sd == side and abs(sm - s2) < 7.5 for s2, sd, *_ in pick) or any(n.lower() == n2.lower() and abs(sm - s2) < 120 for s2, _, _, n2, _ in pick): continue
        i = L.at(sm); o = L.W[i]; d0 = (ROAD if side > 0 else eL[min(len(eL) - 1, max(0, i - ia))]) + .5
        ray = LineString([o + L.N[i] * side * d0, o + L.N[i] * side * (d0 + 16)]); f = None
        if front is not None:
            hit = [ray.intersection(blds[k]['g']) for k in front.query(ray, predicate='intersects')]
            if hit: f = min(Point(*o).distance(h) for h in hit)
        if f is None: continue
        pick.append((sm, side, cat, n, f))
    pick.sort()
    # verde, agua y canchas
    green = []
    KIND = {('park','park'):1,('managed','grass'):1,('horticulture','garden'):1,('recreation','recreation_ground'):1,('recreation','pitch'):2,('recreation','playground'):3,('golf','golf_course'):1,('cemetery','cemetery'):4,('education','school'):5,('education','university'):5,('education','college'):5,('medical','hospital'):6,('park','dog_park'):1,('grass','grass'):1,('grass','grassland'):1,('forest','wood'):7,('forest','forest'):7,('shrub','scrub'):7,('pedestrian','pedestrian'):8,('entertainment','zoo'):1,('agriculture','farmland'):9,('agriculture','meadow'):1,('transportation','railway'):10,('developed','industrial'):11,('military','military'):1}
    seen = set()
    for tr, geo, pr in ((W.tU, W.U, W.Up), (W.tD, W.D, W.Dp)):
        for j in tr.query(zone, predicate='intersects'):
            k = KIND.get((pr[j].get('subtype'), pr[j].get('class')))
            if not k or pr[j]['id'] in seen: continue
            seen.add(pr[j]['id']); g = geo[j]; g = g if g.is_valid else g.buffer(0)
            for q in poly_list(g.intersection(zone.buffer(6))):
                if q.area > 20: green.append((k, q.simplify(.5), name_of(pr[j].get('names')), g.area))
    water = []
    for j in W.tA.query(zone, predicate='intersects'):
        g = W.A[j]; c = W.Ap[j].get('class')
        if g.geom_type in ('Polygon', 'MultiPolygon'): water += [q.simplify(.5) for q in poly_list(g.intersection(zone.buffer(6))) if q.area > 8]
        elif c in ('stream', 'river', 'canal'): 
            c2 = g.intersection(zone.buffer(6)); water += [q for q in poly_list(c2.buffer(3 if c != 'river' else 8)) ]
    # lugares con nombre propio
    marks = []
    def mark(name, kind, geom, area):
        n = clean(name); 
        if not n or len(n) < 4: return
        c = geom.representative_point(); i = int(np.argmin(((C - (c.x, c.y)) ** 2).sum(1))); lat = float((np.array([c.x, c.y]) - C[i]) @ N[i]); d = geom.distance(line)
        if d < 32: marks.append({'s': s0 + i, 'side': 1 if lat > 0 else -1, 'n': n, 'k': kind, 'x': c.x, 'y': c.y, 'd': d, 'area': area})
    for q in blds:
        if q['n'] and (q['sub'] in LAND or q['cls'] in ('stadium', 'supermarket', 'mall', 'retail', 'train_station', 'theatre', 'museum', 'government', 'hotel', 'church', 'cathedral', 'university', 'hospital', 'public')): mark(q['n'], LAND.get(q['sub'], {'supermarket':'mall','mall':'mall','retail':'mall','hotel':'hotel'}.get(q['cls'], 'gov')), q['g'], q['g'].area)
    for k, q, n, ar in green:
        if n and k in (1, 4, 5, 6) and ar > 900: mark(n, {1: 'park', 4: 'park', 5: 'school', 6: 'hospital'}[k], q, ar)
    for j in W.tI.query(line, predicate='dwithin', distance=40):
        c, n = W.Ip[j].get('class'), name_of(W.Ip[j].get('names'))
        if c == 'subway_station' and n: mark(n, 'subway', W.I[j].centroid, 400)
    out.update(line=line, C=C, N=N, eL=eL, s0=s0, zone=zone, roads=roads, walk=walk, rails=rails, decks=decks, blds=blds, trees=keep, shops=pick, green=green, water=water, marks=marks)
    return out
