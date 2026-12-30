import json, math, sys, itertools
D = json.load(open(__import__('os').environ.get('STREETS', 'streets-hn.json')))['streets']
def segs(name):
    out=[]
    for s in D:
        if s['c'].lower()==name.lower() or s['n'].lower()==name.lower():
            for g in s['g']:
                pts=list(zip(g[0::2],g[1::2]))
                out += list(zip(pts,pts[1:]))
    return out
def inter(p1,p2,p3,p4):
    (y1,x1),(y2,x2),(y3,x3),(y4,x4)=p1,p2,p3,p4
    d=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4)
    if abs(d)<1e-15: return None
    t=((x1-x3)*(y3-y4)-(y1-y3)*(x3-x4))/d
    u=-((x1-x2)*(y1-y3)-(y1-y2)*(x1-x3))/d
    if -0.05<=t<=1.05 and -0.05<=u<=1.05: return (y1+t*(y2-y1), x1+t*(x2-x1))
def cross(a,b):
    res=[]
    for s1 in segs(a):
        for s2 in segs(b):
            p=inter(*s1,*s2)
            if p: res.append(p)
    # cluster
    cl=[]
    for p in res:
        for c in cl:
            if abs(c[0][0]-p[0])<0.0003 and abs(c[0][1]-p[1])<0.0003: c.append(p); break
        else: cl.append([p])
    return [(round(sum(q[0] for q in c)/len(c),6), round(sum(q[1] for q in c)/len(c),6)) for c in cl]
if __name__=='__main__':
    for pair in sys.argv[1:]:
        a,b=pair.split('|'); print(pair, cross(a,b))
