# Rough pictures of T7: where things stand, how large, how bright. Real directions (sky.py), one eye for both windows (joint.py).
import numpy as np, zlib, struct, sys
import sky2
from joint import *
from spots import spot, FOR, places_final, SHIFT, LARGER
from jet import J
S=2  # pixels to a point (the maker sets it)
AT['M82']=t5(eq(148.970,69.680))*sky2.rad(3.53); AT['M64']=t5(eq(194.182,21.683))*sky2.rad(4.36)
AT['M82']=AT['M81']+(AT['M82']-AT['M81'])*15
BC=[np.array([.42,.66,1.25]),np.array([.25,.45,1.0])]
SHARP=2.2  # how much of its own place a purchase takes: 1 little, 9 all of it, with an edge
def png(path,img):
    a=(np.clip(img,0,1)*255+.5).astype(np.uint8); h,w,_=a.shape
    raw=np.concatenate([np.zeros((h,1),np.uint8),a.reshape(h,w*3)],1).tobytes()
    ch=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw,7))+ch(b'IEND',b''))
def fractal(h,w,scale,rng,octaves=5,gain=.55):
    out=np.zeros((h,w)); amp=1; tot=0
    for o in range(octaves):
        n=max(2,int(np.ceil(h/scale))+3); m=max(2,int(np.ceil(w/scale))+3); g=rng.random((n,m))
        y=np.arange(h)/scale; x=np.arange(w)/scale; i=y.astype(int); j=x.astype(int); fy=(y-i); fx=(x-j); fy=fy*fy*(3-2*fy); fx=fx*fx*(3-2*fx)
        a=g[i][:,j]; b=g[i][:,j+1]; c=g[i+1][:,j]; d=g[i+1][:,j+1]
        out+=amp*((a*(1-fx)+b*fx)*(1-fy)[:,None]+(c*(1-fx)+d*fx)*fy[:,None]); tot+=amp; amp*=gain; scale/=2.03
    return out/tot
def blur(img,s):
    h,w=img.shape[:2]; fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.rfftfreq(w)[None]; k=np.exp(-2*(np.pi*s)**2*(fy**2+fx**2))
    return np.stack([np.fft.irfft2(np.fft.rfft2(img[...,c])*k,(h,w)) for c in range(img.shape[2])],-1)
GOLD=np.array([1.0,.66,.32]); AMBER=np.array([1.0,.5,.2]); CREAM=np.array([1.0,.86,.64]); BLUE=np.array([.5,.68,1.0]); PALE=np.array([.66,.74,.9]); PINK=np.array([1.0,.3,.45])
class Pic:
    def __init__(s,w,h): s.w,s.h=w,h; s.a=np.zeros((h*S,w*S,3))
    def win(s,x,y,r):
        x0,x1=int(max(0,(x-r)*S)),int(min(s.w*S,(x+r)*S+1)); y0,y1=int(max(0,(y-r)*S)),int(min(s.h*S,(y+r)*S+1))
        if x0>=x1 or y0>=y1: return None
        Y,X=np.mgrid[y0:y1,x0:x1]; return (slice(y0,y1),slice(x0,x1)),(X+.5)/S-x,(Y+.5)/S-y
    def dot(s,x,y,r,c,k=1):   # soft round light, r its half-width in points
        q=s.win(x,y,4*r+1)
        if q: sl,X,Y=q; rr=max(r,.45); s.a[sl]+=np.exp(-(X*X+Y*Y)/(rr*rr))[...,None]*c*k*(r/rr)**2
    def ball(s,x,y,r,c,k=1,flat=1,pa=0):  # an old round galaxy: steep middle, wide halo; r is where it ends
        q=s.win(x,y,r*1.05)
        if not q: return
        sl,X,Y=q; u=X*np.cos(pa)+Y*np.sin(pa); v=(-X*np.sin(pa)+Y*np.cos(pa))/flat; d=np.hypot(u,v)/r
        e=np.clip(1-d,0,1); p=1.3*np.exp(-(d/.10)**2)+.62*np.exp(-d/.15)*e+.11*np.exp(-d/.42)*e**1.3; hot=np.clip(1-d/.22,0,1)[...,None]; s.a[sl]+=p[...,None]*(c*(1-.6*hot)+CREAM*.6*hot)*k
    def spiral(s,x,y,r,tip,pa,k=1,seed=0,pink=1,young=BLUE,old=GOLD,open_=3.0,sense=1):
        q=s.win(x,y,r*1.05)
        if not q: return
        sl,X,Y=q; u=X*np.cos(pa)+Y*np.sin(pa); v=(-X*np.sin(pa)+Y*np.cos(pa))/max(.16,np.cos(tip)); d=np.hypot(u,v)/r; a=np.arctan2(v,u)*sense
        arm=np.exp(2.2*(np.cos(2*(a-open_*np.log(d+.03))+seed)-1)); e=np.clip(1-d,0,1)
        rng=np.random.default_rng(seed); mott=1+.5*np.sin(9*a+14*d+seed)*np.sin(23*d-5*a)
        disc=np.exp(-3.0*d)*e**.5
        s.a[sl]+=k*(disc*(.28+1.05*arm*np.clip((d-.12)/.15,0,1)*mott))[...,None]*young+k*(1.5*np.exp(-(d/.13)**2)+.35*np.exp(-5*d)*e)[...,None]*old+k*pink*(disc*arm*np.clip(np.sin(17*a+31*d)-.8,0,1)*5)[...,None]*PINK*np.clip((d-.2)/.1,0,1)[...,None]
def rngv(n): return np.random.default_rng(n)
# ── where each purchase takes its piece of the mist: seeds in points of the picture, by card ──
def field(w,h,seeds,have,big,rng):
    """How much of the mist is gone everywhere: each purchase takes most beside its own thing and a little from all around, without an edge."""
    Y,X=np.mgrid[0:h*S,0:w*S]; X=(X+.5)/S; Y=(Y+.5)/S
    wob=110*big*(fractal(h*S,w*S,150*S,rng,5)-.5); wob2=110*big*(fractal(h*S,w*S,150*S,rng,5)-.5)
    al=np.zeros((h*S,w*S)); had=al.copy()
    for (x,y),k in zip(seeds,have):
        q=((X+wob-x)**2+(Y+wob2-y)**2)/(74*big)**2; m=(.05+np.exp(-q))**SHARP; al+=m; had+=k*m
    return had/al
def picture(kind,lv,bow=1,taps=(),group=None,mist_light=1.0,late=None,clutter=True,handall=0):
    w,h=(412,915) if kind=='tall' else (1600,900); big=1 if kind=='tall' else 1.5
    P0=Pic(w,h); px=lambda p: (p[0]*w,p[1]*h); rng=rngv(11)
    sh,fo,vi,m87=lv['sheet'],lv['fornax'],lv['virgo'],lv['m87']
    E,F,fov,_=places_final()[kind]
    at={n:px(spot(n,kind)) for n in ('bow','us','Andromeda','Triangulum','M87','Fornax','Eridanus Group','Leo I group','Sombrero','IC 342','M81','NGC 253','M94','Maffei 1','M82','M64','M106','NGC 4945','Cen A','Circinus','M83')}
    unit_v=(h/2/np.tan(fov*D/2))/spot('M87',kind)[2]; unit_u=(h/2/np.tan(fov*D/2))/spot('us',kind)[2]
    V=at['M87']; U=at['us']; Fo=at['Fornax']; B=at['bow']
    # ── the mist ──
    seeds=[]
    def around(c,n,r0,r1,a0,a1,rg): return [(c[0]+r*np.cos(a)*(1 if kind=='tall' else 1.5),c[1]+r*np.sin(a)) for r,a in zip(np.linspace(r0,r1,n)[rg.permutation(n)],np.linspace(a0,a1,n))]
    rg=rngv(4)
    if kind=='tall':
        V15=[(330,560),(90,590),(250,620),(360,690),(40,690),(300,790),(60,800),(200,840),(380,840),(130,520),(390,590),(20,880),(330,890),(200,560),(110,890)]
        F8=[(330,250),(390,330),(260,230),(390,190),(330,120),(250,80),(390,60),(120,90)]
        S8=[(70,330),(60,420),(230,290),(235,190),(40,260),(60,180),(130,130),(130,480)]
        M=[(200,690)]
    else:
        V15=[(120,620),(420,700),(330,420),(90,430),(480,560),(200,790),(60,780),(560,720),(380,830),(180,300),(560,850),(60,250),(700,780),(330,250),(820,860)]
        F8=[(980,470),(1060,560),(930,620),(1150,430),(1260,600),(1060,760),(1400,500),(1380,780)]
        S8=[(740,190),(660,250),(930,330),(1010,190),(780,90),(620,340),(1120,120),(560,110)]
        M=[(310,570)]
        F8[6]=(1300,300); F8[7]=(1450,170)
    seeds=V15+F8+S8+M
    have=np.zeros(len(seeds)); have[:int(vi)]=1; have[15:15+int(fo)]=1; have[23:23+int(sh)]=1; have[31]=m87
    if late is not None: have[late[0]]=late[1]
    gone=field(w,h,seeds,have,big,rngv(5)); total=(vi+fo+sh+m87)/32
    n1=fractal(h*S,w*S,230*S*big,rngv(21),6,.52); n2=fractal(h*S,w*S,90*S*big,rngv(22),5,.6)
    dens=np.clip(.72+1.15*(n1-.5)+.5*(n2-.5),.1,2)*1.0
    hand=np.zeros((h*S,w*S)); Y,X=np.mgrid[0:h*S,0:w*S]; X=(X+.5)/S; Y=(Y+.5)/S; un=np.exp(1.5*(fractal(h*S,w*S,95*S,rngv(31),4)-.5))
    hand=hand+handall
    for x,y,n in taps:
        r=78*.95*(1 if kind=='tall' else 1.15); q=np.hypot(X-x,Y-y)/r/un; f=np.where(q<.1,1,np.where(q>1,0,.5+.5*np.cos(np.pi*(np.clip(q,.1,1)-.1)/.9))); most=.55+.2*min(1,total*32)
        for _ in range(n): hand=np.minimum(most,hand+.2*f*(1-hand/most)**2)
    torn=np.clip((1-gone)*1.04+.9*(n1-.5)*4*gone*(1-gone)-.12*total,0,1); left=np.where(gone<1e-6,1,torn**1.25)*(1-hand*(1-gone))*(1-.15*total)*(gone<.9999)
    mist=.036*mist_light*dens**1.25*left
    cold=np.array([.60,.76,1.16]); 
    P0.a+=(mist[...,None]*cold)
    # a last thread of it, where it has gone: thin, toward the swarm
    P0.a+=(.0022*gone*np.clip(n2-.45,0,1)**1.0*6*np.exp(-np.hypot(X-V[0],(Y-V[1]))/(150*big)))[...,None]*np.array([1.0,.72,.5])
    clear=.35+.65*(1-np.clip(mist/.03,0,1)*.8)
    see=lambda x,y: float(clear[min(h*S-1,max(0,int(y*S))),min(w*S-1,max(0,int(x*S)))])
    # ── the far sky: points that stand in strings ──
    r=rngv(8); m=fractal(h*S,w*S,120*S*big,rngv(77),5,.6); ridge=1-np.abs(2*m-1)*3.2
    k=0
    while k<(620 if kind=='tall' else 1900):
        x,y=r.random()*w,r.random()*h; 
        if r.random()>np.clip(ridge[int(y*S),int(x*S)],.04,1)**2.2: continue
        k+=1; c=[CREAM,PALE,AMBER][r.choice(3,p=[.5,.25,.25])]; P0.dot(x,y,.45+.35*r.random()**6,c,(.05+.35*r.random()**5)*see(x,y))
    # ── the bow ──
    if bow:
        R=46*big; cx,cy=B[0],B[1]+R*.62; aa=np.linspace(-np.pi/2-1.02,-np.pi/2+1.02,260); rr=rngv(3); kn=[(-.8,1.0),(-.45,1.5),(-.1,1.1),(.22,1.8),(.6,1.2),(.9,.8)]
        for i,a in enumerate(aa):
            t=(a+np.pi/2)/1.02; taper=(1-abs(t)**3); lum=(.30+sum(.45*g*np.exp(-((t-q)/.05)**2) for q,g in kn))*taper
            P0.dot(cx+R*1.0*np.cos(a),cy+R*.96*np.sin(a),.62*big**.5*(.7+.5*taper),BC[0],lum*.115*bow*see(*B))
            P0.dot(cx+R*1.0*np.cos(a),cy+R*.96*np.sin(a),3.2*big**.5,BC[1],lum*.0026*bow*see(*B))
        for dx,dy,q,c in [(0,0,1.5,AMBER),(5,-3,.9,AMBER),(-6,2,.8,GOLD),(3,6,.7,AMBER),(-3,-7,.7,GOLD),(10,4,.6,AMBER),(-11,-3,.5,AMBER)]: P0.dot(cx+dx*big,cy+dy*big,.8*q**.5*big**.5,c,.28*q*see(*B)*(.5+.5*min(1,bow+.5)))
    elif clutter:
        R=46*big; cx,cy=B[0],B[1]+R*.62
        for dx,dy,q,c in [(0,0,1.5,AMBER),(5,-3,.9,AMBER),(-6,2,.8,GOLD),(3,6,.7,AMBER),(-3,-7,.7,GOLD),(10,4,.6,AMBER),(-11,-3,.5,AMBER)]: P0.dot(cx+dx*big,cy+dy*big,.8*q**.5*big**.5,c,.17*q)
    # ── Fornax ──
    r=rngv(41); fl=3.2
    for i in range(int(26+9*fo)):
        q=r.standard_cauchy(2)*9*big*.9; d=np.hypot(*q)
        if d>46*big: continue
        P0.dot(Fo[0]+q[0],Fo[1]+q[1],.55+.5*r.random()**3,[GOLD,AMBER,CREAM][r.integers(3)],(.10+.5*r.random()**3)*see(*Fo)*(.55+.45*fo/8))
    P0.ball(*Fo,(9+2*(fo>0))*big,GOLD,(.5+.35*fo/8)*see(*Fo))
    c=AT['Fornax']
    for i,(n,(ra,dec)) in enumerate(FOR.items()):
        x,y=px(spot(n,kind,t5(eq(ra,dec))*sky2.rad(19.5),c,2*fl)); g=rngv(50+i)
        if i<fo:
            if n=='NGC 1365': P0.spiral(x,y,11*big,.9,1.0,.55,seed=5,old=CREAM)
            else: P0.ball(x,y,(7.5 if i else 9)*big,GOLD,.6,.7+.3*g.random(),g.random()*3)
            if i==0: 
                for _ in range(7): P0.dot(x+g.normal()*9*big,y+g.normal()*9*big,.7,CREAM,.5)
        else: P0.dot(x,y,1.0,CREAM,.16*see(x,y))
    P0.ball(*at['Eridanus Group'],5*big,GOLD,.25*see(*at['Eridanus Group'])); P0.ball(*at['Leo I group'],5*big,CREAM,.3*see(*at['Leo I group'])); P0.ball(*at['Sombrero'],7*big,CREAM,.4*see(*at['Sombrero']),.35,.4)
    # ── our group: exactly T6's sizes ──
    uu=unit_u
    P0.spiral(*at['Andromeda'],14*uu*1.25,1.22,.95,1.0,seed=2,old=CREAM,open_=5.5,pink=.7); P0.ball(*at['Andromeda'],8*uu,CREAM,.55)
    P0.spiral(*U,7.0*uu*1.85,.95,2.3,1.3,seed=9,old=GOLD,open_=3.2)
    P0.spiral(at['Triangulum'][0]+7*uu,at['Triangulum'][1]-13*uu,5.8*uu,.7,.3,.8,seed=4,old=CREAM,open_=2.2,pink=1.5)
    g=rngv(6)
    for _ in range(16): 
        q=g.normal(size=2)*26*uu; P0.dot(U[0]-16*uu+q[0],U[1]-16*uu+q[1],.55,CREAM,.22)
    # ── the ring of large galaxies around us ──
    for n,tip,pa,rad,kindof in [('NGC 4945',1.45,.5,8,'s'),('Cen A',0,0,9.5,'b'),('Circinus',1.0,2.0,6.5,'s'),('M83',.4,0,9,'s')]:
        x,y=at[n]; (P0.ball(x,y,min(rad,8.5)*uu*1.25,GOLD,.45) if kindof=='b' else P0.spiral(x,y,min(rad,8.5)*uu*1.2,tip,pa,.5,seed=len(n),old=CREAM))
    LIST=[('IC 342',.4,.3,8,'s'),('M81',1.0,2.5,8.5,'s'),('M82',1.42,1.2,6.5,'s'),('NGC 253',1.35,.9,8.5,'s'),('M94',.6,1.0,6,'s'),('M64',1.0,2.0,6.5,'s'),('Maffei 1',0,0,8,'b'),('M106',1.15,2.6,8.5,'s')]
    for i,(n,tip,pa,rad,kindof) in enumerate(LIST):
        x,y=at[n]
        if i<sh: (P0.ball(x,y,rad*uu*1.3,GOLD,.6) if kindof=='b' else P0.spiral(x,y,rad*uu*1.3,tip,pa,.8,seed=20+i,old=CREAM,open_=2.6+.3*i))
        else: P0.dot(x,y,1.3,PALE,.13*see(x,y))
    # ── Virgo ──
    r=rngv(99); R=98*unit_v; ax=px(spot('M87',kind)); 
    # the long way of it: along our own line of sight to it
    d2=np.array(V)-np.array(U); long=d2/np.linalg.norm(d2); wide=np.array([-long[1],long[0]])
    many=int(150+30*vi+60*m87)
    for i in range(many):
        q=abs(r.normal())**1.25*.43; a=r.random()*2*np.pi; x,y=np.array(V)+R*q*(1.18*np.cos(a)*long+.86*np.sin(a)*wide)
        b=r.random()**4; col=[GOLD,AMBER,CREAM,GOLD,BLUE*1.0][r.choice(5,p=[.34,.2,.3,.1,.06])]
        P0.dot(x,y,(.6+.95*b)*big**.5,col,(.16+1.0*b)*see(x,y)*(.7+.3*vi/15))
    P0.a+=(np.exp(-((((X-V[0])*long[0]+(Y-V[1])*long[1])/1.2)**2+(((X-V[0])*wide[0]+(Y-V[1])*wide[1])/.9)**2)/(R*.50)**2)*(.010+.017*(vi/15)+.006*m87))[...,None]*np.array([1.0,.6,.28])
    DEP={'M49':16.7,'M60':16.7,'M86':17.2,'M84':17.9,'M100':15.0,'M85':17.7,'M99':14.6,'M58':19.5,'M61':15.6,'M88':19.4,'M90':17.2,'M89':16.1,'M59':15.4,'M91':16.2,'M98':14.2}
    KIND={'M49':('b',17),'M60':('b',14),'M86':('b',14),'M84':('b',12),'M100':('s',.5,.4,11),'M85':('b',13),'M99':('s',.5,2.,9.5),'M58':('s',.7,1.3,9),'M61':('s',.3,.2,10),'M88':('s',1.1,.8,10),'M90':('s',1.15,2.2,11),'M89':('b',10),'M59':('b',11),'M91':('s',.6,.9,8.5),'M98':('s',1.3,2.7,10)}
    for i,n in enumerate(KIND):
        ra,dec=P[n][:2]; pos=t5(eq(ra,dec))*sky2.rad(DEP[n]); x,y=px(spot(n,kind,pos,AT['M87']*(sky2.rad(16.9)/321),LARGER*1.0)); o=KIND[n]; s_=1.28 if kind=='tall' else 1.28*1.5
        if i<vi: (P0.ball(x,y,o[1]*s_,GOLD,.95) if o[0]=='b' else P0.spiral(x,y,o[3]*s_,o[1],o[2],.8,seed=60+i,old=CREAM,pink=.5,young=np.array([.62,.74,1.0])))
        else: P0.dot(x,y,1.1*big**.5,CREAM,.34*see(x,y))
    s_=unit_v
    if m87:
        P0.ball(*V,34*s_,GOLD,1.2); f,rr,u=F; j=np.array([-(J@rr),(J@u)]); j/=np.linalg.norm(j)
        for t in np.linspace(0,1,60): P0.dot(V[0]+j[0]*(3+t*13)*s_,V[1]+j[1]*(3+t*13)*s_,.6*big**.5,np.array([.6,.8,1.35]),.42*(1-t)**.5)
    else: P0.ball(*V,24*s_,GOLD,.62*see(*V))
    # ── a handful that falls in ──
    if group:
        (x0,y0),(x1,y1),t=group; g=rngv(70); x,y=x0+(x1-x0)*t,y0+(y1-y0)*t
        for _ in range(6): P0.dot(x+g.normal()*5.5*big,y+g.normal()*5.5*big,1.15*big**.4,[GOLD,CREAM,AMBER][g.integers(3)],.85)
    a=P0.a; glow=np.clip(a-.28,0,None); a=a+.30*blur(glow,5*S*big**.5)+.16*blur(glow,16*S*big**.5)
    a=a/(1+.42*a.max(-1,keepdims=True)); out=np.clip(a,0,1)**(1/2.2)*.965
    out+=(rngv(1).random(out.shape[:2])-.5)[...,None]/255
    return np.clip(out,0,1),at
def measure(img):
    l=img@np.array([.2126,.7152,.0722])*255; mx=img.max(-1)*255; mn=img.min(-1)*255
    return dict(light=round(float(l.mean()),1),nearly_black=round(float((l<20).mean()*100)),near_white=round(float((l>230).mean()*100),2),color=round(float((mx-mn).mean()),1))
if __name__=='__main__':
    import json
    none=dict(sheet=0,fornax=0,virgo=0,m87=0); alls=dict(sheet=8,fornax=8,virgo=15,m87=1)
    jobs={'phone-before':('tall',none,{}),'phone-after':('tall',alls,dict(bow=0)),
          'phone-23':('tall',dict(sheet=8,fornax=8,virgo=6,m87=1),{}),
          'wide-15':('wide',dict(sheet=6,fornax=5,virgo=3,m87=1),dict(taps=[(640,690,6),(560,600,3)],group=((620,800),(345,620),.25))),
          'wide-after':('wide',alls,dict(bow=0))}
    for n in (sys.argv[1:] or jobs):
        k,l,o=jobs[n]; img,at=picture(k,l,**o); png(n+'.png',img); print(n,measure(img))
