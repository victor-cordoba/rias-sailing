import mh,numpy as np
M='macrodetails/';U=M+'universal-male-';C=M+'caucasian-male-';H=M+'height/male-'
def macro(old,muscle,weight,height):
    # muscle, weight, height in -1..1 about the average; old 0..1
    o={}
    for age,wa in (('young',1-old),('old',old)):
        if not wa:continue
        o[C+age]=wa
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
people={
 'nemo':dict(skin='middleage_caucasian_male',eye='brown',brow='eyebrow010',mix={**macro(.42,.15,.32,-.05),**both({
   'nose/nose-scale-horiz-incr':.45,'nose/nose-volume-incr':.35,'nose/nose-hump-incr':.3,'nose/nose-point-down':.15,
   'cheek/lr-cheek-volume-incr':.45,'cheek/lr-cheek-bones-incr':.3,'chin/chin-width-incr':.35,'chin/chin-jaw-drop-incr':.1,
   'head/head-square':.35,'head/head-fat-incr':.18,'eyes/lr-eye-bag-incr':.35,'eyes/lr-eye-scale-decr':.1,
   'eyes/lr-eye-eyefold-angle-down':.4,'neck/neck-scale-horiz-incr':.3,'ears/lr-ear-scale-incr':.3,'mouth/mouth-scale-horiz-incr':.2}),
   E_+'mouth-corner-puller':.32,E_+'eye-left-slit':.08,E_+'eye-right-slit':.08}),
 # Infiesta, Gabi and Patoso are friends of the owner and agreed to appear.
 'gabi':dict(skin='young_caucasian_male',eye='darkbrown',brow='eyebrow006',mix={**macro(.16,.25,.22,.1),**both({
   'nose/nose-scale-vert-incr':.25,'nose/nose-width2-incr':.25,'nose/nose-point-width-incr':.2,'nose/nose-curve-concave':.1,'head/head-oval':.5,'head/head-scale-vert-incr':.15,
   'cheek/lr-cheek-volume-incr':.2,'cheek/lr-cheek-bones-incr':.2,'chin/chin-width-incr':.2,'chin/chin-height-incr':.15,'eyes/lr-eye-eyefold-angle-down':.45,'eyes/lr-eye-bag-incr':.2,'eyes/lr-eye-corner2-down':.2,
   'eyebrows/eyebrows-trans-down':.35,'mouth/mouth-lowerlip-volume-incr':.35,'neck/neck-scale-horiz-incr':.45,'forehead/forehead-scale-vert-incr':.1}),
   E_+'mouth-corner-puller':.22,E_+'eye-left-slit':.12,E_+'eye-right-slit':.12}),
 'infiesta':dict(skin='young_caucasian_male',eye='green',brow='eyebrow006',mix={**macro(.16,.2,-.12,.35),**both({
   'nose/nose-scale-vert-incr':.2,'nose/nose-point-width-incr':.35,'nose/nose-width3-incr':.15,'nose/nose-hump-incr':.12,'head/head-rectangular':.5,'head/head-scale-vert-incr':.2,'head/head-fat-decr':.25,
   'cheek/lr-cheek-bones-incr':.3,'cheek/lr-cheek-inner-decr':.2,'chin/chin-width-incr':.45,'chin/chin-prominent-incr':.15,'chin/chin-height-incr':.15,'chin/chin-cleft-incr':.2,
   'eyes/lr-eye-height2-decr':.2,'eyes/lr-eye-eyefold-angle-down':.35,'eyes/lr-eye-push1-in':.2,'eyebrows/eyebrows-trans-down':.4,'mouth/mouth-scale-horiz-incr':.1,'mouth/mouth-upperlip-height-decr':.2,
   'neck/neck-scale-horiz-incr':.3,'neck/neck-scale-vert-incr':.2,'ears/lr-ear-scale-incr':.15}),
   E_+'mouth-corner-puller':.14,E_+'eye-left-slit':.10,E_+'eye-right-slit':.10}),
 'patoso':dict(skin='young_caucasian_male',eye='brown',brow='eyebrow006',mix={**macro(.18,.05,.32,.2),**both({
   'nose/nose-scale-vert-incr':.1,'nose/nose-point-width-incr':.2,'nose/nose-width2-incr':.1,'head/head-oval':.25,'head/head-square':.25,'head/head-fat-incr':.2,'forehead/forehead-scale-vert-incr':.35,
   'cheek/lr-cheek-volume-incr':.35,'chin/chin-width-incr':.3,'chin/chin-prominent-incr':.1,'eyes/lr-eye-eyefold-angle-down':.3,'eyebrows/eyebrows-trans-down':.2,
   'mouth/mouth-scale-horiz-incr':.1,'mouth/mouth-lowerlip-volume-incr':.2,'neck/neck-scale-horiz-incr':.4}),
   E_+'mouth-corner-puller':.38,E_+'eye-left-slit':.10,E_+'eye-right-slit':.10}),
}
