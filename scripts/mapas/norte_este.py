"""Relieve de 2 m y foto de Tagomago, sa Conillera y la cala de Benirràs.

python norte_este.py carpeta [tagomago] [conillera] [benirras] [matas] [pinos]

Usa lo que deja descarga.py (`relieve`, `fino` y `foto` de 10-2, 1-3, 1-4 y 6-1)
y el mismo tallado que islotes.py: silueta y cotas del IGN, canales y repisas
de menos de 20 m interpretadas con fotos del sitio. Las dos islas salen como
`fino-*` (src/far-fine.ts) y Benirràs como roca de 2 m (src/far-crags.ts).
`matas` escribe la punta norte de sa Conillera (1-3), que el mapa no tenía,
con las matas de la foto; no hay LiDAR detrás: su altura es estimada.
`pinos` completa el pinar de Benirràs y va después de verde.py y paseos.py."""
import base64, pathlib, struct, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter
from comun import MAPAS, TESELA
from islotes import costa, recorta, talla, tierra
from relieve import relieve2
from teselas import rellena, tono, LUZ

# Oeste, norte, este y sur; fuerza de canales, estratos y lado mayor de la foto.
ZONAS = {
    'tagomago': (19520, -13632, 20896, -12352, .55, .25, 1408),
    'conillera': (-17728, -8448, -16448, -6144, .45, .7, 1536),
    'benirras': (2976, -19808, 3936, -18624, .6, .15, 1184),
}
# El MDT no trae Es Cap Bernat, de 27 m: su planta (OpenStreetMap) solo frena
# al barco, y la peña la dibuja src/norte-este.ts.
BERNAT = [(3191.6, -19008.7), (3188.2, -19004), (3190.7, -18994.7), (3197.3, -18992.2), (3201.1, -18985.6),
          (3208.5, -18982.7), (3214.9, -18984.2), (3213.8, -18994.3), (3204.5, -19004.4), (3199.4, -19002.3)]

def foto(m, d, x0, z0, x1, z1):
    im = Image.new('RGB', (x1 - x0, z1 - z0))
    for c in range((x0 - m.x0) // TESELA, (x1 - m.x0) // TESELA + 1):
        for f in range((z0 - m.z0) // TESELA, (z1 - m.z0) // TESELA + 1):
            a, b = m.esquina(f'{c}-{f}')
            im.paste(Image.open(d / f'{c}-{f}-foto.jpg'), (a - x0, b - z0))
    return im

def zona(m, d, n):
    x0, z0, x1, z1, fuerza, estratos, lado = ZONAS[n]
    r, _ = recorta(m, d, x0, z0, x1, z1)
    suelo = tierra(r)
    if n == 'benirras':
        g = Image.new('1', r.shape[::-1]); ImageDraw.Draw(g).polygon([((x - x0) / 2, (z - z0) / 2) for x, z in BERNAT], fill=1)
        peña = np.asarray(g)
        # La playa baja de 2 m sigue siendo tierra; el oleaje del MDT, no.
        suelo &= ~binary_dilation(peña, iterations=6)
    h = talla(np.where(suelo, r, 0), suelo, fuerza, estratos)
    if n == 'benirras':
        # Arena y explanada, lisas: el tallado es para la roca.
        llano = gaussian_filter(((np.hypot(*np.gradient(gaussian_filter(r, 2), 2)) < .16) & (r < 9)).astype('f4'), 2)
        h = np.where(suelo, h * (1 - llano) + np.maximum(r, .5) * llano, h)
    agua = distance_transform_edt(~suelo) * 2
    if n == 'benirras':
        # El borde de la playa entra en el agua en rampa, no en escalón.
        zz, xx = np.mgrid[0:r.shape[0], 0:r.shape[1]] * 2.; xx += x0; zz += z0
        playa = gaussian_filter(((xx > 3766) & (xx < 3836) & (zz > -18912) & (zz < -18776)).astype('f4'), 2)
        rampa = np.minimum(h, .12 + .085 * distance_transform_edt(suelo) * 2)
        h = h * (1 - playa) + rampa * playa
    s = np.where(suelo, h, -np.minimum(5, .5 + .35 * agua))
    if n == 'benirras': s = np.where(binary_erosion(peña, iterations=2), .4, s)
    b = base64.b64decode(costa.vig2(x0, z0, 2, s))
    nombre = n if n == 'benirras' else 'fino-' + n
    (m.salida / f'{nombre}.bin').write_bytes(b)
    im = foto(m, d, x0, z0, x1, z1)
    k = lado / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    a = 255 * np.clip((np.asarray(im).astype('f4') / 255) ** 2.2 * 1.7, 0, 1) ** (1 / 2.2)
    mar = np.asarray(Image.fromarray(~suelo[:-1, :-1]).resize(im.size))
    a = rellena(a, binary_dilation(mar, iterations=2), (2, 6))
    f = m.salida / f'{nombre}.webp'
    Image.fromarray(np.clip(a, 0, 255).astype('u1')).save(f, quality=66, method=6)
    print(n, s.shape, 'en seco', int(suelo.sum()), 'cima', round(float(s.max()), 1), 'antes', round(float(r.max()), 1),
          len(b) // 1024, 'KB +', f.stat().st_size // 1024, 'KB')

def matas(m, d, t='1-3'):
    azar = np.random.default_rng(13); x0, z0 = m.esquina(t)
    r = relieve2(m, d, t)[:2048, :2048]; suelo = tierra(r)
    f = np.asarray(Image.open(d / f'{t}-foto.jpg')).astype('f4').reshape(2048, 2, 2048, 2, 3).mean((1, 3))
    luz = (f @ np.array([.25, .5, .25], 'f4')) * LUZ['eivissa'] ** (1 / 2.2)
    dentro = distance_transform_edt(suelo) * 2
    bajo = (dentro > 8) & (luz < 108) & (f[..., 0] - f[..., 2] > 3)
    for x, z, q in ((-17075, -8184, 17),):
        zz, xx = np.mgrid[0:2048, 0:2048]; bajo &= np.hypot(xx * 2 + x0 - x, zz * 2 + z0 - z) > q
    densa = gaussian_filter(bajo.astype('f4'), 1)
    c = (densa + azar.uniform(0, .05, densa.shape)).reshape(1024, 2, 1024, 2).transpose(0, 2, 1, 3).reshape(1024, 1024, 4)
    k = c.argmax(2); j, i = np.nonzero(c.max(2) > .36); k = k[j, i]; j, i = j * 2 + k // 2, i * 2 + k % 2
    b = bytearray()
    for a, e in zip(i, j):
        ancho = (1.6 + 2.6 * densa[e, a]) * azar.uniform(.8, 1.25)
        b += struct.pack('<HHBB', int((a * 2 + azar.uniform(0, 2)) * 16), int((e * 2 + azar.uniform(0, 2)) * 16),
                         min(255, round(ancho * 10)), round(10 * max(.7, min(2.4, ancho * .55))))
    (m.salida / f'matas-{t}.bin').write_bytes(b'MAT1' + struct.pack('<I', len(b) // 6) + b)
    for n, k in (('casas', b'CAS1'), ('arboles', b'ARB1'), ('rocas', b'RCA1')): (m.salida / f'{n}-{t}.bin').write_bytes(k + struct.pack('<I', 0))
    im = np.asarray(Image.open(d / f'{t}-foto.jpg').resize((512, 512), Image.LANCZOS)).astype('f4')
    y = np.asarray(Image.fromarray(suelo).resize((512, 512)))
    Image.fromarray(np.clip(rellena(tono(im, LUZ['eivissa']), binary_dilation(~y)), 0, 255).astype('u1')).save(m.salida / f'{t}.webp', quality=58)
    print('matas', t, len(b) // 6)

def pinos(m, d, t='6-1', caja=(2850, -19850, 4350, -18300), tope=9000):
    """Los pinares cerrados de Benirràs, que el LiDAR dejó casi vacíos: copas
    donde la foto es verde y oscura. Su altura se estima por lo tupido."""
    azar = np.random.default_rng(61); x0, z0 = m.esquina(t)
    r = relieve2(m, d, t)[:2048, :2048]; suelo = tierra(r)
    f = np.asarray(Image.open(d / f'{t}-foto.jpg')).astype('f4').reshape(2048, 2, 2048, 2, 3).mean((1, 3))
    luz = (f @ np.array([.25, .5, .25], 'f4')) * LUZ['eivissa'] ** (1 / 2.2)
    verde = ((luz < 120) & (f[..., 1] - f[..., 2] > 8) & (f[..., 1] > f[..., 0] - 5)).astype('f4')
    denso = gaussian_filter(verde, 3); dentro = distance_transform_edt(suelo) * 2
    p = m.salida / f'arboles-{t}.bin'; v = p.read_bytes()
    filas = [v[o:o + 6] for o in range(8, len(v), 6)]
    ocupa = np.zeros((2048, 2048), bool)
    def marca(x, z, q):
        i, j = int(x / 2), int(z / 2); ocupa[max(0, j - q):j + q + 1, max(0, i - q):i + q + 1] = True
    for e in filas: a, b = struct.unpack_from('<HH', e); marca(a / 10, b / 10, 2)
    a, b, c, e = ((np.array(caja) - (x0, z0, x0, z0)) / 2).astype(int)
    j, i = np.nonzero((denso > .34) & (dentro > 14)); k = (i >= a) & (i < c) & (j >= b) & (j < e); j, i = j[k], i[k]
    nuevos = 0
    for q in np.argsort(-(denso[j, i] + azar.uniform(0, .35, len(i)))):
        y, x = j[q], i[q]
        if ocupa[y, x]: continue
        if nuevos == tope: break
        n = denso[y, x]; marca(x * 2, y * 2, 3 if n > .7 else 4); nuevos += 1
        alto = azar.uniform(5.5, 9) if n > .5 else azar.uniform(3.4, 5.6)
        filas.append(struct.pack('<HHBB', round(x * 20 + azar.uniform(0, 19)), round(y * 20 + azar.uniform(0, 19)), round(alto * 4),
                                 min(15, max(0, int((luz[y, x] - 30) / 5))) | int(n > .8) << 5))
    azar.shuffle(filas)
    p.write_bytes(b'ARB1' + struct.pack('<I', len(filas)) + b''.join(filas))
    print('pinos', t, nuevos, 'nuevos de', len(filas))

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]); m = MAPAS['eivissa']
    for n in sys.argv[2:]: {'matas': matas, 'pinos': pinos}[n](m, d) if n in ('matas', 'pinos') else zona(m, d, n)
