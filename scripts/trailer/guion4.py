# Guion del tráiler, cuarta versión. Misma canción entera y mismos compases que la tercera (compás = 2,724 s).
# Origen de cada toma: 'v2' y 'v3' son tomas ya grabadas (carpetas de JPG extraídas de tomas-1080p); 'v4' se graba ahora.
# El cuarto valor es el fotograma de la toma original por el que se empieza. `hueco` marca los sitios reservados.
import json
B=2.724;D0=0.064;FPS=30
N=json.load(open('t5.json'))
O=82  # fotogramas de apertura: la ría sola, con gaviotas, antes de que entre la canción
N['rande-noche'].update(dist=[22,16])
N['gaspar-laser'].update(mira=2.3,fov=66)
T=[("rande-dron",0,2,'v2',0),("gabi-oceanis",2,2,'v3',0),
("infiesta-cara",4,1,'v3',0),("capitan-cara",5,1,'v3',0),("detalle-proa",6,.5,'v3',0),("detalle-cana",6.5,.5,'v3',0),("patoso-cara",7,1,'v3',0),
("sanmartino-dron",8,2,'v3',0),("peineta-infiesta",10,1,'p4',0),("peineta-gabi",11,1,'p4',0),          # p4: grabadas con toma-con-peineta.mjs y tomas-p4.json (rama 2zktpv abc4f2f)
("gaspar-laser",12,1,'v4',0),("gaspar-timon",13,1,'v2',0),("cat-virada",14,1,'v2',0),("regata",15,1,'v4',0),("tormenta-rayo",16,1,'v3',0),("spi-santiago",17,1,'v2',0),("farina-playa",18,2,'v4',0),
("vigo-dron",20,2,'v4',0),("sobrina-cat",22,1,'v4',0),                                                  # Sobrina (rama rr0dvy 9192d28, DOBLE=nemo:sobrina)
("pirata-cara",23,1,'v3',0),("gabi-tormenta",24,1,'v4',0),("rande-noche",25,1,'v4',0),("amanecer-infiesta",26,1,'v4',0),
("ventas-oceanis",27,1,'v4',0),("bubba-j80",28,1,'v4',0),                                           # Ventas y Bubba (rama 2zktpv 03da630, DOBLE=nemo:ventas y DOBLE=nemo:bubba)
("baiona-dron",29,1,'v2',81),("barca",30,1,'b4',0),                                                                            # b4: la barca, con toma.mjs (clave `barca`) y tomas-barca4.json
("gaspar-pirata",31,1,'v4',0),("final",32,1.6,'v2',82)]
shots={'apertura':N['apertura']};N['apertura']['dur']=O/FPS;edit=[('apertura',0,O,'v4',0)]
for name,b,n,src,off in T:
    a=round((D0+b*B)*FPS) if b>0 else 0;z=round((D0+(b+n)*B)*FPS)
    if src in('p4','b4'):src='v4'
    elif src=='v4':f=N[name];f['dur']=(z-a)/FPS;shots[name]=f
    edit.append((name,a+O,z-a,src,off))
json.dump(shots,open("tomas4.json","w"),ensure_ascii=False,indent=0)
json.dump(dict(tomas=edit,titulo=round((D0+32*B)*FPS)+O,musica=O/FPS),open("montaje4.json","w"))
print(len(T),"tomas",edit[-1][1]+edit[-1][2],"fotogramas;",{k:round(v['dur']*FPS) for k,v in shots.items()})
