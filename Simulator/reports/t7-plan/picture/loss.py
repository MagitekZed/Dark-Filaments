import numpy as np, draw7
from draw7 import picture,png
draw7.S=2
lv=dict(sheet=8,fornax=8,virgo=10,m87=1)
i,at=picture('tall',lv,bow=1); png('loss-blue.png',i); print({k:tuple(np.round(v).astype(int).tolist()) for k,v in at.items()})
draw7.BC=[np.array([.95,.30,.14]),np.array([.8,.2,.1])]
i,_=picture('tall',lv,bow=1); png('loss-red.png',i)
i,_=picture('tall',lv,bow=0); png('loss-dark.png',i)
