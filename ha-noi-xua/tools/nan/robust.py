# Robust iterative registration: local shifts -> robust fit of displacement field (affine or quadratic) -> GCPs
import json, sys, subprocess, numpy as np
sys.path.insert(0,__import__('os').path.dirname(__file__))
from fit import fit, apply, from_m, to_m, inv
cfgp=sys.argv[1]; win=sys.argv[2]; srs=sys.argv[3].split(','); order=int(sys.argv[4])
cfg=json.load(open(cfgp))
base=[g for g in cfg['gcps'] if not g['id'].startswith('auto')]
kind='sim' if len(base)<3 else 'affine'
def feats(x,y):
    x=x/1000; y=y/1000; f=[np.ones_like(x),x,y]
    if order>=2: f+=[x*x,x*y,y*y]
    return np.stack(f,1)
for it,sr in enumerate(srs):
    subprocess.run(['python3',__import__('os').path.join(__import__('os').path.dirname(__file__),'autoreg.py'),cfgp,kind,'/tmp/sh.json',win,sr],stdout=subprocess.DEVNULL,check=True)
    res=[r for r in json.load(open('/tmp/sh.json')) if r['best']-r['zero']>-1 and abs(r['dx'])<int(sr)-1 and abs(r['dy'])<int(sr)-1 and r['best']-r['second']>0.003]
    X=np.array([r['cx'] for r in res],float); Y=np.array([r['cy'] for r in res],float)
    DX=np.array([r['dx'] for r in res],float); DY=np.array([r['dy'] for r in res],float)
    keep=np.ones(len(res),bool)
    for k in range(6):
        F=feats(X[keep],Y[keep]); cx,*_=np.linalg.lstsq(F,DX[keep],rcond=None); cy,*_=np.linalg.lstsq(F,DY[keep],rcond=None)
        Fa=feats(X,Y); e=np.hypot(Fa@cx-DX,Fa@cy-DY)
        thr=max(6,np.median(e[keep])*2.5); keep=e<thr
    M=fit(cfg['gcps'],kind)
    auto=[]
    for r,k in zip(res,keep):
        if not k: continue
        lat,lon=from_m(*apply(M,r['cx'],r['cy']))
        auto.append(dict(id=f"auto-{r['cx']}-{r['cy']}",x=r['cx']+r['dx'],y=r['cy']+r['dy'],lat=round(lat,6),lon=round(lon,6)))
    # base GCPs are moved by the same field? no: base stays as measured
    cfg['gcps']=base+auto; kind='affine' if order==1 else 'affine'
    print(f"iter {it} sr={sr} windows={len(res)} kept={keep.sum()} resid_med={np.median(e[keep]):.1f}px coef_x={np.round(cx,1)} coef_y={np.round(cy,1)}")
json.dump(cfg,open(cfgp,'w'),ensure_ascii=False,indent=0)
