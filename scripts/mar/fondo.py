"""Fondo de la ría para el color del agua.

Uso: node --experimental-strip-types scripts/mar/costa.mjs <trabajo>
     python scripts/mar/fondo.py <trabajo>
Descarga el modelo EMODnet (CC BY 4.0, unos 115 m por celda) si no está en
la carpeta de trabajo y escribe public/geodata/fondo.webp, 16 m por píxel:
R, raíz de la profundidad / 40 m. G, fondo de arena. B, distancia a la
orilla en metros + 128, positiva hacia el mar.
Solo colorea el agua. No es una sonda ni sirve para navegar.
"""
import math,os,sys,urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as nd

work=sys.argv[1];here=os.path.dirname(os.path.abspath(__file__))
geo=os.path.join(here,'../../public/geodata/')
X0,Z0,W,H=-22016,-14848,4864,3840
south,north,west,east=42.09,42.39,-9.005,-8.515
tif=os.path.join(work,'emodnet.tif')
if not os.path.exists(tif):
    urllib.request.urlretrieve('https://ows.emodnet-bathymetry.eu/wcs?service=WCS&version=2.0.1&request=GetCoverage'
        f'&CoverageId=emodnet__mean&format=image/tiff&subset=Lat({south},{north})&subset=Long({west},{east})',tif)
image=Image.open(tif);m=image.tag_v2[34264];dem=np.array(image)

land=np.fromfile(work+'/relieve.f32','<f4').reshape(H,W)
sand=np.fromfile(work+'/arena.u8','u1').reshape(H,W)/255.
dry=land>.4
# Distancia con signo: positiva sobre el agua y cero en la línea de costa.
shore=8*(nd.distance_transform_edt(~dry)-nd.distance_transform_edt(dry))-np.where(dry,-4,4)
shore=nd.gaussian_filter(shore,1.1).astype('f4')

# El terreno de EMODnet no debe subir el fondo: se rellena desde el mar vecino.
sea=dem<-.4
near=nd.distance_transform_edt(~sea,return_distances=False,return_indices=True)
dem=nd.gaussian_filter(-dem[tuple(near)],.7)
x=X0+8*np.arange(W)+4;z=Z0+8*np.arange(H)+4
lon=-8.728+x/(111195*math.cos(math.radians(42.244)));lat=42.244-z/111195
u=(lon-m[3])/m[0]-.5;v=(lat-m[7])/m[5]-.5
deep=nd.map_coordinates(dem,np.meshgrid(v,u,indexing='ij'),order=1,mode='nearest').astype('f4')

# Playas: las que ya trazan los módulos y las orillas claras de la ortofoto.
photo=np.asarray(Image.open(geo+'ria.webp').convert('RGB').resize((W,H),Image.BILINEAR)).astype('f4')
light=photo.min(-1);warm=photo[...,0]-photo[...,2]
pale=(light>150)&(warm>-6)&dry&(land<7)
edge=dry&(shore>-45)
share=nd.uniform_filter((pale&edge).astype('f4'),13)/np.maximum(nd.uniform_filter(edge.astype('f4'),13),1e-3)
share=np.where(edge,np.clip((share-.35)/.4,0,1),0)
idx=nd.distance_transform_edt(~edge,return_distances=False,return_indices=True)
beach=nd.gaussian_filter(share[tuple(idx)],3)
beach=np.maximum(beach*np.clip(1.6-shore/260,0,1),nd.gaussian_filter(sand,1.5))
# Fuera de la orilla el fondo de las rías es arena y fango, menos junto a la roca.
open_=np.clip((shore-60)/140,0,1)
beach=np.clip(np.maximum(beach,open_*.75),0,1)

# Cerca de tierra manda un perfil de playa o de roca. Mar adentro, EMODnet.
d=np.maximum(shore,0)
gentle=.045*d;steep=.16*np.minimum(d,30)+.06*d
profile=steep+(gentle-steep)*beach
t=np.clip((d-50)/190,0,1);t=t*t*(3-2*t)
depth=np.maximum(profile*(1-t)+np.maximum(deep,1.2)*t,0)
half=lambda a:a.reshape(H//2,2,W//2,2).mean((1,3))
out=np.stack([255*np.sqrt(np.clip(half(depth)/40,0,1)),255*half(beach),np.clip(half(shore)+128,0,255)],-1)
image=Image.fromarray(np.round(out).astype('u1'))
image.save(geo+'fondo.webp',lossless=True,method=6)
image.save(work+'/fondo.png')
print(image.size,os.path.getsize(geo+'fondo.webp'))
