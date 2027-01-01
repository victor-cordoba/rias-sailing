"""Roca fotografiada para los acantilados: color y relieve de tres piedras.

Origen: texturas continuas de Poly Haven (CC0), a 1k, con su carpeta cada una:
  esquisto  cliff_side        lajas finas del Cap de Creus
  caliza    marble_cliff_03   bloques y grietas de Ibiza y Formentera
  granito   rock_face_03      la misma de martino-granito.webp, solo el relieve
Se quita el color de origen y las manchas grandes, que se repetirían a la vista:
el tono lo pone cada costa. Media lineal del color: 0,25 en los tres canales.
Salida: roca-<piedra>.webp (sRGB) y roca-<piedra>-relieve.webp, con la pendiente
en rojo (derecha) y verde (arriba) y el fondo de las grietas en azul.
Uso: python roca.py <carpeta de texturas> [salida]
"""
import os,sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC=sys.argv[1]
OUT=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/geodata/')
N=1024
def load(name,kind,colour=False):
    a=np.asarray(Image.open(f'{SRC}/{name}/{kind}.jpg').convert('RGB').resize((N,N),Image.LANCZOS)).astype('f')/255
    return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4) if colour else a
blur=lambda a,s:nd.gaussian_filter(a,(s,s)+(0,)*(a.ndim-2),mode='wrap')
def save(name,a,q):
    Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1')).save(OUT+name+'.webp',quality=q,method=6)
    print(name,os.path.getsize(OUT+name+'.webp')//1024,'KB')
# piedra, textura, cuánto color de origen queda, radio de las manchas que se quitan
for stone,name,keep,wide in (('esquisto','cliff_side',.30,90),('caliza','marble_cliff_03',.42,110),('granito','rock_face_03',0,0)):
    # El relieve, de la propia textura: lo hondo y estrecho queda oscuro.
    h=load(name,'Displacement')[...,0];n=load(name,'nor_gl')
    hollow=sum((blur(h,s)-h)/(np.std(blur(h,s)-h)+1e-6) for s in (5,14,40))/3
    cavity=np.clip(.62-.26*hollow,0,1)*(.35+.65*load(name,'AO')[...,0])
    cavity*=.5/cavity.mean()
    save(f'roca-{stone}-relieve',np.dstack([n[...,0],n[...,1],cavity]),84)
    if not wide:continue
    c=load(name,'Diffuse',True);l=(c@np.array([.2126,.7152,.0722],'f'))[...,None]
    flat=l/blur(l,wide)*l.mean()
    hue=c/np.maximum(l,1e-3);hue/=hue.mean((0,1))
    c=flat*(1+(hue-1)*keep);c*=.25/c.mean((0,1))
    save(f'roca-{stone}',np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055),82)
