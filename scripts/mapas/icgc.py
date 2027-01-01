"""Relieve de 1 m del ICGC (LiDAR territorial 2021-2023, CC BY 4.0) por su WMS.

El servicio da cada petición en gris, estirada entre la cota menor y la mayor del
recuadro. Dos consultas de punto por recuadro devuelven el gris a metros."""
from concurrent.futures import ThreadPoolExecutor
import io, pathlib, re, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
W='https://geoserveis.icgc.cat/servei/catalunya/elevacions-territorial/wms?SERVICE=WMS&VERSION=1.3.0&STYLES=&CRS=EPSG:25831'
CAPA={'suelo':'model-elevacions-terreny-catalunya-lidar-1m-2021-2023','todo':'model-superficies-catalunya-lidar-1m-2021-2023'}
L=128
def pide(u):
    r=subprocess.run(['curl','-sS','--fail','--retry','5','--retry-all-errors','-m','60',u],capture_output=True)
    if r.returncode: raise SystemExit(r.stderr.decode())
    return r.stdout
def trozo(capa,e,n):
    """L x L cotas; NaN en el mar. e, n: esquina suroeste."""
    b=f'{W}&LAYERS={CAPA[capa]}&BBOX={e},{n},{e+L},{n+L}&WIDTH={L}&HEIGHT={L}'
    a=np.asarray(Image.open(io.BytesIO(pide(b+'&REQUEST=GetMap&FORMAT=image/png&TRANSPARENT=true'))).convert('RGBA')).astype('f4')
    g,ok=a[...,0],a[...,3]>128
    if ok.sum()<3: return np.full((L,L),np.nan,'f4')
    lo,hi=(np.argwhere(ok&(g==v))[0] for v in (g[ok].min(),g[ok].max()))
    def cota(p):
        t=pide(b+f'&REQUEST=GetFeatureInfo&QUERY_LAYERS={CAPA[capa]}&FORMAT=image/png&INFO_FORMAT=text/plain&I={p[1]}&J={p[0]}').decode()
        m=re.search(r"value_0 = '([-\d.]+)'",t); return float(m[1]) if m else np.nan
    a0,a1=cota(lo),cota(hi); g0,g1=g[tuple(lo)],g[tuple(hi)]
    return np.where(ok,a0+(g-g0)*((a1-a0)/max(g1-g0,1)),np.nan).astype('f4')
def mosaico(capa,e0,n0,e1,n1,f):
    f=pathlib.Path(f)
    if f.exists(): return np.load(f)
    nx,ny=(e1-e0)//L,(n1-n0)//L; A=np.full((ny*L,nx*L),np.nan,'f4')
    def uno(q):
        i,j=q; A[(ny-1-j)*L:(ny-j)*L,i*L:(i+1)*L]=trozo(capa,e0+i*L,n0+j*L)
    with ThreadPoolExecutor(6) as p: list(p.map(uno,[(i,j) for j in range(ny) for i in range(nx)]))
    np.save(f,A); return A
