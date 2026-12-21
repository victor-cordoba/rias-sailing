"""Fuse the two Work GLBs and their higher resolution MDT rasters offline.

Inputs stay in a separate checkout. Output is a single height field for the
game and chart, plus a small colour atlas and optional detailed WebP tiles.
"""
import argparse
import base64
import io
import json
import math
from pathlib import Path
import struct
import numpy as np
from PIL import Image
import rasterio
from rasterio import Affine
from rasterio.warp import reproject, Resampling
from terrain import encode, M_PER_DEG, EAST, LAT, LON

X0, Z0 = -22016, -14848
WIDTH, DEPTH, STEP = 38912, 30720, 32
TILE = 4096
CRS = 'EPSG:25829'


def destination(x, z, pixel, vertex=False):
    shift = pixel/2 if vertex else 0
    return Affine(pixel/EAST, 0, LON+(x-shift)/EAST,
                  0, -pixel/M_PER_DEG, LAT-(z-shift)/M_PER_DEG)


def warp(src, affine, shape, target, method=Resampling.bilinear):
    dst = np.zeros(shape, dtype=src.dtype)
    reproject(src, dst, src_crs=CRS, src_transform=affine,
              dst_crs='EPSG:4326', dst_transform=target, resampling=method)
    return dst


def layer(root, spec, origin):
    name = spec['id']
    buf = (root/(name+'.glb')).read_bytes()
    magic, version, size, n, kind = struct.unpack_from('<4sIII4s',buf)
    assert (magic,version,size,kind)==(b'glTF',2,len(buf),b'JSON')
    doc = json.loads(buf[20:20+n])
    mesh = next(m for m in doc['meshes'] if m['name']=='Terreno')
    prim = mesh['primitives'][0]
    assert doc['accessors'][prim['indices']]['count'] == spec['triangles']*3
    acc = doc['accessors'][prim['attributes']['POSITION']]
    view = doc['bufferViews'][acc['bufferView']]
    assert acc['componentType']==5126 and view.get('byteStride',12)==12
    offset = 28+n+view.get('byteOffset',0)+acc.get('byteOffset',0)
    positions = np.frombuffer(buf, dtype='<f4', count=acc['count']*3, offset=offset).reshape(-1,3)
    west,south,east,north=spec['extent_W_S_E_N']
    spacing=spec['meshStep_m']
    elevation=np.zeros(((north-south)//spacing+1,(east-west)//spacing+1),np.float32)
    u=np.rint((positions[:,0]+origin[0]-west)/spacing).astype(int)
    v=np.rint((positions[:,2]+north-origin[1])/spacing).astype(int)
    elevation[v,u]=positions[:,1]
    matrix=Affine(spacing,0,west-spacing/2,0,-spacing,north+spacing/2)
    with rasterio.open(root/(name+'.tif')) as src:
        assert src.crs.to_epsg()==25829 and list(src.bounds)==[west,south,east,north]
        assert src.res[0]==spec['mdtGrid_m']
        mdt=src.read(1,out_dtype='float32')
        assert np.isfinite(mdt).all() and not np.any(mdt==src.nodata)
        mtx=src.transform
    shape=(DEPTH//STEP+1,WIDTH//STEP+1)
    target=destination(X0,Z0,STEP,True)
    model=warp(elevation,matrix,shape,target)
    detail=warp(mdt,mtx,shape,target)
    # Keep the GLB's relief on inland slopes. The original MDT supplies the
    # coastal mask and smaller details, including breaks omitted by decimation.
    height=np.where(detail>.25,np.maximum(1,np.rint(np.where(detail<6,detail,.7*detail+.3*model))),0)
    footprint=np.zeros_like(elevation)
    ramp=np.minimum(np.arange(elevation.shape[0]),np.arange(elevation.shape[0])[::-1])
    columns=np.minimum(np.arange(elevation.shape[1]),np.arange(elevation.shape[1])[::-1])
    footprint[:]=np.clip(np.minimum(ramp[:,None],columns)*spacing/200,0,1)
    alpha=warp(footprint,matrix,shape,target)
    a,d,b,e,c,f=map(float,(root/(name+'.jgw')).read_text().split())
    geo=Affine(a,b,c,d,e,f)*Affine.translation(-.5,-.5)
    photo=Image.open(root/(name+'.jpg')).convert('RGB')
    assert geo*(0,0)==(west,north) and geo*photo.size==(east,south)
    print('MODELO',name,positions.shape,spec['triangles'],photo.size,geo)
    return height,alpha,np.asarray(photo).transpose(2,0,1),geo


def generate(root, out):
    manifest=json.loads((root/'manifest.json').read_text())
    assert manifest['crs']==CRS and manifest['originEN_m']==[524000,4679000]
    full,near=[layer(root,s,manifest['originEN_m']) for s in manifest['layers']]
    far,close=full[0],near[0]
    a=near[1]
    grid=np.rint(np.where(a>.5,close,far)).astype(np.int32)
    blend=(far>0)&(close>0)
    grid[blend]=np.rint((far*(1-a)+close*a)[blend]).astype(np.int32)
    out.mkdir(exist_ok=True,parents=True)
    data=encode(grid,X0,Z0,STEP)
    (out/'vigo.b64').write_bytes(base64.b64encode(data)+b'\n')
    print('MALLA',grid.shape,len(data),'agua',np.mean(grid==0))
    for x,z in [(0,0),(150,-60),(-4544,-1216),(5184,-4416),(-14400,2368),
                (7296,-6912),(-5850,1080),(483,103),(-4550,-1510),(242,62)]:
        print('PUNTO',x,z,grid[round((z-Z0)/STEP),round((x-X0)/STEP)])
    height_geo=destination(X0,Z0,STEP,True)
    def atlas(name,x,z,w,h,resolution):
        target=destination(x,z,resolution)
        shape=(h//resolution,w//resolution)
        def aligned(src):
            dst=np.empty(shape,np.float32)
            reproject(src,dst,src_crs='EPSG:4326',src_transform=height_geo,
                      dst_crs='EPSG:4326',dst_transform=target,resampling=Resampling.bilinear)
            return dst
        local=aligned(a)
        photo=warp(full[2],full[3],(3,*shape),target)
        if local.max()>.01:
            higher=warp(near[2],near[3],(3,*shape),target)
            photo=np.rint(photo*(1-local)+higher*local).astype('uint8')
        photo=photo.transpose(1,2,0).copy()
        # The ocean is rendered by the wave mesh. Neutral fill prevents sea
        # pixels and uncovered white margins from leaking into coastal mipmaps.
        land=aligned(grid.astype(np.float32))
        photo[(land<.25)|(photo.min(axis=2)>245)]=[92,106,88]
        Image.fromarray(photo).save(out/(name+'.webp'),quality=78,method=5)
    atlas('ria',X0,Z0,WIDTH,DEPTH,16)
    for col,row in [(5,3),(5,4),(4,3),(4,2),(6,2),(6,3),(7,1),(7,2),(1,3),(1,4),(2,4)]:
        x,z=X0+col*TILE,Z0+row*TILE
        atlas(f'{col}-{row}',x,z,TILE,TILE,4 if col>=4 else 8)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('root',type=Path)
    parser.add_argument('out',type=Path)
    options=parser.parse_args()
    generate(options.root,options.out)
