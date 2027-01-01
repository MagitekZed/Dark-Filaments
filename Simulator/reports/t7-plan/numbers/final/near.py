import sys; sys.path.insert(0,'../picture')
import os; os.chdir('../picture')
import spots
import numpy as np
from joint import *
import sky2
new={'M82':(148.970,69.680,3.53),'M64':(194.182,21.683,4.36)}
for kind,(w,h) in (('tall',(412,915)),('wide',(1600,900))):
    b=spots.spot('bow',kind); print(kind,'bow',round(b[0]*w),round(b[1]*h))
    L=[(n,spots.spot(n,kind)) for n in ['IC 342','M81','NGC 253','M94','Maffei 1','M106','Fornax','us','Andromeda','NGC 4945','Cen A','Circinus','M83','M87']]
    L+=[(n,spots.spot(n,kind,t5(eq(r,d))*sky2.rad(m))) for n,(r,d,m) in new.items()]
    for n,p in sorted(L,key=lambda x:np.hypot((x[1][0]-b[0])*w,(x[1][1]-b[1])*h)): print('  %-10s at %4d,%4d  from the bow %4d'%(n,p[0]*w,p[1]*h,np.hypot((p[0]-b[0])*w,(p[1]-b[1])*h)))
