"""Prepare PNOA colour at 2 m/pixel for the central Cíes tile, offline."""
import argparse
import base64
import hashlib
import io
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image
from rasterio import Affine
from rasterio.io import MemoryFile
from rasterio.warp import reproject, Resampling, transform_bounds

from cies import MDT
from fuse import destination

WMS = ('https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0'
       '&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX=')
TMS = 'https://tms-pnoa-ma.idee.es/1.0.0/pnoa-ma/16/{}/{}.jpeg'
GRID = destination(-17920,1536,2)
SIZE = 2048


def generate(out, export):
    out.mkdir(parents=True,exist_ok=True)
    records = {}

    def fetch(name, url):
        p = out/name
        if not p.exists():
            req = Request(url, headers={'User-Agent':'RiasSailing/0.5 (+https://sailing.victorcordoba.com/)'})
            with urlopen(req,timeout=25) as r:
                content = r.read(16000001)
                if len(content)>16000000 or not content.startswith((b'\xff\xd8',b'II*',b'MM\x00*')):
                    raise ValueError(str(content[:110]))
                p.write_bytes(content)
        data = p.read_bytes()
        records[name] = dict(source=url,sha256=hashlib.sha256(data).hexdigest(),bytes=len(data))
        return data

    def save(name, data):
        (out/name).write_bytes(data)
        records[name] = dict(sha256=hashlib.sha256(data).hexdigest(),bytes=len(data))
        print('DERIVADO',name,records[name])
        if export:
            encoded = base64.b64encode(data).decode()
            for i in range(0,len(encoded),1500):
                print('CIES',name,i,encoded[i:i+1500])

    def limits(crs):
        west,north=GRID*(0,0)
        east,south=GRID*(SIZE,SIZE)
        return transform_bounds('EPSG:4326',crs,west,south,east,north)

    def wms():
        w,s,e,n=limits('EPSG:25829')
        w,s,e,n=math.floor(w),math.floor(s),math.ceil(e),math.ceil(n)
        url=WMS+f'{w},{s},{e},{n}&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg'
        photo=Image.open(io.BytesIO(fetch('rodas.jpg',url))).convert('RGB')
        assert photo.size==(SIZE,SIZE)
        return photo,Affine((e-w)/SIZE,0,w,0,(s-n)/SIZE,n),'EPSG:25829'

    def tms():
        w,s,e,n=limits('EPSG:3857')
        edge=math.pi*6378137
        tile=2*edge/65536
        col=lambda v: math.floor((v+edge)/tile)
        # Keep the original verified background for open sea. Only fetch
        # columns that contain the islands. South-up TMS tile numbering.
        a,b,c,d=col(w+.455*(e-w)),col(s),col(e),col(n)
        assert (c-a+1)*(d-b+1)<=66
        picture=Image.new('RGB',((c-a+1)*256,(d-b+1)*256),(95,104,88))
        for x in range(a,c+1):
            for y in range(b,d+1):
                raw=fetch(f'{x}-{y}.jpg',TMS.format(x,y))
                piece=Image.open(io.BytesIO(raw))
                assert piece.size==(256,256)
                picture.paste(piece,(256*(x-a),256*(d-y)))
        return picture,Affine(tile/256,0,a*tile-edge,0,-tile/256,(d+1)*tile-edge),'EPSG:3857'

    try:
        photo,affine,crs=wms()
    except (OSError, ValueError) as error:
        print('WMS',error)
        photo,affine,crs=tms()
    print('FOTO',crs,photo.size,len(records))
    target=np.zeros((3,SIZE,SIZE),dtype='uint8')
    reproject(np.asarray(photo).transpose(2,0,1),target,src_crs=crs,src_transform=affine,
              dst_crs='EPSG:4326',dst_transform=GRID,resampling=Resampling.bilinear)
    pixels=target.transpose(1,2,0)
    with MemoryFile(fetch('cies.tif',MDT)) as mem, mem.open() as mdt:
        h=np.zeros((SIZE,SIZE),dtype='float32')
        reproject(mdt.read(1),h,src_crs=mdt.crs,src_transform=mdt.transform,
                  dst_crs='EPSG:4326',dst_transform=GRID,resampling=Resampling.bilinear)
    # Aerial alignment checks at the lagoon, sand and forested slopes.
    # X -14352 on the dry dune and X -14016 offshore, Z 2368.
    print("DUNA",h[416,1784],h[416,1952],np.std(pixels[h>3]),np.mean(pixels[h>3].max(axis=1)<3))
    assert h[416,1784]>2 and h[416,1952]<.25
    assert np.std(pixels[h>3])>13 and np.mean(pixels[h>3].max(axis=1)<3)<.001
    def preview(name, box):
        buf=io.BytesIO()
        Image.fromarray(pixels).crop(box).save(buf,format='JPEG',quality=89)
        s=base64.b64encode(buf.getvalue()).decode()
        for i in range(0,len(s),1500):
            print('VISTA',name,s[i:i+1500])
    if export:
        preview('rodas',(1392,0,2048,800))
        preview('faro',(1080,650,1800,1120))
        preview('sur',(1500,1232,2048,2048))
    pixels[(h<=.25)|(pixels.min(axis=2)>248)]=[95,104,88]
    buf=io.BytesIO()
    Image.fromarray(pixels).save(buf,format='WEBP',quality=83,method=5)
    save('1-4.webp',buf.getvalue())
    save('rodas.json',(json.dumps(records,indent=2)+'\n').encode())


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--export',action='store_true')
    args=parser.parse_args()
    generate(args.output,args.export)
