"""Relieve a 8 m de los puertos de Muros, Porto do Son, Portosín, Noia, O Freixo y Portocubelo.

python muros.py <recortes de fuentes.py>

Como barbanza.py, con los muelles de src/norte/muros-site.ts. Portosín y O
Freixo van en dos retales porque los parte el borde entre teselas, x = -17920.
Al final abre en fondo-muros.webp la canal de O Freixo a Testal, leída en la
ortofoto: EMODnet no la ve y una quilla tocaría el banco. Ejecutar después de
norte.py lamina=muros fondo; repetirlo no cambia nada."""
import sys
import numpy as np
from PIL import Image
from barbanza import plano, retales
from norte import GEO, LAMINAS

ZONAS = [('n2-n11', -27328, -59424, -26784, -58976, 'muros-puerto'), ('n1-n10', -22816, -54016, -22400, -53536, 'son-puerto'),
         ('0-n11', -18304, -58048, -17952, -57248, 'portosin-oeste'), ('1-n11', -17888, -57888, -17760, -57248, 'portosin-este'),
         ('1-n12', -15072, -61280, -14720, -60736, 'testal-puerto'), ('0-n12', -18016, -61536, -17952, -61056, 'freixo-oeste'),
         ('1-n12', -17888, -61536, -17696, -61056, 'freixo-este'), ('n3-n12', -33824, -62688, -33440, -62208, 'cubelo-puerto')]

obra = plano('muros-site.ts', 'm.plan')
# En Porto do Son la playa llega hasta media escollera y hasta media rampa.
for d in obra['dikes']:
    d['punta'] = 24  # el morro redondo de escollera
    if d['line'][0] == [-22531, -53697]: d['raiz'] = 42
for r in obra['ramps']:
    if r['from'] == [-22550, -53712]: r['raiz'] = 26
retales(sys.argv[1], obra, ZONAS)

CANAL = [(-18050, -60150), (-17880, -60700), (-17650, -61100), (-17500, -61750), (-17000, -61950), (-16500, -61600), (-16150, -61380),
         (-15850, -61150), (-15500, -61080), (-15150, -61100), (-14920, -61020)]

def canal(ruta=GEO / 'fondo-muros.webp'):
    a = np.asarray(Image.open(ruta).convert('RGB')).copy(); oeste, norte = LAMINAS['muros'][0][:2]
    x, z = np.meshgrid(oeste + 16 * np.arange(a.shape[1]) + 8., norte + 16 * np.arange(a.shape[0]) + 8.)
    d = np.full(x.shape, 1e9)
    for (ax, az), (bx, bz) in zip(CANAL, CANAL[1:]):
        t = np.clip(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)))
    # Cuatro metros y medio en el centro, que se pierden a 150 m de él.
    hondo = 4.5 * np.clip((150 - d) / 80, 0, 1); mar = a[..., 2] > 140
    a[..., 0] = np.where(mar, np.maximum(a[..., 0], np.round(255 * np.sqrt(hondo / 40))), a[..., 0])
    Image.fromarray(a).save(ruta, lossless=True, method=6)
    print('canal', int((mar & (hondo > 3)).sum()), 'celdas')

canal()
