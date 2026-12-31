# Tao cac ban nen cua Depth Anything V2 Small (Apache-2.0)
import onnx,numpy as np,os
from onnx import helper as H, numpy_helper as N, TensorProto as T
from onnxruntime.quantization import quantize_dynamic,QuantType
import sys
SRC,OUT=sys.argv[1:3]   # depth_anything_v2_vits_dynamic.onnx (fabio-sim/Depth-Anything-ONNX v2.0.0), thu muc ra
def fold8(m,minsize=2000,skip=()):
    """trong so -> int8 theo kenh + Cast*scale; ORT gap lai thanh fp32 luc nap"""
    g=m.graph; cons={}
    for n in g.node:
        for i in n.input: cons.setdefault(i,[]).append(n)
    new=[];keep=[]
    for t in g.initializer:
        a=N.to_array(t) if t.data_type==T.FLOAT else None
        if a is None or a.size<minsize or a.ndim<2 or t.name in skip: keep.append(t);continue
        ax=1 if cons[t.name][0].op_type in('MatMul','ConvTranspose') else 0
        if a.ndim==3: ax=a.ndim-1      # pos_embed
        ax=ax if a.ndim!=2 else 1
        red=tuple(i for i in range(a.ndim) if i!=ax)
        s=np.abs(a).max(red,keepdims=True)/127; s[s==0]=1
        q=np.clip(np.rint(a/s),-127,127).astype('i1')
        keep+= [N.from_array(q,t.name+'_q'),N.from_array(s.astype('f4'),t.name+'_s')]
        new+=[H.make_node('Cast',[t.name+'_q'],[t.name+'_f'],to=T.FLOAT),H.make_node('Mul',[t.name+'_f',t.name+'_s'],[t.name])]
    del g.initializer[:]; g.initializer.extend(keep)
    old=list(g.node); del g.node[:]; g.node.extend(new+old)
    return m
def save(m,p): onnx.checker.check_model(m); onnx.save(m,p); print(p,os.path.getsize(p)/1e6,'MB')
save(fold8(onnx.load(SRC)),OUT+'/dav2s-w8.onnx')      # WebGPU: moi trong so int8, ORT gap lai fp32 khi nap
quantize_dynamic(SRC,OUT+'/tam.onnx',op_types_to_quantize=['MatMul'],per_channel=True,weight_type=QuantType.QInt8,extra_options={'MatMulConstBOnly':True})
save(fold8(onnx.load(OUT+'/tam.onnx')),OUT+'/dav2s-s8.onnx'); os.remove(OUT+'/tam.onnx')   # WASM: MatMulInteger
