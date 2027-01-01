"""Pone a cada casa de casas-T.bin la altura que midió el vuelo LiDAR.

python pisos.py mapa carpeta [tesela...]

Usa T-casas.npy (alturas.py, MDSnE2.5 del IGN, CC BY 4.0 scne.es). Donde el
vuelo no vio edificio, la altura media de Microsoft GlobalMLBuildingFootprints
(CDLA Permissive 2.0), si se le pasa EDIFICIOS=archivo.json.gz. Plantas,
giros y tejados no cambian. Los barrios de PROPIO ya llevan casas medidas aparte. Repetirlo da lo mismo."""
import gzip, json, os, pathlib, struct, sys
import numpy as np
from comun import MAPAS, TESELA

m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
# Cadaqués; Dalt Vila y La Marina.
PROPIO = {'creus': (-1150, -1700, 1100, 700), 'eivissa': (1976, 1120, 2744, 1732), 'brava': (0, 0, 0, 0), 'bravasur': (0, 0, 0, 0)}[m.nombre]
otras = {}
if os.environ.get('EDIFICIOS'):
    for h, p in json.load(gzip.open(os.environ['EDIFICIOS']))['edificios']:
        if not h or h < 2: continue
        x, z = np.mean([m.metros(*q) for q in p], axis=0); otras.setdefault((int(x // 32), int(z // 32)), []).append((x, z, h))
def vecina(x, z, r):
    i, j = int(x // 32), int(z // 32)
    l = [(np.hypot(a - x, b - z), h) for u in (-1, 0, 1) for v in (-1, 0, 1) for a, b, h in otras.get((i + u, j + v), ())]
    return min(l)[1] if l and min(l)[0] < r else None
u, v = np.meshgrid(np.linspace(-.42, .42, 7), np.linspace(-.42, .42, 7)); u, v = u.ravel(), v.ravel()
medidas = estimadas = iguales = 0; cambio = []
for t in sys.argv[3:] or sorted(p.name[:-10] for p in d.glob('*-casas.npy')):
    f = m.salida / f'casas-{t}.bin'
    if not f.exists(): continue
    a = np.load(d / f'{t}-casas.npy').astype('f4'); b = bytearray(f.read_bytes()); x0, z0 = m.esquina(t)
    for o in range(8, len(b), 10):
        x, z, w, e, g, h = struct.unpack_from('<HHBBBB', b, o); x, z, w, e, g = x / 10, z / 10, w / 2, e / 2, g * np.pi / 256
        if PROPIO[0] < x0 + x < PROPIO[2] and PROPIO[1] < z0 + z < PROPIO[3]: continue
        c, s = np.cos(g), np.sin(g)
        q = a[((z + s * u * w + c * v * e) / 2).astype(int).clip(0, 2047), ((x + c * u * w - s * v * e) / 2).astype(int).clip(0, 2047)]
        q = q[q > 1.8]
        if len(q) >= 12: n = np.percentile(q, 70); medidas += 1
        else:
            n = vecina(x0 + x, z0 + z, max(6, min(w, e) * .6))
            if n is None: iguales += 1; continue
            estimadas += 1
        n = min(63, max(2.7, n)); cambio.append(n - h / 4); b[o + 7] = round(n * 4)
    f.write_bytes(b)
print(m.nombre, medidas, 'medidas', estimadas, 'de Microsoft', iguales, 'sin cambio; diferencia media', round(float(np.mean(np.abs(cambio))), 2), 'm')
