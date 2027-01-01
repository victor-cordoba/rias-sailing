"""Olivos y pinos de Cadaqués y Portlligat, copa a copa.

python cadaques_arboles.py carpeta

Usa la misma carpeta que cadaques.py y, además, vegetacion.tif (cobertura
mdsn_v025 del WCS de MDS del IGN). Las copas son las manchas oscuras y verdes
de la foto PNOA; su altura, la medida por el vuelo o, si falta, la que pide su
ancho. CC BY 4.0 scne.es. Escribe public/geodata/creus/cadaques-arboles.bin:
por copa, x y z desde (-1180, -1730) en decímetros, ancho, alto y tono."""
import json, pathlib, struct, sys
import numpy as np, rasterio
from PIL import Image, ImageDraw
from rasterio.warp import transform
from scipy.ndimage import binary_dilation, gaussian_filter, maximum_filter
from comun import MAPAS

m, d = MAPAS['creus'], pathlib.Path(sys.argv[1]); X, Z = -1180, -1730
f = np.asarray(Image.open(d / 'foto.jpg').convert('RGB')).astype('f4'); h, w = f.shape[:2]
s = np.fromfile(d / 'suelo.f32', 'f4').reshape(1300, 1200)
jj, ii = np.mgrid[0:h, 0:w]; x, z = X + ii / 2, Z + jj / 2
y = s[np.clip(((z + 1750) / 2).astype(int), 0, 1299), np.clip(((x + 1200) / 2).astype(int), 0, 1199)]
casas = Image.new('1', (w, h)); p = ImageDraw.Draw(casas)
for c in json.load(open(m.salida / 'cadaques.json'))['casas']:
    q = c[5]; p.polygon([((a / 10 - X) * 2, (b / 10 - Z) * 2) for a, b in zip(q[::2], q[1::2])], fill=1)
libre = ~binary_dilation(np.asarray(casas), iterations=3) & (y > 1.3)
luz = gaussian_filter(f @ np.array([.3, .6, .1], 'f4'), 1); verde = gaussian_filter(f[..., 1] - np.maximum(f[..., 0], f[..., 2]), 1)
# Un olivo claro se distingue por ser más oscuro que su bancal.
copa = ((luz < 98) | (luz < .86 * gaussian_filter(luz, 14)) & (luz < 135)) & (verde > -16) & libre
t = rasterio.open(d / 'vegetacion.tif'); v = t.read(1).astype('f4')
def alto(a, b):
    lo, la = m.grados(a, b); e, n = transform('EPSG:4258', t.crs, lo, la); r, c = rasterio.transform.rowcol(t.transform, e, n)
    return v[np.clip(np.array(r, int), 0, v.shape[0] - 1), np.clip(np.array(c, int), 0, v.shape[1] - 1)]
sal, tomado = [], np.zeros((h, w), bool)
for radio in (4.2, 2.8, 1.7):
    g = gaussian_filter((copa & ~tomado).astype('f4'), radio * .75)
    for j, i in zip(*np.nonzero((g == maximum_filter(g, int(radio * 3) | 1)) & (g > (.66 if radio > 2 else .52)))):
        k = int(radio * 2)
        if tomado[j, i]: continue
        b = (slice(max(0, j - k), j + k + 1), slice(max(0, i - k), i + k + 1))
        sal.append((i / 2, j / 2, radio, luz[j, i])); tomado[b] = True
a = np.array(sal); va = alto(X + a[:, 0], Z + a[:, 1]); va[(va < 1.5) | (va > 18)] = 0
# El matorral bajo ya lo pinta el terreno: solo copas de más de dos metros.
# Junto a las dos orillas, todas; monte adentro cada vez menos, y las chicas antes.
lejos = np.minimum(np.hypot(X + a[:, 0] - 60, Z + a[:, 1] + 860), np.hypot(X + a[:, 0] + 680, Z + a[:, 1] + 300))
dado = np.random.default_rng(7).random(len(a)); cupo = np.choose(np.digitize(a[:, 2], (2, 4)), (.5, .9, 1.25))
ok = dado < cupo * np.clip(1.15 - lejos / 750, .12, 1)
b = bytearray()
for (i, j, r, l), q in zip(a[ok], va[ok]):
    # Pino solo si es alto y ancho; el resto son olivos, que no pasan de cuatro metros y medio.
    q = max(q, r * 1.25 + .6) if q > 7 and r > 2 else min(4.5, max(q, r * .8 + 1.2))
    b += struct.pack('<HHBBB', round(i * 10), round(j * 10), round(r * 20), round(q * 10), min(255, int(l)))
(m.salida / 'cadaques-arboles.bin').write_bytes(b); print(len(a), ok.sum(), len(b) // 1024, 'KB', np.bincount(np.minimum(18, va[ok]).astype(int)), {r: int((a[ok][:, 2] == r).sum()) for r in (4.2, 2.8, 1.7)})
