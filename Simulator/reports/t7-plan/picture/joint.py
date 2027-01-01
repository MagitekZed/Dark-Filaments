# One place for the eye, two ways to hold the camera: upright phone and wide window.
from eye import *
TA,WA=412/915,16/9
def look(E,ang,F0):  # direction = a small turn of F0's axis
    f,r,u=F0; d=unit(f+ang[0]*r+ang[1]*u); rr=unit(np.cross(d,u)); uu=np.cross(rr,d); c,s=np.cos(ang[2]),np.sin(ang[2]); return d,c*rr+s*uu,-s*rr+c*uu
def base(E): return frame(E,E+BOW*100,0)
def at(n,E,F,fov,a): return proj(BOW,E,F,fov,a,True) if n=='bow' else proj(AT[n],E,F,fov,a)
def places(x,tf,wf):
    E=x[:3]; B=base(E); return look(E,x[3:6],B),look(E,x[6:9],B)
def cost(x,tw,ww,tf,wf,dv=(300,430),sep=True):
    E=x[:3]; FT,FW=places(x,tf,wf); c=0
    for want,F,fov,a in ((tw,FT,tf,TA),(ww,FW,wf,WA)):
        q={}
        for n,(wx,wy,w) in want.items():
            p=at(n,E,F,fov,a); q[n]=p
            if p[2]<=0: c+=50; continue
            c+=w*(((p[0]-wx)*a)**2+(p[1]-wy)**2)
        for n in ('Fornax','us','bow','M87'): q[n]=at(n,E,F,fov,a)
        if sep:
            for m,n,least in (('Fornax','us',.20),('Fornax','bow',.22),('us','bow',.24),('us','M87',.34),('Andromeda','bow',.17),('Andromeda','Fornax',.17)):
                pm=q.get(m) if m in q else at(m,E,F,fov,a); pn=q[n]; d=np.hypot((pm[0]-pn[0])*a,pm[1]-pn[1]); c+=3*max(0,least-d)**2
        # keep Fornax inside
        p=q['Fornax']
        for v,lo,hi in ((p[0],.12,.88 if a<1 else .74),(p[1],.13,.62 if a<1 else .85)): c+=6*(max(0,lo-v)**2+max(0,v-hi)**2)*(a if v is p[0] else 1)
    d=np.linalg.norm(E-AT['M87']); c+=3e-6*max(0,d-dv[1])**2+3e-6*max(0,dv[0]-d)**2
    return c
def solve2(tw,ww,tf,wf,n=40,seed=3,**k):
    rng=np.random.default_rng(seed); best=(1e9,None)
    for j in range(n):
        v=unit(-BOW+0.6*rng.normal(size=3)); x=np.r_[v*rng.uniform(450,800),rng.normal(size=2)*.3,rng.uniform(-np.pi,np.pi),rng.normal(size=2)*.3,rng.uniform(-np.pi,np.pi)]
        s=np.r_[150,150,150,.3,.3,.8,.3,.3,.8]; c=cost(x,tw,ww,tf,wf,**k)
        for i in range(6000):
            y=x+s*rng.normal(size=9)*(rng.random(9)<.5); cy=cost(y,tw,ww,tf,wf,**k)
            if cy<c: x,c=y,cy; s=s*1.2
            else: s=s*0.99
            if s[0]<1e-3: break
        if c<best[0]: best=(c,x)
    return best
NAMES=[n for n in AT if n not in('M58','M59','M84','M86','M88','M89','M90','M91','M99','M100')]
def brief(x,tf,wf):
    E=x[:3]; print(' eye',E.round(1).tolist(),'us',round(np.linalg.norm(E)),'Virgo',round(np.linalg.norm(E-AT['M87'])),'Fornax',round(np.linalg.norm(E-AT['Fornax'])))
    for t,F,fov,a in zip(('tall','wide'),places(x,tf,wf),(tf,wf),(TA,WA)):
        l=[]
        for n in ['bow','us']+NAMES[:-1]:
            p=at(n,E,F,fov,a)
            if p[2]>0 and -.1<p[0]<1.1 and -.1<p[1]<1.1: l.append(f"{n} ({p[0]:.2f},{p[1]:.2f})")
        print('  '+t+': '+'; '.join(l))
if __name__=='__main__':
    for tw,ww in [
      ({'bow':(.38,.19,2),'us':(.62,.42,2),'M87':(.40,.70,2)},{'bow':(.66,.22,2),'us':(.46,.42,2),'M87':(.22,.60,2)}),
      ({'bow':(.62,.19,2),'us':(.38,.42,2),'M87':(.60,.70,2)},{'bow':(.66,.22,2),'us':(.46,.42,2),'M87':(.22,.60,2)}),
      ({'bow':(.38,.19,2),'us':(.40,.46,2),'M87':(.55,.72,2)},{'bow':(.64,.22,2),'us':(.50,.55,2),'M87':(.22,.50,2)})]:
        for seed in (3,):
            c,x=solve2(tw,ww,62,38,seed=seed); print('---',round(c,4),x.round(3).tolist()); brief(x,62,38)
