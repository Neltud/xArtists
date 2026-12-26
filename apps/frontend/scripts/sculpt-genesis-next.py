"""Generate XA-0011, 0013 and 0014 from the artist-authorized reviewed portraits.
Uses the existing audited expansion pack encoder and CC0 skinned body geometry;
all three heads, ornament volumes and tailored garment silhouettes are authored
individually. Source PNGs remain in the authorized collection, not in this repo.
Unseen rear/costume anatomy is artistic interpretation, not NFT/RWA evidence.
"""
from pathlib import Path
import importlib.util
spec=importlib.util.spec_from_file_location('genesis_expansion',Path(__file__).with_name('sculpt-genesis-expansion.py'))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
from math import pi,tau,sin,cos,sqrt
import numpy as np
Mesh,DT,G,rgb=base.Mesh,base.DT,base.G,base.rgb
INK,IVORY,CYAN,ICE,BLUE,PINK=base.INK,base.IVORY,base.CYAN,base.ICE,base.BLUE,base.PINK
JADE=(30,89,75); EMERALD=(48,145,116); NAVY=(30,48,67); STEEL=(106,157,175)
SOURCE={
 11:('1b4faf33ae063351bb44afd6bf5a97cb63a1d508a1ce3b6cb275c45fc6562a29',4,'c6d24c006fd0fac8faeed86d2de939b9c9326b7e4ce75bef88ed11aa43c27eb5'),
 13:('46a293ffc2dd2a2afe24c3d5dde988eb5af7013b542e08244ff0756dcad6a631',9,'5ac907423f57a6218a34ff0b0cba30e0d3d7f7fab8daf5ee77cac370129316ea'),
 14:('7587fee41f54c52954efa89681045972f84cd7dbb30ce8913ba6d461f53d4126',6,'856c5b40f1176b2fe6fd903e11fe063b128dae7b10565b05644b2cb9ef2aa7ba')
}
# Reuse skeleton anatomy and clips but compact every old head/portrait vertex.
def base_body(id,body,ind):
 used=ind.reshape(-1,3);head=(body['weights'][:,0]>=128)&(body['joints'][:,0]==5)
 keep=~(head[used].any(axis=1)|(body['color'][used,3]>0).any(axis=1))
 idx=np.unique(used[keep]);remap=np.full(len(body),-1,dtype='int64');remap[idx]=np.arange(len(idx))
 v=body[idx].copy();ind=remap[used[keep]].reshape(-1).astype('<u2');p=v['pos'].astype(float)/8192;x,y,z=p.T;old=v['color'][:,:3].copy()
 skinrgb={11:[219,196,186],13:[221,203,192],14:[216,205,194]}[id];skin=np.all(old==skinrgb,axis=1)
 mask=(np.abs(x)<.245)&(y>.52)&(y<1.53)&~skin;s=np.exp(-((y-1.42)/.10)**2);w=np.exp(-((y-1.10)/.18)**2);h=np.exp(-((y-.62)/.20)**2)
 if id==11:sx=1-.04*s-.08*w-.13*h;sz=1+.025*s-.04*w
 elif id==13:sx=1+.10*s-.07*w;sz=1+.04*s+.06*w
 else:sx=1+.16*s+.06*w;sz=1+.09*s+.07*w
 p[mask,0]*=sx[mask];p[mask,2]*=sz[mask]
 norm=v['norm'].astype(float)/127;norm[mask,0]/=sx[mask];norm[mask,2]/=sz[mask];norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-8)
 v['pos']=np.round(p*8192).astype('int16');v['norm']=np.round(norm*127).astype('int8')
 palette={
 11:{(226,177,89):ICE,(173,77,44):EMERALD,(90,66,60):JADE,(218,197,173):IVORY,(44,46,56):NAVY,(40,35,43):INK,(158,166,175):STEEL},
 13:{(29,175,203):BLUE,(221,149,80):CYAN,(31,38,43):NAVY,(41,64,72):IVORY,(39,54,60):INK,(202,76,38):ICE,(29,95,116):STEEL,(234,235,226):IVORY,(158,166,175):STEEL},
 14:{(241,239,232):IVORY,(168,173,181):STEEL,(53,59,64):NAVY,(211,142,79):CYAN,(229,91,35):BLUE,(39,42,44):INK,(158,166,175):STEEL,(53,56,58):NAVY,(31,30,29):INK,(164,76,39):ICE}
 }[id]
 for a,b in palette.items():v['color'][np.all(old==a,axis=1),:3]=b
 v['color'][skin,:3]=(231,224,211);v['color'][:,3]=0
 return v,ind,p,mask
def sculpt(id,body,ind,detail):
 v,ind,p,mask=base_body(id,body,ind);mesh=Mesh()
 def trim(path,r,c):
  surface=[]
  for px,py,pz in path:
   sign=1 if pz>0 else -1;score=(p[:,0]-px)**2+(p[:,1]-py)**2+np.maximum(0,-sign*p[:,2])**2*8;score[~mask]=100;near=np.argsort(score)[:6];q=near[np.argmax(sign*p[near,2])]
   surface.append([px,py,p[q,2]+sign*(r*.75+.003)])
  q=np.argmin(np.sum((p-np.mean(surface,axis=0))**2,axis=1));mesh.tube(surface,r,c,detail,tuple(v[q]['joints']),tuple(v[q]['weights']),metal=30)
 if id==11:
  # Narrow green formal jacket: lapels, contrasting cuffs and rear collar seam.
  for s in [-1,1]:
   trim([[s*.16,1.40,.1],[s*.105,1.31,.1],[s*.035,1.22,.1]],.010,ICE)
   trim([[s*.15,1.36,-.1],[s*.105,1.27,-.1],[s*.05,1.20,-.1]],.009,EMERALD)
 elif id==13:
  # Asymmetric tabard geometry, white panel crossed by blue woven piping.
  trim([[-.17,1.40,.1],[-.10,1.31,.1],[-.015,1.23,.1],[.09,1.13,.1]],.012,CYAN)
  trim([[.17,1.39,-.1],[.11,1.31,-.1],[.04,1.23,-.1],[-.06,1.14,-.1]],.010,BLUE)
 else:
  # Broad, layered cobalt jacket; paired chevrons and a rear yoke.
  for s in [-1,1]:
   trim([[s*.17,1.36,.1],[s*.11,1.29,.1],[s*.045,1.24,.1]],.009,ICE)
   trim([[s*.17,1.39,-.1],[s*.11,1.32,-.1],[s*.04,1.26,-.1]],.012,CYAN)
 # Full, independently shaped head shells (not projected portraits).
 yc,ry,rx={11:(1.653,.126,.095),13:(1.664,.137,.103),14:(1.653,.126,.111)}[id]
 def center(y):return -.007+.006*G(y,1.58,.04) if id==11 else (.005+.004*G(y,1.72,.05) if id==13 else -.003)
 def width(y):
  t=max(-1,min(1,(y-yc)/ry));cheek={11:.03,13:.09,14:.17}[id];jaw={11:.26,13:.17,14:.035}[id]
  return rx*sqrt(max(0,1-t*t))*(1+cheek*G(t,-.28,.4)-jaw*G(t,-.75,.25))
 def front(x,y):
  t=max(-1,min(1,(y-yc)/ry));u=x-center(y);s=sqrt(max(0,1-max(-1,min(1,u/max(.0005,width(y))))**2))
  bridge={11:.024,13:.013,14:.018}[id];cheek={11:.009,13:.017,14:.019}[id]
  return .032+s*(.135*sqrt(max(0,1-t*t))+bridge*G(u,.002,.018)*G(y,1.649,.035)+.021*G(u,0,.026)*G(y,1.625,.017)+cheek*G(abs(u),.051,.032)*G(y,1.636,.042)-.011*G(abs(u),.044,.022)*G(y,1.674,.017)+.039*G(u,0,.036)*G(y,1.558,.024)+.020*G(u,0,.034)*G(y,1.598,.010)+.024*G(u,0,.031)*G(y,1.582,.009))
 def face(t,u):
  a=-pi/2+.003+t*(pi-.006);b=u*tau;y=yc+ry*sin(a);x=center(y)+width(y)*sin(b);z=front(x,y) if cos(b)>=0 else .032+.114*cos(a)*cos(b)
  c=rgb(IVORY,PINK,{11:.42,13:.56,14:.65}[id]*G(x,.039,.037)*G(y,1.59,.05))
  if id==14:c=rgb(c,PINK,.48*G(x,.003,.022)*G(y,1.64,.045))
  c=rgb(c,INK,max(0,(abs(sin(b))-.87)*5) if cos(b)>0 else .18)
  return [x,y,z],c
 mesh.sample(face,28 if detail else 14,36 if detail else 18)
 def paint(path,r,c):mesh.tube([[x,y,front(x,y)+.003] for x,y in path],r,c,detail)
 def oval(x,y,w,h,c,depth=.009,off=.001):mesh.ellipse((x,y,front(x,y)+off),(w,h,depth),c,detail,rough=108)
 if id==11:
  # Compact white cap with asymmetric turquoise top, narrow angular chin.
  mesh.ellipse((0,1.737,-.013),(.112,.074,.112),IVORY,detail)
  for k in range(5):
   a=-.8+k*.31;path=[]
   for t in np.linspace(0,1,13 if detail else 7):
    th=pi*.17+t*pi*.68;path.append([.105*sin(a)*sin(th)+.025,1.737+.074*cos(th),-.013+.111*cos(a)*sin(th)])
   mesh.tube(path,.008,ICE if k%2 else CYAN,detail)
  # Black band wraps 360 degrees beneath cap rather than a flat forehead line.
  mesh.tube([[.113*sin(a),1.724,-.012+.113*cos(a)] for a in np.linspace(0,tau,28 if detail else 14)],.010,INK,detail)
  # True asymmetric rear and side hair, very compact compared to other lot.
  mesh.ellipse((0,1.645,-.059),(.108,.105,.069),INK,detail)
  oval(-.043,1.668,.026,.016,INK);oval(.042,1.670,.029,.015,INK)
  oval(-.046,1.672,.006,.003,IVORY,.003,.012);oval(.047,1.672,.005,.003,IVORY,.003,.012)
  paint([[-.071,1.683],[-.047,1.698],[-.024,1.690],[-.012,1.666],[-.012,1.632],[-.001,1.622]],.008,INK)
  paint([[.018,1.692],[.039,1.705],[.063,1.701]],.008,INK)
  paint([[-.030,1.591],[-.014,1.599],[.010,1.593],[.031,1.595]],.008,INK);oval(-.008,1.579,.015,.007,INK)
  oval(.037,1.612,.007,.006,PINK,.003)
 elif id==13:
  # High side-swept black hair frame with long left/right lengths, blue
  # cluster on the right, and the original distinctive double forehead mark.
  mesh.ellipse((0,1.693,-.036),(.127,.143,.095),INK,detail)
  for s in [-1,1]:
   for k in range(3):
    a=s*(.10+k*.014);path=[[a*.42,1.79,-.014],[a*.82,1.75,.015],[a,1.68,.012],[a*1.04,1.59,-.009],[a*.95,1.49,-.034],[a*.83,1.44,-.049]]
    mesh.tube(path,.019 if k==0 else .016,INK if k<2 else NAVY,detail)
   mesh.tube([[s*.081,1.779,-.066],[s*.103,1.70,-.10],[s*.114,1.59,-.084],[s*.106,1.49,-.070]],.011,BLUE if s>0 else INK,detail)
  for i in range(3):
   a=-.65+i*.65;mesh.tube([[.113*sin(a),1.79,-.08],[.119*sin(a),1.70,-.119],[.112*sin(a),1.59,-.106],[.092*sin(a),1.49,-.072]],.009,INK if i!=1 else NAVY,detail)
  # Sculpted cyan gemstone/flower cluster on right temple.
  for k in range(5):
   a=tau*k/5;mesh.ellipse((.105+.022*cos(a),1.765+.025*sin(a),.045),(.021,.017,.016),CYAN if k%2 else ICE,detail,metal=32)
  mesh.ellipse((.105,1.765,.057),(.015,.017,.013),BLUE,detail,metal=80)
  for sx,sy,ex,ey in [(-.060,1.747,.055,1.744),(-.052,1.734,.055,1.732)]:
   paint([[sx,sy],[-.013,sy+.004],[.021,ey-.003],[ex,ey]],.005,INK)
  oval(-.045,1.678,.026,.014,INK);oval(.046,1.679,.025,.014,INK)
  oval(-.047,1.682,.011,.005,IVORY,.004,.010);oval(.043,1.682,.010,.005,IVORY,.004,.010)
  oval(-.043,1.677,.008,.009,INK,.005,.013);oval(.047,1.679,.008,.009,INK,.005,.013)
  paint([[-.070,1.694],[-.043,1.705],[-.017,1.699]],.0057,INK)
  paint([[.018,1.698],[.046,1.709],[.069,1.701]],.0062,INK)
  paint([[-.022,1.625],[0,1.617],[.022,1.625]],.007,INK)
  paint([[-.033,1.590],[-.016,1.598],[.017,1.596],[.033,1.591]],.008,INK)
  paint([[-.026,1.582],[0,1.573],[.026,1.584]],.007,INK)
  paint([[-.013,1.588],[.013,1.589]],.0033,IVORY)
 else:
  # Wide masculine lower face, black sculpted beard and swept white bands
  # around a dark cropped hair mass; the solid charcoal visor is distinct.
  mesh.ellipse((0,1.724,-.007),(.124,.108,.115),INK,detail)
  # White/cyan bands follow the actual upper ellipsoidal cap, including
  # both temples; no disconnected arch floating above the head.
  for k in range(3):
   a=.55+k*.24;path=[]
   for t in np.linspace(0,1,17 if detail else 9):
    b=-1.24+2.48*t;x=.124*sin(b);y=1.724+.108*cos(b)*cos(a);z=-.007+.115*cos(b)*sin(a)+.008
    path.append([x,y,z])
   mesh.tube(path,.0115 if k<2 else .008,IVORY if k<2 else CYAN,detail)
  for k in range(3):
   a=-.56+k*.56;mesh.tube([[.113*sin(a),1.79,-.067],[.119*sin(a),1.73,-.113],[.104*sin(a),1.66,-.111]],.010,STEEL if k==1 else INK,detail)
  for s in [-1,1]:
   oval(s*.050,1.667,.047,.025,INK,.012,.007)
   paint([[s*.097,1.674],[s*.112,1.675]],.0058,NAVY)
   mesh.tube([[s*.100,1.673,.034],[s*.107,1.674,-.021]],.005,NAVY,detail)
   # Sculpted beard strands hug jaw in front and under the rear jaw.
   for k in range(3):
    x=s*(.081-.014*k);mesh.tube([[x,1.608-.014*k,.086],[s*(.071-.008*k),1.571,.105],[s*(.027-.006*k),1.540,.084]],.014,INK,detail)
  paint([[-.025,1.667],[0,1.671],[.025,1.667]],.007,INK)
  paint([[-.028,1.625],[.001,1.619],[.027,1.625]],.007,INK)
  paint([[-.029,1.593],[-.013,1.599],[.013,1.599],[.030,1.592]],.008,INK);oval(0,1.580,.022,.006,INK)
  # Dense beard contour adheres to real lower face from cheek to cheek.
  # Additional tapered strands continue under the jaw and into the sideburn.
  for sign in [-1,1]:
   paint([[sign*.083,1.611],[sign*.078,1.591],[sign*.061,1.570],[sign*.040,1.553],[sign*.014,1.542]],.013,INK)
   for k in range(3):
    x=sign*(.060-.014*k);paint([[x,1.573],[x*.9,1.558],[x*.68,1.545]],.009,INK if k%2 else NAVY)
  paint([[-.035,1.553],[-.016,1.540],[.007,1.540],[.033,1.553]],.012,INK)
  mesh.ellipse((0,1.539,.074),(.060,.028,.045),INK,detail)
  for x in [-.034,-.012,.013,.035]:mesh.tube([[x,1.56,.092],[x*.86,1.536,.094]],.006,NAVY,detail)
  paint([[-.035,1.707],[-.010,1.704],[.028,1.709]],.003,PINK)
  paint([[-.032,1.720],[.002,1.717],[.037,1.720]],.003,PINK)
 addv,addi=mesh.arrays();assert len(v)+len(addv)<65536
 return np.concatenate([v,addv]),np.concatenate([ind,addi+len(v)]).astype('<u2')
if __name__=='__main__':
 # Existing audited pack encoder, isolated to these three source entries.
 # Prior 16 packs are never regenerated.
 base.SOURCE=SOURCE;base.sculpt=sculpt
 for id in SOURCE:base.make(id)
