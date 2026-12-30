# Lưu trọng số float32 dưới dạng float16 kèm nút Cast về float32: tệp nhỏ đi một nửa, kết quả gần như không đổi.
# python3 tools/luu-fp16.py vao.onnx ra.onnx
import onnx, numpy as np, sys
from onnx import numpy_helper, helper, TensorProto
m=onnx.load(sys.argv[1]); g=m.graph
new_inits=[];nodes=[]
for init in list(g.initializer):
    a=numpy_helper.to_array(init)
    if a.dtype==np.float32 and a.size>=256:
        h=numpy_helper.from_array(a.astype(np.float16), init.name+'__h')
        new_inits.append(h)
        nodes.append(helper.make_node('Cast',[h.name],[init.name],to=TensorProto.FLOAT,name=init.name+'__cast'))
        g.initializer.remove(init)
g.initializer.extend(new_inits)
old=list(g.node); del g.node[:]; g.node.extend(nodes+old)
onnx.checker.check_model(m); onnx.save(m,sys.argv[2])
