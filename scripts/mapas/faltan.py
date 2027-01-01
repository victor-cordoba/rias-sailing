"""Añade a casas-T.bin las casas que OpenStreetMap no tiene y Microsoft sí.

python faltan.py mapa edificios.json.gz x0 z0 x1 z1 tesela...

Microsoft GlobalMLBuildingFootprints (CDLA Permissive 2.0): planta vista en foto
de satélite y altura estimada. Solo entra la que no toca ninguna de las que ya
hay, y solo dentro del rectángulo, en metros del juego. Repetirlo no duplica."""
import gzip, json, struct, sys
import numpy as np
from PIL import Image
from comun import MAPAS, TESELA

m = MAPAS[sys.argv[1]]; X0, Z0, X1, Z1 = map(float, sys.argv[3:7])
edificios = json.load(gzip.open(sys.argv[2]))['edificios']
for t in sys.argv[7:]:
    f = m.salida / f'casas-{t}.bin'; b = bytearray(f.read_bytes()); tx, tz = m.esquina(t)
    foto = np.asarray(Image.open(m.salida / f'{t}.webp').convert('RGB')); k2 = foto.shape[0] / TESELA; hay = []
    for o in range(8, len(b), 10):
        x, z, w, e, *_ = struct.unpack_from('<HHBBBB', b, o); hay.append((x / 10, z / 10, max(w, e) / 4))
    nuevas = 0
    for h, p in edificios:
        q = np.array([m.metros(*v) for v in p]); q = q[:-1] if np.allclose(q[0], q[-1]) else q
        lados = np.roll(q, -1, 0) - q; i = np.argmax(np.hypot(*lados.T)); g = np.arctan2(lados[i][1], lados[i][0]) % np.pi
        c, s = np.cos(g), np.sin(g); u, v = q[:, 0] * c + q[:, 1] * s, q[:, 1] * c - q[:, 0] * s
        w, e = np.ptp(u), np.ptp(v); mu, mv = (u.min() + u.max()) / 2, (v.min() + v.max()) / 2
        x, z = mu * c - mv * s, mu * s + mv * c
        if not (X0 < x < X1 and Z0 < z < Z1 and 0 <= x - tx < TESELA and 0 <= z - tz < TESELA) or w * e < 45: continue
        x -= tx; z -= tz
        if any(np.hypot(a - x, k - z) < r + max(w, e) / 2 for a, k, r in hay): continue
        hay.append((x, z, max(w, e) / 2)); nuevas += 1
        R, G, B = (int(v) for v in foto[int(z * k2), int(x * k2)])  # el tejado, de la foto
        b += struct.pack('<HHBBBBH', round(x * 10), round(z * 10), min(255, round(w * 2)), min(255, round(e * 2)), round(g * 256 / np.pi) % 256, round(min(12, max(3, h or 5)) * 4), R >> 3 << 11 | G >> 2 << 5 | B >> 3)
    struct.pack_into('<I', b, 4, (len(b) - 8) // 10); f.write_bytes(b); print(t, nuevas, 'casas añadidas')
