import sys,time;sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from cloth import *
id=sys.argv[1];N=int(sys.argv[2]) if len(sys.argv)>2 else 30
reset();p=Person(id);b=p.skin();b.data.materials.append(mat('skin',TX+f"skin_{p.P['skin']}.jpg"))
r=p.rest;G=p.G;w=lambda *n:G[:,[i for i,x in enumerate(BONES) if x.split('.')[0] in n]].sum(1)
hand=w('hand');foot=w('foot');arm=w('ua1','ua2','fa1','fa2');legs=w('th1','th2','shin')
hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2];sh=p.h('upperarm01.L');el=p.h('lowerarm01.L');wr=p.h('wrist.L')
# distance along the arm from shoulder, metres (rest)
q=r*[1,1,1];q=np.stack([abs(r[:,0]),r[:,1],r[:,2]],1)
L=np.linalg.norm(el-sh);t1=((q-sh)@((el-sh)/L));t2=((q-el)@((wr-el)/np.linalg.norm(wr-el)))
along=np.where(t2>0,L+t2,t1)
def go(ob,cut,free=None,**k):
    R=attr(ob,'rest');bd=boundary(ob);pin=np.where(bd,1.,0)
    if free is not None:pin[R[:,2]<free]=0 # an open hem
    if cut is not None:pin=np.maximum(pin,smooth01(cut-.01,cut+.02,R[:,2]-.55*np.minimum(0,R[:,1]+.02)*0)*(abs(R[:,0])<.1))
    t=time.time();simulate(ob,b,pin,frames=N,**k);print(id,ob.name,len(R),round(time.time()-t,1),flush=True)
# trousers
U=lambda v:tuple(v/np.linalg.norm(v))
mir=lambda c,n:[(tuple(c),U(n)),((-c[0],c[1],c[2]),U(n*np.array([-1,1,1])))]
an=p.h('foot.L')
sel=(r[:,2]<hip+.14)&(r[:,2]>an[2]-.03)&(hand<.1)&(arm<.1)
lino=p.P.get('prenda')=='lino';hippie=lino or p.P.get('prenda')=='hippie';bare=id=='patoso';tank=id=='wilmer';hem=p.h('lowerleg01.L')[2]+.045 if bare else an[2]+(.032 if lino else .055 if hippie else .012)
if bare:sel&=r[:,2]>hem-.05
loose=id in('infiesta','gabi','patoso','nemo','capitan','nico','wilmer','bubba','sobrina','ventas');leg=straight(p,*((.092,.092) if bare else LEG['lino'] if lino else ())) if loose else lambda R:0
tr=shell(p,sel,'trousers',lambda R:.013+(.008 if lino else .016 if hippie else .006)*smooth01(hip-.2,hip-.5,R[:,2])+leg(R),cuts=[((0,0,hip+.105),(0,0,1)),((0,0,hem),(0,0,-1))])
if loose:go(tr,None,free=hip,grow=-.06,bend=2.5,gravity=1,stiff=24);even_edge(tr,3);bare or cuff(tr,p,True) # denim, open at the hem
else:go(tr,None,grow=-.11,bend=1.2,gravity=.8)
active(tr);tr.modifiers.new('col','COLLISION');tr.collision.thickness_outer=.004;tr.collision.cloth_friction=8
open_=hippie or id=='sito';tee=hippie or tank or id=='patoso';top=neck+{'nico':.022,'bubba':.020,'infiesta':.022 if hippie else .058,'sito':.026,'patoso':.008,'gabi':.066,'ventas':.066}.get(id,.058)
neckcut=((0,-.02,top),U(np.array([0,-.55 if not tee else -.75,1])))
torso=(abs(r[:,0])<.27)&(r[:,2]>hip-.09)
if tee:
    shirt=hippie;c=sh+(el-sh)*(.90 if lino else .80 if shirt else .62) # linen sleeves, rolled to above the elbow
    sel=(torso|(arm>.3))&(hand<.1)&(r[:,2]<top+.08)
    if tank: # straps over the shoulders and a low neck, front and back
        sel=(torso)&(abs(r[:,0])<.2+(sh[0]-.030-.2)*smooth01(hip+.20,hip+.32,r[:,2]))&(r[:,2]<neck+.03)&~((abs(r[:,0])<.068)&(r[:,2]>np.where(r[:,1]<0,neck-.115,neck-.05)))
    # an open neck: the front of the shirt parts below the collar
    if lino:sel&=~((r[:,1]<0)&(abs(r[:,0])<.008+.036*np.clip((r[:,2]-(neck-.105))/.10,0,1.2))&(r[:,2]>neck-.105)) # a short V
    elif shirt:sel&=~((r[:,1]<0)&(abs(r[:,0])<.012+.050*np.clip((r[:,2]-(neck-.135))/.13,0,1.2))&(r[:,2]>neck-.135))
    jk=shell(p,sel,'jacket',(lambda R:.017+.010*smooth01(hip+.2,hip-.05,R[:,2])) if shirt else .012,smooth=20 if shirt else 7,cuts=[((0,0,hip-(.05 if shirt else .02)),(0,0,-1)),*(() if tank else (neckcut,*mir(c,el-sh)))])
    if shirt:even_edge(jk,16,lambda R:(R[:,1]<.03)&(abs(R[:,0])<.12)&(R[:,2]>neck-.2))
    go(jk,None,grow=-.13 if shirt else -.10,bend=.5,gravity=1,mass=.15)
    if lino or not shirt:even_edge(jk,10) # sleeves and hem come out of the simulation ruffled
else:
    fleece=id in HANG;linen=id in('pirata','gabi','sito','ventas');c=wr-(wr-el)*.03
    if fleece:torso=(abs(r[:,0])<.27)&(r[:,2]>hip-.14);ease=fall(p)
    sel=(torso|(arm>.3))&(r[:,2]<top+.08)
    sel&=(hand<.9)
    if open_:sel&=~((r[:,1]<0)&(abs(r[:,0])<.012+.052*np.clip((r[:,2]-(neck-.165))/.16,0,1.2))&(r[:,2]>neck-.165))
    jk=shell(p,sel,'jacket',(lambda R:.022+(abs(R[:,0])<.24)*.014*smooth01(neck-.18,hip,R[:,2])+.9*HANG[id]*ease(R)) if fleece else (lambda R:({'sito':.012,'gabi':.015,'ventas':.015}.get(id,.021))+.012*smooth01(hip+.1,hip-.04,R[:,2])),smooth=14 if id in('gabi','ventas') else 26,cuts=[((0,0,hip-(-.02 if id=='ventas' else .03 if not fleece else .050)),(0,0,-1)),neckcut,*mir(c,wr-el)])
    if open_:even_edge(jk,16,lambda R:(R[:,1]<.03)&(abs(R[:,0])<.12)&(R[:,2]>neck-.23))
    if id in('gabi','ventas'):even_edge(jk,20,lambda R:R[:,2]>neck+.02)
    go(jk,neck+.01,free=hip+.02 if fleece else None,grow=-.12 if not fleece else -.03,bend=1.6 if linen else 7 if not fleece else 9,gravity=.7,stiff=22,mass=.3)
    if fleece: # thick cloth bunches in soft rolls, not in creases
        q=co(jk);k=smooth01(hip+.16,hip+.06,attr(jk,'rest')[:,2])[:,None];setco(jk,q+(relax(jk,q,10,boundary(jk))-q)*k)
if id in('nemo','capitan'):
    # stiff cloth does not crumple under the arm nor at the elbow, and its cuffs are sewn
    R=attr(jk,'rest').astype(float);q=co(jk);X=np.stack([abs(R[:,0]),R[:,1],R[:,2]],1);k=np.exp(-(((X-(sh+np.array([-.015,0,-.085])))/.075)**2).sum(1))[:,None];k=np.clip(1.5*k+1.3*np.exp(-(((X-el)/.065)**2).sum(1))[:,None],0,1);q=q+(relax(jk,q,24,boundary(jk))-q)*k;setco(jk,q)
    even_edge(jk,14)
if id=='patoso': # nor may the tee keep a knot under the arm
    pit_open(jk,sh,b)
bpy.ops.wm.save_as_mainfile(filepath=f'{TMP}/{id}.blend')
