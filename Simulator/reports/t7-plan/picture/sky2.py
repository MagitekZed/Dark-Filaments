# The drawn distances: one rising law, so the order holds. 776 kpc -> 60 units, the near giants 113 to 168, Virgo 321.
import numpy as np, sky
from sky import *
K=np.log(np.array([0.776,3.3,7.7,16.5,23,50,100,200,300])); V=np.log(np.array([59.7,114,168,321,370,520,760,1150,1450.]))
def rad(d): return float(np.exp(np.interp(np.log(d),K,V)))
for n,(ra,dec,d,k) in P.items():
    if n in('bow','us'): continue
    AT[n]=t5(eq(ra,dec))*(rad(d) if d>.9 else d*1000/13)
