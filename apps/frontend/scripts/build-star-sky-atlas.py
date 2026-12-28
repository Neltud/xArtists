#!/usr/bin/env python3
"""Build a lossless, sparse RGB star atlas from the verified HYG v4.1 subset.
Data derivative CC BY-SA 4.0; generator implementation independent game code.
No network call, guessed star, randomized coordinate or arbitrary star field.
"""
import argparse,csv,hashlib,math
from pathlib import Path
import numpy as np
from PIL import Image
W,H=2048,1024
EXPECTED_SHA='b3a22cec5a43a9e655eb965adfb0e128f8fb536d64d1d450262aa1961d176e2f'
def tint(value):
    # Display approximation from measured B−V; missing index is neutral.
    if value=='':return np.array([1.,1.,1.],dtype=np.float32)
    bv=float(value)
    if bv<=.65:
        t=max(0.,min(1.,(bv+.4)/1.05));return np.array([.67+.33*t,.77+.23*t,1.],dtype=np.float32)
    t=max(0.,min(1.,(bv-.65)/1.35));return np.array([1.,1.-.34*t,1.-.60*t],dtype=np.float32)
def generate(source,dest):
    assert hashlib.sha256(source.read_bytes()).hexdigest()==EXPECTED_SHA,'Unexpected catalog bytes'
    with source.open(newline='',encoding='utf-8') as f:rows=list(csv.DictReader(f))
    assert len(rows)==5070 and len({r['hyg_id'] for r in rows})==5070
    img=np.zeros((H,W,3),dtype=np.float32)
    for row in rows:
        ra,dec,mag=map(float,(row['ra_hours_j2000'],row['dec_degrees_j2000'],row['visual_magnitude']))
        assert int(row['hyg_id'])>0 and 0<=ra<24 and -90<=dec<=90 and mag<=6
        # Pixel centres correspond to exact equirectangular celestial coordinates.
        # Evaluate an angular Gaussian centred on the measured RA/Dec, correcting
        # longitude scale by cos(declination). No astrometric offsets.
        x=ra/24*W-.5;y=(90-dec)/180*H-.5
        sx=max(.008,math.cos(math.radians(dec)))*360/W;sy=180/H
        # Magnitude-compressed display response (not calibrated radiometry).
        # Bright objects keep a compact luminous core and a very small
        # angular halo centred on the same catalog direction. Faint stars
        # remain smaller/dimmer; no random offsets or added star positions.
        sigma=.068+.027*max(0.,min(1.,(2.-mag)/3.))
        amp=min(1.,10**(-.17*(mag+.2)));rgb=tint(row['b_minus_v'])*amp
        halo=max(0.,min(1.,(1.7-mag)/2.5))*.16
        layers=[(sigma,1.)]+([(.19,halo)] if halo>0 else [])
        for spread,strength in layers:
            rx=min(W//2,max(1,math.ceil(2.8*spread/sx)));ry=max(1,math.ceil(2.8*spread/sy))
            for j in range(max(0,math.floor(y)-ry),min(H,math.ceil(y)+ry+1)):
                for i in range(math.floor(x)-rx,math.ceil(x)+rx+1):
                    d=((i-x)*sx)**2+((j-y)*sy)**2
                    if d>(2.8*spread)**2:continue
                    img[j,i%W]+=rgb*strength*math.exp(-.5*d/spread**2)
    result=np.rint(np.clip(img,0,1)*255).astype(np.uint8)
    Image.fromarray(result,'RGB').save(dest,optimize=True)
    print(f'{len(rows)} exact source positions; {W}x{H} RGB; nonzero texels={np.count_nonzero(np.any(result!=0,axis=2))}; bytes={dest.stat().st_size}')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('dest',type=Path);a=p.parse_args()
    generate(a.source,a.dest)
