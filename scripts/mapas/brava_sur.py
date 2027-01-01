"""Mapa del sur de la Costa Brava: de Palamós a Blanes.

python brava_sur.py carpeta osm|datos|hace

Otro mapa aparte, para no cargar más el de Begur y Palamós. Los pasos y las
fuentes son los de brava.py. Las respuestas de Overpass van en cajas de
41.66,2.752 a 41.875,3.15, y la costa, en 41.58,2.70,41.90,3.22.

Orden: osm, datos (esperar a que acabe), hace; brava_sur_rocas.py carpeta;
  node --experimental-strip-types alturas.mjs bravasur carpeta TESELAS,
  alturas.py, verde.py y pisos.py bravasur carpeta TESELAS,
  frontera_suelo.mjs carpeta bravasur y brava_sur_pueblos.py."""
import pathlib, sys
import brava
from comun import MAPAS

brava.m = MAPAS['bravasur']
brava.TESELAS = TESELAS = '0-5 0-6 1-4 1-5 2-4 3-3 3-4 4-2 4-3 5-2 6-0 6-1 6-2 7-0'.split()
brava.obras = lambda: None

if __name__ == '__main__':
    d = pathlib.Path(sys.argv[1]).resolve()
    for q in sys.argv[2:]: {'osm': brava.osm, 'datos': brava.datos, 'hace': brava.hace}[q](d)
