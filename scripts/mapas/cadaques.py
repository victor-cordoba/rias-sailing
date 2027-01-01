"""Casas de Cadaqués y Portlligat, una a una, con su planta y su altura.

python cadaques.py carpeta

Lee de la carpeta osm.json (Overpass, con geometría: building, natural=coastline),
altura.tif (cobertura mdsn_e025 del WCS de MDS del IGN, en EPSG:4258), foto.jpg
con su caja en foto.json ([x, z, ancho, fondo] en metros del juego, 2 píxeles
por metro) y suelo.f32 (suelo.mjs: altura del terreno del juego cada 2 m).
Escribe public/geodata/creus/cadaques.json.

Plantas y orilla: © colaboradores de OpenStreetMap, ODbL 1.0. Alturas de
edificio: MDSnE2.5 y foto PNOA, CC BY 4.0 scne.es. Los lados de cada planta se
marcan: 0 medianera, 1 calle, 2 frente abierto al mar."""
import json, math, pathlib, sys
import numpy as np, rasterio
from PIL import Image, ImageDraw
from rasterio.warp import transform
from shapely.geometry import LineString, MultiPoint, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.ops import split
from shapely.strtree import STRtree
from comun import MAPAS

m, d = MAPAS['creus'], pathlib.Path(sys.argv[1])
CAJA = (-1150, -1700, 1100, 700)
# Iglesia y casa de Dalí se modelan aparte en src/cadaques*.ts.
APARTE = [(-771, -351, 17), (-783, -338, 9), (80, -908, 17), (79, -886, 6), (83.5, -889, 3), (44, -897, 5)]
# Muros de ribera: extremos sobre la línea de costa, altura y ancho del paseo.
RIBAS = [(-702, -273, -642.5, -337.5, 2.3, 6), (-734.5, -225, -689.6, -106, 1.9, 6), (-438, -437, -358, -415, 1.9, 6),
         (-335, -392, -277, -309, 1.9, 6), (-269, -281, -273, -227, 1.9, 5), (100, -917, 138, -876, .95, 5)]

suelo = np.fromfile(d / 'suelo.f32', 'f4').reshape(1300, 1200)
def tierra(x, z):
    return float(suelo[min(1299, max(0, int((z + 1750) / 2))), min(1199, max(0, int((x + 1200) / 2)))])

tif = rasterio.open(d / 'altura.tif'); alto = tif.read(1).astype('f4')
foto = np.asarray(Image.open(d / 'foto.jpg').convert('RGB')).astype('f4'); fx, fz, _, _ = json.load(open(d / 'foto.json'))
def puntos(p):
    a, b, c, e = p.bounds
    w, h = int(c - a) + 2, int(e - b) + 2
    im = Image.new('1', (w * 2, h * 2)); ImageDraw.Draw(im).polygon([((x - a) * 2, (z - b) * 2) for x, z in p.exterior.coords], fill=1)
    j, i = np.nonzero(np.asarray(im)); return i / 2 + a, j / 2 + b
def altura(x, z):
    lo, la = m.grados(x, z); e, n = transform('EPSG:4258', tif.crs, lo, la)
    f, c = rasterio.transform.rowcol(tif.transform, e, n)
    return alto[np.clip(np.array(f, int), 0, alto.shape[0] - 1), np.clip(np.array(c, int), 0, alto.shape[1] - 1)]

def limpia(p):
    p = p.simplify(.25)
    return orient(p, -1.0) if p.geom_type == 'Polygon' else None
def parte(p, n=0):
    """Una planta en ele o en u se corta por sus rincones."""
    if n > 5 or p.area < 90 or p.area / p.convex_hull.area > .87: return [p]
    q = list(orient(p, 1.0).exterior.coords)[:-1]; k = len(q); mejor = None
    for i in range(k):
        a, b, c = q[i - 1], q[i], q[(i + 1) % k]
        if (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= -1e-6: continue
        for o in (a, c):
            l = math.hypot(b[0] - o[0], b[1] - o[1])
            if l < .5: continue
            u = ((b[0] - o[0]) / l, (b[1] - o[1]) / l)
            corte = LineString([(b[0] - u[0] * .01, b[1] - u[1] * .01), (b[0] + u[0] * 200, b[1] + u[1] * 200)]).intersection(p)
            if corte.is_empty: continue
            if corte.geom_type != 'LineString': corte = min(corte.geoms, key=lambda g: g.distance(Point(b)))
            if corte.geom_type != 'LineString': continue
            s, t = corte.coords[0], corte.coords[-1]
            corte = LineString([(s[0] - u[0] * .1, s[1] - u[1] * .1), (t[0] + u[0] * .1, t[1] + u[1] * .1)])
            t = [g for g in split(p, corte).geoms if g.geom_type == 'Polygon']
            if len(t) < 2 or min(g.area for g in t) < 14: continue
            v = sum(g.area ** 2 / g.convex_hull.area for g in t) / p.area - corte.length * .002
            if not mejor or v > mejor[0]: mejor = v, t
    return [r for g in mejor[1] for r in parte(g, n + 1)] if mejor else [p]

osm = json.load(open(d / 'osm.json'))['elements']
linea = lambda q: [m.metros(a['lon'], a['lat']) for a in q['geometry']]
plantas = []
for q in osm:
    t = q.get('tags', {})
    if 'building' not in t or 'geometry' not in q or len(q['geometry']) < 4 or t['building'] in ('roof', 'ruins', 'construction'): continue
    p = Polygon(linea(q))
    if not p.is_valid: p = p.buffer(0)
    if p.geom_type != 'Polygon' or p.area < 12: continue
    c = p.centroid
    if not (CAJA[0] < c.x < CAJA[2] and CAJA[1] < c.y < CAJA[3]) or any(math.hypot(c.x - x, c.y - z) < r * .6 for x, z, r in APARTE): continue
    plantas += [r for r in map(limpia, parte(p)) if r is not None and r.area > 9]

arbol = STRtree(plantas); casas = []
for p in plantas:
    x, z = puntos(p); h = altura(x, z); h = h[h > 1.5]
    grande = float(np.percentile(h, 60)) if len(h) > 4 else 3.4 if p.area < 45 else 6.2
    grande = min(19, max(2.9, grande)); c = p.representative_point(); g = tierra(c.x, c.y)
    f = foto[np.clip(((z - fz) * 2).astype(int), 0, foto.shape[0] - 1), np.clip(((x - fx) * 2).astype(int), 0, foto.shape[1] - 1)]
    luz = f @ np.array([.3, .6, .1]); f = f[(luz > np.percentile(luz, 35)) & (luz <= np.percentile(luz, 90))]
    color = np.median(f, 0); teja = color[0] - color[2] > 34
    r = np.array(p.minimum_rotated_rectangle.exterior.coords); u, v = r[1] - r[0], r[2] - r[1]
    casas.append(dict(p=p, techo=g + grande, suelo=g, teja=teja, color=color, lados=(u, v) if np.hypot(*u) > np.hypot(*v) else (v, u)))

def hay(x, z): return [int(i) for i in arbol.query(Point(x, z), 'intersects')]
salida = []
for n, c in enumerate(casas):
    q = list(c['p'].exterior.coords)[:-1]; lados, normales = [], np.zeros(2)
    for i, (a, b) in enumerate(zip(q, q[1:] + q[:1])):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = (b[1] - a[1]) / l, -(b[0] - a[0]) / l
        # El giro del anillo es horario en (x, z): esta normal mira afuera.
        if c['p'].contains(Point((a[0] + b[0]) / 2 + nx * .05, (a[1] + b[1]) / 2 + nz * .05)): nx, nz = -nx, -nz
        toca = [w for s in (.2, .5, .8) for w in hay(a[0] + (b[0] - a[0]) * s + nx * .45, a[1] + (b[1] - a[1]) * s + nz * .45) if w != n]
        if len(toca) >= 2: lados.append('0'); normales += np.abs([nx, nz]) * 0 + np.array([nx * nx - nz * nz, 2 * nx * nz]) * l; continue
        mar = '1'
        for s in range(4, 130, 3):
            x, z = (a[0] + b[0]) / 2 + nx * s, (a[1] + b[1]) / 2 + nz * s
            if tierra(x, z) <= 0: mar = '2'; break
            w = hay(x, z)
            if w and casas[w[0]]['techo'] > c['techo'] - 2.5: break
        lados.append(mar)
    u, v = c['lados']
    # En hilera, la cumbrera cruza las medianeras; suelta, sigue el lado largo.
    if np.hypot(*normales) > 9: eje = math.atan2(normales[1], normales[0]) / 2
    else: eje = math.atan2(u[1], u[0])
    dado = abs(math.sin(q[0][0] * 12.9898 + q[0][1] * 78.233) * 43758.5453) % 1
    ancho = min(np.hypot(*u), np.hypot(*v))
    tipo = 0 if not c['teja'] else 2 if (ancho < 6 and dado < .6) or dado < .18 else 1
    R, G, B = np.clip(c['color'], 0, 255).astype(int)
    salida.append([round(c['techo'] * 10), tipo, round(math.degrees(eje)) % 180, int(R) >> 3 << 11 | int(G) >> 2 << 5 | int(B) >> 3, ''.join(lados),
                   [round(t * 10) for s in q for t in s]])
costa = [linea(q) for q in osm if q.get('tags', {}).get('natural') == 'coastline' and 'geometry' in q]
ribas = []
for ax, az, bx, bz, y, w in RIBAS:
    l = min((c for c in costa), key=lambda c: min(math.hypot(x - ax, z - az) for x, z in c) + min(math.hypot(x - bx, z - bz) for x, z in c))
    i, j = (min(range(len(l)), key=lambda k: math.hypot(l[k][0] - s, l[k][1] - t)) for s, t in ((ax, az), (bx, bz)))
    t = l[i:j + 1] if i < j else l[j:i + 1][::-1]
    print('riba', len(t), round(LineString(t).length), t[0], t[-1]); ribas.append([y, w, [round(v * 10) for s in t for v in s]])
f = m.salida / 'cadaques.json'
f.write_text(json.dumps({'casas': salida, 'ribas': ribas}, separators=(',', ':')))
print(len(salida), 'casas', f.stat().st_size // 1024, 'KB; planas', sum(s[1] == 0 for s in salida), 'al mar', sum('2' in s[4] for s in salida))
