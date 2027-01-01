"""Relieve a 8 m de los puertos de Ribeira, Palmeira, Aguiño y Corrubedo, del
muelle de Sálvora y de la duna de Corrubedo.

python ribeira.py <recortes de fuentes.py>

Como parche.py, pero el terreno vuelve al mar al pie de los muelles de
src/norte/ribeira.ts: a 8 m por vértice la tierra asomaría por delante del muro."""
import gzip, json, math, pathlib, subprocess, sys
import numpy as np
import parche
from comun import crudo

RAIZ = pathlib.Path(__file__).resolve().parents[3]
ZONAS = [('0-n5', -21824, -35296, -21248, -34528, 'ribeira-puerto'), ('0-n6', -21824, -35680, -21312, -35360, 'ribeira-nautico'),
         ('0-n6', -18976, -37440, -18752, -37184, 'palmeira-puerto'), ('n1-n4', -24160, -31040, -23552, -30432, 'aguino-puerto'),
         ('n2-n6', -28576, -36864, -28064, -36384, 'corrubedo-puerto'), ('n1-n3', -22880, -25376, -22432, -24992, 'salvora-peirao'),
         ('n2-n6', -27296, -37696, -26144, -36640, 'corrubedo-duna')]

def tramo(a, b, x, z):
    """Metros a lo largo y hacia tierra (a la derecha) del borde a-b."""
    largo = math.dist(a, b); ux, uz = (b[0] - a[0]) / largo, (b[1] - a[1]) / largo
    return (x - a[0]) * ux + (z - a[1]) * uz, -(x - a[0]) * uz + (z - a[1]) * ux, largo

obra = json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', '-e',
    "import('./src/norte/ribeira.ts').then(m=>console.log(JSON.stringify(m.ribeiraWorks)))"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)

def talla(oeste, norte, h):
    x, z = np.meshgrid(oeste + 8. * np.arange(h.shape[1]), norte + 8. * np.arange(h.shape[0]))
    mar = np.zeros(h.shape, bool)
    for q in obra['quays']:
        for a, b in zip(q['line'], q['line'][1:]):
            u, v, largo = tramo(a, b, x, z); mar |= (u > -3) & (u < largo + 3) & (v > -14) & (v < 4)
    firme = np.zeros(h.shape, bool)
    for q in obra['quays']:
        for a, b in zip(q['line'], q['line'][1:]):
            u, v, largo = tramo(a, b, x, z); firme |= (u > 4) & (u < largo - 4) & (v >= 4) & (v < q['depth'] + 6)
    for m in obra['moles']:
        if m['from'][0] < -28000: continue   # el de Corrubedo se apoya en la roca
        u, v, largo = tramo(m['from'], m['to'], x, z); mar |= (u > 8) & (u < largo + 10) & (np.abs(v) < m['width'] / 2 + 8)
    return np.where(mar & ~firme & (h > -2), -2, h)

def crudo_tallado(x0, z0, paso, h):
    return crudo(x0, z0, paso, h if x0 == -27296 else talla(x0, z0, h))

parche.crudo = crudo_tallado
for zona in ZONAS: parche.parche(sys.argv[1], *zona)
