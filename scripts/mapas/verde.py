"""Árboles y matas donde los midió el vuelo LiDAR, en los mapas de fuera de Galicia.

python verde.py mapa carpeta [tesela...]

La carpeta lleva T-foto.jpg (descarga.py), T-verde.npy y T-casas.npy (alturas.py)
y el terreno del juego (alturas.mjs). Escribe en public/geodata/<mapa>/:
arboles-T.bin, mismo formato de siempre, con copas de más de 2,8 m, y matas-T.bin:
'MAT1', número y 6 bytes por mata (x y z en 1/16 m, ancho y alto en decímetros).
Lo que otros guiones plantan copa a copa (PROPIO) se queda como está."""
import pathlib, struct, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, maximum_filter
from comun import MAPAS, TESELA

LUZ = {'creus': 1.0, 'eivissa': 1.3, 'brava': 1.0, 'bravasur': 1.0, 'maresme': 1.0, 'barcelona': 1.0, 'garraf': 1.0, 'daurada': 1.0, 'dauradasur': 1.0, 'delta': 1.0}
# Cadaqués, Port de la Selva, Montjoi, Jóncols y el norte de Formentera llevan sus propias copas.
PROPIO = {'creus': [(-1180, -1730, 1100, 700), (-7640, -6464, -6300, -5200), (-4928, 3488, -3840, 4544), (-2752, 3392, -1728, 4288)], 'eivissa': [(600, 13600, 3300, 20800)], 'brava': [], 'bravasur': [], 'maresme': [], 'barcelona': [], 'garraf': [], 'daurada': [], 'dauradasur': [], 'delta': []}
TOPE, MATAS = 15000, 13000
# Lado del cuadro, en celdas de 2 m, donde cabe una copa: los pinares de Begur son cerrados.
JUNTOS = {'creus': 7, 'eivissa': 7, 'brava': 5, 'bravasur': 5, 'maresme': 6, 'barcelona': 6, 'garraf': 6, 'daurada': 6, 'dauradasur': 6, 'delta': 6}

def orilla(m, d, t):
    """Metros hasta el mar en la tesela, cada 4 m."""
    y = np.fromfile(d / 'mapa16.f32', 'f4').reshape(m.fondo // 16, m.ancho // 16)
    x0, z0 = m.esquina(t); i, j, n = (x0 - m.x0) // 16, (z0 - m.z0) // 16, 64
    a = np.pad(y, n, mode='edge')[j:j + 256 + 2 * n, i:i + 256 + 2 * n]
    e = distance_transform_edt(a > 0) * 16
    return np.kron(e[n:-n, n:-n], np.ones((4, 4), 'f4'))

def tesela(q):
    nombre, d, t = q; m = MAPAS[nombre]; azar = np.random.default_rng(int(t.replace('-', '').replace('n', '9')) + 11); x0, z0 = m.esquina(t)
    v, casa = (np.load(d / f'{t}-{k}.npy').astype('f4') for k in ('verde', 'casas'))
    y = np.fromfile(d / f'{t}-juego.f32', 'f4').reshape(1024, 1024).repeat(2, 0).repeat(2, 1)
    mar = orilla(m, d, t).repeat(2, 0).repeat(2, 1)
    f = np.asarray(Image.open(d / f'{t}-foto.jpg')).astype('f4').reshape(2048, 2, 2048, 2, 3).mean((1, 3))
    luz = (f @ np.array([.25, .5, .25], 'f4')) * LUZ[nombre] ** (1 / 2.2)
    libre = ~binary_dilation(casa > 1.8, iterations=1) & (y > 1)
    for a, b, c, e in PROPIO[nombre]:
        i, j, k, l = ((np.array([a - x0, b - z0, c - x0, e - z0])) / 2).astype(int).clip(0, 2048); libre[j:l, i:k] = False
    v = np.where(libre, v, 0); v[v > 22] = 0
    zz, xx = np.mgrid[0:2048, 0:2048]
    sal = []
    # Cerca del mar, copa a copa; monte adentro, rodales.
    suave = gaussian_filter(v, 1.2) + azar.uniform(0, .05, v.shape)
    tupido = gaussian_filter((v > 2.5).astype('f4'), 5)
    pico = (suave == maximum_filter(suave, JUNTOS[nombre])) & (suave > 1.5) & (maximum_filter(v, 3) > 2.8) & (mar < 700)
    alto = maximum_filter(v, 3)
    for j, i in zip(*np.nonzero(pico)): sal.append((mar[j, i] - 15 * alto[j, i], i, j, alto[j, i], 0, tupido[j, i] > .55))
    k = 14; n = 2048 // k; c = n * k; bloque = lambda a: a[:c, :c].reshape(n, k, n, k).transpose(0, 2, 1, 3).reshape(n, n, -1)
    lleno = (bloque(v) > 2.5).mean(2); alta = np.percentile(bloque(v), 85, axis=2)
    for b, a in zip(*np.nonzero((lleno > .38) & (mar[k // 2:c:k, k // 2:c:k] >= 700))):
        sal.append((1e4 + mar[b * k + 7, a * k + 7] - 900 * lleno[b, a], a * k + azar.uniform(4, 10), b * k + azar.uniform(4, 10), alta[b, a], 1, lleno[b, a] > .75))
    cerca = sorted((s for s in sal if not s[4]), key=lambda s: s[0])[:TOPE * 3 // 4]
    todo = cerca + sorted((s for s in sal if s[4]), key=lambda s: s[0])[:TOPE - len(cerca)]
    azar.shuffle(todo)
    b = bytearray()
    for _, i, j, h, rodal, full in todo:
        l = luz[int(j), int(i)]
        b += struct.pack('<HHBB', round(i * 20 + 10), round(j * 20 + 10), min(255, round(h * 4)), min(15, max(0, int((l - 30) / 5))) | int(rodal) << 4 | int(full) << 5)
    p = m.salida / f'arboles-{t}.bin'
    if p.exists():
        v0 = p.read_bytes()
        for o in range(8, len(v0), 6):
            a, c = struct.unpack_from('<HH', v0, o)
            if any(w < x0 + a / 10 < e and n < z0 + c / 10 < s for w, n, e, s in PROPIO[nombre]): b += v0[o:o + 6]
    p.write_bytes(b'ARB1' + struct.pack('<I', len(b) // 6) + b)
    # Matas: lo verde y bajo del vuelo y, donde no lo ve, lo más oscuro que su entorno.
    verdor = f[..., 1] - np.maximum(f[..., 0] * .97, f[..., 2])
    oscuro = (luz < .80 * gaussian_filter(luz, 8)) & (luz < 112) & (f[..., 0] - f[..., 2] > 2) & (verdor > -7)
    # Matorral cerrado: oscuro todo él, sin contraste con lo de al lado.
    oscuro |= (luz < (108 if nombre == 'eivissa' else 90)) & (f[..., 0] - f[..., 2] > 5) & (verdor > -5)
    # La sombra de la orilla y el agua somera también son oscuras.
    agua = gaussian_filter(f[..., 2] - f[..., 0], 1) > -3
    bajo = libre & ~binary_dilation(agua & (mar < 60), iterations=3) & (v < 2.8) & ((v > .45) & (luz < 140) | oscuro) & (mar < 380)
    densa = gaussian_filter(bajo.astype('f4'), 1)
    # Una por cuadro de 4 m, en su punto más tupido.
    c = (densa + azar.uniform(0, .05, densa.shape)).reshape(1024, 2, 1024, 2).transpose(0, 2, 1, 3).reshape(1024, 1024, 4)
    k = c.argmax(2); j, i = np.nonzero(c.max(2) > .36); k = k[j, i]; j, i = j * 2 + k // 2, i * 2 + k % 2
    r = mar[j, i]
    # Todas junto al agua; cuesta arriba, cada vez menos y más anchas.
    gana = azar.random(len(i)) ** (1 / np.clip(densa[j, i] * np.exp(-r / 110), .02, 1)); orden = np.argsort(-gana)[:MATAS]
    b = bytearray()
    for q in np.sort(orden):
        a, c = i[q], j[q]; ancho = (1.6 + 2.6 * densa[c, a]) * azar.uniform(.8, 1.25) * (1 + r[q] / 500); h = max(.7, min(2.8, max(v[c, a], ancho * .55)))
        b += struct.pack('<HHBB', int((a * 2 + azar.uniform(0, 2)) * 16), int((c * 2 + azar.uniform(0, 2)) * 16), min(255, round(ancho * 10)), round(h * 10))
    (m.salida / f'matas-{t}.bin').write_bytes(b'MAT1' + struct.pack('<I', len(b) // 6) + b)
    return f'{t}: {len(todo)} copas ({len(cerca)} sueltas), {len(b) // 6} matas de {len(i)}'

if __name__ == '__main__':
    m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
    l = sys.argv[3:] or sorted(p.name[:-10] for p in d.glob('*-verde.npy'))
    with ProcessPoolExecutor(4) as p:
        for s in p.map(tesela, [(m.nombre, d, t) for t in l]): print(s, flush=True)
