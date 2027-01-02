"""Mapas del litoral central: el Maresme, Barcelona, el Garraf la Costa Daurada y el Delta de l'Ebre.

python litoral.py maresme|barcelona|garraf|daurada|dauradasur|delta carpeta datos|hace|manzanas|cola

Dos mapas aparte, para no cargar más el de la Costa Brava Sur. Fuentes, las de brava.py:
IGN y PNOA (CC BY 4.0 scne.es), EMODnet (CC BY 4.0) y OpenStreetMap (ODbL), que aquí
sale de un extracto (extracto.py) y no de Overpass.

Orden: extracto.py; datos; manzanas; hace; alturas.mjs, alturas.py; cola; frontera_suelo.mjs
y litoral_pueblos.py. «cola» pasa verde.py y pisos.py."""
import json, pathlib, sys
import numpy as np
import brava
from comun import MAPAS

TODAS = {'maresme': '3-2 1-3 7-0 7-1 6-1 6-2 5-2 4-2 4-3 3-3 2-3 2-4 1-4 0-4 0-5'.split(),
         'barcelona': '6-0 7-0 4-1 5-1 6-1 2-2 3-2 4-2 5-2 2-3 1-3 1-4 2-4 0-4 0-5 1-5 0-6 1-6'.split(),
         'garraf': '9-1 9-2 8-1 8-2 7-2 6-2 5-2 5-3 4-2 4-3 3-3 2-3 2-4 1-3 1-4 0-4'.split(),
         'daurada': '8-1 7-1 6-1 6-2 5-2 4-2 4-3 3-2 3-3 2-3 1-3 0-3 0-4'.split(),
         'dauradasur': '9-0 9-1 8-1 7-1 6-1 5-1 5-2 4-2 4-3 3-3 3-4 2-4 2-5 1-5 1-6 0-6 1-7 0-7'.split(),
         'delta': '5-0 4-0 4-1 5-1 6-1 5-2 6-2 7-2 7-3 8-3 6-3 5-3 7-4 6-4 6-5 5-5 4-5 3-5 2-6 3-6 4-6 5-6 4-7 3-7 2-7 1-7 1-6 0-7 0-8 1-8'.split()}

# Las teselas del mapa del delta con costa de roca: el Cap Roig y de La Ràpita al Sénia.
ROCOSAS = '5-0 4-0 4-1 2-6 1-6 1-7 0-7 0-8 1-8'.split()

def manzanas(d, lejos=650):
    """Lejos del mar, las casas pegadas se levantan por manzanas: una ciudad entera casa
    a casa no cabe en un móvil. Guarda el original en osm-todo.json y se puede repetir."""
    import numpy as np
    from scipy.ndimage import distance_transform_edt
    from shapely import STRtree, box
    from shapely.geometry import Polygon
    from shapely.ops import unary_union
    from relieve import mar
    m = brava.m; f = d / 'osm-todo.json'
    if not f.exists(): f.write_bytes((d / 'osm.json').read_bytes())
    osm = json.loads(f.read_text()); r = distance_transform_edt(~mar(m, d)) * 4
    sal, grupo = [], {}
    fuera = lambda t: t['building'] in ('roof', 'greenhouse', 'ruins', 'construction')
    for q in osm:
        if 'building' not in q['t'] or len(q['p']) < 4: sal.append(q); continue
        x, z = np.mean(q['p'], 0); i, j = int((x - m.x0) / 4), int((z - m.z0) / 4)
        if not (0 <= i < r.shape[1] and 0 <= j < r.shape[0]): continue
        if r[j, i] < lejos: sal.append(q); continue
        if fuera(q['t']): continue
        t = f'{int((x - m.x0) // 4096)}-{int((z - m.z0) // 4096)}'
        if t in brava.TESELAS: grupo.setdefault((int(x // 512), int(z // 512)), []).append(Polygon(q['p']).buffer(0))
    n = 0
    for (a, b), l in grupo.items():
        u = unary_union([p.buffer(.8, join_style='mitre') for p in l]).buffer(-.8, join_style='mitre')
        for g in getattr(u, 'geoms', [u]):
            # Una manzana sin calles por medio se parte en cuadros.
            if g.geom_type != 'Polygon' or g.area < 60: continue
            x0, z0, x1, z1 = g.bounds; w = 130
            trozos = [g] if max(x1 - x0, z1 - z0) < 190 else [g.intersection(box(x, z, x + w, z + w)) for x in np.arange(x0, x1, w) for z in np.arange(z0, z1, w)]
            for c in trozos:
                for p in getattr(c, 'geoms', [c]):
                    if p.geom_type != 'Polygon' or p.area < 60: continue
                    # Los patios grandes se quedan abiertos: se corta la planta por el medio.
                    hueco = unary_union([Polygon(h) for h in p.interiors if Polygon(h).area > 250])
                    partes = [p]
                    if not hueco.is_empty:
                        cx = hueco.centroid.x; partes = [q for s in (box(x0 - 9, z0 - 9, cx, z1 + 9), box(cx, z0 - 9, x1 + 9, z1 + 9)) for q in getattr(p.intersection(s), 'geoms', [p.intersection(s)]) if q.geom_type == 'Polygon']
                    for q in partes:
                        q = q.simplify(1.2)
                        if q.geom_type == 'Polygon' and q.area > 60: sal.append({'id': f'm{n}', 't': {'building': 'yes'}, 'p': [[round(float(v), 1) for v in s] for s in q.exterior.coords]}); n += 1
    (d / 'osm.json').write_text(json.dumps(sal, ensure_ascii=False)); print(len(osm), '->', len(sal), 'elementos;', n, 'manzanas')

def cola(d): brava.corre('verde.py', d, *brava.TESELAS); brava.corre('pisos.py', d, *brava.TESELAS)

def obras():
    """Los muelles de tierra ya los trae el relieve de 2 m, y las murallas de ciudad no se ven desde el mar."""
    f = brava.m.salida / 'obras.json'; l = [o for o in json.loads(f.read_text()) if o['c'] not in ('muelle', 'muralla')]
    # Los diques de los puertos también vienen en el relieve, con su escollera.
    from litoral_rocas import ZONAS
    # El delta es arena y fango: las peñas que verde.py adivina en sus orillas sobran.
    if brava.m.salida.name == 'delta':
        for t in set(TODAS['delta']) - set(ROCOSAS): (brava.m.salida / f'rocas-{t}.bin').write_bytes(b'RCA1\0\0\0\0')
    zonas = ZONAS[brava.m.salida.name]
    def dentro(o):
        x, z = np.mean(o['p'][::2]), np.mean(o['p'][1::2]); return any(a < x < a + w and b < z < b + h for a, b, w, h in zonas.values())
    l = [o for o in l if not (o['c'] == 'dique' and o['a'] and dentro(o))]
    # Un pantalán dibujado como contorno largo pasa a ser su eje: así recibe barcos a los dos lados.
    for o in l:
        if o['c'] != 'pantalan' or not o['a']: continue
        q = np.array(o['p'], float).reshape(-1, 2); c = (q.min(0) + q.max(0)) / 2; u = np.linalg.svd(q - q.mean(0))[2]
        s, t = (q - c) @ u[0], (q - c) @ u[1]; largo, ancho = np.ptp(s), np.ptp(t)
        if largo > 7 * ancho and ancho < 6:
            medio = c + u[1] * (t.min() + t.max()) / 2
            o.update(a=0, w=round(float(max(1.6, ancho)), 1), p=[round(float(v), 1) for k in (s.min(), s.max()) for v in medio + u[0] * k])
    f.write_text(json.dumps(l, separators=(',', ':'))); print(len(l), 'obras', sum(o['c'] == 'pantalan' and o['a'] for o in l), 'plataformas')

def elige(nombre): brava.m = MAPAS[nombre]; brava.TESELAS = TODAS[nombre]; brava.obras = obras

if __name__ == '__main__':
    elige(sys.argv[1]); d = pathlib.Path(sys.argv[2]).resolve()
    for q in sys.argv[3:]: {'datos': brava.datos, 'hace': brava.hace, 'manzanas': manzanas, 'cola': cola}[q](d)
