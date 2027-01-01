"""Arbolado real de cada tesela, de las alturas de objetos y la ortofoto.

python arboles.py recortes tesela [tesela...]

Escribe public/geodata/arboles-<tesela>.bin: magia ARB1, u32 nº y 6 bytes por
grupo de copas (x, z u16 en dm; altura u8 en ¼ m; u8 = tono 0-15 | clase << 4).
Una copa cada 12 m cerca del mar y cada 27 m tierra adentro. El orden es
aleatorio: cualquier principio de la lista aclara el monte por igual."""
import pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
from casas import RAIZ, clases

# San Martiño, en las Cíes: pinos grisáceos que en 2009 aún se recuperaban.
ISLAS = {'1-4', '2-4', '1-5', '2-5'}

def copas(alto, foto, relieve, paso, azar, isla=False):
    n = 4096
    r, g, b = (gaussian_filter(foto[:n, :n, k].astype('f4'), 1.2) for k in range(3))
    luz = (r + 2 * g + b) / 4
    # Una copa es más verde que un tejado; en sombra, solo oscura.
    alto = alto[:n, :n]
    volada = (alto >= 2) & ((g > r - 2) & (g > b) | (luz < 70)) & (luz < 150)
    # Setos y frutales que han crecido desde 2009: verde oscuro en la foto
    # de 2023. El césped es más claro y la sombra de las casas, azulada.
    nueva = (g > r + 1) & (g > b + 4) & (luz < 84)
    planta = volada | nueva
    if isla:
        tierra = np.repeat(np.repeat(relieve > 3, 2, 0), 2, 1)[:n, :n]
        pinar = (gaussian_filter(luz, 3.5) < 103) & (gaussian_filter(g - r, 3.5) < 17) & tierra
        planta |= pinar
        alto = np.where(pinar, np.maximum(alto, np.clip(gaussian_filter(np.where(alto > 6, alto, 11), 12), 9, 18)), alto)
    alto = np.where(planta & (alto < 2), np.clip(9 - luz / 14, 3.2, 6), alto)
    m = n // paso; k = m * paso
    def suma(a): return a[:k, :k].reshape(m, paso, m, paso).sum((1, 3))
    f, c = np.mgrid[0:n, 0:n].astype('f4')
    peso = planta.astype('f4'); t = suma(peso)
    lleno = t / paso ** 2
    j, i = np.nonzero(lleno > (.28 if paso < 20 else .42))
    s = np.maximum(t, 1)
    x, z, l = suma(c * peso) / s, suma(f * peso) / s, suma(luz * peso) / s
    h = np.sqrt(suma(alto ** 2 * peso) / s)
    return [(x[a, e], z[a, e], h[a, e], l[a, e], lleno[a, e]) for a, e in zip(j, i)]

def tesela(datos, t):
    azar = np.random.default_rng(int(t.replace('-', '').replace('n', '9')))
    alto = clases(datos / f'{t}-alturas.png'); foto = np.asarray(Image.open(datos / f'{t}-foto.jpg'))
    y = np.load(datos / f'{t}-relieve.npy')[:2048, :2048]
    mar = distance_transform_edt(y > .4) * 2 if (y <= .4).sum() > 4000 else np.full(y.shape, 9e3)
    en = lambda x, z: (min(2047, int(z / 2)), min(2047, int(x / 2)))
    lista = [(q, 0) for q in copas(alto, foto, y, 12, azar, t in ISLAS) if mar[en(q[0], q[1])] < 850]
    lista += [(q, 1) for q in copas(alto, foto, y, 27, azar) if mar[en(q[0], q[1])] >= 850]
    azar.shuffle(lista)
    b = bytearray(b'ARB1' + struct.pack('<I', len(lista)))
    for (x, z, h, l, lleno), lejos in lista:
        x, z = x + azar.uniform(-1.5, 1.5), z + azar.uniform(-1.5, 1.5)
        b += struct.pack('<HHBB', round(min(4095.9, max(0, x)) * 10), round(min(4095.9, max(0, z)) * 10), min(255, round(float(h) * 4)),
                         min(15, max(0, int((l - 30) / 7))) | (int(lejos) << 4) | (int(lleno > .75) << 5))
    p = RAIZ / f'public/geodata/arboles-{t}.bin'; p.write_bytes(b)
    print(t, len(lista), 'grupos', len(b) // 1024, 'KB', 'altura', np.percentile([q[0][2] for q in lista], [10, 50, 90]).round(1))

if __name__ == '__main__':
    for t in sys.argv[2:]:
        tesela(pathlib.Path(sys.argv[1]), t)
