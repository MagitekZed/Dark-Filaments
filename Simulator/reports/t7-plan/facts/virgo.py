import numpy as np
from calc import P,Q,G,GYR,LY
# radial motion r'' = -GM/r^2 + OL H0^2 r   ; units Mpc, km/s, time Gyr (1 km/s*Gyr = 1/977.79 Mpc)
k=1/GYR
def run(r,v,Mass,T,m=P,dt=0.0005,rs=0.0):
    L=m.OL*m.H0**2; out=[(0,r,v)]; t=0
    f=lambda r,v:(v*k,(-G*Mass*r/(r*r+rs*rs)**1.5+L*r)*k)
    while t<T-1e-9 and r>0.02:
        a=f(r,v);b=f(r+a[0]*dt/2,v+a[1]*dt/2);c=f(r+b[0]*dt/2,v+b[1]*dt/2);d=f(r+c[0]*dt,v+c[1]*dt)
        r+=dt*(a[0]+2*b[0]+2*c[0]+d[0])/6; v+=dt*(a[1]+2*b[1]+2*c[1]+d[1])/6; t+=dt; out.append((t,r,v))
    return np.array(out)
if __name__=='__main__':
    print('Us and Virgo: distance today 16.2-16.5 Mpc, mass 7.4e14')
    for D,V in [(16.17,1070),(16.5,1070),(16.17,1000)]:
        o=run(D,V,7.4e14,100,dt=.01)
        print(D,V,[ (t,round(float(np.interp(t,o[:,0],o[:,1])*LY),1),round(float(np.interp(t,o[:,0],o[:,2])))) for t in (.6,1,2,3,10,20,50)])
    print('light-years per year now', 1070/299792.458, ' ly per human life 80y', 1070/299792.458*80)
    # what is bound: critical shell around mass M : needs v from top-hat history -> solve with energy of shell starting at t~0
    print('\nShells around Virgo: each shell started with the big bang; its radius today and when it falls in')
    def shell(Mass,m,tc):
        # energy parameter: r''=-GM/r2+L r, start r~0; find turnaround radius so that collapse time (age at r=rv second time) = m.t0+tc
        L=m.OL*m.H0**2
        def hist(rt):
            # v^2 = 2GM/r + L r^2 + C, zero at rt
            C=-(2*G*Mass/rt+L*rt*rt); n=20000; th=np.linspace(0,np.pi/2,n+1); r=rt*np.sin(th)**2; r[0]=1e-12
            v2=2*G*Mass/r+L*r*r+C; dr=rt*2*np.sin(th)*np.cos(th)*(th[1]-th[0]); mid=(th[1:]+th[:-1])/2; rm=rt*np.sin(mid)**2; vm=np.sqrt(np.maximum(2*G*Mass/rm+L*rm*rm+C,1e-9)); dm=rt*2*np.sin(mid)*np.cos(mid)*(th[1]-th[0]); t=np.concatenate([[0],np.cumsum(dm/vm)])*GYR
            return r,t
        rtmax=(G*Mass/L)**(1/3)
        return hist,rtmax
    for Mass in (6.3e14,7.4e14,1.2e15):
        hist,rm=shell(Mass,P,0)
        # largest turnaround radius that still turns
        lo=[]
        for f in np.linspace(.2,.9999,400):
            r,t=hist(f*rm); tt=t[-1]; tc=2*tt-P.t0
            # radius today
            if tt>P.t0: r0=np.interp(P.t0,t,r); way='out'
            else: r0=np.interp(2*tt-P.t0,t,r) if 2*tt>P.t0 else np.nan; way='in'
            # time when it crosses 1.7 Mpc inward
            t17=2*tt-np.interp(1.7,r,t)-P.t0
            lo.append((f,f*rm,tt,tc,r0,t17))
        lo=np.array(lo); ok=~np.isnan(lo[:,4])
        print(f'M={Mass:.1e}: outermost bound shell today {lo[-1,4]:.2f} Mpc = {lo[-1,4]*LY:.1f} Mly;  turnaround shell today', round(float(np.interp(P.t0,lo[:,2],lo[:,4])),2),'Mpc')
        for T in (.5,1,2,3,5,10,20,30):
            print(f'   reaches 1.7 Mpc (virial radius) within {T} Gyr: inside {np.interp(T,lo[ok,5],lo[ok,4]):.2f} Mpc = {np.interp(T,lo[ok,5],lo[ok,4])*LY:.1f} Mly today')
    print('\nAndromeda and us, radial, d=0.775, v=-110 (and -105 with halo reflex), softening 0.1 Mpc')
    for Mt,v in [(3.5e12,-110),(4.5e12,-110),(5.2e12,-110),(4.5e12,-90)]:
        o=run(.775,v,Mt,12,dt=.001,rs=.08); i=np.argmax(o[:,2]>0) if (o[:,2]>0).any() else -1
        print(Mt,v,'distance (million ly) at 0.6,1,2,2.5,3,4:',[round(float(np.interp(t,o[:,0],o[:,1]))*LY,2) for t in (.6,1,2,2.5,3,4)],'first meeting ~',round(float(np.interp(-0.03,-o[:,1],o[:,0])),2))
    print('\nSun luminosity',[(t,round(1/(1+.4*(1-(4.57+t)/4.57)),3)) for t in (0,.6,1,1.5,3)])
