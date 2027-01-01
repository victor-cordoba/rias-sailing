"""Casas de la cartografía del ICGC donde OpenStreetMap apenas las dibuja.

python icgc_casas.py mapa carpeta x0 z0 x1 z1

Servicio de mapa base del ICGC (Institut Cartogràfic i Geològic de Catalunya, CC
BY 4.0), teselas vectoriales de nivel 15: la planta de cada edificio, a 20 cm.
Añade a osm.json las que no pisan ninguna de OpenStreetMap, con el número del ICGC
en `id` (`i123`). El mapa base dibuja también manzanas y solares enteros: solo entra
lo que el LiDAR del IGN vio edificado (T-casas.npy, de alturas.py, que va antes).
Repetirlo no duplica. Va entre `osm` y `hace`."""
import gzip, json, math, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import mapbox_vector_tile, numpy as np
from PIL import Image, ImageDraw
from shapely import STRtree
from shapely.geometry import Polygon, shape
from shapely.ops import unary_union
from comun import MAPAS, TESELA
from descarga import pide

Z = 15
URL = 'https://geoserveis.icgc.cat/servei/catalunya/mapa-base2/vt/%d/%d/%d.pbf'
m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2]); caja = tuple(map(float, sys.argv[3:7]))

def tesela(lon, lat):
    n = 2 ** Z
    return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)

def lee(q):
    i, j = q; f = d / f'icgc-vt-{i}-{j}.pbf'
    if not f.exists(): f.write_bytes(pide(URL % (Z, i, j)))
    b = f.read_bytes(); b = gzip.decompress(b) if b[:2] == b'\x1f\x8b' else b
    capa = mapbox_vector_tile.decode(b, default_options={'y_coord_down': True}).get('building')
    if not capa: return []
    e, n = capa['extent'], 2 ** Z
    def punto(u, v):
        lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (j + v / e) / n))))
        return m.metros((i + u / e) / n * 360 - 180, lat)
    sal = []
    for c in capa['features']:
        g = shape(c['geometry'])
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type == 'Polygon': sal.append((c['properties'].get('icgc_id'), Polygon([punto(*q) for q in p.exterior.coords]).buffer(0)))
    return sal

alto = {}
def edificado(p):
    """Parte de la planta con más de 2,2 m de edificio en el vuelo."""
    x0, z0, x1, z1 = p.bounds; a, b = int(x0 // 2), int(z0 // 2); w, h = int(x1 // 2) - a + 1, int(z1 // 2) - b + 1
    im = Image.new('1', (w, h)); ImageDraw.Draw(im).polygon([(x / 2 - a, z / 2 - b) for x, z in p.exterior.coords], fill=1); q = np.zeros((h, w), 'f4')
    for t in {(int((x - m.x0) // TESELA), int((z - m.z0) // TESELA)) for x in (x0, x1) for z in (z0, z1)}:
        f = d / f'{t[0]}-{t[1]}-casas.npy'
        if t not in alto: alto[t] = np.load(f) if f.exists() else None
        if alto[t] is None: continue
        u, v = a - (m.x0 + t[0] * TESELA) // 2, b - (m.z0 + t[1] * TESELA) // 2
        k = slice(max(0, v), min(2048, v + h)), slice(max(0, u), min(2048, u + w)); c = alto[t][k]
        q[k[0].start - v:k[0].stop - v, k[1].start - u:k[1].stop - u] = c
    return float((q[np.asarray(im)] > 2.2).mean()) if np.asarray(im).any() else 0

o, s, e, n = m.caja(caja[0], caja[1], caja[2] - caja[0], caja[3] - caja[1])
(i0, j0), (i1, j1) = tesela(o, n), tesela(e, s)
with ThreadPoolExecutor(4) as p: trozos = [c for l in p.map(lee, [(i, j) for i in range(i0, i1 + 1) for j in range(j0, j1 + 1)]) for c in l]
casas = {}
for k, g in trozos: casas.setdefault(k, []).append(g)
osm = [q for q in json.loads((d / 'osm.json').read_text()) if not q['id'].startswith('i')]
hay = STRtree([Polygon(q['p']).buffer(0) for q in osm if 'building' in q['t'] and len(q['p']) > 3]); nuevas = 0
for k, l in casas.items():
    if k is None: continue
    # Cada tesela corta la casa en su borde: se vuelve a unir.
    g = unary_union([q.buffer(.15, join_style='mitre') for q in l]).buffer(-.15, join_style='mitre')
    for t, p in enumerate(getattr(g, 'geoms', [g])):
        if p.geom_type != 'Polygon' or p.area < 18: continue
        c = p.representative_point()
        if not (caja[0] < c.x < caja[2] and caja[1] < c.y < caja[3]): continue
        if sum(p.intersection(hay.geometries[w]).area for w in hay.query(p, 'intersects')) > .15 * p.area or edificado(p) < .55: continue
        osm.append({'id': f'i{k}' + (f'.{t}' if t else ''), 't': {'building': 'yes'}, 'p': [[round(v, 1) for v in q] for q in p.exterior.coords]}); nuevas += 1
(d / 'osm.json').write_text(json.dumps(osm, ensure_ascii=False)); print(len(casas), 'edificios del ICGC;', nuevas, 'añadidos')
