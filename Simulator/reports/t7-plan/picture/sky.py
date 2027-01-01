# Real directions in T5's own frame (as game/src/scene/components/localGroup/places.ts), and how near they are drawn in T7.
import numpy as np
D=np.pi/180
EQ=np.array([[-0.0548755604,-0.8734370902,-0.4838350155],[0.4941094279,-0.4448296300,0.7469822445],[-0.8676661490,-0.1980763734,0.4559837762]])
T5=np.array([[-0.46262,0.86882,0.17644],[-0.45809,-0.06386,-0.88661],[-0.75904,-0.49099,0.42754]])
def eq(ra,dec):
    v=np.array([np.cos(dec*D)*np.cos(ra*D),np.cos(dec*D)*np.sin(ra*D),np.sin(dec*D)])
    return EQ@v
def gal(l,b): return np.array([np.cos(b*D)*np.cos(l*D),np.cos(b*D)*np.sin(l*D),np.sin(b*D)])
def t5(g): return T5@g
def lb(g): return (np.degrees(np.arctan2(g[1],g[0]))%360, np.degrees(np.arcsin(g[2])))
# name: ra, dec, Mpc, what
P={
 'Andromeda':(10.685,41.269,0.776,'group'),'Triangulum':(23.462,30.660,0.859,'group'),
 'IC 342':(56.702,68.096,3.3,'sheet'),'M81':(148.888,69.065,3.6,'sheet'),'NGC 253':(11.888,-25.288,3.6,'sheet'),'M94':(192.721,41.120,4.5,'sheet'),
 'Maffei 1':(39.148,59.655,5.7,'sheet'),'NGC 6946':(308.718,60.154,7.3,'sheet'),'M101':(210.802,54.349,6.9,'sheet'),'M106':(184.740,47.304,7.6,'sheet'),
 'NGC 4945':(196.364,-49.468,3.5,'giant'),'Cen A':(201.365,-43.019,3.8,'giant'),'Circinus':(213.292,-65.339,4.2,'giant'),'M83':(204.254,-29.866,4.6,'giant'),
 'M87':(187.706,12.391,16.5,'virgo'),
 'M49':(187.444,8.000,16.5,'virgo'),'M58':(189.431,11.818,16.5,'virgo'),'M59':(190.510,11.647,16.5,'virgo'),'M60':(190.917,11.553,16.5,'virgo'),
 'M61':(185.479,4.474,16.5,'virgo'),'M84':(186.266,12.887,16.5,'virgo'),'M85':(186.350,18.191,16.5,'virgo'),'M86':(186.549,12.946,16.5,'virgo'),
 'M88':(187.997,14.420,16.5,'virgo'),'M89':(188.916,12.556,16.5,'virgo'),'M90':(189.209,13.163,16.5,'virgo'),'M91':(188.860,14.496,16.5,'virgo'),
 'M98':(183.451,14.900,16.5,'virgo'),'M99':(184.707,14.416,16.5,'virgo'),'M100':(185.729,15.822,16.5,'virgo'),
 'Fornax':(54.621,-35.450,19.5,'fornax'),'Fornax A':(50.674,-37.208,19.5,'fornax'),'NGC 1365':(53.402,-36.140,19.5,'fornax'),
 'Eridanus Group':(55.05,-18.58,23,'erid'),'Leo I group':(161.956,12.582,10.5,'leo'),'Sombrero':(189.998,-11.623,9.5,'leo'),
 'Centaurus Cl':(192.205,-41.311,46,'t8'),'Hydra Cl':(159.18,-27.53,54,'t8'),'Perseus Cl':(49.951,41.512,73,'t8'),'Coma Cl':(194.95,27.98,100,'t8'),'Norma Cl':(243.9,-60.9,68,'t8'),'Shapley':(201.98,-31.49,200,'t8'),
 'Horologium':(50.0,-52.0,280,'t8'),
 'bow':(51.863,-13.436,1e5,'bow'),
}
POW=0.55
R31=776/13.0
def drawn(ra,dec,d,pow=None):
    p=POW if pow is None else pow
    return t5(eq(ra,dec))*R31*(d/0.776)**p if d>0.9 else t5(eq(ra,dec))*d*1000/13.0
AT={n:drawn(*v[:3]) for n,v in P.items() if n!='bow'}
BOW=t5(eq(*P['bow'][:2]))
US=np.zeros(3)
if __name__=='__main__':
    for n,(ra,dec,d,k) in P.items():
        g=eq(ra,dec); l,b=lb(g); print(f"{n:15s} l {l:6.1f} b {b:6.1f} d {d:7.2f} drawn {np.linalg.norm(AT[n]) if n in AT else 9e9:8.0f}")
    def ang(a,b): return np.degrees(np.arccos(np.clip(a@b/np.linalg.norm(a)/np.linalg.norm(b),-1,1)))
    print('bow-Virgo',ang(BOW,AT['M87']),'bow-Fornax',ang(BOW,AT['Fornax']),'Virgo-Fornax',ang(AT['M87'],AT['Fornax']),'bow-Andromeda',ang(BOW,AT['Andromeda']),'bow - Erid',ang(BOW,AT['Eridanus Group']))
    SG=t5(gal(47.37,6.32)); print('SGB bow',90-ang(SG,BOW),'virgo',90-ang(SG,AT['M87']),'fornax',90-ang(SG,AT['Fornax']))
    P2=np.array([65.6,50.8,-7.75]); look=np.array([32.2,28.8,-7.2])-P2
    for n in ['M87','Fornax','Centaurus Cl','Perseus Cl','Coma Cl','Shapley']: print('from T6 last view direction to',n,round(ang(look,AT[n]-P2),1))
    print('to bow',ang(look,BOW))
AT['us']=np.zeros(3); P['us']=(0,0,0,'group')
