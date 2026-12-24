"""Lleva a public/geodata/fondo.webp solo una ventana del fondo recién
calculado, sin tocar el resto de la ría.

Uso: python scripts/mar/ventana.py <fondo anterior.webp> <trabajo> oeste norte este sur
Donde ya había mar se conservan la profundidad mayor y el fondo menos
arenoso de los dos: EMODnet da 1,2 m en toda su celda de costa."""
import os,sys
import numpy as np
from PIL import Image

antes,work=sys.argv[1:3];oeste,norte,este,sur=map(int,sys.argv[3:7])
geo=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/')
a=np.asarray(Image.open(antes)).copy();b=np.asarray(Image.open(work+'/fondo.png'))
x0,z0,x1,z1=(oeste+22016)//16,(norte+14848)//16,(este+22016)//16,(sur+14848)//16
o=a[z0:z1,x0:x1];n=b[z0:z1,x0:x1].copy()
mar=o[...,2]>=132
n[...,0]=np.where(mar,np.maximum(o[...,0],n[...,0]),n[...,0])
n[...,1]=np.where(mar,np.minimum(o[...,1],n[...,1]),n[...,1])
a[z0:z1,x0:x1]=n
Image.fromarray(a).save(geo+'fondo.webp',lossless=True,method=6)
