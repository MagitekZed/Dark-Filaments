import csv,subprocess,sys,re,urllib.parse,urllib.request
rows=[r for r in csv.DictReader(open(sys.argv[1]),delimiter='\t')]
names=[r['id'] for r in rows]
q="SELECT a.id, b.id FROM ident AS a JOIN ident AS b ON a.oidref=b.oidref WHERE b.id LIKE 'LEDA%' AND a.id IN ("+",".join("'"+n.strip('"')+"'" for n in names)+")"
q=q.replace("SELECT a.id, b.id","SELECT a.id AS n, b.id AS p")
u="https://simbad.idia.ac.za/simbad/sim-tap/sync?"+urllib.parse.urlencode(dict(request="doQuery",lang="adql",format="tsv",query=q))
t=subprocess.run(['curl','-sS','-m','120',u],capture_output=True,check=True).stdout.decode()
pg={}
for l in t.splitlines()[1:]:
    a,b=[x.strip('"') for x in l.split('\t')]; pg[re.sub(r'\s+',' ',a)]=int(re.sub(r'\D','',b))
print(len(pg),'of',len(names),[n for n in names if re.sub(r'\s+',' ',n) not in pg])
pl=",".join(str(v) for v in pg.values())
u="https://vizier.idia.ac.za/viz-bin/asu-tsv?"+urllib.parse.urlencode({"-source":"J/ApJ/944/94/table2","PGC":pl,"-out.max":"200","-out":"PGC,1PGC,Vcmb,DM,e_DM,DMsnIa,DMtf,DMfp,DMsbf,DMsnII,DMtrgb,DMceph,DMmas,GLON,GLAT,SGL,SGB"})
t=subprocess.run(['curl','-sS','-m','120',u],capture_output=True,check=True).stdout.decode()
L=[l for l in t.splitlines() if l and not l.startswith('#')]
H=L[0].split('\t'); inv={v:k for k,v in pg.items()}
out=open('cf4.tsv','w')
print('name',*H,'Mpc',sep='\t',file=out)
seen=set()
for l in L[3:]:
    f=[x.strip() for x in l.split('\t')]
    try:n=inv[int(f[0])]
    except: continue
    seen.add(n); d=10**((float(f[3])-25)/5)
    print(n,*f,f'{d:.2f}',sep='\t',file=out)
out.close()
print('missing in CF4',[n for n in pg if n not in seen]); print(open('cf4.tsv').read())
