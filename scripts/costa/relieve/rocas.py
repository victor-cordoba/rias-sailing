"""Peñas de la orilla: donde el relieve de 2 m es rugoso hay roca y donde es
liso, arena.

python rocas.py recortes tesela [tesela...]

Escribe public/geodata/rocas-<tesela>.bin: magia RCA1, u32 nº y 5 bytes por
roca (x, z u16 en dm; radio u8 en dm). teselas.py usa la misma máscara para
dar a la foto el tono de la piedra."""
import pathlib, struct, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, binary_opening, distance_transform_edt, gaussian_filter, maximum_filter

RAIZ = pathlib.Path(__file__).resolve().parents[3]

def penas(relieve, foto):
    """Máscara de roca y resalte, en la rejilla de 2 m (2048 x 2048)."""
    r = relieve[:2048, :2048]
    mar = distance_transform_edt(r > .4) * 2 if (r <= .4).sum() > 4000 else np.full(r.shape, 9e3)
    s = gaussian_filter(r, 2.2); rug = np.sqrt(gaussian_filter((r - s) ** 2, 2.2))
    im = np.asarray(Image.fromarray(foto).crop((0, 0, 4096, 4096)).resize((2048, 2048), 3)).astype('f4')
    hierba = im[..., 1] - np.maximum(im[..., 0], im[..., 2])
    m = (rug > .16) & (mar > 0) & (mar < 95) & (r < 12) & (hierba < 4)
    # El canto de un muelle también es brusco, pero estrecho.
    m = binary_opening(m, np.ones((7, 7)))
    return m, r - s, rug

def tesela(datos, t):
    m, alto, rug = penas(np.load(datos / f'{t}-relieve.npy'), np.asarray(Image.open(datos / f'{t}-foto.jpg')))
    azar = np.random.default_rng(int(t.replace('-', '').replace('n', '9')))
    v = np.where(m, alto + azar.uniform(0, .04, alto.shape), -9)
    f, c = np.nonzero((v == maximum_filter(v, 3)) & (v > .03))
    lista = [(c[i] * 2 + 1, f[i] * 2 + 1, float(np.clip(1.5 + 3.2 * rug[f[i], c[i]] + 1.2 * azar.random() ** 2, 1.6, 6))) for i in range(len(f))]
    lista.sort(key=lambda p: -p[2])
    b = bytearray(b'RCA1' + struct.pack('<I', len(lista)))
    for x, z, q in lista: b += struct.pack('<HHB', x * 10, z * 10, round(q * 10))
    if lista: (RAIZ / f'public/geodata/rocas-{t}.bin').write_bytes(b)
    print(t, len(lista), 'rocas', int(m.sum()) * 4, 'm2')

if __name__ == '__main__':
    for t in sys.argv[2:]:
        tesela(pathlib.Path(sys.argv[1]), t)
