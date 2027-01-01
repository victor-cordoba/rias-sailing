"""Casas de Tossa, Lloret, Blanes, Sant Feliu, S'Agaró y el frente de Platja d'Aro,
una a una, con el método de frontera_pueblos.py.

node --experimental-strip-types frontera_suelo.mjs carpeta bravasur
python brava_sur_pueblos.py carpeta [casas] [copas] [vella]

Plantas de OpenStreetMap (ODbL 1.0) y, donde faltan, del mapa base del ICGC (CC BY
4.0, icgc_casas.py), leídas de osm.json. Las manzanas dibujadas enteras se cortan en
casas. Alturas: LiDAR del ICGC, CC BY 4.0. Colores: los de cada pueblo en
fotografías de Wikimedia Commons, repartidos."""
import json, pathlib, sys
from multiprocessing import Pool
import frontera_pueblos as f
from brava_sur import TESELAS
from comun import MAPAS

d = pathlib.Path(sys.argv[1]); f.m = m = MAPAS['bravasur']; f.LISTAS = TESELAS
f.CAJAS = json.loads((pathlib.Path(__file__).parent / 'bravasur-cajas.json').read_text())
# Lo que se levanta aparte en src/brava-sur.ts.
f.APARTE = [(-1381, 4803, 6), (-1328, 4934, 14), (-1313, 4814, 14), (-1329.5, 4876, 4), (-1589, 4679, 16),
            (-8501, 6708, 22), (-13046, 9340, 26), (6357, -2229, 40)]
blanco = [0xf4f1e9, 0xf1ece0, 0xf5f2ea, 0xefe8d9, 0xefe4cd, 0xf3efe5]
f.PINTURA = {
    'tossa': [*blanco, 0xf6f3ec, 0xe9dcc2, 0xe6d3b0, 0xdcc3a0],
    'lloret': [*blanco, 0xe9ddc6, 0xe6d3b0, 0xead9b6, 0xe2c79c, 0xdfc3a4],
    'blanes': [*blanco, 0xe9ddc6, 0xe6d3b0, 0xdfc3a4, 0xe2c79c, 0xd9b48c, 0xe4c9b4],
    'feliu': [*blanco[:4], 0xe9ddc6, 0xe6d3b0, 0xe2c79c, 0xdfc3a4, 0xd9b48c, 0xe0b9a0],
    'agaro': [*blanco, 0xf6f3ec, 0xefe2c0],
    'aro': [*blanco, 0xf6f3ec, 0xe9ddc6, 0xe2cba8]}
f.MANZANAS = ('tossa', 'lloret', 'blanes', 'feliu')
f.VISTAS = {k: {} for k in f.CAJAS}

def vella():
    """Dentro de la muralla de Tossa las casas son de piedra vista. Los lienzos y
    las torres, que el mapa dibuja como edificios, los levanta src/brava-sur.ts."""
    from shapely.geometry import LineString, Point, Polygon
    from shapely.ops import unary_union
    muro = unary_union([LineString([(-1291, 4807), (-1294, 4788), (-1290, 4775), (-1296.5, 4756.5), (-1331, 4758), (-1342, 4768), (-1354, 4773), (-1366, 4771), (-1379, 4774.5), (-1401, 4769.5), (-1445, 4788), (-1451, 4829), (-1443, 4870), (-1434, 4872), (-1418, 4878.5), (-1411, 4890), (-1412, 4906)]).buffer(2.3)] + [Point(p).buffer(4.5) for p in ((-1296.5, 4756.5), (-1331, 4757), (-1366, 4770), (-1401, 4769), (-1445, 4788), (-1451, 4829), (-1443, 4870))])
    planta = lambda q: Polygon([(q[5][k] / 10, q[5][k + 1] / 10) for k in range(0, len(q[5]), 2)]).buffer(0)
    s = m.salida / 'pueblos.json'; v = json.loads(s.read_text()); n = 0
    dentro = Polygon([(-1288, 4810), (-1296, 4756), (-1366, 4771), (-1401, 4770), (-1445, 4788), (-1451, 4829), (-1443, 4870), (-1411, 4890), (-1380, 4915), (-1300, 4860)])
    antes = len(v['tossa']); v['tossa'] = [q for q in v['tossa'] if planta(q).intersection(muro).area < .4 * planta(q).area]; print(antes - len(v['tossa']), 'lienzos fuera')
    for q in v['tossa']:
        x, z = (sum(q[5][k::2]) / len(q[5]) / 5 for k in (0, 1))
        if dentro.contains(Point(x, z)): q[6] = (0xb9966c, 0xb08c64, 0xc2a27a, 0xa98560, 0xc8ab84)[int(f.dado(x, z) * 5)]; n += 1
    s.write_text(json.dumps(v, separators=(',', ':'))); print(n, 'casas de piedra')

def elementos():
    """osm.json, ya en metros, con la forma de una respuesta de Overpass."""
    for q in json.loads((d / 'osm.json').read_text()):
        if 'building' in q['t'] and len(q['p']) > 3:
            n = int(''.join(c for c in q['id'] if c.isdigit()))
            yield {'type': 'way', 'id': n, 'tags': q['t'], 'geometry': [dict(zip(('lon', 'lat'), m.grados(*p))) for p in q['p']]}

if __name__ == '__main__':
    osm = list(elementos())
    for que in sys.argv[2:] or ['casas', 'copas', 'vella']:
        if que == 'vella': vella(); continue
        if que == 'copas': f.vias = lambda _: []; f.copas(osm, 'pueblos.json'); continue
        s = m.salida / 'pueblos.json'
        with Pool(4) as grupo: casas = dict(zip(f.CAJAS, grupo.starmap(f.pueblo, [(k, osm) for k in f.CAJAS])))
        s.write_text(json.dumps(casas, separators=(',', ':'))); print(s.stat().st_size // 1024, 'KB')
