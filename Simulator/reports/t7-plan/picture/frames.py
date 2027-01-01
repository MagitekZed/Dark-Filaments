import sys, numpy as np, draw7
from draw7 import picture,png,measure
# the order of whoever always buys the cheapest card
pr=[(0.82*1.11**k,'sheet') for k in range(8)]+[(2.0*1.40**k,'fornax') for k in range(8)]+[(3.6*1.32**k,'virgo') for k in range(15)]+[(3.0,'m87')]
pr.sort(); order=[c for _,c in pr]
if __name__=='__main__':
    kind=sys.argv[1]; draw7.S=int(sys.argv[2]); which=[int(x) for x in sys.argv[3].split(',')]
    for n in which:
        lv=dict(sheet=0,fornax=0,virgo=0,m87=0)
        for c in order[:n]: lv[c]+=1
        img,at=picture(kind,lv,bow=1 if n<27 else 0); png(f'{kind}-{n:02d}.png',img); print(kind,n,lv,measure(img),flush=True)
        if n==which[0]: print({k:tuple(np.round(v).astype(int).tolist()) for k,v in at.items()})
    print(order)
