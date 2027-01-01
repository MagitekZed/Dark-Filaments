import numpy as np, sys, json
from sky import *
def unit(v): return v/np.linalg.norm(v)
def frame(E,T,roll):
    f=unit(T-E); a=np.array([0,1,0.]) if abs(f[1])<0.95 else np.array([1.,0,0])
    r=unit(np.cross(f,a)); u=np.cross(r,f); c,s=np.cos(roll),np.sin(roll)
    return f, c*r+s*u, -s*r+c*u
def proj(p,E,F,fov,aspect,inf=False):
    f,r,u=F; d=p if inf else p-E; z=d@f; t=np.tan(fov*D/2)
    return np.array([0.5+0.5*(d@r)/z/t/aspect, 0.5-0.5*(d@u)/z/t, z])
def solve(aspect,fov,want,n=60,seed=1,dist=(380,1100),extra=None):
    rng=np.random.default_rng(seed); best=(1e9,None)
    def cost(x):
        E=x[:3]; T=x[3:6]; F=frame(E,T,x[6]); c=0
        for name,(wx,wy,w) in want.items():
            p=proj(BOW,E,F,fov,aspect,True) if name=='bow' else proj(AT[name],E,F,fov,aspect)
            if p[2]<=0: c+=50; continue
            c+=w*(((p[0]-wx)*aspect)**2+(p[1]-wy)**2)
        d=np.linalg.norm(E); c+=extra(E) if extra else 0
        c+=1e-5*max(0,dist[0]-d)**2+1e-5*max(0,d-dist[1])**2
        return c
    for k in range(n):
        v=unit(-BOW+0.5*rng.normal(size=3)); x=np.r_[v*rng.uniform(*dist),rng.normal(size=3)*60,rng.uniform(-np.pi,np.pi)]
        s=np.array([120,120,120,60,60,60,0.8]); c=cost(x)
        for i in range(4000):
            y=x+s*rng.normal(size=7); cy=cost(y)
            if cy<c: x,c=y,cy; s*=1.25
            else: s*=0.985
            if s[0]<1e-3: break
        if c<best[0]: best=(c,x)
    return best
def show(x,fov,aspect):
    E=x[:3]; F=frame(E,x[3:6],x[6]); print('eye',E.round(1),'dist us',round(np.linalg.norm(E)),'dist Virgo',round(np.linalg.norm(E-AT['M87'])),'dist Fornax',round(np.linalg.norm(E-AT['Fornax'])))
    for n in ['bow']+list(AT):
        p=proj(BOW,E,F,fov,aspect,True) if n=='bow' else proj(AT[n],E,F,fov,aspect)
        if p[2]>0 and -.3<p[0]<1.3 and -.3<p[1]<1.3: print(f"  {n:15s} {p[0]:6.2f} {p[1]:6.2f}   z {p[2]:7.0f}")
if __name__=='__main__':
    want={'bow':(0.33,0.20,3),'Andromeda':(0.62,0.40,1),'M87':(0.38,0.66,2),'Fornax':(0.80,0.26,0.5)}
    def ex(E): # Virgo larger: nearer
        return 2e-6*max(0,np.linalg.norm(E-AT['M87'])-330)**2+ 2e-6*max(0,260-np.linalg.norm(E-AT['M87']))**2
    c,x=solve(412/915,56,want,extra=ex); print('TALL',c,x.round(2).tolist()); show(x,56,412/915)
