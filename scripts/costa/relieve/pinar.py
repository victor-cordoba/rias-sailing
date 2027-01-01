"""Pinares que arboles.py no reconoce: la ortofoto de O Grove los da azulados.

python pinar.py recortes tesela [tesela...]

Añade copas a public/geodata/arboles-<tesela>.bin donde la foto es oscura y
rugosa y aún no hay ninguna, con la altura de las copas vecinas del vuelo.
Ejecutar después de arboles.py, que escribe el archivo desde cero. Deja en
recortes/<tesela>-monte.npy el contorno del pinar."""
import pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree
from casas import RAIZ, clases

GEO = RAIZ / 'public/geodata'
PASO = 12

def pinar(datos, t):
    n = 4096
    foto = np.asarray(Image.open(datos / f'{t}-foto.jpg'))[:n, :n].astype('f4')
    r, g, b = (gaussian_filter(foto[:, :, k], 5) for k in range(3))
    luz = (r + 2 * g + b) / 4
    rugosa = np.sqrt(np.maximum(0, gaussian_filter(foto[:, :, 1] ** 2, 5) - g ** 2))
    y = np.load(datos / f'{t}-relieve.npy')[:2048, :2048]
    tierra = np.repeat(np.repeat(y > 2, 2, 0), 2, 1)
    # Más verde que rojo: ni tejados, ni sombra de las casas, ni brezo.
    monte = (luz < 113) & (g > r + 7) & (g > b - 19) & (g < b + 1) & (rugosa > 9) & tierra
    alto = clases(datos / f'{t}-alturas.png')[:n, :n]
    copa = (alto >= 7) & (alto <= 24)
    media = gaussian_filter(np.where(copa, alto, 0), 14) / np.maximum(.02, gaussian_filter(copa.astype('f4'), 14))
    mar = distance_transform_edt(y > .4) * 2
    viejo = (GEO / f'arboles-{t}.bin').read_bytes(); total = struct.unpack('<I', viejo[4:8])[0]
    a = np.frombuffer(viejo[8:], '<u2,<u2,u1,u1')
    cerca = cKDTree(np.c_[a['f0'] / 10, a['f1'] / 10])
    azar = np.random.default_rng(7)
    nuevas = []
    for j in range(PASO // 2, n, PASO):
        for i in range(PASO // 2, n, PASO):
            lejos = mar[j // 2, i // 2] >= 260
            if not monte[j, i] or lejos and (i // PASO % 2 or j // PASO % 2) or cerca.query((i, j))[0] < 9: continue
            x, z = np.clip((i, j) + azar.uniform(-4, 4, 2), 0, 4095.9)
            h = np.clip(media[j, i], 8, 17)
            nuevas.append(struct.pack('<HHBB', round(x * 10), round(z * 10), round(h * 4), min(15, max(0, int((luz[j, i] - 30) / 7))) | int(lejos) << 4 | 1 << 5))
    todas = [viejo[8 + 6 * k:14 + 6 * k] for k in range(total)] + nuevas
    azar.shuffle(todas)
    (GEO / f'arboles-{t}.bin').write_bytes(b'ARB1' + struct.pack('<I', len(todas)) + b''.join(todas))
    print(t, total, '+', len(nuevas), 'grupos')
    np.save(datos / f'{t}-monte.npy', monte)

if __name__ == '__main__':
    for t in sys.argv[2:]: pinar(pathlib.Path(sys.argv[1]), t)
