# junta os dados do mundo principal (vale + cidades do leste) num arquivo compacto para o modo zumbi
import json,base64,math
import numpy as np
from scipy.ndimage import distance_transform_edt as edt
D='/home/claude/'
v=json.load(open(D+'vale.json'));l=json.load(open(D+'leste.json'));H4=np.array(json.load(open(D+'leste40.json'))['H']).reshape(291,271)
H=np.clip(np.array(l['H'],float),-22,620)
# distancia ate a agua no leste: grade de 40, x 4300..15500, z -1500..12900
nx=281;nz=361;W=np.ones((nz,nx),bool)
for j in range(nz):
    z=-1500+j*40
    for i in range(nx):
        x=4300+i*40
        if x<=4380: W[j,i]=False
        elif 4500<=x<=15300 and -1300<=z<=10300:
            W[j,i]=H4[int(round((z+1300)/40)),min(270,int(round((x-4500)/40)))]<-1.05
a=edt(~W)*40; b=edt(W)*40; S=np.where(W,-(b-20),a-20); S=np.clip(np.round(S/2),-127,127).astype(np.int8)
R=[]; r1=lambda p:[round(p[0]),round(p[1])]
def road(P,w,s,**o): R.append({'w':w,'s':s,**o,'P':P})
# vale
seen=[]
NW={40:26,32:22,28:18,22:14,14:9,16:9}
for i,r in enumerate(v['ribs']):
    if i in (80,81,96,97,104,105,106,109,110,58,60,62,64,66,59,61,63,65) and i not in (58,60,62,64,66,59,61,63,65): continue
    p=r['pts']
    if i in (11,12,13,14,15,16,17,18,19,20,21,22,23,24): road([r1(q) for q in p],9,'terra',k='f'); continue
    if len(p)==2 and (p[0][0]==p[1][0] or p[0][1]==p[1][1]):
        V=p[0][0]==p[1][0]; c=p[0][0] if V else p[0][1]; q=sorted([p[0][1],p[1][1]] if V else [p[0][0],p[1][0]])
        for s in seen:
            if s[0]==V and abs(s[1]-c)<2 and q[0]<=s[3]+4 and q[1]>=s[2]-4: s[2]=min(s[2],q[0]); s[3]=max(s[3],q[1]); break
        else: seen.append([V,c,q[0],q[1],NW.get(r['w'],20),i])
        continue
    P=[r1(q) for q in p]
    if i==25: road(P[::3]+[P[-1]],26,'asfalto',k='rod',n='Rodovia do Vale')
    elif i==26: road(P[::2]+[P[-1]],22,'asfalto',k='rod',n='Estrada da Reserva')
    elif i==10: road(P[::3]+[P[-1],[-3000,290],[-3420,318]],22,'asfalto',k='rod',n='Estrada das Fazendas')
    else: road(P[::4]+[P[-1]],18,'terra',k='e')
for V,c,q0,q1,w,i in seen:
    trans=i in(100,101,102,103); terra=trans
    rua = not trans and i not in (47,51,55,68,71,74,49_000)
    # as ligacoes longas para as vilas sao estrada; o resto e rua de cidade
    P=[[round(c),round(q0)],[round(c),round(q1)]] if V else [[round(q0),round(c)],[round(q1),round(c)]]
    road(P,w,'terra' if terra else 'asfalto',k='rua' if rua else 'e',v=int(V))
# leste
for e in l['est']:
    P=[[round(p[0]),round(p[1]),round(p[2]+3,1)] for p in e['P']]
    # tira pontos demais
    Q=P[::4]+([P[-1]] if (len(P)-1)%4 else [])
    if e['n'] in('Freeway','Estrada do Sul') and Q[0][0]<4300:
        for q in Q:
            if q[0]<4380: q[2]=None
    w=34 if e['n']=='Freeway' else 24 if e['w']>=30 else 20
    road(Q,w,'asfalto',k='rod',n=e['n'])
cy={c['n']:c for c in l['CID']}
for r in v['roadsAx']:
    V,c,a,b=r['v'],r['c'],r['a'],r['b']
    x,z=(c,(a+b)/2) if V else ((a+b)/2,c)
    if x<5500: continue
    C=min(l['CID'],key=lambda q:math.hypot(q['x']-x,q['z']-z))
    P=[[c,a,C['y']+3],[c,b,C['y']+3]] if V else [[a,c,C['y']+3],[b,c,C['y']+3]]
    road([[round(p[0]),round(p[1]),round(p[2],1)] for p in P],16,'asfalto',k='rua',v=int(V))
for A in l['AER']:
    c,s=math.cos(A['a']),math.sin(A['a']); h=A['L']/2; x,z=A['x'],A['z']
    if A['id']=='nau': x=640
    y=A['y']+3
    road([[round(x-c*h),round(z-s*h),y],[round(x+c*h),round(z+s*h),y]],44,'asfalto',k='pista')
road([[13048,2900,8],[13500,2890],[14100,2700],[14900,2300],[15800,1700],[16800,1000],[17800,420],[18800,90],[19500,0],[20010,0,3]],30,'asfalto',k='mar',n='Ponte do Fim')
rx=[]; rp=v['riverPts']
for p in rp[::2]: rx.append([round(p[0]),round(p[1])])
cid=[{'n':c['n'],'k':c['k'],'x':c['x'],'z':c['z'],'y':c['y']+3,'W':c['W'],'D':c['D']} for c in l['CID']]
out={'H':base64.b64encode(np.round(H*10).astype('<i2').tobytes()).decode(),'S':base64.b64encode(S.tobytes()).decode(),'R':R,'rio':rx,'C':cid,'A':[{k:A[k] for k in('id','n','x','z','y','a','L')} for A in l['AER']]}
s='// dados do vale e das cidades do leste, tirados do mundo principal (gerado por vale/gera.py)\nexport default '+json.dumps(out,ensure_ascii=False,separators=(',',':')).replace('NaN','null')+';\n'
open(D+'zumbi_src/vale.js','w').write(s);print(len(s),len(R),H.shape,S.shape,(S<0).mean())
from collections import Counter;print(Counter(r['k'] for r in R))
for r in R:
    if r['k'] in('e','rod','pista','mar'): print(r['k'],r.get('n'),r['w'],r['P'][0],r['P'][-1],len(r['P']))
