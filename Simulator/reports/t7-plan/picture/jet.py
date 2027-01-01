from eye import *
ra,dec=187.7059,12.3911
away=t5(eq(ra,dec)); north=unit(t5(eq(ra,dec+.01))-t5(eq(ra,dec-.01))); east=unit(t5(eq(ra+.01,dec))-t5(eq(ra-.01,dec)))
def jet(pa=288,inc=17): 
    s=np.cos(pa*D)*north+np.sin(pa*D)*east; return unit(-np.cos(inc*D)*away+np.sin(inc*D)*s)
J=jet()
if __name__=='__main__':
    for E in ([175,-593,-122],[95,-683,-245],[-120,-601,-167],[150,-706,-193]):
        E=np.array(E,float); toeye=unit(E-AT['M87']); print(E,'angle jet to eye',np.degrees(np.arccos(J@toeye)).round(1),'counterjet',np.degrees(np.arccos(-J@toeye)).round(1))
    # local sheet: how it lies to the eye
    SG=unit(t5(gal(47.37,6.32)))
    for E in ([175,-593,-122],[95,-683,-245]): print('sheet tipped',np.degrees(np.arccos(abs(SG@unit(np.array(E,float))))).round(1))
