# Guion del tráiler, tercera versión. Canción entera, sin corte: entrada (compases 0 a 4), estrofa (4 a 12, la tripulación),
# estribillo «GASPAR» (12 a 20, aparece Gaspar), segunda estrofa (20 a 28) y estribillo final. Compás = 2,724 s.
# Las tomas con "vieja" salen de tomas-1080p (segunda versión); las demás se graban. `hueco` = toma provisional a sustituir.
import json
B=2.724;D0=0.064;FPS=30
P=json.load(open('prueba.json'));V=json.load(open('tomas.json'))
P['detalle-cana'].update(alto=2.8,dist=1.9,mira=1.1,fov=40)
P['nemo-cara'].update(altura=[-.06,0],giro=[-60,80])
P['capitan-tormenta']=P.pop('patoso-tormenta')
for k,gi in [('infiesta-cara',[-80,70]),('capitan-cara',[75,-80]),('patoso-cara',[-80,75]),('nemo-cara',[-75,80]),('pirata-cara',[80,-75]),('capitan-tormenta',[75,-75])]:
    P[k].pop('claves',None);P[k].update(cara=1,giro=gi,dcara=[.62,.85],altura=[0,.05],sobre=0,fov=36,suave=1)
P['infiesta-cara'].update(dcara=[.62,1.5],fov=[36,46])
T=[("rande-dron",0,2,'vieja'),("gabi-oceanis",2,2,0),
("infiesta-cara",4,1,0),("capitan-cara",5,1,0),("detalle-proa",6,.5,0),("detalle-cana",6.5,.5,0),("patoso-cara",7,1,0),
("sanmartino-dron",8,2,0),("peineta-infiesta",10,1,'peineta'),("peineta-gabi",11,1,'peineta'),
("gaspar-salto",12,1,'vieja'),("gaspar-timon",13,1,'vieja'),("cat-virada",14,2,'vieja'),("tormenta-rayo",16,1,0),("spi-santiago",17,1,'vieja'),("farina-gaspar",18,2,'vieja'),
("vigo-dron",20,2,0),("nemo-cara",22,1,0),("pirata-cara",23,1,0),("capitan-tormenta",24,1,0),("noche-vigo",25,1,'vieja'),("amanecer",26,1,0),("j80-recorrido",27,1,0),
("gaspar-salto-3",28,1,'vieja'),("baiona-dron",29,2,'vieja'),("final",31,2.6,'vieja')]
shots={};edit=[];pe={}
Q=json.load(open('/mnt/project-files/peineta/tomas-peineta.json'))
Q={'peineta-infiesta':dict(Q['1-infiesta'],peineta=dict(t0=.45,hold=1.2,bearing=45)),'peineta-gabi':dict(Q['2-gabi'],peineta=dict(t0=.4,hold=1.25,bearing=-100))}
for name,b,n,old in T:
    a=round((D0+b*B)*FPS) if b>0 else 0;z=round((D0+(b+n)*B)*FPS)
    if old=='peineta':
        f=Q[name];f['dur']=(z-a)/FPS;pe[name]=f
    if not old:
        f=P[name];f["dur"]=(z-a)/FPS;shots[name]=f
    edit.append((name,a,z-a,old or ''))
json.dump(pe,open("tomas-p.json","w"),ensure_ascii=False,indent=0)
json.dump(shots,open("tomas3.json","w"),ensure_ascii=False,indent=0)
json.dump(dict(tomas=edit,titulo=round((D0+32*B)*FPS)),open("montaje3.json","w"))
print(len(T),"tomas",edit[-1][1]+edit[-1][2],"fotogramas; nuevas",sum(e[2] for e in edit if e[3] in ('','peineta')))
