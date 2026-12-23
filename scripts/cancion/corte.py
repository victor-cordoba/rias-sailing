"""Corta la canción de Gaspar para el juego: dos compases de música, el
estribillo y un bucle de treinta compases que vuelve a caer en «Gaspar».

Uso: corte.py <original.m4a> <salida.m4a>. Necesita numpy, scipy y ffmpeg.
No interviene en `npm run build`. El original se guarda fuera de Git."""
import subprocess,sys
import numpy as np
from scipy import signal as sg
R=44100;BAR=4*60/88
raw=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-map','0:a','-f','f32le','-ac','2','-ar',str(R),'-'],capture_output=True,check=True).stdout
x=np.frombuffer(raw,'f4').reshape(-1,2).astype(float)
n=lambda t:int(round(t*R))
# Bombos que abren la primera estrofa y los estribillos primero y tercero.
VERSE,FIRST,THIRD=10.972,32.790,114.608
def lag(a,b,t0,t1):
    """Desfase exacto, en muestras, entre dos pasajes con la misma base."""
    low=sg.sosfilt(sg.butter(3,160,'low',fs=R,output='sos'),x.mean(1));u=low[n(a+t0):n(a+t1)];w=n(.02);v=low[n(b+t0)-w:n(b+t1)+w]
    q=sg.fftconvolve(v,u[::-1],'valid');return n(b+t0)-w+int(q.argmax())-n(a+t0)
def join(a,b,fade=.024):
    """`a` acaba y `b` empieza con el mismo fundido de potencia constante."""
    k=n(fade);t=np.linspace(0,np.pi/2,k)[:,None];return np.r_[a[:-k],a[-k:]*np.cos(t)+b[:k]*np.sin(t),b[k:]]
fade=n(.024)
# La voz del estribillo entra 0,4 s antes del bombo; el cambio va justo antes.
intro,chorus=lag(FIRST,VERSE,-.6,2.),lag(FIRST,THIRD,.0,1.2)
cut=n(FIRST-.46);start=cut+intro-(2*n(BAR)-n(.46))
head=x[start:cut+intro+fade].copy();k=n(.15);head[:k]*=np.linspace(0,1,k)[:,None]**2
# El bucle salta en el silencio que sigue al primer «Gaspar» del estribillo.
gap=n(FIRST+.58);tail=n(.30)
body=join(x[cut:gap+chorus],x[gap-fade:gap+tail]);y=join(head,body)
loop=chorus;first=len(y)-tail-loop
assert np.allclose(y[first+fade:first+tail],y[first+loop+fade:],atol=1e-9)
y*=.89/abs(y).max()
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(R),'-i','-','-map_metadata','-1','-c:a','aac','-b:a','96k','-movflags','+faststart',sys.argv[2]],input=y.astype('f4').tobytes(),check=True)
print('compases del bucle',round(loop/R/BAR,3),'desfase intro',intro/R);print('segundos',round(len(y)/R,3),'entra «Gaspar»',round(len(head)/R-.024,3),'bucle desde',round(first/R+.1,3),'dura',round(loop/R,6),'rms',round(20*np.log10(y.std()),1))
