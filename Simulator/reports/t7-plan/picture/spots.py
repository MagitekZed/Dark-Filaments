import sky2
from joint import *
from way import X,E1
from jet import J
FOR={'Fornax A (NGC 1316)':(50.674,-37.208),'NGC 1365':(53.402,-36.140),'NGC 1404':(54.716,-35.594),'NGC 1380':(54.115,-34.976),'NGC 1387':(54.238,-35.507),'NGC 1427':(55.581,-35.393),'NGC 1374':(53.819,-35.226),'NGC 1350':(52.784,-33.629)}
def places_final():
    FT,FW=places(np.array(X),62,42); return {'tall':(E1,FT,62,TA),'wide':(E1,FW,42,WA)}
SHIFT={'tall':(0.0,-0.02),'wide':(0.02,0.0)}
LARGER=2.0
def spot(name,kind,pos=None,about=None,larger=1):
    E,F,fov,a=places_final()[kind]
    if name=='bow': p=proj(BOW,E,F,fov,a,True)
    else:
        q=AT[name] if pos is None else pos
        if about is not None: q=about+(q-about)*larger
        p=proj(q,E,F,fov,a)
    s=SHIFT[kind]; return np.array([p[0]+s[0],p[1]+s[1],p[2]])
if __name__=='__main__':
    for kind,(w,h) in (('tall',(412,915)),('wide',(1600,900))):
        print('==',kind)
        for n in ['bow','us','Andromeda','Triangulum','IC 342','M81','NGC 253','M94','Maffei 1','NGC 6946','M101','M106','NGC 4945','Cen A','Circinus','M83','M87','Fornax','Eridanus Group','Leo I group','Sombrero']:
            p=spot(n,kind); print(f"  {n:15s} {p[0]:.2f} {p[1]:.2f}  ({p[0]*w:.0f},{p[1]*h:.0f})  a unit is {h/2/np.tan((62 if kind=='tall' else 42)*D/2)/p[2]:.2f} pt")
        c=AT['M87']
        for n in [k for k in AT if P[k][3]=='virgo' and k!='M87']:
            p=spot(n,kind,None,c,LARGER); m=spot('M87',kind); print(f"  {n:6s} ({p[0]*w:.0f},{p[1]*h:.0f})  from M87 {(p[0]-m[0])*w:.0f},{(p[1]-m[1])*h:.0f}")
        c=AT['Fornax']
        for n,(ra,dec) in FOR.items():
            q=t5(eq(ra,dec))*sky2.rad(19.5); p=spot(n,kind,q,c,LARGER); m=spot('Fornax',kind); print(f"  {n:20s} ({p[0]*w:.0f},{p[1]*h:.0f})  {(p[0]-m[0])*w:.0f},{(p[1]-m[1])*h:.0f}")
        E,F,fov,a=places_final()[kind]; f,r,u=F
        print('  jet toward us on screen: right %.2f up %.2f away %.2f'%(J@r,J@u,J@f), ' angle of the other one to the eye',np.degrees(np.arccos(-J@unit(E-AT['M87']))).round())
        print('  us from Virgo on screen', (spot('us',kind)-spot('M87',kind))[:2]*np.array([w,h]))
