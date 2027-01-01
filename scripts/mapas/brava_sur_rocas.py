"""Peñas y calas de Palamós a Blanes a 2 m, con el método de brava_rocas.py.

python brava_sur_rocas.py carpeta [zona...]   -> public/geodata/bravasur/<zona>.bin, .webp y -lejos.webp"""
import pathlib, sys
import brava_rocas as r
import creus_norte as n
from comun import MAPAS

n.m = r.m = MAPAS['bravasur']
# Esquina noroeste, ancho y fondo, en múltiplos de 32 m. Los mismos van en src/world-bravasur.ts.
n.ZONAS = r.ZONAS = ZONAS = {
    'tossa': (-1728, 4032, 960, 1056), 'pola': (-128, 2272, 960, 864), 'canyelles': (-5888, 6016, 1216, 544),
    'caleta': (-7648, 6464, 1344, 416), 'fenals': (-9440, 7072, 768, 480), 'cristina': (-11328, 7616, 1184, 672),
    'blanes': (-12352, 8928, 832, 832), 'palomera': (-13248, 9792, 224, 256), 'elm': (6368, -2080, 544, 928),
    'agaro': (8512, -3616, 832, 672), 'conca': (9088, -4512, 544, 512), 'rovira': (10048, -7584, 1344, 896)}

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1])
    for zona in sys.argv[2:] or ZONAS: print(r.roca(d, zona), flush=True)
