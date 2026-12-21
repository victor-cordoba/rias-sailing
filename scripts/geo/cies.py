"""Offline Cíes detail from IGN. Keep source rasters outside the public build."""
import argparse
import base64
import hashlib
import io
import json
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from PIL import Image
from rasterio.io import MemoryFile
from rasterio.warp import reproject, Resampling

from fuse import destination, warp
from rasterio import Affine
from terrain import encode

# Game coordinates, internal to five tiles. Common edge transition in coastField.
SECTORS = [
    (-15904, -1216, -13920, 1504),
    (-15872, 1568, -13856, 5600),
    (-13792, 4640, -12960, 5600),
    (-15168, 5664, -13856, 6112),
    (-13792, 5664, -12960, 6112),
]
MDT = ('https://servicios.idee.es/wcs-inspire/mdt?SERVICE=WCS&VERSION=2.0.1'
       '&REQUEST=GetCoverage&COVERAGEID=Elevacion4258_5&SUBSET=Long(-8.935,-8.875)'
       '&SUBSET=Lat(42.184,42.262)&FORMAT=image/tiff')
PNOA = ('https://servicios.idee.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0'
        '&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:4326&BBOX=')


def generate(out, export, work):
    out.mkdir(exist_ok=True, parents=True)
    records = {}

    def source(name, url):
        path = out / name
        if not path.is_file():
            with urlopen(url, timeout=65) as response:
                data = response.read(20_000_001)
                assert 0 < len(data) < 20_000_001
                assert data.startswith((b'II*', b'MM\x00*', b'\xff\xd8')), data[:180]
                path.write_bytes(data)
        data = path.read_bytes()
        records[name] = dict(source=url, bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
        print('ORIGEN', name, records[name])
        return data

    def asset(name, data):
        (out / name).write_bytes(data)
        records[name] = dict(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
        print('ISLA', name, records[name])
        if export:
            encoded = base64.b64encode(data).decode('ascii')
            for i in range(0, len(encoded), 1500):
                print('CIES', name, i, encoded[i:i+1500])

    with MemoryFile(source('cies.tif', MDT)) as mem, mem.open() as src:
        print('CRS', src.crs, src.bounds, src.res, src.width, src.height)
        assert src.crs and src.width > 440 and src.height > 850

        def sample(x, z, cols, rows, step, vertex):
            heights = np.full((rows, cols), -32768, dtype=np.float32)
            reproject(src.read(1), heights, src_crs=src.crs, src_transform=src.transform,
                      src_nodata=src.nodata, dst_crs='EPSG:4326', dst_nodata=-32768,
                      dst_transform=destination(x,z,step,vertex), resampling=Resampling.bilinear)
            return heights

        lines = []
        for x, z, east, south in SECTORS:
            data = sample(x,z,1+(east-x)//8,1+(south-z)//8,8,True)
            assert np.isfinite(data).all() and data.max() < 250
            # Over the sea, absent values are only used for the game mask.
            land = np.where(data>.25,np.maximum(1,np.rint(data)),0).astype(np.int32)
            packed = encode(land,x,z,8)
            print('ISLOTE',x,z,land.shape,np.sum(data==-32768),land.max(),np.count_nonzero(land),len(packed))
            assert np.count_nonzero(land)>20 and not land.min()
            if x==-15872:
                assert land.max()>130
                assert land[(2368-z)//8,(-14016-x)//8]==0
            lines.append(base64.b64encode(packed).decode('ascii'))
        asset('cies.b64', ('\n'.join(lines)+'\n').encode('ascii'))

        # North-up, EPSG:4326 axis order for WMS 1.3.0 is latitude, longitude.
        for row,z in [(3,-2560),(4,1536)]:
            x,step=-17920,4
            grid = destination(x,z,step)
            west,north=grid*(0,0)
            east,south=grid*(1024,1024)
            bbox=','.join(f'{n:.9f}' for n in (south,west,north,east))
            url=PNOA+bbox+'&WIDTH=1024&HEIGHT=1024&FORMAT=image/jpeg'
            try:
                photo=Image.open(io.BytesIO(source(f'cies-{row}.jpg',url))).convert('RGB')
            except OSError as error:
                if work is None:
                    raise
                print('PNOA',error,'using verified Work orthophoto')
                a,d,b,e,c,f=map(float,(work/'ria.jgw').read_text().split())
                matrix=Affine(a,b,c,d,e,f)*Affine.translation(-.5,-.5)
                original=np.asarray(Image.open(work/'ria.jpg').convert('RGB'))
                bands=warp(original.transpose(2,0,1),matrix,(3,1024,1024),grid)
                photo=Image.fromarray(bands.transpose(1,2,0))
                for name in ['ria.jpg','ria.jgw']:
                    data=(work/name).read_bytes()
                    records[name]=dict(source='Work 58c8107 / '+name, bytes=len(data),
                                       sha256=hashlib.sha256(data).hexdigest())
            assert photo.size==(1024,1024)
            if export:
                buf=io.BytesIO()
                photo.crop((500,300 if row==3 else 0,1024,1024)).save(buf,format='JPEG',quality=83)
                thumb=base64.b64encode(buf.getvalue()).decode('ascii')
                for n in range(0,len(thumb),1500):
                    print('VISTA',row,thumb[n:n+1500])
            pixels=np.asarray(photo).copy()
            height=sample(x,z,1024,1024,step,False)
            assert (height>.25).sum()>15000
            # Coloured edge for mip filtering, never a source of depths.
            pixels[(height<=.25)|(pixels.min(axis=2)>245)]=[95,104,88]
            assert np.std(pixels[height>2])>10
            buf=io.BytesIO()
            Image.fromarray(pixels).save(buf,format='WEBP',quality=83,method=5)
            asset(f'1-{row}.webp',buf.getvalue())
    asset('cies.json',(json.dumps(records,indent=2)+'\n').encode('utf8'))


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--export',action='store_true')
    parser.add_argument("--work",type=Path)
    args=parser.parse_args()
    generate(args.output,args.export,args.work)
