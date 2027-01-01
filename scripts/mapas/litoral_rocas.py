"""Puertos del Maresme y de Barcelona a 2 m, con el método de brava_rocas.py: el
borde de los muelles sale del LiDAR de 1 m del ICGC y el suelo, de la foto del PNOA.

python litoral_rocas.py maresme|barcelona carpeta [zona...]   -> public/geodata/MAPA/<zona>.bin y .webp"""
import pathlib, sys
import brava_rocas as r
import creus_norte as n
from comun import MAPAS

# Esquina noroeste, ancho y fondo, en múltiplos de 32 m. Los mismos van en src/world-*.ts.
ZONAS = {
    'maresme': {'arenys': (-5024, 2176, 768, 736), 'balis': (-9440, 4352, 704, 640), 'mataro': (-14400, 7392, 672, 864)},
    'barcelona': {'masnou': (256, -3168, 768, 576), 'premia': (4896, -4672, 608, 576), 'badalona': (-5568, 1344, 608, 768),
                  'forum': (-6688, 3616, 704, 1024), 'olimpic': (-9120, 6720, 640, 704), 'vell': (-10656, 7616, 1376, 1024),
                  'vela': (-10112, 8640, 736, 1056)}}

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[2]); n.m = r.m = MAPAS[sys.argv[1]]; n.ZONAS = r.ZONAS = ZONAS[sys.argv[1]]
    for zona in sys.argv[3:] or r.ZONAS: print(r.roca(d, zona), flush=True); (r.m.salida / f'{zona}-lejos.webp').unlink()
