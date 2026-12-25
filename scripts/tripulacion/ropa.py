"""Shirt collar and inflatable lifejacket, grown over the simulated garments."""
from pirata import *
def camp_collar(p,jk,drop=.100,wide=.036):
    """Flat open collar that lies on the shoulders, with its two points."""
    neck=p.h('neck01')[2]
    def ok(v):
        x,y,z=abs(v[0]),v[1],v[2]
        if y>=-.005:return z>neck-.030-.10*max(0,y-.02) and x<.115
        t=(z-(neck-drop))/(drop+.005) # the point falls outwards over the chest
        return t>0 and x<wide+(.111-wide)*min(1,t*1.25)
    return panel(jk,'lapel',ok,.0050,rim=.004,hem=.0032,smooth=6)
def lifejacket(p,jk):
    """Black automatic jacket: a yoke round the neck, two lobes and a belt."""
    hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2]
    def lobe(v):
        x,y,z=abs(v[0]),v[1],v[2]
        if y<.0:
            if z<hip+.150 or z>neck+.030:return False
            c=.070+.012*float(smooth01(neck-.20,neck-.02,z));w=.036+.010*float(smooth01(neck-.10,hip+.20,z))
            return abs(x-c)<w
        return z>neck-.085 and z<neck+.030 and x<.108
    L=panel(jk,'vest',lobe,lambda v:.021 if v[1]<0 else .016,rim=.020,hem=.004,smooth=26)
    def web(v):
        x,y,z=abs(v[0]),v[1],v[2]
        belt=abs(z-(hip+.175))<.026
        back=y>.02 and x<.030 and hip+.17<z<neck-.05
        return (belt or back) and x<.235
    return L,panel(jk,'web',web,.0075,rim=.003,hem=.0055,smooth=30)
def bomber(p,jk):
    """Short leather jacket worn open over the shirt, with a knitted waist."""
    hip=p.h('upperleg01.L')[2];neck=p.h('neck01')[2];al,Lu,sh=shape(p);arm=lambda v:abs(v[0])>sh[0]+.012
    gap=lambda z:.034+.036*float(smooth01(neck-.30,neck-.02,z))
    c=panel(jk,'coat',lambda v:v[2]>hip+.012 and v[2]<neck+.020 and not(v[1]<0 and abs(v[0])<gap(v[2])) and not(arm(v) and al(v)>Lu+.232),lambda v:.0032 if arm(v) else .0050+.0085*float(smooth01(hip+.20,hip+.07,v[2])),hem=.004)
    return c
def chain(p,skin,jk):
    """Gold chain that rests on the open chest."""
    neck=p.h('neck01')[2];a,b=bvh(skin),bvh(jk);R=p.R['spine01'];T=p.T['spine01'];P=[]
    for t in np.linspace(-1,1,61):
        x=.060*t;z=neck-.088+.088*abs(t)**2.1;h=a.ray_cast(Vector(R@np.array([x,-.6,z])+T),Vector(R@np.array([0,1.,0])),1);P.append(np.array(h[0])+np.array(h[1])*.0022)
    P=np.array(P);P[1:-1]=.5*P[1:-1]+.25*(P[2:]+P[:-2]);return tube('gilt0',P,np.full(61,.0019),7)
def hoops(p):
    """Two small gold hoops that hang from the lobes of the ears."""
    B=p.body[:13380];m=p.mark(234);out=[]
    for s in(1,-1):
        near=(B[:,0]*s>0)&(abs(B[:,1]-m[1]-.012)<.016)&(B[:,2]<m[2]-.020)&(B[:,2]>m[2]-.042);lobe=B[near][np.argmax(B[near][:,0]*s)]
        a=np.linspace(0,2*np.pi,25);P=lobe+np.array([s*.0025,0,-.0062])+np.stack([s*.0008*np.cos(a),.0062*np.sin(a),.0062*np.cos(a)],1);out.append(tube('cord',P,np.full(25,.0009),6))
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in out:o.select_set(True)
    bpy.context.view_layer.objects.active=out[0];bpy.ops.object.join();out[0].name='cord';return out[0]
def dress_up(id,p,parts):
    jk=parts['jacket']
    if id=='sito':parts['coat']=bomber(p,jk);parts['lapel']=camp_collar(p,parts['coat'],.150,.052);parts['gilt0']=chain(p,parts['skin'],jk)
    if p.P.get('prenda')=='hippie':parts['lapel']=camp_collar(p,jk)
    if id=='nico':parts['gilt0']=chain(p,parts['skin'],jk)
    if id in('gabi','patoso'):parts['vest'],parts['web']=lifejacket(p,jk)
