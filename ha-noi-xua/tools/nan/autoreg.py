# Local shift estimation: for windows over dense areas, find (dx,dy) that best puts modern streets on old-map street corridors.
import json, sys, math, numpy as np
sys.path.insert(0,__import__('os').path.dirname(__file__))
from fit import fit, apply, inv, to_m, D
from PIL import Image
cfg=json.load(open(sys.argv[1])); kind=sys.argv[2]; out=sys.argv[3]
WIN=int(sys.argv[4]) if len(sys.argv)>4 else 220; SR=int(sys.argv[5]) if len(sys.argv)>5 else 40
a=np.asarray(Image.open(cfg['src']).convert('RGB')).astype(int)
R,G,B=a[...,0],a[...,1],a[...,2]
from numpy.lib.stride_tricks import sliding_window_view as _sw
if cfg.get('mode')=='1890':
    L=(R+G+B)/3; dk=(L<165).astype(np.float32)
    dd=_sw(np.pad(dk,3,mode='edge'),(7,7)).mean((2,3))
    red=(dd>0.22).astype(np.float32)
    beige=((L>200)&(R-B<70)&(R-B>15)&(dd<0.12)).astype(np.float32)
else:
    red=((R-G>45)&(R>150)).astype(np.float32)
    beige=((R>195)&(G>175)&(B>130)&(R-G<35)&(np.abs(G-B)<70)).astype(np.float32)
score=beige-1.5*red
# smooth 3x3
from numpy.lib.stride_tricks import sliding_window_view
pad=np.pad(score,1,mode='edge'); score=sliding_window_view(pad,(3,3)).mean((2,3))
H,W=score.shape
M=fit(cfg['gcps'],kind); Mi=inv(M)
# sample modern street points every ~4 m in pixel space
pts=[]
for st in D:
    for g in st['g']:
        ll=list(zip(g[0::2],g[1::2]))
        P=[apply(Mi,*to_m(la,lo)) for la,lo in ll]
        for p,q in zip(P,P[1:]):
            n=max(1,int(np.hypot(*(q-p))/1.5))
            for t in np.linspace(0,1,n,endpoint=False): pts.append(p+(q-p)*t)
pts=np.array(pts); print('points',len(pts))
res=[]
for cy in range(WIN//2, H-WIN//2, WIN//2):
    for cx in range(WIN//2, W-WIN//2, WIN//2):
        win=red[cy-WIN//2:cy+WIN//2, cx-WIN//2:cx+WIN//2]
        if win.mean()<0.12: continue
        sel=pts[(np.abs(pts[:,0]-cx)<WIN/2)&(np.abs(pts[:,1]-cy)<WIN/2)]
        if len(sel)<150: continue
        xi=np.round(sel[:,0]).astype(int); yi=np.round(sel[:,1]).astype(int)
        best=None; grid=np.full((2*SR+1,2*SR+1),np.nan)
        for dy in range(-SR,SR+1):
            yy=yi+dy
            for dx in range(-SR,SR+1):
                xx=xi+dx; ok=(xx>=0)&(xx<W)&(yy>=0)&(yy<H)
                s=score[yy[ok],xx[ok]].mean(); grid[dy+SR,dx+SR]=s
                if best is None or s>best[0]: best=(s,dx,dy)
        s0=grid[SR,SR]; med=np.nanmedian(grid)
        # sharpness: best vs second-best peak away from best by >6px
        g2=grid.copy(); by,bx=best[2]+SR,best[1]+SR
        g2[max(0,by-6):by+7,max(0,bx-6):bx+7]=-9
        second=np.nanmax(g2)
        res.append(dict(cx=cx,cy=cy,dx=best[1],dy=best[2],best=round(float(best[0]),3),zero=round(float(s0),3),second=round(float(second),3),n=int(len(sel)),red=round(float(win.mean()),2)))
        print(res[-1])
json.dump(res,open(out,'w'),indent=0)
