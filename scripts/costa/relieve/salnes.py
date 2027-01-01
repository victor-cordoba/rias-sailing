"""Relieve a 8 m de los puertos de Cambados, Vilanova y la Illa de Arousa.

node --experimental-strip-types -e "import('./src/norte/salnes-site.ts').then(m=>console.log(JSON.stringify(m.strips())))" > franjas.json
python salnes.py <trabajo>/sectores franjas.json

Como parche.py, pero deja como mar lo que ocupan diques y muelles
(src/norte/salnes-site.ts): la malla de 8 m los convertiría en taludes de
tierra delante del muro. El muelle tapa la franja, de ahí los 9 m."""
import gzip, json, math, pathlib, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from comun import crudo, orilla
from fuentes import tesela

GEO = pathlib.Path(__file__).resolve().parents[3] / 'public/geodata'
RETALES = {  # tesela: oeste, norte, este, sur, de 32 en 32 m
    'cambados': ('3-n4', -8352, -30880, -7264, -29184),
    'vilanova': ('3-n6', -8928, -35936, -8320, -35360),
    'vilanova-sur': ('3-n5', -8928, -35296, -8448, -35104),
    'arousa': ('2-n6', -12128, -36224, -11008, -35392),
    'punta-cabalo': ('2-n6', -12960, -36640, -12704, -36384),
}

def franja(f, x, z):
    (ax, az), (bx, bz) = f['a'], f['b']
    l = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / l, (bz - az) / l
    u, v = (x - ax) * ux + (z - az) * uz, -(x - ax) * uz + (z - az) * ux  # v: a la derecha
    return (u > -(f['whole'] * 10 + 3)) & (u < l + f['whole'] * 10 + 3) & (v > -f['left']) & (v < f['right'])

def main(recortes, franjas):
    fs = json.loads(pathlib.Path(franjas).read_text())
    for nombre, (clave, oeste, norte, este, sur) in RETALES.items():
        x0, z0, *_ = tesela(clave)
        r = np.load(pathlib.Path(recortes) / f'{clave}-relieve.npy')[:2048, :2048]
        x, z = np.meshgrid(x0 + 2 * np.arange(2048), z0 + 2 * np.arange(2048))
        cerca = distance_transform_edt(r >= .3) * 2 < 9
        obra = np.zeros(r.shape, bool)
        # Un dique es todo obra; de un muelle solo se quita el borde.
        for f in fs: obra |= franja(f, x, z) & (cerca | f['whole'])
        r = np.where(obra, -1, r)
        i, j = int(oeste - x0) // 2 - 2, int(norte - z0) // 2 - 2
        an, al = (este - oeste) // 8 + 1, (sur - norte) // 8 + 1
        h = orilla(r)[j:j + al * 4, i:i + an * 4].reshape(al, 4, an, 4).mean((1, 3))
        datos = gzip.compress(crudo(oeste, norte, 8, h), 9, mtime=0)
        (GEO / f'salnes-{nombre}.bin').write_bytes(datos)
        print(nombre, h.shape, 'tierra', round(float((h > 0).mean()), 2), len(datos) // 1024, 'KB')

def fondo(franjas):
    """Agua con calado al pie de los diques en fondo-norte.webp: donde el
    relieve tenía el talud salía rompiente. Repetirlo no cambia nada, así que
    tras unir ramas basta volver a pasarlo: python salnes.py fondo franjas.json"""
    ruta = GEO / 'fondo-norte.webp'
    a = np.asarray(Image.open(ruta).convert('RGB')).copy()
    x, z = np.meshgrid(-30208 + 16 * np.arange(a.shape[1]) + 8, -51712 + 16 * np.arange(a.shape[0]) + 8)
    m = np.zeros(x.shape, bool)
    for f in json.loads(pathlib.Path(franjas).read_text()):
        if f['whole']: m |= franja({**f, 'left': f['left'] + 10, 'right': f['right'] + 10}, x, z)
    a[..., 0] = np.where(m, np.maximum(a[..., 0], 85), a[..., 0])  # unos 4,4 m
    a[..., 2] = np.where(m, np.maximum(a[..., 2], 162), a[..., 2])
    Image.fromarray(a).save(ruta, lossless=True, method=6)
    print('fondo', int(m.sum()), 'celdas')

if __name__ == '__main__':
    fondo(sys.argv[2]) if sys.argv[1] == 'fondo' else main(*sys.argv[1:3])
