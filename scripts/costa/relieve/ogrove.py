"""Relieve a 8 m de los puertos y playas de O Grove (src/norte/ogrove.ts).

python ogrove.py recortes

Los diques y espigones salen en el relieve como lenguas de tierra: aquí vuelven
a ser mar, porque el juego los construye en piedra, y el suelo de los muelles
queda justo por debajo de su losa. Trazado sobre la ortofoto de 2023."""
import gzip, pathlib, sys
import numpy as np
from comun import crudo, orilla
from fuentes import tesela
from parche import GEO

# nombre: tesela, (oeste, norte, este, sur)
RETALES = {
    'ogrove-puerto': ('2-n4', (-11328, -28416, -10592, -27840)),
    'ogrove-meloxo': ('2-n4', (-13600, -28032, -12736, -27168)),
    'ogrove-toxa': ('3-n4', (-9696, -27616, -9312, -27168)),
    'ogrove-hotel': ('3-n3', (-9696, -27040, -9472, -26592)),
    'ogrove-sanvicente': ('1-n3', (-17024, -23968, -15520, -23072)),
    'ogrove-norte': ('1-n3', (-17408, -26304, -14400, -25600)),
    'ogrove-balea': ('1-n3', (-15488, -24448, -14080, -23840)),
}
# Obra construida: de, a, media anchura con su escollera.
DIQUES = [
    (-11074, -28213, -10725, -28246, 22),   # dique norte
    (-10954, -28022, -10954, -28110, 10),   # muelle de las excursiones
    (-11094, -28124, -11055, -28134, 10),
    (-10888, -27974, -10660, -27990, 9),    # espigón sur
    (-10820, -27957, -10774, -27957, 32),
    (-13427, -27352, -13475, -27195, 23),   # Meloxo
    (-13330, -27341, -13331, -27275, 10), (-13265, -27339, -13255, -27287, 9), (-13222, -27347, -13216, -27297, 9),
    (-13172, -27363, -13090, -27378, 6),
    (-15760, -23668, -15642, -23724, 20), (-15642, -23724, -15636, -23808, 30),  # Pedras Negras
    (-15786, -23849, -15730, -23877, 7),
]
# Explanadas: oeste, norte, este, sur y cota máxima del suelo.
MUELLES = [(-11270, -28310, -10880, -27985, 2.95), (-13440, -27470, -13170, -27330, 2.95), (-15835, -23800, -15740, -23640, 2.95)]

def rebaja(r, x, z):
    for w, n, e, s, top in MUELLES:
        m = (x > w) & (x < e) & (z > n) & (z < s)
        r[m] = np.minimum(r[m], top)
    for ax, az, bx, bz, ancho in DIQUES:
        dx, dz = bx - ax, bz - az
        t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)
        d = np.abs((x - ax) * dz - (z - az) * dx) / np.hypot(dx, dz)
        r[(t > 0) & (t < 1.06) & (d < ancho)] = -1

if __name__ == '__main__':
    for nombre, (clave, (w, n, e, s)) in RETALES.items():
        x0, z0, *_ = tesela(clave)
        r = np.load(pathlib.Path(sys.argv[1]) / f'{clave}-relieve.npy')[:2048, :2048].copy()
        z, x = np.mgrid[0:2048, 0:2048] * 2.
        rebaja(r, x + x0, z + z0)
        i, j = int(w - x0) // 2 - 2, int(n - z0) // 2 - 2
        an, al = (e - w) // 8 + 1, (s - n) // 8 + 1
        h = orilla(r)[j:j + al * 4, i:i + an * 4].reshape(al, 4, an, 4).mean((1, 3))
        datos = gzip.compress(crudo(w, n, 8, h), 9, mtime=0)
        (GEO / f'{nombre}.bin').write_bytes(datos)
        print(nombre, h.shape, 'tierra', round(float((h > 0).mean()), 2), len(datos) // 1024, 'KB')
