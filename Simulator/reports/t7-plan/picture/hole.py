# Rough picture of the blazing hole: light bent as round a hole that does not turn, thick hot gas going round, and the walls of two jets.
import numpy as np
from draw7 import png, blur, fractal, measure
def render(w,h,mid,half,view=68,tilt=-28,dist=24.,fov=68):
    Y,X=np.mgrid[0:h,0:w]; t=np.tan(np.radians(fov/2)); x=(X+.5-mid[0]*w)/(h/2)*t; y=-(Y+.5-mid[1]*h)/(h/2)*t
    a=np.radians(tilt); x,y=x*np.cos(a)+y*np.sin(a),-x*np.sin(a)+y*np.cos(a)
    np.seterr(all='ignore'); th=np.hypot(x,y); al=np.arctan(th); b=dist*np.sin(al)/np.sqrt(1-1/dist); psi=np.arctan2(y,x)
    # paths: u(phi) for many b
    B=np.r_[np.linspace(.02,2.55,160),2.598+np.geomspace(.002,45,420)]; dphi=.025; n=int(3.0*np.pi/dphi)
    u=np.full(B.size,1/dist); du=np.sqrt(np.maximum(1/B**2-u*u*(1-u),0)); R=np.zeros((n,B.size)); dead=np.zeros(B.size,bool)
    for i in range(n):
        R[i]=np.where(dead,np.nan,1/np.maximum(u,1e-9)); k=-u+1.5*u*u; du2=du+.5*dphi*k; u2=u+dphi*du2; k2=-u2+1.5*u2*u2; du=du2+.5*dphi*k2; u=u2; dead|=(u>=1)|(u<=1/400)
    ib=np.interp(b,B,np.arange(B.size)); i0=np.clip(ib.astype(int),0,B.size-2); f=ib-i0
    v=np.radians(view); eye=np.array([np.sin(v),0,np.cos(v)]); up=np.array([-np.cos(v),0,np.sin(v)]); right=np.cross(up,eye)  # z is the axis
    side=np.cos(psi)[...,None]*right+np.sin(psi)[...,None]*up
    L=np.zeros((h,w,3)); tau=np.ones((h,w)); rng=np.random.default_rng(3); N=512; nz=fractal(N,N,64,rng,5,.6); nz=.5*(nz+nz[::-1]); nz2=fractal(N,N,40,rng,5,.65)
    for i in range(0,n-1):
        r=R[i][i0]*(1-f)+R[i][i0+1]*f; r1=R[i+1][i0]*(1-f)+R[i+1][i0+1]*f; ok=np.isfinite(r)&np.isfinite(r1)&(r<60)
        if not ok.any(): continue
        ph=i*dphi; p=(np.cos(ph)*eye+np.sin(ph)*side[ok]); q=r[ok]; P=p*q[:,None]; s=np.hypot(q*dphi,r1[ok]-q)
        rho=np.hypot(P[:,0],P[:,1]); z=P[:,2]; az=np.arctan2(P[:,1],P[:,0])
        nn=-(np.cos(ph+dphi)*eye+np.sin(ph+dphi)*side[ok])*r1[ok][:,None]+P; nn/=np.linalg.norm(nn,axis=1)[:,None]   # toward the eye
        red=np.sqrt(np.maximum(1e-3,1-1/q))
        # the gas
        vk=np.minimum(.62,np.sqrt(.5/np.maximum(q,1.6))*.95); vdir=np.stack([-np.sin(az),np.cos(az),0*az],1); g=red*np.sqrt(1-vk**2)/(1-vk*(vdir*nn).sum(1))
        tw=((az/(2*np.pi)-1.1*np.log(q))%1); tex=nz[(np.log(q+1)*150).astype(int)%N,(tw*N).astype(int)%N]; ring=np.exp(-(z/(.20*q))**2)
        e=ring*np.exp(-((q-2.7)/2.3)**2*np.where(q>2.7,1,2.2))*q**-.9*np.clip((q-1.5)/.6,0,1)*np.exp(7.5*(tex-.5))*g**3.6*1.25
        # the jets: two funnels, one sees their walls
        az_=np.abs(z); wall=.72*np.maximum(az_,.01)**.56+.55; d=(rho-wall)/(.085*wall+.03); vj=np.clip(.35+.06*az_,0,.93); sg=np.sign(z); gj=np.sqrt(1-vj**2)/(1-vj*sg*nn[:,2])
        tx=nz2[(np.log(az_+1)*120).astype(int)%N,((az/(2*np.pi)+.35*np.log(az_+1)*sg)%1*N).astype(int)%N]
        j=np.exp(-d*d)*np.clip((az_-.5)/1.2,0,1)*(az_+1.2)**-1.0*gj**2.4*np.exp(5*(tx-.5))*.50+.09*np.exp(-(rho/(.22*wall))**2)*np.clip((az_-1)/2,0,1)*(az_+1)**-.8*gj**2.4
        cg=np.array([.88,.95,1.10]); cj=np.array([.55,.74,1.25])
        L[ok]+=(tau[ok]*s)[:,None]*(e[:,None]*cg+j[:,None]*cj); tau[ok]*=np.exp(-.10*ring*e*s)
    return L
def finish(L,ex=1.0,glow=1):
    a=L*ex; a=a+glow*(.10*blur(np.minimum(a,2.2),5)+.055*blur(np.minimum(a,2.2),22)+.02*blur(np.minimum(a,2.2),70)); m=a.max(-1,keepdims=True); a=a/m.clip(1e-9)*(1-np.exp(-1.25*m)); w=np.clip((m-1.2)/3,0,.75); a=a*(1-w)+w*(1-np.exp(-1.25*m)); return np.clip(a,0,1)**(1/2.2)*.95
if __name__=='__main__':
    S=1
    L=render(int(412*S),int(915*S),(.5,.40),None,tilt=-24); np.save('hole.npy',L); i=finish(L,.8); png('m87-phone.png',i); print(measure(i), np.percentile(L.max(-1),[50,90,99,99.9]))
