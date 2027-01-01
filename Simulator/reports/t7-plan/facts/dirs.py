import json,math,csv
from build import eq2gal,gal2sg,rad,LY
import io
def V(ra,de,D):
    L,B=gal2sg(*eq2gal(ra,de)); return L,B,(D*math.cos(rad(B))*math.cos(rad(L)),D*math.cos(rad(B))*math.sin(rad(L)),D*math.sin(rad(B)))
def ang(a,b): return math.degrees(math.acos(max(-1,min(1,sum(x*y for x,y in zip(a,b))/math.hypot(*a)/math.hypot(*b)))))
P={'BOW RCSGA0327':(51.863,-13.440,15790/LY),'Virgo M87':(187.706,12.391,16.3),'Fornax N1399':(54.621,-35.451,19.3),'Andromeda':(10.685,41.269,.776),'Centaurus Cl':(192.2,-41.31,38.5),'Hydra Cl':(159.17,-27.52,53),'Antlia Cl':(157.5,-35.3,38),'Norma Cl':(243.6,-60.9,68),'Perseus Cl':(49.95,41.51,73),'Coma Cl':(194.95,27.98,99),'Leo Cl A1367':(176.1,19.8,95),'Shapley A3558':(202.0,-31.5,200),'Hercules A2151':(241.3,17.75,158),'Pisces N507':(20.9,33.26,65),'Eridanus N1407':(55.05,-18.58,23.5),'NGC5846':(226.62,1.606,25),'NGC4636':(190.71,2.688,16.8),'NGC4697':(192.15,-5.80,11.6),'M104':(190.0,-11.62,9.55),'LocalVoid centre (Tully19 approx l=57 b=24)':(None,None,0)}
v={}
for n,(r,d,D) in P.items():
    if r is None: continue
    L,B,x=V(r,d,D); v[n]=x; print(f"{n:18s} SGL {L:6.1f} SGB {B:6.1f} | {D*LY:7.0f} Mly | SG xyz Mly {x[0]*LY:7.0f}{x[1]*LY:7.0f}{x[2]*LY:7.0f} | angle from Virgo {ang(x,v.get('Virgo M87',x)):.0f}, from Fornax {ang(x,v.get('Fornax N1399',x)):.0f}, from bow {ang(x,v['BOW RCSGA0327']):.0f}")
Vi,Fo,Bo=v['Virgo M87'],v['Fornax N1399'],v['BOW RCSGA0327']
print('Virgo-Fornax distance Mly',math.dist(Vi,Fo)*LY)
m=lambda a,b:[p-q for p,q in zip(a,b)]
print('seen from M87: angle between us and Fornax',ang(m((0,0,0),Vi),m(Fo,Vi)),' us and bow',ang(m((0,0,0),Vi),m(Bo,Vi)))
# lens parallax: perpendicular offset x (Mly) shifts source against lens by x*(1/DL-1/DS)
DL,DS=7040,15790
for n in ('Andromeda','Virgo M87','Fornax N1399'):
    a=ang(v[n],Bo); r=math.hypot(*v[n])*LY; perp=r*math.sin(rad(a)); print('lens alignment seen from',n,'perp',round(perp,2),'Mly -> source moves against the cluster by',round(perp*(1/DL-1/DS)*206265,1),'arcsec; Einstein radius 17.8')
print('per Mly',(1/DL-1/DS)*206265)
print('arc length 38 arcsec; moon 1870 arcsec; ratio',1870/38)
# filaments
R=[l.rstrip('\n').split('\t') for l in open('fil.tsv') if l.strip()]; H=R[0]; F={}
for r in R[3:]:
    d=dict(zip(H,[x.strip() for x in r])); F.setdefault(d['Fil'],[]).append((float(d['SGX']),float(d['SGY']),float(d['SGZ'])))
print('\nfilaments (catalogue units Mpc/h; /0.7*3.26 for Mly)')
k=LY/0.7
for n,p in F.items():
    L=sum(math.dist(a,b) for a,b in zip(p,p[1:])); q=[tuple(round(c*k) for c in x) for x in (p[0],p[len(p)//2],p[-1])]
    vm=tuple(c for c in (Vi[0],Vi[1],Vi[2])); dv=min(math.dist([c/0.7 for c in x],vm) for x in p)
    print(f"{n:28s} n={len(p)} length {L*k:5.0f} Mly  start/mid/end SG Mly {q}  nearest to M87 {dv*LY:.0f} Mly  nearest to us {min(math.hypot(*x) for x in p)*k:.0f}")
