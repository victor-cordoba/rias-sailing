import mh,os,numpy as np
M='macrodetails/'
def macro(old,muscle,weight,height,roots=(('caucasian',1),),sex='male'):
    U=M+f'universal-{sex}-';H=M+f'height/{sex}-'
    # muscle, weight, height in -1..1 about the average; old 0..1
    o={};U=M+f'universal-{sex}-';H=M+f'height/{sex}-'
    for age,wa in (('young',1-old),('old',old)):
        if not wa:continue
        for k,share in roots:o[M+f'{k}-{sex}-{age}']=wa*share
        for m,wm in (('averagemuscle',1-abs(muscle)),('maxmuscle',max(0,muscle)),('minmuscle',max(0,-muscle))):
            for f,wf in (('averageweight',1-abs(weight)),('maxweight',max(0,weight)),('minweight',max(0,-weight))):
                w=wa*wm*wf
                if w<=0:continue
                o[U+f'{age}-{m}-{f}']=w
                if height:o[H+f'{age}-{m}-{f}-'+('maxheight' if height>0 else 'minheight')]=w*abs(height)
    return o
def both(d):
    o={}
    for k,v in d.items():
        a,b=k.split('/',1)
        if b.startswith('lr-'):
            for s in 'lr':o[f'{a}/{s}-{b[3:]}']=v
        else:o[k]=v
    return o
E_='expression/units/caucasian/'
# limbs of somebody who sails: the average body has them as smooth as hoses
def limbs(k):return {'armslegs/lr-lowerarm-muscle-incr':.60*k,'armslegs/lr-upperarm-muscle-incr':.35*k,'armslegs/lr-upperarm-shoulder-muscle-incr':.10*k,'armslegs/lr-lowerleg-muscle-incr':.05*k,'armslegs/lr-upperleg-muscle-incr':.05*k,'armslegs/lr-lowerarm-fat-decr':.20*k,'torso/torso-vshape-decr':.5,'buttocks/buttocks-volume-decr':.7}
# Muscle over bone from the collar down, where the clothes let it be seen: deltoid,
# chest and shoulder blade, a waist narrower than the ribs, thigh and calf. `rig.py`
# adds it without touching the head. `m` is the build of the macro, 0 to 1; `k`, the relief.
def flesh(old,weight,height,was,m,k,sex='male'):
    d=dict(macro(old,m,weight,height,sex=sex))
    for n,w in macro(old,was,weight,height,sex=sex).items():d[n]=d.get(n,0)-w
    d.update(both({'armslegs/lr-upperleg-muscle-incr':.45*k,'armslegs/lr-lowerleg-muscle-incr':.55*k,'armslegs/lr-upperarm-shoulder-muscle-incr':.35*k,'armslegs/lr-upperarm-muscle-incr':.25*k,
        'torso/torso-muscle-pectoral-incr':.45*k,'torso/torso-muscle-dorsi-incr':.35*k,'torso/torso-vshape-decr':-.36,'torso/torso-vshape-incr':.12*k,'stomach/stomach-tone-incr':.4*k,'buttocks/buttocks-volume-decr':.35*k}))
    return d
# `cabeza` marks a generated head: how far below the chin its neck is cut,
# whether scraps of a collar hang from it, and colours to put right.
people={
 'nemo':dict(cuerpo=flesh(.42,.32,-.05,.15,.40,.8),skin='middleage_caucasian_male',eye='brown',brow='eyebrow010',mix={**macro(.42,.15,.32,-.05),**both({
   'nose/nose-scale-horiz-incr':.45,'nose/nose-volume-incr':.35,'nose/nose-hump-incr':.3,'nose/nose-point-down':.15,
   'cheek/lr-cheek-volume-incr':.45,'cheek/lr-cheek-bones-incr':.3,'chin/chin-width-incr':.35,'chin/chin-jaw-drop-incr':.1,
   'head/head-square':.35,'head/head-fat-incr':.18,'eyes/lr-eye-bag-incr':.35,'eyes/lr-eye-scale-decr':.1,
   'eyes/lr-eye-eyefold-angle-down':.4,'neck/neck-scale-horiz-incr':.3,'ears/lr-ear-scale-incr':.3,'mouth/mouth-scale-horiz-incr':.2,**limbs(.7)}),
   E_+'mouth-corner-puller':.32,E_+'eye-left-slit':.08,E_+'eye-right-slit':.08}),
 # Infiesta, Gabi and Patoso are friends of the owner and agreed to appear.
 # Their faces come from caras.json, fitted by ajuste.py to measurements.
 'gabi':dict(cuerpo=flesh(.16,.18,.05,.18,.55,1),cabeza=dict(alto=1.75,corte=.021,tope=.045,sombra=.24,piel=0xb98468,gorra=0x9c9484),skin='young_caucasian_male',eye='brown',mix={**macro(.16,.18,.18,.05),**both({**limbs(.9),'neck/neck-scale-horiz-incr':.40}),E_+'eye-left-closure':0.0,E_+'eye-right-closure':0.0,E_+'mouth-corner-puller':.10}),
 'infiesta':dict(cuerpo=flesh(.14,-.18,.06,.08,.50,1),prenda='sudadera',cabeza=dict(alto=1.80,corte=.034,tope=.058,placas=True),skin='young_caucasian_male',eye='green',mix={**macro(.14,.08,-.18,.06),**both({**limbs(.9),'neck/neck-scale-horiz-incr':.15,'neck/neck-scale-vert-incr':.2}),E_+'eye-left-closure':0.03,E_+'eye-right-closure':0.03,E_+'mouth-corner-puller':.12}),
 'patoso':dict(cuerpo=flesh(.18,.22,.05,0,.50,1),cabeza=dict(alto=1.80,corte=.034,tope=.035,pelo=0x33241b,escala=1.10),skin='young_caucasian_male',eye='brown',mix={**macro(.18,.0,.22,.05),**both({**limbs(1.),'neck/neck-scale-horiz-incr':.30}),E_+'eye-left-closure':0.02,E_+'eye-right-closure':0.02,E_+'mouth-corner-puller':.34}),
 # Ventas was on that trip too and agreed to appear (24-12-2026). Measured face,
 # 1.60 m. Her thin gold glasses are a separate piece (`gafas`), easy to leave out.
 'ventas':dict(alto=1.60,mujer=True,melena=True,gafas=True,tono=(1.,.84,.74),skin='young_caucasian_female',eye='darkbrown',mix={**macro(.10,-.05,.20,-.35,sex='female'),**both({'neck/neck-scale-horiz-decr':.05}),E_+'mouth-corner-puller':.28}),
 # Fariña Express: a young smuggler of the eighties. An invented face, set by
 # hand with these controls; no photograph or measurement of anybody.
 'sito':dict(prenda='cazadora',skin='young_caucasian_male',eye='darkbrown',mix={**macro(.13,.04,-.42,.05),**both({**limbs(.35),
   'head/head-rectangular':.35,'head/head-scale-vert-incr':.42,'head/head-scale-horiz-incr':.38,'head/head-scale-depth-incr':.38,'forehead/forehead-scale-vert-incr':.10,
   'nose/nose-scale-vert-incr':.22,'nose/nose-hump-incr':.28,'nose/nose-scale-horiz-decr':.12,'nose/nose-point-down':.12,
   'cheek/lr-cheek-bones-incr':.38,'cheek/lr-cheek-volume-decr':.30,'chin/chin-width-incr':.28,'chin/chin-prominent-incr':.20,'chin/chin-cleft-incr':.35,
   'eyes/lr-eye-eyefold-angle-down':.30,'eyes/lr-eye-scale-incr':.06,'mouth/mouth-scale-horiz-incr':.14,'ears/lr-ear-scale-incr':.12,'neck/neck-scale-horiz-incr':.22}),
   E_+'eye-left-closure':.05,E_+'eye-right-closure':.05,E_+'mouth-corner-puller':.16}),
 # Nico and Wílmer, the two Colombians on the freighter. Invented faces too:
 # mixed ancestry, sun on the skin and clothes for the heat of the hold.
 'nico':dict(prenda='hippie',skin='middleage_caucasian_male',eye='darkbrown',mix={**macro(.36,.10,.34,-.35,(('caucasian',.40),('asian',.38),('african',.22))),**both({**limbs(.9),
   'head/head-round':.30,'head/head-scale-vert-incr':.10,'head/head-scale-horiz-incr':.30,'head/head-scale-depth-incr':.25,
   'nose/nose-scale-horiz-incr':.30,'nose/nose-volume-incr':.20,'nose/nose-hump-incr':.22,'cheek/lr-cheek-bones-incr':.40,'cheek/lr-cheek-volume-incr':.25,
   'chin/chin-width-incr':.30,'eyes/lr-eye-bag-incr':.20,'eyes/lr-eye-eyefold-angle-down':.25,'neck/neck-scale-horiz-incr':.35}),
   E_+'eye-left-closure':.12,E_+'eye-right-closure':.12,E_+'mouth-corner-puller':.10}),
 'wilmer':dict(prenda='tirantes',skin='young_caucasian_male',eye='darkbrown',mix={**macro(.10,.42,-.28,.05,(('caucasian',.34),('asian',.22),('african',.44))),**both({**limbs(1.2),
   'head/head-oval':.30,'head/head-scale-vert-incr':.25,'head/head-scale-horiz-incr':.24,'head/head-scale-depth-incr':.28,
   'nose/nose-scale-vert-incr':.10,'nose/nose-hump-incr':.12,'cheek/lr-cheek-bones-incr':.45,'cheek/lr-cheek-volume-decr':.25,
   'chin/chin-prominent-incr':.18,'chin/chin-jaw-drop-incr':.10,'ears/lr-ear-scale-incr':.10,'neck/neck-scale-horiz-incr':.15}),
   E_+'eye-left-closure':.08,E_+'eye-right-closure':.08,E_+'mouth-corner-puller':.05}),
 # The owner, dressed up; agreed too.
 'pirata':dict(cabeza=dict(alto=1.80,corte=.034,tope=.020,mira='z',bajo=(23,7,-8,13,3),pelo=0x2b201a,piel=0xc08f72),skin='young_caucasian_male',eye='brown',mix={**macro(.17,.10,-.05,.10),**both({**limbs(.9),'neck/neck-scale-horiz-incr':.15,'neck/neck-scale-vert-incr':.1}),E_+'eye-left-closure':0.08,E_+'eye-right-closure':0.08,E_+'mouth-corner-puller':.22}),
 # Sobrina sailed on the original trip and agreed to appear. No generated head:
 # her face comes from caras.json, measured like the first ones, on a woman's body.
 'sobrina':dict(alto=1.70,mujer=True,melena=True,skin='young_caucasian_female',eye='brown',
   # by eye over the measured fit, which two smiling photographs had widened: round cheeks, a small chin, full lips
   retoque=both({'head/head-round':.25,'head/head-fat-incr':.12,'chin/chin-width-incr':0,'chin/chin-width-decr':.25,'chin/chin-bones-decr':.30,'cheek/lr-cheek-volume-incr':.30,'mouth/mouth-scale-horiz-incr':.35,'mouth/mouth-upperlip-volume-incr':.30,'mouth/mouth-lowerlip-volume-incr':.30,'eyes/lr-eye-scale-incr':.12}),
   mix={**macro(.04,.05,.06,.45,sex='female'),**both({'armslegs/lr-lowerarm-muscle-incr':.2,'neck/neck-scale-horiz-decr':.35}),E_+'eye-left-closure':.07,E_+'eye-right-closure':.07,E_+'mouth-corner-puller':.24}),
 'capitan':dict(cuerpo=flesh(.72,.2,0,0,.30,.7),skin='old_caucasian_male',eye='blue',brow='eyebrow008',mix={**macro(.72,0,.2,0),**both({
   'nose/nose-scale-vert-incr':.3,'nose/nose-hump-incr':.45,'nose/nose-point-width-incr':.3,'head/head-rectangular':.5,
   'cheek/lr-cheek-inner-decr':.2,'cheek/lr-cheek-bones-incr':.35,'eyes/lr-eye-bag-incr':.3,'eyes/lr-eye-eyefold-angle-down':.45,
   'ears/lr-ear-scale-incr':.5,'ears/lr-ear-lobe-incr':.5,'mouth/mouth-laugh-lines-in':.3,'chin/chin-prominent-incr':.15,**limbs(.5)}),
   E_+'mouth-corner-puller':.22,E_+'eye-left-slit':.18,E_+'eye-right-slit':.18}),
 # Bubba sailed the rías with the owner and agreed to appear; her face is in
 # caras.json, fitted like those of the friends. A grown woman of
 # 1,50 m: the female base a little under its average height and a head of 7,2 to
 # the body, as short adults have, never a tall figure shrunk. `talla` fixes it.
 'bubba':dict(mujer=True,melena=True,prenda='lino',talla=dict(alto=1.50,escala=1.05),sombrero=not os.environ.get('SIN_SOMBRERO'),
   # both photographs are laughing: the fit takes the laugh for a wide mouth
   retoque=both({'mouth/mouth-scale-horiz-incr':.28,'mouth/mouth-upperlip-width-incr':.14,'mouth/mouth-lowerlip-width-incr':.14,'cheek/lr-cheek-volume-incr':.30,'head/head-round':.20}),skin='young_caucasian_female',eye='brown',mix={**macro(0,0,.05,-.29,sex='female'),**both({'armslegs/lr-lowerarm-muscle-incr':.2,'neck/neck-scale-horiz-decr':.1}),
   E_+'eye-left-closure':.04,E_+'eye-right-closure':.04,E_+'mouth-corner-puller':.20}),
}
import json,os
_f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'caras.json')
if os.path.exists(_f):
    for k,c in json.load(open(_f)).items():
        if k in people:people[k]['mix'].update({n:v for n,v in c['mandos'].items() if not n.startswith('expression')});people[k]['cara']=c;people[k]['mix'].update(people[k].get('retoque',{}))
        if k=='pirata':shared=c # the table sito, nico and wilmer have always used
    # the landmarks only say where a brow or a lip runs on the common mesh
    for k in('sito','nico','wilmer'):people[k]['cara']=dict(marcas=shared['marcas'],pesos=shared['pesos'],resto=[[0,0,0]]*len(shared['marcas']))
