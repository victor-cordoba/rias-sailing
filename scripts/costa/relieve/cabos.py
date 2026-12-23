"""Costa da Vela y Cíes: laderas y acantilados con el relieve de 2 m.

git show 2b59e9f:src/cies.b64 > cies-mdt05.b64
python cabos.py recortes cies-mdt05.b64

Escribe src/cabos.b64 (tres parches nuevos) y src/cies.b64. En las Cíes se
conservan la orilla, el Lago y San Martiño, ya ajustados a mano: solo cambian
las laderas por encima de 4 m."""
import base64, gzip, hashlib, json, pathlib, struct, sys
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
from comun import orilla, vig2

RAIZ = pathlib.Path(__file__).resolve().parents[3]
datos = pathlib.Path(sys.argv[1])

def tesela(x0, z0):
    c, f = (x0 + 22016) // 4096, (z0 + 14848) // 4096
    r = np.load(datos / f'{c}-{f}-relieve.npy')
    return r, c * 4096 - 22016, f * 4096 - 14848

def malla(campo, ox, oz, x0, z0, ancho, filas):
    x, z = np.meshgrid(x0 + 8 * np.arange(ancho), z0 + 8 * np.arange(filas))
    return map_coordinates(campo, [(z - oz) / 2, (x - ox) / 2], order=1, mode='nearest')

def suave(r):
    # Media de la celda de 8 m: sin ella, un peñasco suelto da un diente.
    return gaussian_filter(r, 1.1)

nuevos = []
for x0, z0, este, sur in [(-12096, -2528, -10400, -96), (-11328, -6624, -10528, -2592), (-11328, -7456, -10208, -6688)]:
    r, ox, oz = tesela(x0, z0)
    h = malla(suave(orilla(r)), ox, oz, x0, z0, (este - x0) // 8 + 1, (sur - z0) // 8 + 1)
    nuevos.append(vig2(x0, z0, 8, h)); print('cabo', x0, z0, h.shape, 'tierra', round(float((h > 0).mean()), 2), 'cota', h.max().round())
(RAIZ / 'src/cabos.b64').write_text('\n'.join(nuevos) + '\n')

def vig1(texto):
    b = gzip.decompress(base64.b64decode(texto)); assert b[:4] == b'VIG1'
    ancho, filas, x0, z0, paso = struct.unpack('<HHiiI', b[4:20]); n = ancho * filas
    v = np.frombuffer(b, 'u1', n, 20).astype(int) | np.frombuffer(b, 'u1', n, 20 + n).astype(int) << 8
    return x0, z0, np.cumsum(((v >> 1) ^ -(v & 1)).reshape(filas, ancho), 1).astype(float)

islas = []
for t in pathlib.Path(sys.argv[2]).read_text().split():
    x0, z0, v = vig1(t)
    r, ox, oz = tesela(x0, z0)
    if x0 + 8 * (v.shape[1] - 1) > ox + 4096 or z0 + 8 * (v.shape[0] - 1) > oz + 4096: raise SystemExit('fuera')
    h = malla(suave(r), ox, oz, x0, z0, v.shape[1], v.shape[0])
    p = np.pad(v, 1, mode='edge')
    vecinas = np.max([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]], 0)
    base = np.where(v > 0, v, -np.maximum(2, vecinas))
    x, z = np.meshgrid(x0 + 8 * np.arange(v.shape[1]), z0 + 8 * np.arange(v.shape[0]))
    k = np.clip((np.minimum(v, h) - 4) / 5, 0, 1)
    fuera = np.maximum.reduce([-14976 - x, x + 13920, 4256 - z, z - 5440])
    k *= np.clip((fuera - 16) / 80, 0, 1)
    print('isla', x0, z0, 'diferencia', np.percentile(np.abs(h - v)[k > 0], [50, 95, 99]).round(1) if (k > 0).any() else '')
    islas.append(vig2(x0, z0, 8, base * (1 - k) + h * k))
texto = '\n'.join(islas) + '\n'
(RAIZ / 'src/cies.b64').write_text(texto)
ficha = RAIZ / 'public/geodata/cies.json'
m = json.loads(ficha.read_text())
m['cies.b64'] = {'bytes': len(texto), 'sha256': hashlib.sha256(texto.encode()).hexdigest()}
ficha.write_text(json.dumps(m, indent=2, ensure_ascii=False) + '\n')
