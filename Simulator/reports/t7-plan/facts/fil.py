import math,json
from dirs import V,LY
R=[l.rstrip('\n').split('\t') for l in open('fil.tsv') if l.strip()]; H=R[0]; F={}
for h in (0.75,):
    vm=V(187.706,12.391,16.3)[2]
    for r in R[3:]:
        d=dict(zip(H,[x.strip() for x in r])); D=math.hypot(float(d['SGX']),float(d['SGY']),float(d['SGZ']))/h
        F.setdefault(d['Fil'],[]).append(V(float(d['RAJ2000']),float(d['DEJ2000']),D)[2])
    print('h',h)
    for n,p in sorted(F.items(),key=lambda q:min(math.dist(x,vm) for x in q[1])):
        L=sum(math.dist(a,b) for a,b in zip(p,p[1:]))*LY; q=[tuple(round(c*LY) for c in x) for x in (p[0],p[50],p[-1])]
        print(f"{n.replace('_',' '):26s} length {L:4.0f} Mly | SG xyz Mly start {q[0]} middle {q[1]} end {q[2]} | nearest point: {min(math.dist(x,vm) for x in p)*LY:.0f} from M87, {min(math.hypot(*x) for x in p)*LY:.0f} from us")
json.dump({k:[[round(c*LY,2) for c in x] for x in v[::5]] for k,v in F.items()},open('t7-filaments.json','w'))
