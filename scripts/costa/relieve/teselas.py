"""Foto aérea de cada tesela de 4096 m, a 2,7 m por píxel.

python teselas.py recortes tesela [tesela...]

Escribe public/geodata/<tesela>.webp. El mar y la espuma se cubren con el
color de la orilla más cercana, porque el agua la dibuja el juego. En las
láminas del norte se quita además el velo azul de la ortofoto. Después, en
5-n1, repetir pontevedra.py, que retoca Tambo."""
import pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, gaussian_filter, zoom
from bosque import ISLAS, azulada, mascara
from fuentes import col_fila
from rocas import penas

RAIZ = pathlib.Path(__file__).resolve().parents[3]
LADO = 1536
# Cubiertas negras de bloques altos, que el juego levanta en 3D: sobre la
# ladera se veían como una mancha. Tesela: cajas oeste, norte, este, sur.
CUBIERTAS = {'4-4': [(-4545, 4730, -4462, 4808), (-4610, 4750, -4545, 4815), (-4510, 4695, -4455, 4738)]}

def sin_velo(im, bosque, isla):
    """La calima tiñe de azul lo oscuro: el bosque vuelve a verde y las
    sombras, a neutras. En las islas, el brezo vuelve a pardo."""
    luz = im @ np.array([.3, .6, .1], 'f4')
    if isla: return im * np.clip(1 + (np.array([1.01, 1, .82], 'f4') - 1) * np.clip((190 - luz) / 70, .25, 1)[..., None], 0, 2)
    oscuro = np.clip((125 - luz) / 45, 0, 1)
    im = im.copy(); im[..., 2] -= np.maximum(0, im[..., 2] - .90 * im[..., 1]) * oscuro
    # Las copas conservan su relieve, con algo más de contraste.
    k = bosque[..., None]
    return im * (1 - k) + luz[..., None] * np.array([.65, .79, .58], 'f4') * k

def tesela(datos, t):
    foto = Image.open(datos / f'{t}-foto.jpg').crop((0, 0, 4096, 4096)).resize((LADO, LADO), Image.LANCZOS)
    im = np.asarray(foto).astype('f4')
    y = zoom(np.load(datos / f'{t}-relieve.npy')[:2048, :2048], LADO / 2048, order=1)[:LADO, :LADO]
    mar = binary_opening(y < .35, np.ones((3, 3)))
    azul = im[..., 2] > im[..., 0] + 4
    malo = binary_dilation(mar, iterations=2) & ((y < .35) | azul)
    # La espuma que rompe en las peñas no es arena: también se rellena.
    m = penas(np.load(datos / f'{t}-relieve.npy'), np.asarray(Image.open(datos / f'{t}-foto.jpg')))[0]
    cerca = zoom(binary_dilation(m, iterations=14).astype('f4'), LADO / 2048, order=0)[:LADO, :LADO] > .5
    malo |= cerca & (y < 3) & (im.min(2) > 150) & (np.ptp(im, axis=2) < 34)
    c, f = col_fila(t)
    for oeste, norte, este, sur in CUBIERTAS.get(t, []):
        i0, j0, i1, j1 = (round((v - o) * LADO / 4096) for v, o in zip((oeste, norte, este, sur), (c * 4096 - 22016, f * 4096 - 14848) * 2))
        caja = np.zeros(malo.shape, bool); caja[j0:j1, i0:i1] = True
        malo |= binary_dilation(caja & (im.mean(2) < 78), iterations=1) & caja
    if azulada(t):
        b = mascara(datos, t)
        b = zoom(gaussian_filter(b.astype('f4'), 2), LADO / 2048, order=1)[:LADO, :LADO]
        im = sin_velo(im, np.clip(b * 1.3, 0, 1), t in ISLAS)
    # El vuelo es de mediodía: se recupera algo de contraste y de color.
    lin = (im / 255) ** 2.2
    gris = lin @ np.array([.3, .6, .1], 'f4')
    lin = np.clip(gris[..., None] + (lin - gris[..., None]) * 1.32, 0, 1) * np.clip(.62 + .75 * gris, .62, .95)[..., None]
    # Tejados, caminos y arena se quemaban con el sol del juego.
    lin = lin / (1 + .75 * np.maximum(gris - .12, 0))[..., None]
    # La roca mojada de la orilla salía tan clara como la arena.
    k = np.clip(zoom(gaussian_filter(m.astype('f4'), 1), LADO / 2048, order=1), 0, 1)[..., None]
    tono = lin @ np.array([.3, .6, .1], 'f4')
    lin = lin * (1 - k) + np.minimum(tono, .3)[..., None] * np.array([.80, .66, .50], 'f4') * k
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
