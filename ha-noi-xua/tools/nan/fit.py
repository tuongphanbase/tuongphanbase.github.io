# Fit image(x,y) -> lon/lat with similarity/affine/poly from GCPs; overlay modern streets.
import json, math, sys, numpy as np
from PIL import Image, ImageDraw
D = json.load(open(__import__('os').environ.get('STREETS', 'streets-hn.json')))['streets']
LAT0=21.03; KX=111320*math.cos(math.radians(LAT0)); KY=110574
def to_m(lat,lon): return np.array([(lon-105.85)*KX,-(lat-LAT0)*KY])
def from_m(x,y): return (-y/KY+LAT0, x/KX+105.85)
def fit(gcps, kind='affine'):
    P=np.array([[g['x'],g['y']] for g in gcps],float)
    Q=np.array([to_m(g['lat'],g['lon']) for g in gcps])
    if kind=='sim':
        # complex least squares q = a*p + b
        pc=P[:,0]+1j*P[:,1]; qc=Q[:,0]+1j*Q[:,1]
        A=np.stack([pc,np.ones_like(pc)],1); (a,b),*_=np.linalg.lstsq(A,qc,rcond=None)
        M=np.array([[a.real,-a.imag,b.real],[a.imag,a.real,b.imag]])
    else:
        A=np.hstack([P,np.ones((len(P),1))]); X,*_=np.linalg.lstsq(A,Q,rcond=None); M=X.T
    return M
def apply(M,x,y): return M@np.array([x,y,1.0])
def inv(M):
    A=M[:,:2]; b=M[:,2]; Ai=np.linalg.inv(A); return np.hstack([Ai,(-Ai@b)[:,None]])
def resid(M,gcps):
    out=[]
    for g in gcps:
        q=apply(M,g['x'],g['y']); r=to_m(g['lat'],g['lon']); out.append((g['id'], float(np.hypot(*(q-r)))))
    return out
def overlay(src, M, box, out, names=None):
    x0,y0,w,h=box
    im=Image.open(src).convert('RGB').crop((x0,y0,x0+w,y0+h)); s=max(1,min(4,1100//w))
    im=im.resize((w*s,h*s)); d=ImageDraw.Draw(im); Mi=inv(M)
    for st in D:
        for g in st['g']:
            pts=[]
            for la,lo in zip(g[0::2],g[1::2]):
                x,y=apply(Mi,*to_m(la,lo)); pts.append(((x-x0)*s,(y-y0)*s))
            if any(0<=p[0]<w*s and 0<=p[1]<h*s for p in pts):
                d.line(pts,fill=(0,0,0),width=2)
                if names and len(pts)>1:
                    mx=sum(p[0] for p in pts)/len(pts); my=sum(p[1] for p in pts)/len(pts)
                    if 0<mx<w*s and 0<my<h*s: d.text((mx,my),st['c'][:14],fill=(120,0,160))
    im.save(out)
if __name__=='__main__':
    cfg=json.load(open(sys.argv[1])); kind=sys.argv[2]
    M=fit(cfg['gcps'],kind)
    for r in resid(M,cfg['gcps']): print(r)
    print('scale m/px', math.sqrt(abs(np.linalg.det(M[:,:2]))))
    if len(sys.argv)>3:
        box=list(map(int,sys.argv[3:7])); overlay(cfg['src'],M,box,sys.argv[7], names=len(sys.argv)>8)
