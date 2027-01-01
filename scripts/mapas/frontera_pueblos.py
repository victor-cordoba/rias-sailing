"""Casas de Portbou, Cerbère, Colera y Grifeu, una a una, y las vías del tren.

python frontera_pueblos.py carpeta suelo|casas|vias|copas, en ese orden y con frontera_suelo.mjs detrás de suelo

Lee de la carpeta osm-frontera.json (Overpass, `out body geom`: nwr building y
way railway en 42.372,3.138,42.452,3.18) y suelo-frontera.json y .f32, que
escribe frontera_suelo.mjs. Lo demás lo descarga. Escribe
public/geodata/creus/frontera.json y vias.json.

Plantas y vías: © colaboradores de OpenStreetMap, ODbL 1.0. Alturas: MDSnE2.5
del IGN y LiDAR del ICGC (CC BY 4.0) y LiDAR HD del IGN francés (Licence Ouverte
2.0). Los colores de las fachadas que se ven desde el agua salen de mirar
fotografías de Wikimedia Commons; los demás son los de cada pueblo, repartidos.
Los lados de cada planta: 0 medianera, 1 calle, 2 frente abierto al mar."""
import io, json, math, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from shapely.geometry import LineString, Point, Polygon
from shapely.geometry.polygon import orient
from shapely.strtree import STRtree
import descarga
from comun import MAPAS
from creus_frontera import TESELAS, cotas, francia
from plantas import limpia, lotes, parte

m, d = MAPAS['creus'], pathlib.Path(sys.argv[1])
LISTAS = (*TESELAS, '1-0')
# Alero más alto de un pueblo cuyos pinos tapan los tejados, en metros.
TOPES = {}
# Lo más alto que se lee en el LiDAR y que se levanta: en las ciudades hay torres.
TECHO = (45, 30)
# Pueblos donde OpenStreetMap dibuja manzanas enteras: se cortan en casas.
MANZANAS = ()
# x0, z0, x1, z1 de cada pueblo. Las mismas cajas están en src/creus-pueblos-site.ts.
CAJAS = json.loads((pathlib.Path(__file__).parent / 'frontera-cajas.json').read_text())
# Iglesia y hotel de Cerbère, estación, iglesia y cementerio de Portbou: src/creus-frontera.ts.
APARTE = [(-9812.6, -17285, 15), (-9661, -17689, 32), (-10452, -15690, 26), (-9992, -15728, 32), (-10025, -15729, 6)]
PINTURA = {
    'portbou': [0xe9ddc2, 0xdfcfa9, 0xf0ead9, 0xd8c6a4, 0xefe6d2, 0xe4d2b4, 0xf3f0e7, 0xd9b48c, 0xe8d5c2, 0xcfc4ae],
    'cerbere': [0xe8dabd, 0xe2c79c, 0xead9cc, 0xd9b595, 0xf0ebdf, 0xdfc3ae, 0xe9cfa0, 0xd8a98f, 0xefe5d0, 0xcfc3b2],
    'colera': [0xf0eadc, 0xe9dcc0, 0xf4f1e9, 0xe3cfa8, 0xeee4d2, 0xe0b98c],
    'grifeu': [0xf4f1e9, 0xf0e9db, 0xf7f5ef, 0xe9dcc4, 0xf2ecdf, 0xe2cba6]}
# Último tramo del número de OpenStreetMap, pared y, si se ve, alero en metros.
VISTAS = {
    'portbou': {35174: 0xd8c49a, 35210: 0xe0d3b0, 35209: 0xd6cfb9, 35182: 0xebe7db, 35216: 0xc7a777, 35202: 0xe6d6ae, 35212: 0xe6d6ae,
                35198: 0xece6d6, 40044: 0xe9e2cf, 44555: 0xcdc09a, 44559: 0xe2d8c0, 44554: 0xe9ddc6, 64474: 0xe8dccb, 64511: 0xcfb994,
                64525: 0xe6cfae, 64536: 0xdcc3a0, 61502: 0xf3f0e8, 61503: 0xf4f1ea, 25282: 0xe8e6df, 64470: 0xf1eee6, 64471: 0xd99a68, 92013: 0xf3f1eb,
                64481: 0xeeeae0, 64543: 0xe2c19a, 64510: 0xe0cda5, 64535: 0xeee6d6, 64472: 0xe3d3b4, 64540: 0xf1efe8, 64529: 0xf1efe8},
    'cerbere': {30234: 0xeadfc0, 28591: 0xeef0ee, 29741: 0xeae4d4, 31061: 0xefe5cf, 29076: 0xd6cad9, 28385: 0xdcd0d8, 30846: 0xe6d8c4, 29378: 0xeef0e6,
                28991: 0xc98f7c, 28974: 0xd5dfb6, 28301: 0xd99a86, 28119: 0xd99a86, 30523: 0xe3d2ac, 29274: 0xe8dcc0, 30987: 0xdcc9a2, 30238: 0xe9eef0,
                28320: 0xe8b973, 29996: 0xe9c080, 28787: 0xe5bd7c, 30259: 0xdba277, 29304: 0xe7ecef, 29097: 0xf0efe9, 31082: 0xefeee8, 29321: 0xf0eee6, 28421: 0xf1efe8,
                28436: 0xdca88a, 28625: 0xb3563d, 30899: 0xb85c42, 30154: 0xb85c42, 28817: 0xd8a487, 28240: 0xd9a98c, 29241: 0xd8a487, 28451: 0xe4cda8,
                29428: 0xe9dcc0, 29890: 0xe6d0a4, 29285: 0xead9b8, 28210: 0xd9d4c8, 31039: 0xe7d9c0, 30507: 0xe2c3a4, 28479: 0xe4cba6},
    'grifeu': {}, 'colera': {}}

geo = json.loads((d / 'suelo-frontera.json').read_text()); datos = np.fromfile(d / 'suelo-frontera.f32', 'f4')
suelos, o = {}, 0
for k, (x, z, w, h) in geo.items(): suelos[k] = (x, z, datos[o:o + w * h].reshape(h, w)); o += w * h
def tierra(k, x, z):
    a, b, g = suelos[k]; return float(g[min(g.shape[0] - 1, max(0, int((z - b) / 2))), min(g.shape[1] - 1, max(0, int((x - a) / 2)))])

def baja(k):
    """Alturas de edificio cada metro y foto a dos píxeles por metro."""
    f = d / f'pueblo-{k}.npz'
    if f.exists(): return tuple(np.load(f)[q] for q in ('h', 'c'))
    x0, z0, x1, z1 = CAJAS[k]; a, b = x1 - x0, z1 - z0
    if k == 'cerbere':
        h = np.nan_to_num(cotas('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G', x0, z0, a, a))[:b] if a >= b else np.nan_to_num(cotas('IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G', x0, z0, b, b))[:, :a]
        c = Image.open(io.BytesIO(francia('HR.ORTHOIMAGERY.ORTHOPHOTOS', m.caja(x0, z0, a, b), 2 * a, 2 * b, 'jpeg'))).convert('RGB')
    else:
        import creus_norte
        creus_norte.m = m  # Sin esto las alturas salen del mapa de Creus.
        utm = creus_norte.utm
        from icgc import L, mosaico
        E, N = utm(*np.meshgrid(np.arange(x0, x1) + .5, np.arange(z0, z1) + .5)); q = lambda v: int(np.floor(v / L)) * L
        e0, n0, e1, n1 = q(E.min()), q(N.min()), q(E.max()) + L, q(N.max()) + L
        j, i = np.clip((n1 - N).astype(int), 0, n1 - n0 - 1), np.clip((E - e0).astype(int), 0, e1 - e0 - 1)
        s, t = (mosaico(v, e0, n0, e1, n1, d / f'icgc-pueblo-{k}-{v}.npy')[j, i] for v in ('suelo', 'todo'))
        h = np.nan_to_num(t - s); c = descarga.foto(m, x0, z0, a, b, 2 * a, 2 * b)
    h = np.where((h < 0) | (h > TECHO[0]), 0, h).astype('f4'); c = np.asarray(c); np.savez_compressed(f, h=h, c=c); return h, c

def dentro(p, x0, z0, s, forma):
    im = Image.new('1', (forma[1], forma[0])); ImageDraw.Draw(im).polygon([((x - x0) * s, (z - z0) * s) for x, z in p.exterior.coords], fill=1)
    return np.asarray(im)

def dado(x, z, k=0): return abs(math.sin(x * 12.9898 + z * 78.233 + k * 3.717) * 43758.5453) % 1

def pueblo(k, osm):
    x0, z0, x1, z1 = CAJAS[k]; alto, foto = baja(k); plantas = []
    for q in osm:
        t = q.get('tags', {})
        if 'building' not in t or t['building'] in ('roof', 'ruins', 'construction'): continue
        for g in [q.get('geometry')] if q['type'] == 'way' else [w.get('geometry') for w in q.get('members', []) if w.get('role') != 'inner']:
            if not g or len(g) < 4: continue
            p = Polygon([m.metros(v['lon'], v['lat']) for v in g if v]); p = p if p.is_valid else p.buffer(0)
            if p.geom_type != 'Polygon' or p.area < 12: continue
            c = p.centroid
            if not (x0 < c.x < x1 and z0 < c.y < z1) or any(math.hypot(c.x - x, c.y - z) < r for x, z, r in APARTE): continue
            plantas += [(r, q['id'] % 100000) for s in parte(p) for r in map(limpia, lotes(s, dado) if k in MANZANAS and t['building'] not in ('apartments', 'hotel', 'church', 'public', 'school') else [s]) if r is not None and r.area > 9]
    arbol, casas = STRtree([p for p, _ in plantas]), []
    for p, n in plantas:
        h = alto[dentro(p, x0, z0, 1, alto.shape)]; h = h[h > 1.5]
        sube = float(np.percentile(h, 60)) if len(h) > 8 else 3.2 if p.area < 45 else 6
        # Una caseta al pie de un cortado toma la altura de la peña.
        sube = min(sube, TOPES.get(k, 99), 4.5 if p.area < 45 else 99)
        c = p.representative_point(); f = foto[dentro(p, x0, z0, 2, foto.shape[:2])].astype('f4')
        if not len(f): f = np.array([[170, 130, 100]], 'f4')
        luz = f @ np.array([.3, .6, .1]); g = f[(luz >= np.percentile(luz, 35)) & (luz <= np.percentile(luz, 90))]; f = g if len(g) else f
        color = np.median(f, 0); r = np.array(p.minimum_rotated_rectangle.exterior.coords); u, v = r[1] - r[0], r[2] - r[1]
        visto = VISTAS[k].get(n); paleta = PINTURA[k]; pared = visto or paleta[int(dado(c.x, c.y) * len(paleta))]
        casas.append(dict(p=p, techo=tierra(k, c.x, c.y) + min(TECHO[1], max(2.8, sube)), teja=color[0] - color[2] > 30, color=color, pared=pared, lados=(u, v) if np.hypot(*u) > np.hypot(*v) else (v, u)))
    # Las que OpenStreetMap no dibuja siguen con la planta de las casas generales (faltan.py).
    for t in LISTAS:
        b = (m.salida / f'casas-{t}.bin').read_bytes(); tx, tz = m.esquina(t)
        for o in range(8, len(b), 10):
            X, Z, w, e, g, h, c = struct.unpack_from('<HHBBBBH', b, o); x, z, g = tx + X / 10, tz + Z / 10, g * math.pi / 256
            if not (x0 < x < x1 and z0 < z < z1) or any(math.hypot(x - a, z - y) < r for a, y, r in APARTE): continue
            u, v = np.array([math.cos(g), math.sin(g)]) * w / 2, np.array([-math.sin(g), math.cos(g)]) * e / 2
            p = orient(Polygon([(x + i * u[0] / 2 + j * v[0] / 2, z + i * u[1] / 2 + j * v[1] / 2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]), -1.0)
            if len(arbol.query(p, 'intersects')): continue
            color = np.array([(c >> 11) * 8.2, (c >> 5 & 63) * 4.05, (c & 31) * 8.2]); pared = PINTURA[k][int(dado(x, z) * len(PINTURA[k]))]
            casas.append(dict(p=p, techo=tierra(k, x, z) + h / 4, teja=color[0] - color[2] > 16, color=color, pared=pared, lados=(u, v) if w > e else (v, u)))
    print('de la lista general', len(casas) - len(plantas)); arbol = STRtree([c['p'] for c in casas])
    hay = lambda x, z: [int(i) for i in arbol.query(Point(x, z), 'intersects')]
    sal = []
    for n, c in enumerate(casas):
        q = list(c['p'].exterior.coords)[:-1]; lados, normales = [], np.zeros(2)
        for a, b in zip(q, q[1:] + q[:1]):
            l = math.hypot(b[0] - a[0], b[1] - a[1]); nx, nz = (b[1] - a[1]) / l, -(b[0] - a[0]) / l
            if c['p'].contains(Point((a[0] + b[0]) / 2 + nx * .05, (a[1] + b[1]) / 2 + nz * .05)): nx, nz = -nx, -nz
            toca = [w for s in (.2, .5, .8) for w in hay(a[0] + (b[0] - a[0]) * s + nx * .45, a[1] + (b[1] - a[1]) * s + nz * .45) if w != n]
            # Una medianera que asoma por encima de la casa de al lado se pinta, sin ventanas.
            if len(toca) >= 2: lados.append('0'); normales += np.array([nx * nx - nz * nz, 2 * nx * nz]) * l; continue
            mar = '1'
            for s in range(4, 150, 3):
                x, z = (a[0] + b[0]) / 2 + nx * s, (a[1] + b[1]) / 2 + nz * s
                if tierra(k, x, z) <= 0: mar = '2'; break
                w = hay(x, z)
                if w and casas[w[0]]['techo'] > c['techo'] - 2.5: break
            lados.append(mar)
        u, v = c['lados']
        eje = math.atan2(normales[1], normales[0]) / 2 if np.hypot(*normales) > 9 else math.atan2(u[1], u[0])
        tipo = 0 if not c['teja'] else 2 if min(np.hypot(*u), np.hypot(*v)) < 6 and dado(*q[0]) < .5 else 1
        R, G, B = np.clip(c['color'], 0, 255).astype(int)
        sal.append([round(c['techo'] * 10), tipo, round(math.degrees(eje)) % 180, int(R) >> 3 << 11 | int(G) >> 2 << 5 | int(B) >> 3, ''.join(lados), [round(t * 10) for s in q for t in s], c['pared']])
    print(k, len(sal), 'casas; planas', sum(s[1] == 0 for s in sal), 'al mar', sum('2' in s[4] for s in sal), 'esquinas', sum(len(s[4]) for s in sal)); return sal

def vias(osm):
    """Cada vía con sus puntos, cada uno a menos de 15 cm de donde estaba."""
    sal = []
    for q in osm:
        t = q.get('tags', {})
        if t.get('railway') != 'rail' or t.get('tunnel') in ('yes', 'building_passage') or t.get('bridge'): continue
        l = LineString([m.metros(v['lon'], v['lat']) for v in q['geometry']]).simplify(.15)
        # 0 vía general, 1 apartadero o vía de patio; ancho ibérico u europeo.
        sal.append([0 if not t.get('service') else 1, 1668 if t.get('gauge', '').endswith('1668') else 1435, [round(v * 10) for c in l.coords for v in c]])
    return sal

def suelo():
    """Puerto y playa de Cerbère a 2 m, como los de creus_norte.py pero con datos
    franceses. Su LiDAR no cuenta el tablero de la carretera: debajo queda el muelle."""
    import creus_norte as n
    x, z, a, b = n.ZONAS['cerbere'] = (-9888, -17664, 352, 384); lado = 385
    capas = {'suelo': 'IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G', 'todo': 'IGNF_LIDAR-HD_MNS_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G'}
    def cota(d, zona, capa, paso):
        v = cotas(capas[capa], x - .5, z - .5, lado, lado)[:b + 1, :a + 1]
        # El mar lleva su nivel del día del vuelo; el espigón lo pone el juego.
        i, j = np.meshgrid(x + np.arange(a + 1), z + np.arange(b + 1))
        return np.where((v > .5) & ~((i > -9652) & (j > -17508)), v, np.nan)
    def aerea(d, zona):
        w, h = round(a / n.PIXEL), round(b / n.PIXEL)
        return np.asarray(Image.open(io.BytesIO(francia('HR.ORTHOIMAGERY.ORTHOPHOTOS', m.caja(x, z, a, b), w, h, 'jpeg'))).convert('RGB')).astype('f4')
    # Con la misma luz que la foto de la tesela, que ya está ajustada a la española.
    t = '1-n2'; tx, tz = m.esquina(t); f = Image.open(m.salida / f'{t}.webp').convert('RGB'); k = f.width / 4096
    f = np.asarray(f.crop([int(v * k) for v in (x - tx, z - tz, x - tx + a, z - tz + b)])).astype('f4').reshape(-1, 3); g = f[f.mean(1) > 60]
    def tono(im, _):
        q = im.reshape(-1, 3); q = q[(q.mean(1) > 70) & (q[:, 0] > q[:, 2] - 12)]
        return np.clip((im - q.mean(0)) * np.minimum(1, g.std(0) / q.std(0)) * 1.15 + g.mean(0), 0, 255)
    n.cotas, n.aerea, n.tono = cota, aerea, tono; n.roca(d, 'cerbere')

def copas(osm, casas='frontera.json'):
    """Quita las copas que el vuelo puso encima de una casa o de una vía."""
    plantas = [Polygon([(q[5][i] / 10, q[5][i + 1] / 10) for i in range(0, len(q[5]), 2)]).buffer(1) for l in json.loads((m.salida / casas).read_text()).values() for q in l]
    plantas += [LineString([(p[i] / 10, p[i + 1] / 10) for i in range(0, len(p), 2)]).buffer(3.5) for _, _, p in vias(osm)]
    arbol = STRtree(plantas)
    for t in LISTAS:
        f = m.salida / f'arboles-{t}.bin'; b = f.read_bytes(); tx, tz = m.esquina(t); l = [b[o:o + 6] for o in range(8, len(b), 6)]
        def fuera(q):
            X, Z = struct.unpack_from('<HH', q); return not len(arbol.query(Point(tx + X / 10, tz + Z / 10), 'intersects'))
        q = [v for v in l if fuera(v)]; f.write_bytes(b[:4] + struct.pack('<I', len(q)) + b''.join(q)); print(t, 'copas', len(l), '->', len(q))

if __name__ == '__main__':
    osm = json.loads((d / 'osm-frontera.json').read_text())['elements']
    for que in sys.argv[2:]:
        if que == 'copas': copas(osm); continue
        if que == 'suelo': suelo(); continue
        f = m.salida / ('frontera.json' if que == 'casas' else 'vias.json')
        f.write_text(json.dumps({k: pueblo(k, osm) for k in CAJAS} if que == 'casas' else vias(osm), separators=(',', ':')))
        print(f.name, f.stat().st_size // 1024, 'KB')
