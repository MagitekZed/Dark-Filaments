import math
N=8419302776042
left=lambda a:(.976/(math.exp(.05737*a)-.024))**3
num=lambda a:N*left(a)/left(.7)
age=lambda h:3-2.3/(1+h/4)
def year(a): return (num(a)-num(a+1e-3))/1e6
print('hours  age  number  a second  a year')
for h in (0,1,6,8,11,24,48,72,120,168,240,720):
    a=age(h); print(h,round(a,2),'%.3e'%num(a),'%.3g'%(num(a)-num(age(h+1/3600))),round(year(a)))
print('at 3: %.3e'%num(3),round(year(3)))
# one step or many
x=2.3
for i in range(36000): x=x/(1+x/(2.3*4*3600))
print('many steps 10 h',3-x,'one',age(10))
