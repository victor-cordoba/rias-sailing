"""Piso de los pantalanes: tablas y hormigón en una sola textura.

Origen: texturas continuas de Poly Haven (CC0), a 1k, con su carpeta cada una:
weathered_planks (nueve tablas) y brushed_concrete.
Salida: pantalan.webp, lineal, con media 0,5: rojo, claridad de las tablas con sus
juntas y tornillos; verde, claridad del hormigón; azul, hueco entre tablas.
El color lo pone src/pontoon.ts.
Uso: python pantalan.py <carpeta de texturas> [salida]
"""
import os,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]
OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/')
N=1024
def load(name,kind):
    return np.asarray(Image.open(f'{SRC}/{name}/{kind}.jpg').convert('L').resize((N,N),Image.LANCZOS)).astype('f')/255
def light(name,wide,gain):
    a=load(name,'Diffuse')**2.2
    a=a/nd.gaussian_filter(a,wide,mode='wrap')
    return np.clip(.5*(1+gain*(a/a.mean()-1)),.03,1)
ao=load('weathered_planks','AO');gap=np.clip((.72-ao)/.45,0,1)
wood=light('weathered_planks',160,.8)*(1-.75*gap)
wood*=.5/wood.mean()
out=np.dstack([wood,light('brushed_concrete',200,1.15),gap])
Image.fromarray((np.clip(out,0,1)*255+.5).astype('u1')).save(OUT+'pantalan.webp',quality=82,method=6)
print('pantalan.webp',os.path.getsize(OUT+'pantalan.webp')//1024,'KB')
