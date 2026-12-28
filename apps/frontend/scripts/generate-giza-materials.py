#!/usr/bin/env python3
"""Original periodic, metric-inspired PBR maps for the independent Giza model.
No external source images, AI reconstruction, site measurement or baked lighting.
Rebuild offline with Python 3, numpy, scipy, Pillow. Runtime uses static maps only.
"""
from pathlib import Path
import hashlib,json
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]/'public/game/heritage/giza/materials/original'
N=1024; yy,xx=np.mgrid[0:N,0:N].astype(np.float32)/N
PROFILES={'limestone':{'seed':4317,'metres':3.0,'base':[193,181,159]},'casing':{'seed':4319,'metres':2.4,'base':[218,208,187]},'granite':{'seed':4321,'metres':1.8,'base':[168,145,137]},'desert':{'seed':4323,'metres':5.0,'base':[193,171,135]}}

def field(rng,sigma):
 a=gaussian_filter(rng.standard_normal((N,N)).astype(np.float32),sigma,mode='wrap');s=max(float(a.std()),1e-8);return np.clip(a/s,-3,3)/3

def normal(height,metres):
 # Central finite differences on an explicitly periodic height field in metres.
 dx=(np.roll(height,-1,axis=1)-np.roll(height,1,axis=1))/(2*metres/N)
 dy=(np.roll(height,-1,axis=0)-np.roll(height,1,axis=0))/(2*metres/N)
 v=np.stack([-dx,dy,np.ones_like(height)],axis=-1);v/=np.linalg.norm(v,axis=-1,keepdims=True)
 return np.uint8(np.clip((v*.5+.5)*255+.5,0,255))

def make(name,p):
 rng=np.random.default_rng(p['seed']);broad=field(rng,45);medium=field(rng,13);fine=field(rng,3);micro=field(rng,.65)
 if name in ('limestone','casing'):
  smooth=name=='casing';strata=np.sin(2*np.pi*(yy*(7 if not smooth else 4)+.24*broad+.09*medium))
  # Pore clusters and fine irregular weathering, not rows of claimed ashlar blocks.
  pits=np.clip((fine-.18)*2.5,0,1)*np.clip((medium+.5)*1.5,0,1)
  # Interrupted mineral bedding/fissures, warped in both axes; restrained and
  # not a map of exact stone joints or historical erosion.
  bedding=np.exp(-18*np.abs(np.sin(2*np.pi*(yy*5+.42*medium+.19*broad))))*np.clip((broad+.22)*2,0,1)
  fissure=np.exp(-24*np.abs(np.sin(2*np.pi*(xx*4+yy*3+.32*medium+.14*broad))))*np.clip((medium+.03)*1.4,0,1)
  wear=(bedding*.68+fissure*.32)*(0.35 if smooth else 1)
  mottling=12*broad+8*medium+6*fine+2.2*micro+strata*(3.4 if not smooth else 1.8)-pits*(11 if not smooth else 4)-wear*19
  height=(.005*broad+.0028*medium+.0016*fine+.0007*micro+.0016*strata-.004*pits-.003*wear)*(0.48 if smooth else 1)
  rough=np.clip((.78 if smooth else .88)+.055*medium+.036*fine+.025*pits,.68,.97)
  rgb=np.asarray(p['base'],np.float32)+mottling[...,None]*np.array([1.0,.91,.75])
 elif name=='granite':
  # Mineral speckles and non-uniform grain; no geological specimen is claimed.
  grains=field(rng,1.35);quartz=np.clip((grains-.32)*2.0,0,1);mica=np.clip((-grains-.33)*2.2,0,1)
  mottling=8*broad+9*medium+10*fine+5*micro
  rgb=np.asarray(p['base'],np.float32)+mottling[...,None]*np.array([1,.9,.85])+quartz[...,None]*np.array([30,34,37])-mica[...,None]*np.array([38,33,30])
  height=.002*medium+.0013*fine+.00055*micro+.0012*quartz-.0008*mica
  rough=np.clip(.81+.06*medium+.045*fine-.045*quartz+.04*mica,.67,.95)
 else:
  ripple=np.sin(2*np.pi*(xx*17+yy*8+.31*broad+.13*medium));stone=field(rng,1.6);gravel=np.clip((stone-.38)*2.3,0,1)*np.clip((medium+.6)*1.4,0,1)
  mottling=10*broad+7*medium+4*fine+3*micro+ripple*2.7
  rgb=np.asarray(p['base'],np.float32)+mottling[...,None]*np.array([1,.92,.78])-gravel[...,None]*np.array([23,20,16])
  height=.006*broad+.003*medium+.0012*fine+.00045*micro+.0019*ripple+.0027*gravel
  rough=np.clip(.94+.035*medium+.025*fine-.055*gravel,.83,.99)
 return np.uint8(np.clip(rgb+.5,0,255)),normal(height,p['metres']),np.uint8(np.clip(rough*255+.5,0,255))

def save(name,arr,kind,size):
 im=Image.fromarray(arr)
 if size!=N:
  im=im.resize((size,size),Image.Resampling.LANCZOS)
  if kind=='normal':
   v=np.asarray(im).astype(np.float32)/127.5-1;v/=np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-7);im=Image.fromarray(np.uint8(np.clip((v*.5+.5)*255+.5,0,255)))
 path=ROOT/f'{name}-{kind}-{size}.webp'
 im.save(path,'WEBP',lossless=kind!='color',quality=92 if kind=='color' else 100,method=4)
 return {'file':path.name,'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'size':size,'channel':kind}

def main():
 ROOT.mkdir(parents=True,exist_ok=True);records=[]
 for name,p in PROFILES.items():
  maps=make(name,p);files=[]
  for kind,arr in zip(('color','normal','roughness'),maps):
   sizes=(1024,512) if kind!='roughness' else (512,)
   for size in sizes:files.append(save(name,arr,kind,size))
  records.append({'id':name,'seed':p['seed'],'repeatMetres':p['metres'],'files':files})
 (ROOT/'provenance.json').write_text(json.dumps({'version':1,'origin':'Original procedural PBR textures, generated locally; not photographs or measured Egyptian stone/sand. No external images.','licence':'Original project asset; no third-party input.','generator':'apps/frontend/scripts/generate-giza-materials.py','profiles':records},indent=2)+'\n')
if __name__=='__main__':main()
