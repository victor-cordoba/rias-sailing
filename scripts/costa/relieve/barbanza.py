"""Relieve a 8 m de los puertos de A Pobra, Cabo de Cruz, Escarabote, Rianxo y Bodión.

python barbanza.py <recortes de fuentes.py>

Como parche.py, pero el terreno vuelve al mar al pie de los muelles y debajo de
los diques de src/norte/barbanza-site.ts: a 8 m por vértice asomaría por delante
del muro, y un dique de diez metros saldría a trozos."""
import json, math, pathlib, subprocess, sys
import numpy as np
import parche
from comun import crudo

RAIZ = pathlib.Path(__file__).resolve().parents[3]
ZONAS = [('1-n7', -17280, -40768, -16608, -39936, 'pobra-puerto'), ('2-n7', -13632, -41760, -12960, -40928, 'cruz-puerto'),
         ('1-n8', -14432, -43904, -14144, -43552, 'escarabote-puerto'), ('3-n8', -8096, -45664, -7392, -44512, 'rianxo-puerto'),
         ('2-n8', -10816, -45344, -10464, -44832, 'bodion-puerto')]

def tramo(a, b, x, z):
    """Metros a lo largo y hacia la derecha del borde a-b."""
    largo = math.dist(a, b); ux, uz = (b[0] - a[0]) / largo, (b[1] - a[1]) / largo
    return (x - a[0]) * ux + (z - a[1]) * uz, -(x - a[0]) * uz + (z - a[1]) * ux, largo

def plano(archivo, parte='m'):
    return json.loads(subprocess.run(['node', '--experimental-strip-types', '--no-warnings', '-e',
        f"import('./src/norte/{archivo}').then(m=>console.log(JSON.stringify({parte})))"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout)
pares = lambda linea: list(zip(linea, linea[1:]))

def talla(obra, oeste, norte, h):
    x, z = np.meshgrid(oeste + 8. * np.arange(h.shape[1]), norte + 8. * np.arange(h.shape[0]))
    mar, firme = np.zeros(h.shape, bool), np.zeros(h.shape, bool)
    for q in obra['quays']:
        for a, b in pares(q['line']):
            u, v, largo = tramo(a, b, x, z)
            mar |= (u > -3) & (u < largo + 3) & (v > -14) & (v < 4)
            firme |= (u > 4) & (u < largo - 4) & (v >= 4) & (v < q['depth'] + 6)
    ejes = [(a, b, d['width'] + 24, d.get('raiz', 6) if a == d['line'][0] else -16, d.get('punta', 10)) for d in obra['dikes'] for a, b in pares(d['line'])] + [(m['from'], m['to'], m['width'], m.get('raiz', 6), 10) for m in obra['moles'] + obra['ramps']]
    for a, b, ancho, raiz, punta in ejes:
        u, v, largo = tramo(a, b, x, z); mar |= (u > raiz) & (u < largo + punta) & (np.abs(v) < ancho / 2 + 9)
    return np.where(mar & ~firme & (h > -2), -2, h)

def retales(recortes, obra, zonas):
    """También para muros.py."""
    parche.crudo = lambda x0, z0, paso, h: crudo(x0, z0, paso, talla(obra, x0, z0, h))
    for zona in zonas: parche.parche(recortes, *zona)

if __name__ == '__main__': retales(sys.argv[1], plano('barbanza-site.ts'), ZONAS)
