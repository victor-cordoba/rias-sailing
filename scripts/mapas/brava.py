"""Mapa de la Costa Brava: de las Medes a Palamós.

python brava.py carpeta osm|datos|hace [tesela...]

Mapa aparte del de Cap de Creus, para que ninguno de los dos pese más en el
móvil. Los guiones de siempre, sin coserlo a nada.

Relieve y foto, IGN (CC BY 4.0 scne.es); fondo, EMODnet (CC BY 4.0). Costa, casas
y muelles: © colaboradores de OpenStreetMap, ODbL.

Orden: osm, datos (esperar a que acabe), hace; brava_rocas.py carpeta;
  node --experimental-strip-types alturas.mjs brava carpeta TESELAS,
  alturas.py, verde.py y pisos.py brava carpeta TESELAS, y brava_pueblos.py.

La carpeta lleva osm-*.json, respuestas de Overpass con `out body geom`, en tres
cajas de 41.80,3.027 a 42.065,3.325: nwr de building, man_made, seamark:type,
place, historic, tourism y amenity=place_of_worship; way de leisure=marina,
natural, barrier=city_wall y landuse=forest; relation natural=beach. Y otra con la costa,
way natural=coastline en 41.77,3.0,42.10,3.34: con menos, la máscara del mar se derrama."""
import json, pathlib, runpy, sys
from concurrent.futures import ThreadPoolExecutor
import descarga
from comun import MAPAS

AQUI, m = pathlib.Path(__file__).resolve().parent, MAPAS['brava']
TESELAS = '2-0 3-0 3-1 3-2 4-2 3-3 4-3 3-4 2-5 1-5 3-5'.split()

def anillos(tramos):
    """Une los tramos de una relación hasta cerrar cada anillo: playas y puertos vienen a trozos."""
    quedan, sal = [list(t) for t in tramos if t and len(t) > 1], []
    while quedan:
        a = quedan.pop()
        while a[0] != a[-1]:
            k = next((i for i, t in enumerate(quedan) if a[-1] in (t[0], t[-1])), None)
            if k is None: break
            t = quedan.pop(k); a += t[1:] if t[0] == a[-1] else t[-2::-1]
        sal.append(a)
    return sal

def osm(d):
    sal, vistos = [], set()
    for f in sorted(d.glob('osm-*.json')):
        for e in json.loads(f.read_text())['elements']:
            if (e['type'], e['id']) in vistos: continue
            vistos.add((e['type'], e['id']))
            piezas = [[e]] if e['type'] == 'node' else [e['geometry']] if e['type'] == 'way' else [q['geometry'] for q in e['members'] if q.get('geometry') and q.get('role') != 'inner']
            if e['type'] == 'relation': piezas = anillos(piezas)
            for k, p in enumerate(piezas):
                sal.append({'id': f"{e['type'][0]}{e['id']}" + (f'.{k}' if k else ''), 't': e.get('tags', {}), 'p': [[round(v, 1) for v in m.metros(a['lon'], a['lat'])] for a in p if a]})
    (d / 'osm.json').write_text(json.dumps(sal, ensure_ascii=False)); print(len(sal), 'elementos')

def datos(d):
    descarga.relieve(m, d); descarga.emodnet(m, d); descarga.general(m, d)
    with ThreadPoolExecutor(4) as p: list(p.map(lambda q: descarga.tesela(m, d, *q), [(t, q) for t in TESELAS for q in ('fino', 'foto')]))

def corre(guion, *a):
    sys.argv = [guion, m.nombre, *map(str, a)]
    print('==', guion, *a[1:], flush=True); runpy.run_path(str(AQUI / guion), run_name='__main__')

def obras():
    """El muelle de Tamariu es la propia peña, que ya trae el relieve de 2 m."""
    f = m.salida / 'obras.json'; l = [o for o in json.loads(f.read_text()) if not (o['a'] and abs(o['p'][0] - 2715) < 25 and abs(o['p'][1] + 423) < 25)]
    f.write_text(json.dumps(l, separators=(',', ':'))); print(len(l), 'obras')

def hace(d):
    corre('relieve.py', d, 'general'); corre('relieve.py', d, 'finos', *TESELAS)
    corre('fondo.py', d); corre('teselas.py', d, 'general'); corre('teselas.py', d, *TESELAS); corre('obras.py', d); obras()

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]).resolve()
    for q in sys.argv[2:]: {'osm': osm, 'datos': datos, 'hace': hace}[q](d)
