"""Pantalanes, muelles y diques de cada mapa, de OpenStreetMap (ODbL).

Uso: python3 obras.py <mapa> <carpeta con osm.json y mar4.npy>
Escribe public/geodata/<mapa>/obras.json: lo que queda sobre el agua, en metros
del juego. Lo que OpenStreetMap ya da por tierra lo dibuja el relieve."""
import json, pathlib, sys
import numpy as np
from comun import MAPAS

mapa, carpeta = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
mar = np.load(carpeta / 'mar4.npy').astype(bool)

def agua(x, z):
    i, j = int((x - mapa.x0) / 4), int((z - mapa.z0) / 4)
    return 0 <= j < mar.shape[0] and 0 <= i < mar.shape[1] and bool(mar[j, i])

def muestras(p, paso=3):
    for (ax, az), (bx, bz) in zip(p, p[1:]):
        n = max(1, int(np.hypot(bx - ax, bz - az) / paso))
        for k in range(n + 1):
            yield ax + (bx - ax) * k / n, az + (bz - az) * k / n

obras = []
for q in json.load(open(carpeta / 'osm.json')):
    t, p = q['t'], q['p']
    clase = t.get('man_made')
    if (t.get('barrier') == 'city_wall' or t.get('historic') == 'citywalls') and len(p) > 3:
        obras.append({'c': 'muralla', 'f': 0, 'w': 3.5, 'a': int(p[0] == p[-1]), 'p': [round(v, 1) for s in p for v in s]})
        continue
    if clase not in ('pier', 'breakwater', 'groyne', 'quay') or len(p) < 2:
        continue
    mojado = [agua(x, z) for x, z in muestras(p)]
    if sum(mojado) < max(2, .15 * len(mojado)):
        continue
    cerrada = p[0] == p[-1] and len(p) > 3
    try:
        ancho = float(t.get('width', '').replace('m', '').replace(',', '.'))
    except ValueError:
        ancho = 2.4 if clase == 'pier' else 7
    obras.append({'c': 'dique' if clase in ('breakwater', 'groyne') else 'muelle' if clase == 'quay' else 'pantalan',
                  'f': int(t.get('floating') == 'yes'), 'w': round(ancho, 1), 'a': int(cerrada),
                  'p': [round(v, 1) for s in p for v in s]})
# Muelles pequeños que OpenStreetMap no trae, leídos en la ortofoto de 2023: Portinatx y Port de Sant Miquel.
if sys.argv[1] == 'eivissa': obras += [{'c': 'muelle', 'f': 0, 'w': w, 'a': 0, 'p': p} for w, p in ((2.6, [9467.4, -21516.0, 9467.4, -21544.0]),
    (5.0, [9476.0, -21539.5, 9517.0, -21540.0]), (5.0, [2681.5, -17884.0, 2675.5, -17893.0]))]
(mapa.salida / 'obras.json').write_text(json.dumps(obras, separators=(',', ':')))
print(len(obras), 'obras', {c: sum(o['c'] == c for o in obras) for c in ('pantalan', 'muelle', 'dique')}, (mapa.salida / 'obras.json').stat().st_size, 'bytes')
