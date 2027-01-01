"""Roca del Cap de Creus, s'Encalladora y Tudela a 2 m, y altura de las casas
de Port de la Selva.

python creus_norte.py carpeta cabo|tudela|port|grifeu|castellar|colera|portbou -> public/geodata/creus/<zona>.bin y .webp
python creus_norte.py carpeta selva             -> alturas en casas-2-1.bin y copas en arboles-2-1.bin
python creus_norte.py carpeta fondo             -> agua al pie de la roca en fondo.webp (hace falta el relieve de las dos zonas)

Relieve: LiDAR del ICGC, CC BY 4.0. Foto: PNOA del IGN, CC BY 4.0 scne.es. La
pendiente bajo el agua es inventada y solo sitúa la orilla."""
import base64, io, pathlib, struct, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio.warp
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, label, map_coordinates, maximum_filter
from comun import MAPAS, TESELA
from descarga import foto
from icgc import L, mosaico
from relieve import costa
from teselas import rellena, tono

m = MAPAS['creus']
# Esquina noroeste, ancho y fondo: múltiplos de 32 m, como el relieve general.
ZONAS = {'cabo': (1984, -4512, 1312, 1408), 'tudela': (256, -5056, 1728, 736), 'selva': (-7168, -6464, 1024, 1024),
         'port': (-7040, -6464, 416, 704),
         # Norte: playas y peñas de Grifeu, el Castellar de Llançà, Colera y Portbou.
         'grifeu': (-10784, -10912, 448, 608), 'castellar': (-10016, -9856, 256, 256),
         'colera': (-10720, -13760, 800, 704), 'portbou': (-10304, -16224, 768, 704),
         # Sur: caliza del Montgrí y las Medes, que dibuja cliffs.ts (creus_sur.py).
         'castell': (-7584, 22016, 1152, 1728), 'barra': (-6752, 24192, 928, 1664), 'medes': (-5472, 25856, 928, 1376)}
PIXEL = .64

def utm(x, z):
    lon, lat = m.grados(x.ravel(), z.ravel())
    e, n = rasterio.warp.transform('EPSG:4258', 'EPSG:25831', lon, lat)
    return np.array(e).reshape(x.shape), np.array(n).reshape(x.shape)

def cotas(d, zona, capa, paso):
    """Cotas de la zona en la cuadrícula del juego; NaN en el mar."""
    x, z, a, b = ZONAS[zona]
    E, N = utm(*np.meshgrid(np.arange(x, x + a + .1, paso), np.arange(z, z + b + .1, paso)))
    f = lambda v: int(np.floor(v / L)) * L
    e0, n0, e1, n1 = f(E.min() - 4), f(N.min() - 4), f(E.max() + 4) + L, f(N.max() + 4) + L
    A = mosaico(capa, e0, n0, e1, n1, d / f'icgc-{zona}-{capa}.npy')
    v, q = ~np.isnan(A), [n1 - N - .5, E - e0 - .5]
    s, p = (map_coordinates(k, q, order=1, mode='nearest') for k in (np.where(v, A, 0), v.astype('f4')))
    return np.where(p > .5, s / np.maximum(p, .01), np.nan)

def aerea(d, zona):
    f = d / f'pnoa-{zona}.png'
    x, z, a, b = ZONAS[zona]
    w, h = round(a / PIXEL), round(b / PIXEL)
    if not f.exists():
        im = Image.new('RGB', (w, h))
        def uno(q):
            i, j = q
            p, r = min(w - i, 800), min(h - j, 800)
            im.paste(foto(m, x + i * PIXEL, z + j * PIXEL, p * PIXEL, r * PIXEL, p, r), (i, j))
        with ThreadPoolExecutor(6) as p: list(p.map(uno, [(i, j) for j in range(0, h, 800) for i in range(0, w, 800)]))
        im.save(f)
    return np.asarray(Image.open(f)).astype('f4')

def roca(d, zona):
    x, z, a, b = ZONAS[zona]
    im = aerea(d, zona)
    suelo, todo = cotas(d, zona, 'suelo', 1), cotas(d, zona, 'todo', 1)
    # El suelo del LiDAR pierde las peñas más tiesas. Se recuperan del modelo
    # con todo, salvo donde la foto enseña verde: ahí son matas.
    j, i = np.meshgrid(*(np.minimum(np.arange(n) / PIXEL, k - 1) for n, k in zip(suelo.shape, im.shape)), indexing='ij')
    R, G, B = (map_coordinates(gaussian_filter(im[..., c], 1.5), [j, i], order=1, mode='nearest') for c in range(3))
    pena = (todo - suelo > .6) & (G < np.maximum(R, B) + 2)
    pena = binary_opening(pena, np.ones((2, 2)))
    if zona == 'cabo':
        # El faro y el restaurante los pone el juego.
        X, Z = np.meshgrid(x + np.arange(suelo.shape[1]), z + np.arange(suelo.shape[0]))
        pena &= ~((X > 2425) & (X < 2585) & (Z > -3830) & (Z < -3725))
    elif zona == 'tudela':
        # Es Camell es una pieza aparte (animales.py): se quita del suelo la
        # peña de poniente y se deja la compañera, a levante.
        X, Z = np.meshgrid(x + np.arange(suelo.shape[1]), z + np.arange(suelo.shape[0]))
        camell = (X < 915) & (np.hypot((X - 909) / 7, (Z + 4500.5) / 7) < 1)
        pena &= ~((X < 915) & (np.hypot(X - 906, Z + 4500) < 13))
    else: pena[:] = False
    h = np.where(pena, todo, suelo)
    if zona == 'tudela': h = np.where(camell, np.minimum(h, 50 - .35 * (Z + 4501)), h)
    mar = ~(h > .12)
    n, k = label(~mar); area = np.bincount(n.ravel()); mar |= area[n] < 7
    # El borde de los muelles lo pone una pared: el suelo se queda detrás.
    if zona == 'port': mar = binary_dilation(mar, iterations=2)
    prof = distance_transform_edt(mar)
    h = np.where(mar, -np.minimum(4, .35 + .5 * prof), np.maximum(h, .35))
    s = gaussian_filter(h, .3 if zona == 'port' else .65)[::2, ::2]
    s = np.where(~mar[::2, ::2], np.maximum(s, .15), np.minimum(s, -.1))
    p = m.salida / f'{zona}.bin'; p.write_bytes(base64.b64decode(costa.vig2(x, z, 2, s)))
    # Foto con el hueco de cada grieta un poco más oscuro.
    lleno = np.where(mar, 0, h); hondo = np.clip(1 + .13 * (lleno - gaussian_filter(lleno, 3)), .72, 1.16)
    jj, ii = np.meshgrid(np.arange(im.shape[0]) * PIXEL, np.arange(im.shape[1]) * PIXEL, indexing='ij')
    hondo = map_coordinates(hondo, [jj, ii], order=1, mode='nearest')
    agua = map_coordinates(mar.astype('f4'), [jj, ii], order=1, mode='nearest') > .3
    espuma = binary_dilation(agua, iterations=9) & (im.min(2) > 175) & (np.ptp(im, axis=2) < 24)
    q = rellena(tono(im, 1) * hondo[..., None], agua | binary_dilation(espuma, iterations=2))
    f = m.salida / f'{zona}.webp'; Image.fromarray(np.clip(q, 0, 255).astype('u1')).save(f, quality=62, method=6)
    print(zona, s.shape, 'agua', round(float(mar.mean()), 2), 'cima', round(float(s.max()), 1), p.stat().st_size // 1024, 'KB, foto', f.stat().st_size // 1024, 'KB', q.shape)

def casas(d):
    """Altura medida de cada casa: techo del LiDAR sobre el suelo de alrededor."""
    x0, z0, a, b = ZONAS['selva']
    suelo, todo = np.nan_to_num(cotas(d, 'selva', 'suelo', 1)), np.nan_to_num(cotas(d, 'selva', 'todo', 1))
    p = m.salida / 'casas-2-1.bin'; v = bytearray(p.read_bytes()); tx, tz = m.esquina('2-1'); n = 0
    for i in range(struct.unpack_from('<I', v, 4)[0]):
        o = 8 + 10 * i; X, Z, w, e, g, h = struct.unpack_from('<HHBBBB', v, o)
        x, z = tx + X / 10 - x0, tz + Z / 10 - z0
        if not (12 < x < a - 12 and 12 < z < b - 12): continue
        t = g / 256 * np.pi
        U, V = np.meshgrid(np.linspace(-.32, .32, 7) * w / 2, np.linspace(-.32, .32, 7) * e / 2)
        c = map_coordinates(todo - suelo, [(z + np.sin(t) * U + np.cos(t) * V).ravel(), (x + np.cos(t) * U - np.sin(t) * V).ravel()], order=1)
        alto = float(np.median(c))
        if alto < 2.2: continue
        v[o + 7] = min(255, round(min(22, alto) * 4)); n += 1
        # La teja, del tono de las fotos desde el mar: el vuelo la quema.
        q, = struct.unpack_from('<H', v, o + 8); R, G, B = (q >> 11) * 8.2, (q >> 5 & 63) * 4.05, (q & 31) * 8.2
        if R - B > 16 and R > 165: struct.pack_into('<H', v, o + 8, *[int(155 * R / 255 + 8) >> 3 << 11 | int(118 * G / 255 + 8) >> 2 << 5 | int(96 * B / 255 + 6) >> 3])
    p.write_bytes(v); print('casas medidas', n)

def pinos(d):
    """Una copa por cada cima verde del LiDAR, en lugar de las estimadas."""
    x0, z0, a, b = ZONAS['selva']; im = aerea(d, 'selva')
    c = np.nan_to_num(cotas(d, 'selva', 'todo', 1) - cotas(d, 'selva', 'suelo', 1))
    j, i = np.meshgrid(*(np.minimum(np.arange(n) / PIXEL, k - 1) for n, k in zip(c.shape, im.shape)), indexing='ij')
    R, G, B = (map_coordinates(gaussian_filter(im[..., q], 1.5), [j, i], order=1, mode='nearest') for q in range(3))
    s = gaussian_filter(np.where((G > R - 9) & (G > B + 5) & (c < 20), c, 0), 1)
    f, e = np.nonzero((s == maximum_filter(s, 5)) & (s > 1.9))
    p = m.salida / 'arboles-2-1.bin'; v = p.read_bytes(); tx, tz = m.esquina('2-1')
    viejas = [v[8 + 6 * k:14 + 6 * k] for k in range(struct.unpack_from('<I', v, 4)[0])]
    def fuera(q):
        X, Z = struct.unpack_from('<HH', q); X, Z = tx + X / 10 - x0, tz + Z / 10 - z0
        return not (0 <= X <= a and 0 <= Z <= b)
    nuevas = [struct.pack('<HHBB', round((x0 + x - tx) * 10), round((z0 + z - tz) * 10), min(255, round(min(14, s[z, x] * 1.15 + .5) * 4)),
                          min(15, max(0, int((((R + 2 * G + B) / 4)[z, x] - 30) / 5)))) for z, x in zip(f, e)]
    l = [q for q in viejas if fuera(q)] + nuevas
    l = [l[k] for k in np.random.default_rng(3).permutation(len(l))]
    p.write_bytes(b'ARB1' + struct.pack('<I', len(l)) + b''.join(l)); print('copas', len(nuevas), 'de', len(l))

def fondo(d):
    """Al pie de los acantilados, agua honda sobre roca: retoca fondo.webp ahí.

    Lee del original del mapa (fondo.py), así que repetirlo no cambia nada."""
    f = m.salida / 'fondo.webp'; base = d / 'fondo-antes.webp'
    if not base.exists(): base.write_bytes(f.read_bytes())
    im = np.asarray(Image.open(f).convert('RGB')).astype('f4').copy(); viejo = np.asarray(Image.open(base).convert('RGB')).astype('f4')
    for zona in ('cabo', 'tudela'):
        x, z, a, b = ZONAS[zona]
        seco = np.isfinite(cotas(d, zona, 'suelo', 1))[:b, :a]
        o = distance_transform_edt(~seco) - distance_transform_edt(seco)
        o = o.reshape(b // 16, 16, a // 16, 16).mean((1, 3))
        q = slice((z - m.z0) // 16, (z - m.z0 + b) // 16), slice((x - m.x0) // 16, (x - m.x0 + a) // 16)
        l = np.maximum(o, 0); r, g, _ = np.moveaxis(viejo[q], -1, 0)
        honda = np.maximum((r / 255) ** 2 * 40, .42 * np.minimum(l, 24) + .05 * l)
        nuevo = np.stack([255 * np.sqrt(np.clip(honda / 40, 0, 1)), g * .22, np.clip(o + 128, 0, 255)], -1)
        j, i = np.indices(o.shape); w = np.clip(np.minimum.reduce([i, j, o.shape[1] - 1 - i, o.shape[0] - 1 - j]) / 4, 0, 1)[..., None]
        im[q] = viejo[q] * (1 - w) + nuevo * w
    Image.fromarray(np.round(im).astype('u1')).save(f, lossless=True, method=6); print('fondo', f.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1])
    for q in sys.argv[2:]: fondo(d) if q == 'fondo' else (casas(d), pinos(d)) if q == 'selva' else roca(d, q)
