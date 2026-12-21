"""Prepare a compact land surface for the Ría de Vigo from a Copernicus DSM.

Run with Python 3, rasterio and numpy. Input heights are relative to EGM2008.
The zero-valued ocean in this DSM gives only an approximate shoreline.
No seabed, tidal datum, or water depths are inferred.
"""
import argparse
import base64
import gzip
import math
from pathlib import Path
import struct

import numpy as np
import rasterio
from rasterio.windows import Window

TILE = 'Copernicus_DSM_COG_10_N42_00_W009_00_DEM'
SOURCE = f'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{TILE}/{TILE}.tif'
LAT, LON = 42.244, -8.728
M_PER_DEG = 111195
EAST = M_PER_DEG * math.cos(math.radians(LAT))

def relief(src, x, z):
    if src.crs.to_epsg() != 4326 or not src.transform.is_rectilinear:
        raise ValueError(f'Expected a north-up geographic raster, got {src.crs}')
    # Sample grid vertices, not pixel corners. Read one bounded COG window.
    cols = (LON + x / EAST - src.transform.c) / src.transform.a - .5
    rows = (LAT - z / M_PER_DEG - src.transform.f) / src.transform.e - .5
    left = math.floor(cols.min())
    top = math.floor(rows.min())
    right = math.ceil(cols.max()) + 1
    bottom = math.ceil(rows.max()) + 1
    if left < 0 or top < 0 or right > src.width or bottom > src.height:
        raise ValueError('Area outside N42 W009')
    window = Window(left, top, right - left, bottom - top)
    data = src.read(1, window=window, out_dtype='float32')
    if not np.isfinite(data).all() or data.min() < -100 or data.max() > 2000:
        raise ValueError('Invalid height or missing data in DSM')
    if src.nodata is not None and np.any(data == src.nodata):
        raise ValueError('NoData pixels in the selected window')
    cols -= left
    rows = (rows - top)[:, None]
    ix, iz = np.floor(cols).astype(int), np.floor(rows).astype(int)
    dx, dz = cols - ix, rows - iz
    ix1, iz1 = np.minimum(ix + 1, data.shape[1]-1), np.minimum(iz + 1, data.shape[0]-1)
    north = (1 - dx) * data[iz, ix] + dx * data[iz, ix1]
    south = (1 - dx) * data[iz1, ix] + dx * data[iz1, ix1]
    smooth = north * (1 - dz) + south * dz
    # Keep the nearest land mask to avoid growing islands when downsampling.
    dry = data[np.rint(rows).astype(int), np.rint(cols).astype(int)] > 0
    return np.where(dry, np.maximum(1, np.rint(smooth)), 0).astype(np.int32)

def encode(grid, x0, z0, spacing):
    h, w = grid.shape
    header = struct.pack('<4sHHiiI', b'VIG1', w, h, x0, z0, spacing)
    # Each row starts with an absolute value. Split zigzag deltas into byte planes.
    delta = np.diff(grid, axis=1, prepend=np.int32(0))
    zig = ((delta << 1) ^ (delta >> 31)).astype(np.uint16)
    lo, hi = zig.astype(np.uint8), (zig >> 8).astype(np.uint8)
    decoded = zig.astype(np.int32)
    assert np.array_equal(np.cumsum((decoded >> 1) ^ -(decoded & 1), axis=1), grid)
    return gzip.compress(header + lo.tobytes() + hi.tobytes(), compresslevel=9, mtime=0)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', default=SOURCE, help='Copernicus GLO-30 N42 W009 COG URL or local file')
    parser.add_argument('--step', type=int, choices=[32, 48, 64, 80, 96, 128], default=64)
    parser.add_argument('--out', type=Path, default=Path('/tmp/vigo.bin.gz'))
    parser.add_argument('--base64', type=Path, help='Optional Vite source path, e.g. src/vigo.b64')
    args = parser.parse_args()
    step = args.step
    x = np.arange(-21504 // step, 15360 // step + 1) * step
    z = np.arange(-15360 // step, 18432 // step + 1) * step
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='2',
                      GDAL_HTTP_RETRY_DELAY='2', GDAL_HTTP_TIMEOUT='35'):
        with rasterio.open(args.source) as src:
            grid = relief(src, x, z)
            print(src.name, src.crs, grid.shape, 'min/max', grid.min(), grid.max())
    for label, lat, lon in [('Vigo inicio', LAT, LON), ('Cangas', 42.2643, -8.7839),
                            ('Rande centro', 42.2877, -8.6611), ('O Castro', 42.2317, -8.7258)]:
        i = np.argmin(abs(x - (lon - LON) * EAST))
        j = np.argmin(abs(z - (LAT - lat) * M_PER_DEG))
        print(label, 'lat lon', lat, lon, 'nearest x z', x[i], z[j], 'DSM', grid[j, i])
    # Check western islands, both sides of the estuary and an open-water origin.
    if not (0.2 < (grid == 0).mean() < 0.8 and grid[z == 0, :][:, x == 0].item() == 0):
        raise ValueError('Unusable water mask or start position on land')
    if grid[:, x < -14000].max() < 100 or grid[z < 0].max() < 250 or grid[z > 0].max() < 250:
        raise ValueError('Expected relief not found in the western islands or on both shores')
    raw = encode(grid, x[0], z[0], step)
    args.out.write_bytes(raw)
    if args.base64:
        args.base64.write_bytes(base64.b64encode(raw) + b'\n')
    print('VIG1, spacing', step, 'm, land fraction', round((grid > 0).mean(), 3), 'compressed bytes', len(raw))

if __name__ == '__main__':
    main()
