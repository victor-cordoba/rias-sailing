"""Peñas con forma de animal de Tudela y Culip: es Camell, es Conill y la Foca.

python animales.py   -> public/geodata/creus/animales.bin

El contorno se trazó a mano mirando fotos de Wikimedia Commons (Parc Natural del
Cap de Creus, 081, 163 y 140), que no se incluyen. El grueso, las oquedades y el
reverso son inventados. Coordenadas del contorno en píxeles de esas fotos.

Formato ANI1, por pieza: uint16 vértices y triángulos; int16 x, y, z en cm;
uint8 sombra y liquen por vértice; uint16 índices."""
import struct
import numpy as np, fast_simplification
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates, zoom
from skimage.measure import marching_cubes
from comun import MAPAS

PIEZAS = {
    # contorno, metros por píxel, semigrueso, tajos (x0,y0,x1,y1,hondo) y huecos (x,y,radio m,cara)
    'camell': dict(
        p=[(420, 330), (426, 270), (430, 215), (436, 185), (452, 165), (457, 158), (467, 160), (486, 150), (497, 140), (512, 146), (535, 138), (556, 136), (575, 130), (596, 134), (606, 148), (614, 155),
           (632, 157), (650, 163), (664, 170), (667, 182), (667, 198), (660, 200), (648, 193), (640, 180), (624, 181), (622, 200), (626, 222), (640, 244), (648, 262), (654, 292), (662, 330)],
        k=.042, g=3.3, tajos=[(563, 150, 578, 320, .5), (590, 180, 596, 320, .35), (522, 170, 540, 260, .35), (470, 190, 472, 320, .3)],
        huecos=[(500, 275, 1.1, 1), (612, 260, .7, 1), (540, 220, .8, -1), (600, 300, .6, 1)], estria=1),
    'conill': dict(
        p=[(96, 322), (92, 304), (104, 305), (122, 312), (128, 334), (146, 312), (152, 306), (140, 290), (146, 284), (166, 288), (196, 312), (230, 336), (252, 342), (226, 312), (214, 284), (220, 262), (214, 246), (206, 236), (218, 238), (240, 222), (262, 200),
           (286, 184), (326, 180), (336, 166), (400, 158), (442, 170), (446, 184), (530, 194), (560, 212), (574, 206), (558, 170), (522, 160), (516, 148), (548, 142), (570, 156), (590, 142), (606, 146), (614, 156), (630, 138), (662, 134), (712, 146), (776, 178), (832, 236), (842, 264), (826, 282), (792, 304), (760, 296), (748, 326), (716, 332),
           (676, 360), (656, 382), (640, 372), (606, 380), (600, 410), (610, 470), (590, 520), (300, 520), (262, 470), (246, 448), (222, 432), (198, 444), (150, 432), (122, 398), (116, 368), (96, 346)],
        k=.0085, g=1.15, tajos=[(350, 210, 556, 394, .32), (230, 335, 420, 500, .22), (596, 180, 560, 400, .22), (612, 165, 710, 320, .24), (640, 190, 720, 260, .16)],
        huecos=[(390, 320, .42, 1), (748, 205, .30, 1), (775, 215, .26, 1), (144, 346, .2, 1), (500, 300, .2, 1), (470, 225, .5, 1), (196, 440, .16, 1), (330, 260, .3, -1), (560, 330, .4, -1)], estria=0),
    'foca': dict(
        p=[(166, 222), (168, 204), (184, 198), (206, 206), (222, 198), (262, 192), (286, 206), (300, 224), (330, 230), (376, 244), (400, 262), (424, 250), (446, 266), (500, 266), (560, 250), (604, 242), (644, 234), (680, 236), (730, 258), (772, 290), (800, 300), (820, 326), (806, 352), (778, 372), (744, 376),
           (700, 380), (640, 440), (590, 520), (190, 520), (150, 420), (60, 380), (80, 348), (150, 338), (232, 330), (250, 322), (222, 284), (210, 254), (186, 256), (184, 238), (172, 242)],
        k=.0095, g=1.35, tajos=[(290, 352, 560, 320, .2), (560, 320, 720, 372, .3), (262, 250, 300, 210, .12)],
        huecos=[(262, 320, .38, 1), (782, 330, .22, 1), (380, 300, .3, 1), (600, 420, .4, 1), (420, 300, .5, -1)], estria=0)}

def nube(forma, paso, azar):
    f = [max(4, int(n / paso) + 4) for n in forma]
    a = zoom(azar.standard_normal(f), [n / (q - 3) for n, q in zip(forma, f)], order=3)[tuple(slice(0, n) for n in forma)]
    return a / a.std()

def pieza(nombre, q, caras):
    azar = np.random.default_rng(len(nombre) * 31); p = np.array(q['p'], float); k = q['k']
    cx, base = p[:, 0].mean(), 330 if nombre == 'camell' else 520
    v = max(np.ptp(p[:, 0]), np.ptp(p[:, 1])) * k / 120; margen = 10
    W = int(np.ptp(p[:, 0]) * k / v) + 2 * margen; H = int(np.ptp(p[:, 1]) * k / v) + 2 * margen; D = int(2 * q['g'] * 1.25 / v) + 2 * margen
    px = lambda x: (x - p[:, 0].min()) * k / v + margen
    py = lambda y: (y - p[:, 1].min()) * k / v + margen
    im = Image.new('1', (W, H)); ImageDraw.Draw(im).polygon([(px(x), py(y)) for x, y in p], fill=1)
    m = np.asarray(im); d = (distance_transform_edt(m) - distance_transform_edt(~m)) * v
    d = gaussian_filter(d, .8)
    # Canto redondo hasta un semigrueso propio de cada punto: las orejas salen finas.
    ancho = np.minimum(q['g'], 1.15 * gaussian_filter(np.where(m, distance_transform_edt(m), 0) * v, 4) + .25 * q['g'])
    t = np.clip(d / np.maximum(ancho, .05), 0, 1); T = np.where(d > 0, ancho * np.sqrt(1 - (1 - t) ** 2), d)
    Y, X = np.mgrid[0:H, 0:W]
    frente = np.zeros((H, W))
    for a, b, c, e, h in q['tajos']:
        ax, ay, bx, by = px(a), py(b), px(c), py(e); l2 = (bx - ax) ** 2 + (by - ay) ** 2
        u = np.clip(((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / l2, 0, 1)
        r = np.hypot(ax + u * (bx - ax) - X, ay + u * (by - ay) - Y) * v
        frente += h * np.exp(-(r / (.3 * h + .03)) ** 2)
    z = (np.arange(D) - D / 2) * v
    F = T[..., None] - np.abs(z) - frente[..., None] * np.where(z > 0, 1, .6)
    s = q['g']; forma = (H, W, D)
    rugoso = .060 * s * nube(forma, s * .9 / v, azar) + .034 * s * nube(forma, s * .35 / v, azar) + .016 * s * nube(forma, s * .13 / v, azar)
    if q['estria']: rugoso += .05 * s * np.sin(X / (.55 / v) + 3 * nube((H, W), 30, azar))[..., None] * np.clip((Y - H * .25) / H * 3, 0, 1)[..., None]
    F = F - np.abs(rugoso) * 1.2 + .03 * s
    for x, y, r, cara in q['huecos']:
        i, j = int(np.clip(px(x), 0, W - 1)), int(np.clip(py(y), 0, H - 1)); z0 = cara * (T[j, i] + r * .25)
        F = np.minimum(F, np.sqrt(((X - i)[..., None] * v) ** 2 + ((Y - j)[..., None] * v) ** 2 + (z - z0) ** 2) - r)
    F[:1] = F[-1:] = -1; F[:, :1] = F[:, -1:] = -1; F[..., :1] = F[..., -1:] = -1
    V, C, _, _ = marching_cubes(gaussian_filter(F, .6), 0)
    V, C = fast_simplification.simplify(V.astype('f4'), C.astype('i4'), target_count=caras)
    # Sombra de las oquedades: cuánto macizo hay alrededor de cada vértice.
    lleno = gaussian_filter((F > 0).astype('f4'), .16 * s / v)
    sombra = np.clip(1.35 - 1.05 * map_coordinates(lleno, V.T, order=1), .3, 1)
    alto = 1 - V[:, 0] / H
    liquen = np.clip(.5 + .6 * map_coordinates(nube(forma, s * .6 / v, azar), V.T, order=1), 0, 1) * np.clip(alto * 1.5 - .2, 0, 1)
    x, y, zz = (V[:, 1] - px(cx)) * v, (py(base) - V[:, 0]) * v, (V[:, 2] - D / 2) * v
    P = np.stack([x, y, zz], 1)
    n = np.cross(P[C[:, 1]] - P[C[:, 0]], P[C[:, 2]] - P[C[:, 0]]); g = (n * (P[C[:, 0]] - P.mean(0))).sum()
    if g < 0: C = C[:, ::-1]
    print(nombre, len(P), 'vértices', len(C), 'caras', np.round(P.min(0), 1), np.round(P.max(0), 1))
    return (struct.pack('<HH', len(P), len(C)) + np.round(P * 100).astype('<i2').tobytes() +
            np.round(np.stack([sombra, liquen], 1) * 255).astype('u1').tobytes() + C.astype('<u2').tobytes())

if __name__ == '__main__':
    f = MAPAS['creus'].salida / 'animales.bin'
    f.write_bytes(b'ANI1' + b''.join(pieza(n, q, 9000) for n, q in PIEZAS.items()))
    print(f.stat().st_size // 1024, 'KB')
