import math
from build import gal2sg,rad,LY
R=[l.rstrip('\n').split('\t') for l in open('groups.tsv') if l.strip()]; H=R[0]; G=[]
for r in R[3:]:
    d=dict(zip(H,[x.strip() for x in r])); D=float(d['Dist']) if d['Dist'] else float(d['VLS'])/75
    L,B=gal2sg(float(d['GLON']),float(d['GLAT'])); G.append((int(d['PGC1']),int(d['Nm']),D,bool(d['Dist']),10**float(d['logMK']),(D*math.cos(rad(B))*math.cos(rad(L)),D*math.cos(rad(B))*math.sin(rad(L)),D*math.sin(rad(B))),int(d['VLS'])))
V=next(g for g in G if g[0]==41220); F=next(g for g in G if g[0]==13418)
print('Virgo group in catalogue: N',V[1],'D',V[2],'M %.2e'%V[4],' Fornax N',F[1],'D',F[2],'M %.2e'%F[4])
for R0 in (10,16.3,20,22.5): print('halo mass of groups within',R0,'Mpc of us (all with K light >2e10) %.2e'%sum(g[4] for g in G if g[2]<R0), ' mean-density mass %.2e'%(4/3*math.pi*R0**3*2.775e11*.6766**2*.3111))
for C,n in((V,'Virgo'),(F,'Fornax')):
    for R0 in (4.4,7.2,8.4):
        s=[g for g in G if g is not C and 1.0<math.dist(g[5],C[5])<R0]; print(n,'groups/galaxies now between 1 and',R0,'Mpc of it:',len(s),'with members',sum(g[1] for g in s),'mass %.2e'%sum(g[4] for g in s),' largest PGC,N,D,M',[(g[0],g[1],round(g[2],1),'%.1e'%g[4]) for g in sorted(s,key=lambda g:-g[4])[:8]])
m=.3111*2.775e11*.6766**2 # Msun/Mpc3
print('mean matter density today: H atoms (baryons) per m3', .0490/.3111*m*1.989e30/(3.0857e22**3)/1.6735e-27)
