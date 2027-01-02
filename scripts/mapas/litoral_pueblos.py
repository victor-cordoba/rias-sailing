"""Pueblos del Maresme, Barcelona, el Garraf, la Costa Daurada y el Delta de l'Ebre casa a casa, vía del tren, torres y playas.

node --experimental-strip-types frontera_suelo.mjs carpeta maresme|barcelona|garraf|daurada|dauradasur|delta
python litoral_pueblos.py maresme|barcelona|garraf|daurada|dauradasur|delta carpeta [casas] [copas] [vias] [frente] [playas] [claros]

Plantas, vías, andenes y playas de OpenStreetMap (ODbL 1.0) y, donde faltan casas, del
mapa base del ICGC (CC BY 4.0, icgc_casas.py), todo leído de osm.json. Alturas: LiDAR
del ICGC y MDSnE2.5 del IGN, CC BY 4.0; las torres, la que dice OpenStreetMap. Los
colores son los de cada sitio en fotografías de Wikimedia Commons, repartidos.

casas y copas: pueblos.json, con el método de frontera_pueblos.py. vias: vias.json.
frente: frente.json, con los andenes y las torres que no caben en casas-T.bin.
claros: quita los árboles que nacen dentro de lo que se levanta aparte, y las matas de los muelles pesqueros.
playas: src/MAPA-playas.ts, con el contorno de cada playa y las barcas varadas."""
import json, math, pathlib, sys
from multiprocessing import Pool
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, unary_union
from comun import MAPAS
from litoral import TODAS

# frontera_pueblos.py lee la carpeta de su primer argumento.
nombre, d, *QUE = sys.argv[1:]; d = pathlib.Path(d); sys.argv[1:] = [str(d)]
import frontera_pueblos as f
f.m = m = MAPAS[nombre]; f.LISTAS = TODAS[nombre]; f.TECHO = (90, 62)
f.CAJAS = json.loads((pathlib.Path(__file__).parent / f'{nombre}-cajas.json').read_text())
# Lo que se levanta aparte en src/maresme.ts, barcelona.ts, garraf.ts, daurada.ts, dauradasur.ts y delta.ts.
f.APARTE = {'maresme': [(931, -234, 13)], 'barcelona': [(-9938, 8346, 6), (-9007, 7107, 30)],
            'garraf': [(-5712, 1702, 18), (2166, -618, 6), (1886, -498, 8), (-11945, 3674, 18), (-12936, 3945, 6), (-5227, 1507, 9),
                       # Las casetas de Garraf, en su hilera.
                       (1903, -446, 9), (1912, -455, 9), (1922, -461, 9), (1932, -466, 9), (1943, -471, 9), (1954, -475, 9), (1965, -480, 9), (1976, -484, 9), (1987, -489, 9), (1999, -492, 9), (2010, -495, 9)],
            'daurada': [(-5346, 1097, 34), (-5478, 1154, 6), (-2526, 864, 9), (-13982, 2606, 16), (-13977, 2311, 52), (-6957, 1575, 8), (-13920, 2830, 62)],
            'dauradasur': [(16110, -8424, 16), (6717, -9494, 9), (6737, -9597, 20), (8813, -9383, 6), (-2804, -3448, 8), (-7473, 1511, 7), (-12418, 7630, 15), (-12399, 7647, 5), (-14881, 10764, 13), (-4850, -1303, 40), (-4773, -1232, 14),
                           (-9624, 3256, 60), (-9594, 3222, 110), (-8723, 2803, 48), (-9287, 2262, 80)],
            'delta': [(5773, -12284, 8), (-3250, 13294, 9), (-9676, 8040, 9), (-9102, 6721, 23), (792, -14770, 13), (-9625, 6273, 7), (628, 4971, 10), (-15990, 17471, 13), (-14293, 14174, 9), (13285, -4436, 12), (-13030, 11640, 60)]}[nombre]
# Muelles pesqueros: de punta a punta. El LiDAR toma por matas las redes y los barcos.
f.MUELLES = {'dauradasur': [(-14725, 10854, -14796, 10984), (-14982, 10961, -14874, 10916), (-14906, 10858, -14816, 10864), (6630, -9383, 6785, -9453), (6736, -9240, 6851, -9217)],
             'delta': [(-8435, 6947, -8298, 7110), (-8292, 7100, -8505, 7313), (-8457, 6939, -8599, 7062), (1025, -14625, 955, -14520), (-14272, 14206, -14205, 14246)]}.get(nombre, [])
claro = [0xf1ece0, 0xf4f1e9, 0xefe8d9, 0xefe4cd, 0xe9ddc6, 0xe6d3b0]
ciudad = [0xe3cba6, 0xd9c3a0, 0xdfc3a4, 0xcf9a78, 0xc08a68, 0xd8cdb8, 0xe9ddc6, 0xb98a6a, 0xd9b48c, 0xe8dcc4]
f.PINTURA = {k: [*claro, 0xe2c79c, 0xdfc3a4, 0xd9b48c, 0xcf9a78] for k in f.CAJAS}
f.PINTURA |= {k: v for k, v in {'pol': [0xf6f3ec, 0xf4f1e9, 0xf5f2ea, 0xf1ece0, 0xefe4cd, 0xf3efe5], 'susanna': [*claro, 0xf4f1e9, 0xf1ece0], 'olimpica': [0xb98a6a, 0xb07a58, 0xc08a68, 0xd8cdb8, 0xe3cba6],
                               'barceloneta': ciudad, 'fusta': ciudad, 'badalona': [*ciudad, *claro], 'mataro': [*ciudad, *claro],
                               'sitges': [0xf6f3ec, 0xf4f1e9, 0xf5f2ea, 0xf1ece0, 0xefe4cd, 0xf3efe5, 0xe6d3b0], 'garraf': [0xf6f3ec, 0xf4f1e9, 0xf1ece0, 0xefe4cd], 'vallcarca': [0xc9c3b6, 0xbdb7aa, 0xd2ccbf],
                               'roc': [0xd9a070, 0xcf9a78, 0xe3cba6, 0xf1ece0, 0xc98d62], 'partalta': ciudad, 'tamarit': [0xb98f5f, 0xc49a68, 0xb08a60, 0xcaa577], 'serrallo': [*ciudad, *claro], 'almadrava': [0xf6f3ec, 0xf4f1e9, 0xf1ece0], 'riumar': [0xf6f3ec, 0xf4f1e9, 0xf1ece0, 0xefe4cd]}.items() if k in f.CAJAS}
f.MANZANAS = tuple(f.CAJAS)
f.VISTAS = {k: {} for k in f.CAJAS}
TORRE = 45

osm = json.loads((d / 'osm-todo.json').read_text())
costa = STRtree([LineString(q['p']) for q in osm if q['t'].get('natural') == 'coastline' and len(q['p']) > 1])
def al_mar(g): return costa.geometries[costa.nearest(g)].distance(g)
def cifra(v):
    try: return float(str(v).split()[0].replace('m', '').replace(',', '.'))
    except (ValueError, IndexError): return 0
alta = lambda t: max(cifra(t.get('height')), cifra(t.get('building:levels')) * 3.15)
# El edificio de 45 plantas que OpenStreetMap pone en La Ràpita mide 25 m en el LiDAR.
MAL = [(-8958, 6729)] if nombre == 'delta' else []
torre = lambda q: 'building' in q['t'] and len(q['p']) > 3 and alta(q['t']) >= TORRE and all(math.hypot(q['p'][0][0] - x, q['p'][0][1] - z) > 15 for x, z in MAL)

def elementos():
    """osm.json, ya en metros, con la forma de una respuesta de Overpass."""
    cajas = list(f.CAJAS.values())
    for q in osm:
        if 'building' in q['t'] and len(q['p']) > 3 and not torre(q):
            x, z = q['p'][0]
            if not any(a - 90 < x < c + 90 and b - 90 < z < e + 90 for a, b, c, e in cajas): continue
            n = int(''.join(c for c in q['id'] if c.isdigit()))
            yield {'type': 'way', 'id': n, 'tags': q['t'], 'geometry': [dict(zip(('lon', 'lat'), m.grados(*p))) for p in q['p']]}

def carriles():
    """Las vías al aire junto al mar, cosidas: los puentes cortos no cortan la línea."""
    grupos = {}
    for q in osm:
        t = q['t']
        if t.get('railway') != 'rail' or len(q['p']) < 2 or t.get('tunnel') in ('yes', 'building_passage'): continue
        l = LineString(q['p'])
        if t.get('bridge') and l.length > 150 or al_mar(l.centroid) > (1400 if nombre in ('garraf', 'daurada', 'dauradasur', 'delta') else 750) or l.centroid.x < -10100 and nombre == 'barcelona': continue
        grupos.setdefault((1 if t.get('service') else 0, 1668 if '1668' in t.get('gauge', '1668') else 1435), []).append(l)
    for (s, g), l in grupos.items():
        u = linemerge(l)
        for v in getattr(u, 'geoms', [u]):
            if v.length > 25: yield s, g, v.simplify(.15)

def frente():
    andenes = []
    vias = unary_union([v for _, _, v in carriles()])
    for q in osm:
        if q['t'].get('railway') != 'platform' or len(q['p']) < 2: continue
        p = Polygon(q['p']).buffer(0) if q['p'][0] == q['p'][-1] and len(q['p']) > 3 else LineString(q['p']).buffer(1.8, cap_style='flat')
        p = p.simplify(.3)
        if p.geom_type == 'Polygon' and p.area > 60 and vias.distance(p) < 6: andenes.append([round(v * 10) for c in p.exterior.coords[:-1] for v in c])
    torres = []
    propias = {'W Barcelona', 'Hotel Arts', 'Torre Mapfre', 'Torre Glòries', 'Torre de Collserola', 'Temple Expiatori del Sagrat Cor', 'Monument a Colom', 'Torre de Jaume I', 'Torre de Sant Sebastià', 'Xemeneies de la Fecsa'}
    for q in osm:
        t = q['t']
        if not torre(q) or t['building'] in ('tower', 'church') or t.get('name') in propias or 'man_made' in t: continue
        p = Polygon(q['p']).buffer(0).simplify(.8)
        if p.geom_type != 'Polygon' or p.area < 90: continue
        lejos = al_mar(p.centroid)
        if lejos > 2600 and alta(t) < 70: continue
        torres.append([round(min(alta(t), 155)), *[round(v * 10) for c in p.exterior.coords[:-1] for v in c]])
    s = m.salida / 'frente.json'; s.write_text(json.dumps({'andenes': andenes, 'torres': torres}, separators=(',', ':'))); print(len(andenes), 'andenes,', len(torres), 'torres', s.stat().st_size // 1024, 'KB')

# Trozo de costa que cuenta cada mapa: lo demás es del de al lado.
TRAMO = {'maresme': (-14500, 13900), 'barcelona': (-10000, 8300), 'garraf': (-18600, 20400), 'daurada': (-15200, 18300), 'dauradasur': (-17200, 18300), 'delta': (-16200, 16600)}[nombre]
# Playas con barcas o velas ligeras en la arena: nombre y cuántas.
VARADAS = {'Platja de les Barques': 9, 'Platja Gran de Calella': 10, 'Platja dels Pescadors': 12, 'Platja de Canet': 8, 'Platja de la Picòrdia': 8, 'Platja del Varador': 10, 'Platja de Malgrat Centre': 8,
           "Platja d'Ocata": 12, 'Platja de Llevant': 8, 'Platja de la Nova Mar Bella': 14, 'Platja de la Barceloneta': 8, "Platja de l'Almadrava": 8, "Platja de l'Estació": 6,
           'Platja de la Fragata': 8, 'Platja de Sant Sebastià': 5, 'Platja de la Farola': 6, 'Platja de Ribes Roges': 8, 'Platja de Calafell': 14, 'Platja de Baix a Mar': 9, 'Platja d\'Altafulla': 7, 'Platja de Segur de Calafell Llevant': 6, 'Platja del Regueral': 8, "Platja de les Cases d'Alcanar": 7, 'Platja de Garbí': 6, 'Platja de Riumar': 6}
# Arena protegida o a la que solo se llega a pie: pocos, y sin sombrillas.
SOLAS = ('Costa de Fora', 'Platja del Trabucador', 'la Corballera')
def claros():
    """El LiDAR toma por copa la punta de un faro o de un campanario: esos árboles se quitan."""
    for s in sorted(m.salida.glob('arboles-*.bin')):
        x1, z1 = m.esquina(s.stem.split('-', 1)[1]); b = s.read_bytes(); n = int.from_bytes(b[4:8], 'little')
        v = [b[8 + 6 * k:14 + 6 * k] for k in range(n)]
        q = [c for c in v if all(math.hypot(x1 + int.from_bytes(c[:2], 'little') / 10 - x, z1 + int.from_bytes(c[2:4], 'little') / 10 - z) > r for x, z, r in f.APARTE)]
        if len(q) < n: s.write_bytes(b[:4] + len(q).to_bytes(4, 'little') + b''.join(q)); print(s.name, n, '->', len(q))
    muelle = [LineString([(a, b), (c, d)]) for a, b, c, d in f.MUELLES]
    for s in sorted(m.salida.glob('matas-*.bin')) if muelle else ():
        x1, z1 = m.esquina(s.stem.split('-', 1)[1]); b = s.read_bytes(); n = int.from_bytes(b[4:8], 'little')
        v = [b[8 + 6 * k:14 + 6 * k] for k in range(n)]
        q = [c for c in v if all(l.distance(Point(x1 + int.from_bytes(c[:2], 'little') / 16, z1 + int.from_bytes(c[2:4], 'little') / 16)) > 30 for l in muelle)]
        if len(q) < n: s.write_bytes(b[:4] + len(q).to_bytes(4, 'little') + b''.join(q)); print(s.name, n, '->', len(q))

def playas():
    hay, barcas = [], []
    for q in osm:
        t = q['t']
        if t.get('natural') != 'beach' or len(q['p']) < 4: continue
        p = Polygon(q['p']).buffer(0); p = max(getattr(p, 'geoms', [p]), key=lambda g: g.area).simplify(2.5)
        if p.area < 1500 or p.geom_type != 'Polygon' or not TRAMO[0] < p.centroid.x < TRAMO[1]: continue
        hay.append((t.get('name') or 'Playa', p))
    hay.sort(key=lambda v: -v[1].area); sal = []
    for n, p in hay:
        if any(v.intersection(p).area > .4 * p.area for _, v in sal): continue
        sal.append((n, p))
    sal.sort(key=lambda v: -v[1].centroid.x); lineas = []; por, tope = (70, 230) if nombre == 'barcelona' else (150, 170) if nombre == 'maresme' else (170, 200)
    for i, (n, p) in enumerate(sal):
        if nombre == 'barcelona' and p.centroid.x > -3000: por, tope = 130, 170
        elif nombre == 'barcelona': por, tope = 70, 230
        g = max(10, min(tope, round(p.area / por))); solas = n in SOLAS
        if solas: g = 14
        lineas.append(f"  {{name:{json.dumps(n, ensure_ascii=False)},people:{g},bathers:{round(g * .16)},parasols:{0 if solas else round(g * .26)},seed:{7 + 6 * i},sand:[{','.join(f'[{round(x)},{round(z)}]' for x, z in p.exterior.coords[:-1])}]}}")
        if VARADAS.get(n) and p.area > 5000:
            # En fila, tierra adentro, a un tercio de la playa.
            r = np.array(p.minimum_rotated_rectangle.exterior.coords); u, v = r[1] - r[0], r[2] - r[1]
            if np.hypot(*u) < np.hypot(*v): u, v = v, u
            u = u / np.hypot(*u); k = np.array([-u[1], u[0]]); c = np.array(p.centroid.coords[0])
            if costa.geometries[costa.nearest(Point(*(c + k)))].distance(Point(*(c + k * 9))) < costa.geometries[costa.nearest(Point(*c))].distance(Point(*(c - k * 9))): k = -k
            for j in range(VARADAS[n]):
                a = u * (np.hypot(*(r[2] - r[1])) * 0 + 60 + j * 3.4); h = f.dado(j, i)
                for hondo in (22, 16, 10, 5, 0):
                    x, z = c + a + k * (hondo + h)
                    if p.buffer(-3).contains(Point(x, z)): barcas.append(f'[{x:.0f},{z:.0f},{math.atan2(k[0], k[1]) + (h - .5) * .3:.2f},{4.2 + 1.3 * h:.1f}]'); break
    (m.salida.parents[2] / 'src' / f'{nombre}-playas.ts').write_text(f"""import type {{Beach}} from './beach-people.ts'

// Beaches of the map «{m.nombre}», made by scripts/mapas/litoral_pueblos.py from
// OpenStreetMap (ODbL 1.0). How many people and boats, and where, is scenery.
export const beaches:readonly (Beach&{{name:string}})[]=[
{(',' + chr(10)).join(lineas)}
]
/** Boats on the sand: x, z, heading and length. */
export const hauled:readonly (readonly [x:number,z:number,turn:number,length:number])[]=[{','.join(barcas)}]
"""); print(len(sal), 'playas,', len(barcas), 'barcas')

if __name__ == '__main__':
    for que in QUE:
        if que == 'playas': playas()
        elif que == 'claros': claros()
        elif que == 'frente': frente()
        elif que == 'vias':
            l = [[s, g, [round(v * 10) for c in p.coords for v in c]] for s, g, p in carriles()]
            s = m.salida / 'vias.json'; s.write_text(json.dumps(l, separators=(',', ':'))); print(len(l), 'vías', s.stat().st_size // 1024, 'KB')
        elif que == 'copas':
            f.vias = lambda _: [[s, g, [v * 10 for c in p.coords for v in c]] for s, g, p in carriles()]; f.copas(None, 'pueblos.json')
        else:
            todo = list(elementos()); s = m.salida / 'pueblos.json'
            with Pool(3) as grupo: casas = dict(zip(f.CAJAS, grupo.starmap(f.pueblo, [(k, todo) for k in f.CAJAS])))
            s.write_text(json.dumps(casas, separators=(',', ':'))); print(s.stat().st_size // 1024, 'KB')
