"""Relieve a 8 m de un trozo de la lámina norte: un puerto, una playa, un cabo.

python parche.py recortes tesela oeste norte este sur nombre

Lee <recortes>/<tesela>-relieve.npy (fuentes.py) y escribe public/geodata/<nombre>.bin,
que se apunta en `patches` de su zona (src/norte/). Las cuatro cotas van en metros
del juego, son múltiplos de 32 y quedan dentro de la tesela sin tocar su borde.
Los retales de una misma tesela no se solapan."""
import gzip, pathlib, sys
import numpy as np
from comun import crudo, orilla
from fuentes import tesela

GEO = pathlib.Path(__file__).resolve().parents[3] / 'public/geodata'

def parche(recortes, clave, oeste, norte, este, sur, nombre, retoca=lambda r: r):
    x0, z0, *_ = tesela(clave)
    if any(v % 32 for v in (oeste, norte, este, sur)): raise SystemExit('Las cotas van de 32 en 32 m')
    if not (x0 < oeste < este < x0 + 4096 and z0 < norte < sur < z0 + 4096):
        raise SystemExit(f'Fuera de {clave}: x de {x0} a {x0 + 4096}, z de {z0} a {z0 + 4096}')
    i, j = int(oeste - x0) // 2 - 2, int(norte - z0) // 2 - 2
    an, al = (este - oeste) // 8 + 1, (sur - norte) // 8 + 1
    r = orilla(retoca(np.load(pathlib.Path(recortes) / f'{clave}-relieve.npy')[:2048, :2048]))[j:j + al * 4, i:i + an * 4]
    h = r.reshape(al, 4, an, 4).mean((1, 3))
    datos = gzip.compress(crudo(oeste, norte, 8, h), 9, mtime=0); (GEO / f'{nombre}.bin').write_bytes(datos)
    print(nombre, h.shape, 'tierra', round(float((h > 0).mean()), 2), 'cota', round(float(h.max())), len(datos) // 1024, 'KB')

if __name__ == '__main__':
    parche(sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7]), sys.argv[7])
