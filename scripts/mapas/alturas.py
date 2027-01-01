"""Altura medida de la vegetación y de los edificios, tesela a tesela.

python alturas.py mapa carpeta tesela [tesela...]

Modelos normalizados de superficies del IGN (MDSnV2.5 y MDSnE2.5, LiDAR,
CC BY 4.0 scne.es) por su WCS, pasados a la cuadrícula del juego. Deja
T-verde.npy y T-casas.npy: 2048 x 2048, un valor cada 2 m, en metros."""
import io, pathlib, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from rasterio.warp import transform
from scipy.ndimage import map_coordinates
from comun import MAPAS, TESELA
from descarga import pide

WCS = 'https://wcs-mds.idee.es/mds?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCoverage&FORMAT=image/tiff'

def capa(m, d, t, que):
    f = d / f'{t}-{que}.npy'
    if f.exists(): return
    x, z = m.esquina(t); o, s, e, n = m.caja(x, z, TESELA, TESELA); b = .0004
    datos = pide(f"{WCS}&COVERAGEID=mdsn_{'v' if que == 'verde' else 'e'}025&SUBSET=x({o - b},{e + b})&SUBSET=y({s - b},{n + b})"
                 '&SUBSETTINGCRS=http://www.opengis.net/def/crs/EPSG/0/4258')
    xs, zs = np.meshgrid(x + np.arange(1, TESELA, 2), z + np.arange(1, TESELA, 2))
    with rasterio.open(io.BytesIO(datos)) as r:
        a = r.read(1).astype('f4'); a[~np.isfinite(a) | (a < 0) | (a > 90)] = 0
        lon, lat = m.grados(xs.ravel(), zs.ravel())
        e, n = transform('EPSG:4258', r.crs, lon, lat)
        col, fila = ~r.transform * (np.array(e), np.array(n))
    v = map_coordinates(a, [fila - .5, col - .5], order=0, mode='constant').reshape(xs.shape)
    np.save(f, v.astype('f2')); print(t, que, a.shape, round(float(v.max()), 1), f'{(v > .5).mean():.3f}', flush=True)

if __name__ == '__main__':
    m, d = MAPAS[sys.argv[1]], pathlib.Path(sys.argv[2])
    with ThreadPoolExecutor(5) as p:
        list(p.map(lambda q: capa(m, d, *q), [(t, q) for t in sys.argv[3:] for q in ('verde', 'casas')]))
