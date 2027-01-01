# The way of the eye from T6's last view to T7's, and where things are seen on it.
import sky2
from joint import *
def glide(x,r,f):
    x=min(1,max(0,x)); top=1/(1-(r+f)/2)
    up=lambda s,w:(s-(w/np.pi)*np.sin(np.pi*s/w))/2
    return top*up(x,r) if x<r else top*(x-r/2) if x<=1-f else 1-top*up(1-x,f)
dur=lambda t,a,b,r,f: glide((t-a)/(b-a),r,f)
def q_of(F):
    f,r,u=F; return np.array([r,u,-f])   # rows
def slerpM(A,B,t):
    R=B@A.T; ang=np.arccos(np.clip((np.trace(R)-1)/2,-1,1))
    if ang<1e-5: return A
    w=np.array([R[2,1]-R[1,2],R[0,2]-R[2,0],R[1,0]-R[0,1]])/(2*np.sin(ang)); a=ang*t
    K=np.array([[0,-w[2],w[1]],[w[2],0,-w[0]],[-w[1],w[0],0]]); return (np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K)@A
P2={'tall':(np.array([66.13,49.65,-7.49]),np.array([31.92,28.93,-6.75]),np.array([-.5002,.8339,.2333]),60.79),'wide':(np.array([65.58,50.84,-7.75]),np.array([32.21,28.78,-7.24]),np.array([.0821,.0665,.9944]),36)}
def fr(E,T,up):
    f=unit(T-E); r=unit(np.cross(f,up)); return f,r,np.cross(r,f)
E1=np.array([142.9,-659.4,-317.4]); X=[142.859,-659.415,-317.415,-0.335,-0.175,-1.225,-0.227,-0.219,-0.134]
def end(kind,fov=None):
    FT,FW=places(np.array(X),62,42); return (E1,FT,62) if kind=='tall' else (E1,FW,42)
def swing(a,b,t):
    a,b=unit(a),unit(b); ang=np.arccos(np.clip(a@b,-1,1)); return (np.sin((1-t)*ang)*a+np.sin(t*ang)*b)/np.sin(ang)
def view(t,kind,S):
    e0,t0,u0,f0=P2[kind]; E,F,f1=end(kind); out,rnd,lens=S(t)
    d=swing(e0,E,rnd)*np.linalg.norm(e0)*(np.linalg.norm(E)/np.linalg.norm(e0))**out
    # hold: how home stands in the window at both ends, blended
    def facing(e): return q_of(fr(e,np.zeros(3),np.array([.3,.5,.81])))
    A=q_of(fr(e0,t0,u0))@facing(e0).T; B=q_of(F)@facing(E).T
    M=slerpM(A,B,rnd)@facing(d); return d,(-M[2],M[0],M[1]),f0+(f1-f0)*lens
if __name__=='__main__':
    print('Virgo at',AT['M87'].round(0),'Triangulum',AT['Triangulum'].round(0),'Andromeda',AT['Andromeda'].round(0),'Fornax',AT['Fornax'].round(0))
    T=36
    S=lambda t:(.9*dur(t,0,30,.3,.55)+.1*dur(t,8,T,.4,.5),dur(t,5,32,.45,.5),dur(t,2,28,.4,.5))
    for kind,a in (('tall',TA),('wide',WA)):
        prev=None; print(kind)
        for t in range(0,T+1,2):
            e,F,f=view(t,kind,S); turn=0 if prev is None else np.degrees(np.arccos(np.clip(prev@F[0],-1,1)))/2; prev=F[0]
            s=[]
            for n in ('us','Andromeda','Triangulum','M87','Fornax','Cen A','bow'):
                p=at(n,e,F,f,a); s.append(f"{n}({p[0]:5.2f},{p[1]:5.2f})" if p[2]>0 else f"{n}(behind)   ")
            print(f"{t:3d}s d {np.linalg.norm(e):4.0f} turn/s {turn:4.1f} toVirgo {np.linalg.norm(e-AT['M87']):4.0f} toTri {np.linalg.norm(e-AT['Triangulum']):4.0f} toAnd {np.linalg.norm(e-AT['Andromeda']):4.0f} ",' '.join(s))
