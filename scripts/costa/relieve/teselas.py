"""Foto aérea de cada tesela de 4096 m, a 2,7 m por píxel.

python teselas.py recortes tesela [tesela...]

Escribe public/geodata/<tesela>.webp. El mar y la espuma se cubren con el
color de la orilla más cercana, porque el agua la dibuja el juego."""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, gaussian_filter, zoom

RAIZ = pathlib.Path(__file__).resolve().parents[3]
LADO = 1536

def tesela(datos, t):
    foto = Image.open(datos / f'{t}-foto.jpg').crop((0, 0, 4096, 4096)).resize((LADO, LADO), Image.LANCZOS)
    im = np.asarray(foto).astype('f4')
    y = zoom(np.load(datos / f'{t}-relieve.npy')[:2048, :2048], LADO / 2048, order=1)[:LADO, :LADO]
    mar = binary_opening(y < .35, np.ones((3, 3)))
    azul = im[..., 2] > im[..., 0] + 4
    malo = binary_dilation(mar, iterations=2) & ((y < .35) | azul)
    # El vuelo es de mediodía: se recupera algo de contraste y de color.
    lin = (im / 255) ** 2.2
    gris = lin @ np.array([.3, .6, .1], 'f4')
    lin = np.clip(gris[..., None] + (lin - gris[..., None]) * 1.32, 0, 1) * np.clip(.62 + .75 * gris, .62, .95)[..., None]
    # Tejados, caminos y arena se quemaban con el sol del juego.
    lin = lin / (1 + .75 * np.maximum(gris - .12, 0))[..., None]
    im = 255 * lin ** (1 / 2.2)
    peso = (~malo).astype('f4')
    for s in (2, 8, 30):
        k = gaussian_filter(peso, s); ya = malo & (k > .04)
        if not ya.any(): continue
        relleno = np.dstack([gaussian_filter(im[..., i] * peso, s) / np.maximum(k, 1e-4) for i in range(3)])
        im[ya] = relleno[ya] * .9; peso[ya] = 1; malo &= ~ya
    im[malo] = (93, 108, 86)
    p = RAIZ / f'public/geodata/{t}.webp'
    Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(p, quality=58, method=6)
    print(t, p.stat().st_size // 1024, 'KB')

if __name__ == '__main__':
    for t in sys.argv[2:]:
        tesela(pathlib.Path(sys.argv[1]), t)
