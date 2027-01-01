"""Relieve y acantilados del sur de Formentera.

python sur.py carpeta [acantilado...]

Lee de la carpeta el `osm.json` (osm.py) y, de descarga.py, `relieve`, `fino`
y `foto` de las teselas que toca. Añade a finos.txt los parches de 8 m que le
faltan a la mitad sur y escribe la malla de 2 m y la foto de cada acantilado
(NOMBRE.bin y NOMBRE.webp). Como en islotes.py, la silueta y las cotas son las
del IGN; las canales y bancos de menos de 20 m, una interpretación hecha
mirando fotos. Los dibuja src/cliffs.ts."""
import base64, pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, distance_transform_edt
from comun import MAPAS
from islotes import recorta, talla, tierra
from relieve import corrige, costa, fino
from teselas import rellena

TESELAS = '4-11 7-11 4-12 5-12 6-12 7-12 8-12 9-12 4-13 5-13 7-13 8-13 9-13'.split()
# Oeste, norte, este y sur, en múltiplos de 32 m; fuerza de canales y bancos.
ZONAS = {
    'saona': (-2528, 24704, -1536, 25824, .35, 1),
    'barbaria': (-2336, 30208, -320, 31168, .8, .55),
    'mola': (14496, 27392, 15232, 28992, .9, .4),
}

def acantilado(m, d, n):
    x0, z0, x1, z1, fuerza, estratos = ZONAS[n]
    r, im = recorta(m, d, x0, z0, x1, z1)
    # La orilla es la de OpenStreetMap donde el MDT trae oleaje.
    suelo = tierra(r) & (corrige(m, d, x0, z0, 2, r) > 0)
    h = talla(np.where(suelo, r, 0), suelo, fuerza, estratos)
    agua = distance_transform_edt(~suelo) * 2
    s = np.where(suelo, h, -np.minimum(5, .5 + .35 * agua))
    b = base64.b64decode(costa.vig2(x0, z0, 2, s))
    (m.salida / f'{n}.bin').write_bytes(b)
    im = 255 * np.clip((im / 255) ** 2.2 * 1.7, 0, 1) ** (1 / 2.2)
    im = rellena(im, binary_dilation(~suelo[:-1, :-1], iterations=2), (2, 6))
    f = m.salida / f'{n}.webp'
    Image.fromarray(np.clip(im, 0, 255).astype('u1')).save(f, quality=72, method=6)
    print(n, s.shape, 'cima', round(float(s.max()), 1), len(b) // 1024, 'KB +', f.stat().st_size // 1024, 'KB', flush=True)

def despeja(m):
    """El vuelo tomó el zócalo del faro de Barbaria por matas: las quita."""
    f, o = m.salida / 'matas-5-13.bin', (-2048, 28672)
    b = f.read_bytes()
    v = np.frombuffer(b, np.dtype([('x', '<u2'), ('z', '<u2'), ('w', 'u1'), ('h', 'u1')]), offset=8)
    v = v[np.hypot(o[0] + v['x'] / 16 + 1773.6, o[1] + v['z'] / 16 - 31011.9) > 9]
    f.write_bytes(b[:4] + len(v).to_bytes(4, 'little') + v.tobytes())


if __name__ == '__main__':
    m, d = MAPAS['eivissa'], pathlib.Path(sys.argv[1])
    p = m.salida / 'finos.txt'
    previos = p.read_text().split()
    if not sys.argv[2:]:
        l = [q for q in (fino(m, d, t) for t in TESELAS) if q]
        # Repetido, no duplica los que ya puso: la cabecera dice dónde va cada uno.
        p.write_text('\n'.join(previos + [q for q in l if q not in previos]))
        print(len(previos), '->', len(p.read_text().split()), 'parches', p.stat().st_size // 1024, 'KB')
    for n in sys.argv[2:] or ZONAS: acantilado(m, d, n)
    despeja(m)
