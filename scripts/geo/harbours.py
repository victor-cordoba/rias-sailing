"""Bake near-field harbour meshes from the original Work MDT05, in metres."""
import argparse
import base64
import hashlib
from pathlib import Path

import numpy as np
import rasterio

from fuse import CRS, destination, warp
from terrain import encode

# NW and SE vertices, in the game's grid. Stay inside a single 4096 m tile.
SECTORS = [
    (-1152, -896, 2048, 1152),
    (-5248, -2304, -2944, -1152),
    (4320, -6176, 6624, -3552),
]
STEP = 8


def bake(root, output):
    lines = []
    with rasterio.open(root / 'vigo-cangas-rande.tif') as src:
        assert src.crs.to_string() == CRS and src.res == (5, 5)
        mdt = src.read(1, out_dtype='float32')
        assert np.isfinite(mdt).all() and not np.any(mdt == src.nodata)
        for x, z, east, south in SECTORS:
            assert all(v % 32 == 0 for v in [x, z, east, south])
            shape = ((south-z)//STEP+1, (east-x)//STEP+1)
            heights = warp(mdt, src.transform, shape, destination(x, z, STEP, True))
            # Same game threshold as fuse.py, millimetres/sondages are not implied.
            land = np.where(heights>.25, np.maximum(1, np.rint(heights)), 0).astype(np.int32)
            assert 0 < land.max() < 1000 and land.min() == 0
            packed = encode(land, x, z, STEP)
            print('MDT05', x, z, shape, 'dry', np.count_nonzero(land), 'bytes', len(packed))
            for u, v in [(150,-60),(0,0),(-4544,-1450),(-4544,-1216),(127,332),
                         (163,317),(195,293),(180,96),(292,9),(-4788,-1410)]:
                if x<=u<=east and z<=v<=south:
                    print('CONTROL',u,v,land[round((v-z)/STEP), round((u-x)/STEP)])
            if x == 4320:
                # Along the deck from the northern approach to the southern one.
                axis = np.deg2rad(185.32)
                for sign in [-1, 1]:
                    for n in [0, 175, 200, 347, 401, 455, 509, 563, 617, 671, 725, 779]:
                        u = 5558.26+sign*n*np.sin(axis)
                        v = -4933.49-sign*n*np.cos(axis)
                        print('APOYO', sign*n, round(u), round(v),
                              land[round((v-z)/STEP), round((u-x)/STEP)])
            lines.append(base64.b64encode(packed).decode('ascii'))
    data = ('\n'.join(lines)+'\n').encode('ascii')
    output.write_bytes(data)
    print('BORDES', len(data), hashlib.sha256(data).hexdigest())
    return lines


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('root', type=Path)
    parser.add_argument('output', type=Path)
    parser.add_argument('--export', action='store_true', help='Split derived data for private CI review')
    args = parser.parse_args()
    result = bake(args.root, args.output)
    if args.export:
        for i, line in enumerate(result):
            for n in range(0,len(line),1500):
                print('MDT8',i,n,line[n:n+1500])
