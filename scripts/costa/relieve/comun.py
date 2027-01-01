"""Tesela VIG2: decímetros sobre -10 m, para parches de 8 m (src/height-field.ts)."""
import base64, gzip, struct
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter

def crudo(x0, z0, paso, cotas):
    filas, ancho = cotas.shape
    dm = np.maximum(0, np.round(cotas * 10 + 100)).astype('i4')
    d = np.diff(dm, axis=1, prepend=0)
    v = np.where(d >= 0, d * 2, -d * 2 - 1).astype('u2').ravel()
    b = b'VIG2' + struct.pack('<HHiiI', ancho, filas, x0, z0, paso)
    return b + (v & 255).astype('u1').tobytes() + (v >> 8).astype('u1').tobytes()

def vig2(x0, z0, paso, cotas):
    return base64.b64encode(gzip.compress(crudo(x0, z0, paso, cotas), 9, mtime=0)).decode()

def orilla(r, paso=2):
    """Pone una pendiente sumergida donde el relieve da mar y alisa la orilla."""
    mar = r < .3
    h = np.where(mar, -np.minimum(4, .4 + .12 * paso * distance_transform_edt(mar)), r)
    s = gaussian_filter(h, 6 / paso)
    k = np.clip((r - 2) / 4, 0, 1)
    return h * k + s * (1 - k)

def dentro(poli, x, z):
    """Punto en polígono y distancia a su contorno."""
    p = np.asarray(poli, float); q = np.roll(p, -1, 0)
    d, cruza = np.full(np.shape(x), 1e9), np.zeros(np.shape(x), bool)
    for (ax, az), (bx, bz) in zip(p, q):
        t = np.clip(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(ax + t * (bx - ax) - x, az + t * (bz - az) - z))
        if az != bz:
            cruza ^= ((az > z) != (bz > z)) & (x < (bx - ax) * (z - az) / (bz - az) + ax)
    return cruza, d
