"""Quita la piel de las piernas y los pies que el pantalón largo y el calzado tapan siempre.

Uso: tapado.py <id> [carpeta de salida], al final, después de capas.py. Con la rodilla doblada la
espinilla asomaba por la pernera. Los triángulos no se borran: se quedan sin área, así que el
archivo mide lo mismo y las manos, los dedos y la caída de la ropa siguen valiendo. Repetirlo no
cambia nada. No usarlo con quien enseña tobillos o va descalzo."""
import sys,struct,json,os
import numpy as np
id=sys.argv[1];out=sys.argv[2] if len(sys.argv)>2 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','tripulacion')
path=os.path.join(out,id+'.bin');raw=bytearray(open(path,'rb').read())
n=struct.unpack_from('<I',raw,4)[0];H=json.loads(raw[8:8+n]);A=H['arrays'];start=8+n
get=lambda k,t,c:np.frombuffer(raw,t,A[k][1]//np.dtype(t).itemsize,start+A[k][0]).reshape(-1,c)
skin=get('normal','i1',4)[:,3]>1 # the spare byte of the normal: above zero is skin
lead=get('skin','u1',4)[np.arange(H['vertices']),get('weight','u1',4).argmax(1)]
legs=np.isin(lead,[i for i,b in enumerate(H['bones']) if b.split('.')[0] in('th1','th2','shin','foot')])
F=get('index','<u2',3).copy();hidden=(skin&legs)[F].all(1)&(F[:,0]!=F[:,1])
F[hidden]=F[hidden][:,:1]
raw[start+A['index'][0]:start+A['index'][0]+A['index'][1]]=F.astype('<u2').tobytes()
open(path,'wb').write(raw);print(id,'triángulos tapados:',int(hidden.sum()))
