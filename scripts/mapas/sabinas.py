"""Sabinas y matorral de Espalmador y el norte de Formentera, copa a copa.

python sabinas.py carpeta

Lee osm.json de la carpeta (osm.py) y la ortofoto PNOA del IGN (CC BY 4.0
scne.es), que baja a 1 m por píxel. Cada mata oscura en tierra se cubre con
copas de su anchura. Salida: public/geodata/eivissa/sabinas.bin, con 5 bytes por
copa: x y z en cuartos de metro desde (600, 13600) y radio en decímetros.
Quita de los arboles-*.bin los pinos supuestos de ese rectángulo, y de los
rocas-*.bin las que caían sobre la arena de las playas o tierra adentro."""
import json, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from comun import MAPAS
from descarga import foto

X0, Z0, ANCHO, FONDO = 600, 13600, 2700, 7200
m, d = MAPAS['eivissa'], pathlib.Path(sys.argv[1])
f = d / 'sabinas.png'
if not f.exists():
    im = Image.new('RGB', (ANCHO, FONDO))
    for j in range(0, FONDO, 1800): im.paste(foto(m, X0, Z0 + j, ANCHO, 1800, ANCHO, 1800), (0, j))
    im.save(f)
a = np.asarray(Image.open(f)).astype('f4')
lienzo = Image.new('L', (ANCHO, FONDO)); pinta = ImageDraw.Draw(lienzo)
for q in json.loads((d / 'osm.json').read_text()):
    if q['t'].get('natural') == 'coastline': pinta.line([(x - X0, z - Z0) for x, z in q['p']], fill=1, width=2)
marca, _ = nd.label(np.asarray(lienzo) == 0)
mar = np.isin(marca, [marca[5, 5], marca[5, -5], marca[3000, 5], marca[1500, -10]])
tierra = nd.distance_transform_edt(~mar) > 13
luz = a @ np.array([.3, .59, .11], 'f4')
oscuro = tierra & (luz < 97) & (a[..., 0] - a[..., 2] > 0) & (a[..., 0] - a[..., 1] < 12)
oscuro = nd.binary_opening(oscuro)
# De la mata más ancha a la más estrecha; cada copa borra lo que cubre.
copas, queda = [], oscuro.copy()
for r in (6, 4.6, 3.4, 2.4, 1.7):
    dt = nd.distance_transform_edt(queda)
    y, x = np.nonzero(dt >= r * .8)
    for k in np.argsort(-dt[y, x], kind='stable'):
        i, j = y[k], x[k]
        if not queda[i, j]: continue
        n = int(np.ceil(1.25 * r))
        u, v = np.ogrid[-n:n + 1, -n:n + 1]
        t = queda[max(0, i - n):i + n + 1, max(0, j - n):j + n + 1]
        t &= ~((u * u + v * v <= (1.25 * r) ** 2)[max(0, n - i):max(0, n - i) + t.shape[0], max(0, n - j):max(0, n - j) + t.shape[1]])
        copas.append((j, i, r))
dato = b'SAB1' + struct.pack('<I', len(copas)) + b''.join(struct.pack('<HHB', 4 * x + 2, 4 * y + 2, round(10 * r)) for x, y, r in copas)
(m.salida / 'sabinas.bin').write_bytes(dato)
print(len(copas), 'copas', len(dato) // 1024, 'KB')
for t in ('5-10', '6-10', '5-11'):
    p = m.salida / f'arboles-{t}.bin'; b = p.read_bytes()
    w, n = m.esquina(t)
    l = [b[i:i + 6] for i in range(8, len(b), 6)]
    fuera = lambda s: not (X0 < w + s[0] / 10 < X0 + ANCHO and Z0 < n + s[1] / 10 < Z0 + FONDO)
    l = [s for s in l if fuera(struct.unpack_from('<HH', s))]
    p.write_bytes(b[:4] + struct.pack('<I', len(l)) + b''.join(l)); print(t, len(l))
# Arena: las playas dibujadas y, en la lengua de es Trucadors, lo que no es orilla.
arena = Image.new('L', (ANCHO, FONDO)); pinta = ImageDraw.Draw(arena)
for q in json.loads((d / 'osm.json').read_text()):
    if q['t'].get('natural') == 'beach' and len(q['p']) > 2: pinta.polygon([(x - X0, z - Z0) for x, z in q['p']], fill=1)
arena = nd.binary_dilation(np.asarray(arena) > 0, iterations=14)
arena[2400:6900, 1100:] |= (nd.distance_transform_edt(~mar) > 22)[2400:6900, 1100:]
arena[3400:4900, 1290:] = True
for t in ('5-9', '5-10', '6-9', '6-10', '5-11'):
    p = m.salida / f'rocas-{t}.bin'; b = p.read_bytes()
    w, n = m.esquina(t)
    def queda_roca(s):
        x, z = struct.unpack_from('<HH', s); j, i = int(w + x / 10 - X0), int(n + z / 10 - Z0)
        return not (0 <= j < ANCHO and 0 <= i < FONDO and arena[i, j])
    l = [b[i:i + 5] for i in range(8, len(b), 5)]; k = [s for s in l if queda_roca(s)]
    p.write_bytes(b[:4] + struct.pack('<I', len(k)) + b''.join(k)); print('rocas', t, len(l), len(k))
