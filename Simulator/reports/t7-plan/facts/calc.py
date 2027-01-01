import numpy as np
c=299792.458; G=4.30091e-9 # Mpc km2/s2 /Msun
GYR=977.7922; LY=3.2615638 # Mly per Mpc
class M:
    def __init__(s,name,h,Om):
        s.n=name; s.h=h; s.H0=100*h; s.Om=Om; s.Or=4.18e-5/h/h; s.OL=1-Om-s.Or
        # table in ln a
        s.x=np.linspace(np.log(1e-6),np.log(1e9),2000001)
        a=np.exp(s.x); s.E=np.sqrt(s.Or/a**4+Om/a**3+s.OL)
        f=1/s.E; d=s.x[1]-s.x[0]
        s.t=np.concatenate([[0],np.cumsum((f[1:]+f[:-1])/2*d)])*GYR/s.H0
        g=1/(a*s.E); s.eta=np.concatenate([[0],np.cumsum((g[1:]+g[:-1])/2*d)])*c/s.H0
        s.a=a; s.t0=np.interp(0,s.x,s.t); s.eta0=np.interp(0,s.x,s.eta); s.etainf=s.eta[-1]
    def D(s,z): return s.eta0-np.interp(-np.log(1+z),s.x,s.eta)
    def EH(s,t): return s.etainf-np.interp(t+s.t0,s.t,s.eta)   # comoving Mpc at t Gyr from now
    def A(s,t): return np.exp(np.interp(t+s.t0,s.t,s.x))
    def last(s,D): # time (Gyr from now) when comoving horizon = D
        return np.interp(s.etainf-D,s.eta,s.t)-s.t0
    def seen(s,D,t): # cosmic age at emission of light arriving at t Gyr from now from comoving D, and redshift
        e=np.interp(t+s.t0,s.t,s.eta)-D; te=np.interp(e,s.eta,s.t); return te, s.A(t)/np.exp(np.interp(e,s.eta,s.x))-1
P=M('Planck18 (h .6766 Om .3111)',.6766,.3111); Q=M('DESI DR2 + CMB LCDM (h .6817 Om .3027)',.6817,.3027); R=M('SH0ES-like (h .73 Om .31)',.73,.31)
Ms=[P,Q,R]
if __name__=='__main__':
    for m in Ms:
        print('\n##',m.n,'age',round(m.t0,2),'EH now Gly',round(m.EH(0)*LY/1e3,2))
        zz=np.linspace(1.5,2.1,6001); dd=np.array([m.D(z) for z in zz]); print('z at edge now',round(float(np.interp(m.EH(0),dd,zz)),3))
        for n,z in [('RCSGA 0327',1.7034),('its cluster',0.564),('HE0435',1.693),('MACS0416 cluster',.396),('Coma',.0231),('JKCS041',1.803)]:
            D=m.D(z); print(f'{n:18s} z={z} comoving {D*LY/1e3:.2f} Gly  last signal {m.last(D):+.2f} Gyr  light left at age {m.seen(D,0)[0]:.2f} = {m.t0-m.seen(D,0)[0]:.2f} Gyr ago')
        for dz in (-.002,.002):
            print('   vpec +-220 km/s at source: z',1.7034+dz, round(m.last(m.D(1.7034+dz)),3))
    m=P
    print('\n time table (Planck)'); N0=8.4193e12
    print(' t    a     T_oldest  edge(comoving Gly) edge(proper Gly)  number   per year  hours each  RCSGA: age seen, redshift')
    D=m.D(1.7034)
    for t in [0,.25,.5,.58,.7,.8,1,1.5,2,2.4,2.5,3,4,5,10]:
        e=m.EH(t); n=N0*(e/m.EH(0))**3; rate=3*n/e*(c/m.A(t))*1e9/ (GYR*1e9*1) # c/a Mpc per (Mpc/km/s) ; convert
        rate=3*n/e*(1/m.A(t))*(1/LY/1e6) # 1 ly/yr = 1/(3.26e6) Mpc per yr
        s=m.seen(D,t)
        print(f'{t:5.2f} {m.A(t):.3f} {2.7255/m.A(t):.3f}K {e*LY/1e3:7.2f} {e*m.A(t)*LY/1e3:7.2f}  {n:.3e} {rate:7.0f} {8766/rate:6.2f}   {s[0]:.2f} {s[1]:.3f}')
    for m in Ms:
        print(m.n,[ (t,f'{8.4193e12*(m.EH(t)/m.EH(0))**3:.2e}') for t in (.5,1,2,3,73,100)])
