import csv,math,json,re
def rad(x):return x*math.pi/180
def eq2gal(ra,de):
    r,d=rad(ra),rad(de); ag,dg,l0=rad(192.85948),rad(27.12825),rad(122.93192)
    b=math.asin(math.sin(dg)*math.sin(d)+math.cos(dg)*math.cos(d)*math.cos(r-ag))
    l=l0-math.atan2(math.cos(d)*math.sin(r-ag),math.cos(dg)*math.sin(d)-math.sin(dg)*math.cos(d)*math.cos(r-ag))
    return math.degrees(l)%360,math.degrees(b)
def gal2sg(l,b):
    l,b=rad(l),rad(b); lp,bp,l0=rad(47.37),rad(6.32),rad(137.37)
    v=[math.cos(b)*math.cos(l),math.cos(b)*math.sin(l),math.sin(b)]
    z=[math.cos(bp)*math.cos(lp),math.cos(bp)*math.sin(lp),math.sin(bp)]
    x=[math.cos(l0),math.sin(l0),0]; y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]]
    d=lambda a,b:sum(p*q for p,q in zip(a,b))
    return math.degrees(math.atan2(d(v,y),d(v,x)))%360, math.degrees(math.asin(d(v,z)))
LY=3.2615638
rc={}
R=[l.rstrip('\n').split('\t') for l in open('rc3all.tsv',encoding='utf8') if l.strip()]
H=R[0]
for r in R[3:]:
    d=dict(zip(H,[x.strip() for x in r])); p=re.sub(r'\D','',d.get('PGC',''))
    if p: rc[int(p)]=d
S={re.sub(r'\s+',' ',r['id']):r for r in csv.DictReader(open('basic.tsv'),delimiter='\t')}
# name: (PGC, distance Mpc, card)
T=[('IC 342',13826,3.45,'LS'),('M 81',28630,3.70,'LS'),('M 82',28655,3.53,'LS'),('NGC 253',2789,3.61,'LS'),('M 94',43495,4.34,'LS'),('M 64',44182,4.36,'LS'),('Maffei 1',9892,5.73,'LS'),('Maffei 2',10217,5.73,'LS'),('M 106',39600,7.57,'LS'),('M 101',50063,6.76,'ls?'),('NGC 6946',65001,7.72,'ls?'),('M 51',47404,8.34,'x'),
('NAME Centaurus A',46957,3.64,'T6'),('M 83',48082,4.85,'T6'),('NGC 4945',45279,3.47,'T6'),('NAME Circinus Galaxy',50779,4.20,'T6'),
('NGC 1316',12651,19.3,'F'),('NGC 1317',12653,19.3,'F'),('NGC 1310',12569,19.3,'F'),('NGC 1326',12709,19.3,'F'),('NGC 1341',12911,19.3,'F'),('NGC 1365',13179,19.3,'F'),('NGC 1380',13318,19.3,'F'),('NGC 1404',13433,19.3,'F'),('NGC 1387',13344,19.3,'F'),('NGC 1399',13418,19.3,'F'),('NGC 1427A',13500,19.3,'F'),('NGC 1350',13059,19.3,'F'),('NGC 1374',13267,19.3,'F'),('NGC 1379',13299,19.3,'F'),('NGC 1381',13321,19.3,'F'),('NGC 1427',13609,19.3,'F'),('NGC 1351',13028,19.3,'F'),('NGC 1433',13586,18.63,'f?'),('NGC 1436',13687,19.3,'F'),
('M 87',41361,16.3,'M87'),('M 49',41220,16.5,'V'),('M 58',42168,21.0,'V'),('M 59',42628,14.7,'V'),('M 60',42831,16.3,'V'),('M 61',40001,16.99,'V'),('M 84',40455,17.3,'V'),('M 85',40515,17.7,'V'),('M 86',40653,16.9,'V'),('M 88',41517,16.2,'V'),('M 89',41968,15.4,'V'),('M 90',42089,15.76,'V'),('M 91',41934,16.22,'V'),('M 98',39028,16.3,'V'),('M 99',39578,13.1,'V'),('M 100',40153,15.21,'V'),
('M 104',42407,9.55,'sky'),('M 66',34695,11.32,'sky'),('M 96',32192,10.45,'sky'),('NGC 1023',10123,10.4,'sky'),('NGC 1407',13505,23.5,'sky'),('NGC 5846',53932,25,'sky')]
out=[];xyz={}
for n,p,D,c in T:
    s=S[n]; ra,de=float(s['ra']),float(s['dec'])
    if n=='NGC 1341': pass
    l,b=eq2gal(ra,de); L,B=gal2sg(l,b); v=(D*math.cos(rad(B))*math.cos(rad(L)),D*math.cos(rad(B))*math.sin(rad(L)),D*math.sin(rad(B)))
    r=rc.get(p,{}); d25=10**float(r['D25'])/10 if r.get('D25') else None
    size=d25/3437.75*D*LY*1e6 if d25 else None
    cz=r.get('cz') or ''
    xyz[n]=dict(ra=ra,dec=de,l=l,b=b,sgl=L,sgb=B,mpc=D,mly=D*LY,sg=v,type=r.get('type'),d25=d25,kly=size and size/1e3,ratio=10**float(r['R25']) if r.get('R25') else None,pa=r.get('PA'),BV=r.get('B-VT'),BV0=r.get('B-VoT'),BT=r.get('BT'),BT0=r.get('BoT'),cz=cz,Ag=r.get('Ag'),card=c)
V=xyz['M 87']['sg']; F=xyz['NGC 1399']['sg']
def dist(a,b):return math.dist(a,b)
def sep(a,b):
    c=sum(x*y for x,y in zip(a,b))/math.hypot(*a)/math.hypot(*b); return math.degrees(math.acos(max(-1,min(1,c))))
def pa(a,b): # position angle of b seen from a, N over E
    r1,d1,r2,d2=map(rad,(a['ra'],a['dec'],b['ra'],b['dec']))
    return math.degrees(math.atan2(math.sin(r2-r1)*math.cos(d2),math.cos(d1)*math.sin(d2)-math.sin(d1)*math.cos(d2)*math.cos(r2-r1)))%360
def show():
    print('name card type | Mpc Mly | SGL SGB | SGX SGY SGZ (Mly) | size kly b/a PA | B-V obs, corrected | BT | cz | from M87 deg, PA, Mly projected | from N1399')
    for n,d in xyz.items():
        x=d['sg']; m=xyz['M 87']; f=xyz['NGC 1399']
        e1=f"{sep(x,V):.1f}d PA{pa(m,d):.0f} {sep(x,V)*math.pi/180*16.3*LY:.1f}Mly" if d['card'] in('V','M87') else ''
        e2=f"{sep(x,F):.2f}d PA{pa(f,d):.0f} {sep(x,F)*math.pi/180*19.3*LY:.2f}Mly" if d['card'] in('F','f?') else ''
        print(f"{n:22s}{d['card']:4s}{str(d['type']):8s}|{d['mpc']:6.2f}{d['mly']:6.1f} |{d['sgl']:6.1f}{d['sgb']:6.1f} |{x[0]*LY:6.1f}{x[1]*LY:6.1f}{x[2]*LY:6.1f} |{d['kly'] and round(d['kly'])} {d['ratio'] and round(1/d['ratio'],2)} {d['pa']} | {d['BV']} {d['BV0']} |{d['BT']} |{d['cz']} |{e1}{e2}")
    #json.dump(xyz,open('t7-galaxies.json','w'),indent=1)
json.dump(xyz,open('t7-galaxies.json','w'),indent=1)
if __name__=='__main__': show()
