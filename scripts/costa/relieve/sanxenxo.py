"""Relieve a 8 m de Sanxenxo, Portonovo y Raxó, con sus dársenas vacías.

python sanxenxo.py recortes

La media de 8 m saca una playa al pie de cada muelle. Aquí el agua de la foto de
2023 entra unos metros bajo la piedra, que se construye en src/norte/sanxenxo-ports.ts.
La ermita de A Lanzada no tiene muelles y sale tal cual de parche.py."""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_dilation
from fuentes import tesela
from parche import parche

ZONAS = [
    ('3-n1', (-6880, -17760, -5760, -16736), 'sanxenxo-puerto', [
        [(-6454, -17240), (-6417, -17233), (-6372, -17182), (-6380, -17146), (-6280, -17135), (-6285, -17084), (-6379, -17097), (-6396, -16952),
         (-6160, -16916), (-6086, -16997), (-6075, -16979), (-6044, -16954), (-6030, -16972), (-6036, -17020), (-6200, -17240)]]),
    ('3-n1', (-8064, -17312, -7328, -16480), 'portonovo', [
        [(-7885, -16841), (-7884, -16818), (-7858, -16787), (-7756, -16727), (-7750, -16723), (-7750, -16676), (-7670, -16667), (-7628, -16697),
         (-7594, -16732), (-7590, -16762), (-7518, -16753), (-7518, -16714), (-7486, -16714), (-7484, -16790), (-7735, -16880), (-7775, -16877), (-7838, -16856)]]),
    ('4-n1', (-2432, -17824, -1952, -17504), 'raxo', [[(-2240, -17644), (-2190, -17644), (-2140, -17520), (-2220, -17520)]]),
]

def vacia(r, clave, zonas):
    x0, z0, *_ = tesela(clave)
    m = Image.new('1', r.shape[::-1])
    for z in zonas:
        ImageDraw.Draw(m).polygon([((x - x0) / 2, (y - z0) / 2) for x, y in z], fill=1)
    return np.where(binary_dilation(np.asarray(m), iterations=2), 0, r)

if __name__ == '__main__':
    for clave, caja, nombre, agua in ZONAS:
        parche(sys.argv[1], clave, *caja, nombre, lambda r: vacia(r, clave, agua))
