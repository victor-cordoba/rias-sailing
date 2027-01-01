"""Relieve de 2 m y foto propia de un islote o de un tramo de costa de Ibiza.

python islotes.py carpeta nombre [nombre...]

Parte del MDT02 y de la foto que deja descarga.py (`fino` y `foto` de cada
tesela que toca). El vuelo ve las paredes desde arriba y las entrega lisas:
las canales y los salientes de menos de 20 m son una interpretación hecha
mirando fotos del sitio. La silueta y las cotas son las del IGN. Lo usa
src/far-fine.ts."""
import base64, pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt, gaussian_filter, label, map_coordinates
from comun import MAPAS, TESELA
from relieve import costa, relieve2
from teselas import rellena

# Oeste, norte, este y sur en metros del juego; fuerza de canales y estratos.
ZONAS = {
    'vedra': (-19264, 5312, -16768, 6432, 1.0, 0),
    'bosc': (-16960, -5856, -16384, -5152, .35, 1),
    'espartar': (-19264, -4512, -17952, -4000, .7, .6),
    'bledes': (-21792, -6848, -20960, -5248, .5, .5),
    'comte': (-16960, -5056, -16064, -4160, .3, .8),
}

def ruido(forma, escala, semilla):
    """Ruido suave de media cero y amplitud cercana a uno."""
    g = np.random.default_rng(semilla)
    h, w = (int(n / escala) + 4 for n in forma)
    f, c = np.meshgrid(np.arange(forma[0]) / escala + 1, np.arange(forma[1]) / escala + 1, indexing='ij')
    return map_coordinates(g.uniform(-1, 1, (h, w)), (f, c), order=3)

def recorta(m, d, x0, z0, x1, z1):
    """Relieve a 2 m, con el vértice final, y foto a 2 m por píxel."""
    w, h = (x1 - x0) // 2 + 1, (z1 - z0) // 2 + 1
    r, im = np.zeros((h, w), 'f4'), np.zeros((h - 1, w - 1, 3), 'u1')
    for c in range((x0 - m.x0) // TESELA, (x1 - m.x0) // TESELA + 1):
        for f in range((z0 - m.z0) // TESELA, (z1 - m.z0) // TESELA + 1):
            t = f'{c}-{f}'; x, z = m.esquina(t)
            a = relieve2(m, d, t)[:2048, :2048]
            b = np.asarray(Image.open(d / f'{t}-foto.jpg').resize((2048, 2048), Image.LANCZOS))
            i, j = (x - x0) // 2, (z - z0) // 2
            for destino, origen in ((r, a), (im, b)):
                H, W = destino.shape[:2]
                i0, i1, j0, j1 = max(0, i), min(W, i + 2048), max(0, j), min(H, j + 2048)
                if i0 < i1 and j0 < j1: destino[j0:j1, i0:i1] = origen[j0 - j:j1 - j, i0 - i:i1 - i]
    return r, im.astype('f4')

def tierra(r):
    """El MDT trae oleaje: solo es tierra lo que toca algo de más de 2,2 m."""
    l, n = label(r > .75)
    alto = np.zeros(n + 1, bool); alto[np.unique(l[r > 2.2])] = True; alto[0] = False
    return alto[l]

def talla(r, suelo, fuerza, estratos):
    """Canales verticales en las paredes, rotura en las laderas y repisas."""
    forma = r.shape
    s = gaussian_filter(r, 2); gz, gx = np.gradient(s, 2)
    cuesta = np.hypot(gx, gz)
    pared = np.clip((cuesta - .75) / .9, 0, 1) * fuerza
    orilla = np.clip(distance_transform_edt(suelo) * 2 / 10, 0, 1)
    # Mover el punto que se lee talla la pared de arriba abajo, como el agua.
    canal = lambda e, q: 1 - 2 * np.abs(ruido(forma, e, q)) ** .7
    dx = 5 * canal(21, 1) + 3 * canal(8, 3) + 1.5 * ruido(forma, 3, 5)
    dz = 5 * canal(21, 2) + 3 * canal(8, 4) + 1.5 * ruido(forma, 3, 6)
    # Hay paredes lisas y paredes muy rotas.
    dx, dz = (v * np.clip(.65 + .7 * ruido(forma, 45, 11), .15, 1.3) for v in (dx, dz))
    f, c = np.mgrid[0:forma[0], 0:forma[1]].astype('f4')
    p = gaussian_filter(pared, 2) * orilla
    h = map_coordinates(r, (f + dz * p / 2, c + dx * p / 2), order=1, mode='nearest')
    rota = np.clip((cuesta - .22) / .5, 0, 1) * orilla * (.35 + .65 * fuerza)
    h += rota * (1.3 * canal(9, 7) + 1.2 * canal(4, 12) + .8 * ruido(forma, 2.2, 8) - .2)
    if np.any(estratos):
        # Bancos de arenisca: escalones de unos 2,4 m en lo empinado.
        q = h / 2.4 + .5 * ruido(forma, 40, 9); base = np.floor(q); u = q - base
        k = np.clip((cuesta - .3) / .5, 0, 1) * estratos * orilla
        h += 2.4 * (np.clip((u - .5) * 3 + .5, 0, 1) - u) * k
    return np.where(suelo, np.maximum(h, .5), 0)

def zona(m, d, n):
    x0, z0, x1, z1, fuerza, estratos = ZONAS[n]
    r, im = recorta(m, d, x0, z0, x1, z1)
    suelo = tierra(r)
    h = talla(np.where(suelo, r, 0), suelo, fuerza, estratos)
    # Cae a pico bajo el agua: el fondo lo dibuja el mar.
    agua = distance_transform_edt(~suelo) * 2
    s = np.where(suelo, h, -np.minimum(5, .5 + .35 * agua))
    b = base64.b64decode(costa.vig2(x0, z0, 2, s))
    (m.salida / f'fino-{n}.bin').write_bytes(b)
    lin = (im / 255) ** 2.2 * 1.7
    im = 255 * np.clip(lin, 0, 1) ** (1 / 2.2)
    im = rellena(im, binary_dilation(~suelo[:-1, :-1], iterations=2), (2, 6))
    f = m.salida / f'fino-{n}.webp'
    Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(f, quality=72, method=6)
    print(n, s.shape, 'vértices', int(suelo.sum()), 'cima', round(float(s.max()), 1), 'antes', round(float(r.max()), 1),
          len(b) // 1024, 'KB +', f.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1])
    for n in sys.argv[2:]: zona(MAPAS['eivissa'], d, n)
