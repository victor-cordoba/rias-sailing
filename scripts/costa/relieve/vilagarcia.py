"""Relieve a 8 m de los puertos de Vilagarcía, Vilaxoán y Carril.

python vilagarcia.py recortes

Lo mismo que parche.py y además baja al mar el suelo junto a los muelles y
espigones de src/norte/vilagarcia.ts: ahí la orilla es la obra, y la pendiente
suavizada del relieve asomaba delante del muro como un talud de tierra."""
import gzip, json, math, pathlib, subprocess, sys
import numpy as np
from comun import crudo, orilla
from fuentes import tesela
from parche import GEO

RETALES = [('4-n6', -4768, -39392, -3296, -38720, 'vilagarcia-puerto'), ('4-n7', -4768, -39936, -3200, -39456, 'vilagarcia-marina'),
           ('4-n6', -5312, -38624, -4960, -38208, 'vilaxoan'), ('4-n7', -4224, -41312, -3936, -40992, 'carril')]
obra = json.loads(subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e',
    "const {quays,moles}=await import('./src/norte/vilagarcia.ts');console.log(JSON.stringify({quays,moles}))"],
    capture_output=True, check=True, text=True, cwd=GEO.parents[1]).stdout)

def tramos():
    for q in obra['quays']:
        for a, b in zip(q['line'], q['line'][1:]): yield a, b, -15, q['depth'] - 5
    for m in obra['moles']:
        for a, b in zip(m['line'], m['line'][1:]): yield a, b, -m['width'] / 2 - 15, m['width'] / 2 + 15

for clave, oeste, norte, este, sur, nombre in RETALES:
    x0, z0, *_ = tesela(clave)
    i, j, an, al = (oeste - x0) // 2 - 2, (norte - z0) // 2 - 2, (este - oeste) // 8 + 1, (sur - norte) // 8 + 1
    r = orilla(np.load(pathlib.Path(sys.argv[1]) / f'{clave}-relieve.npy')[:2048, :2048])[j:j + al * 4, i:i + an * 4]
    h = r.reshape(al, 4, an, 4).mean((1, 3))
    x, z = np.meshgrid(oeste + 8 * np.arange(an), norte + 8 * np.arange(al))
    for (ax, az), (bx, bz), fuera, dentro in tramos():
        largo = math.hypot(bx - ax, bz - az); c, s = (bx - ax) / largo, (bz - az) / largo
        u, v = (x - ax) * c + (z - az) * s, (z - az) * c - (x - ax) * s
        h = np.where((u > -3) & (u < largo + 3) & (v > fuera) & (v < dentro), np.minimum(h, -2), h)
    datos = gzip.compress(crudo(oeste, norte, 8, h), 9, mtime=0); (GEO / f'{nombre}.bin').write_bytes(datos)
    print(nombre, h.shape, 'tierra', round(float((h > 0).mean()), 2), len(datos) // 1024, 'KB')
