"""Sonda de la ensenada de San Simón para la carta de las lecciones.

Uso: python scripts/mar/sansimon.py <trabajo>
Fuente: INTECMAR, Xunta de Galicia, proyecto RAIAco. Malla de 10 m levantada
con sonda multihaz por CartoGalicia en febrero y marzo de 2012. Se permite
cualquier uso si se cita al INTECMAR.
https://xeocatalogo.intecmar.gal/geonetwork/srv/api/records/GLG_INTECMAR_BATIMETRIA_SANSIMON_2014

Escribe public/geodata/sansimon.bin (gzip): dos planos de 16 m por celda.
1. Pasos de 20 cm bajo el cero del puerto de Vigo, + 40. Menos de 40, descubre.
2. 1 medido, 2 rellenado desde la sonda más cercana hasta la orilla, 0 sin dato.

La ficha dice que las alturas van sobre el nivel medio de Alicante. No cuadra:
en la orilla quedan 1,8 m por encima del MDT05 del IGN, justo lo que separa ese
nivel del cero del puerto (1,772 m). Se leen, por tanto, sobre el cero del puerto.
"""
import gzip,math,os,struct,sys,urllib.request
import numpy as np
from pyproj import Transformer
from scipy import ndimage as nd

work=sys.argv[1];here=os.path.dirname(os.path.abspath(__file__));raw=os.path.join(work,'sansimon.dods')
if not os.path.exists(raw):
    urllib.request.urlretrieve('https://opendap.intecmar.gal/thredds/dodsC/bathymetry/SanSimon_Bat.nc.dods',raw)
data=open(raw,'rb').read();at=data.index(b'Data:\n')+6
def array(n):
    global at
    assert struct.unpack('>II',data[at:at+8])==(n,n)
    out=np.frombuffer(data,'>f8',n,at+8).astype(float);at+=8+8*n
    return out
e=array(426);up=array(736*426).reshape(736,426);n=array(736)
E,N=np.meshgrid(e,n);ok=np.isfinite(up)&(up<9000)
lon,lat=Transformer.from_crs(23029,4258,always_xy=True).transform(E[ok],N[ok])
x=(lon+8.728)*111195*math.cos(math.radians(42.244));z=(42.244-lat)*111195
# Misma rejilla que fondo.webp. Ha de coincidir con src/soundings.ts.
X0,Z0,W,H=5280,-12096,272,480
i=((x-X0)/16).astype(int);j=((z-Z0)/16).astype(int);k=j*W+i
total=np.bincount(k,-up[ok],W*H).reshape(H,W);many=np.bincount(k,minlength=W*H).reshape(H,W)
seen=many>0
far,near=nd.distance_transform_edt(~seen,return_indices=True)
depth=np.where(seen,total/np.maximum(many,1),0)[tuple(near)]
kind=np.where(seen,1,np.where((far*16<450)&(X0+16*np.arange(W)>5450),2,0))
out=np.stack([np.clip(np.round(depth*5)+40,0,255),kind]).astype('u1')
file=os.path.join(here,'../../public/geodata/sansimon.bin')
with open(file,'wb') as f:f.write(gzip.compress(out.tobytes(),9,mtime=0))
print(seen.mean(),depth[seen].min(),depth[seen].max(),os.path.getsize(file))
