"""Grano del suelo visto desde el barco: arena, hierba rala y tierra con piedras.

Origen: texturas aéreas continuas de Poly Haven (CC0), color a 1k:
  aerial_beach_01     rizos de arena          -> rojo
  aerial_grass_rock   matas y claros          -> verde
  aerial_ground_rock  tierra, piedras y ramas -> azul
De cada una queda solo el claroscuro, sin las manchas grandes, que se repetirían
a la vista: el color lo pone la foto aérea. Media 0,5 en los tres canales, para
que al alejarse los mipmaps se queden en un tono neutro.
Uso: python suelo_cerca.py <carpeta con los .jpg> [salida]
"""
import os,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]
OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/suelo-cerca.webp')
N=1024
blur=lambda a,s:nd.gaussian_filter(a,s,mode='wrap')
def grain(name,wide,fine,spread):
    a=np.asarray(Image.open(f'{SRC}/{name}.jpg').convert('L').resize((N,N),Image.LANCZOS)).astype('f')/255
    a=np.log(a**2.2+.02);a-=blur(a,wide)
    # Tres tamaños con el mismo peso: el grano suelto se pierde a cien metros.
    parts=[a-blur(a,2),blur(a,2)-blur(a,8),blur(a,8)]
    a=sum(w*p/p.std() for w,p in zip(fine,parts));a/=a.std()
    return np.clip(.5+spread*np.clip(a,-2.6,2.6),0,1)
rgb=np.dstack([grain('aerial_beach_01',60,(.7,1,.9),.15),grain('aerial_grass_rock',90,(.6,1,1.2),.17),grain('aerial_ground_rock',70,(.8,1,.9),.17)])
rgb+=.5-rgb.mean((0,1))
Image.fromarray((np.clip(rgb,0,1)*255+.5).astype('u1')).save(OUT,quality=80,method=6,use_sharp_yuv=True)
print(os.path.getsize(OUT)//1024,'KB')
