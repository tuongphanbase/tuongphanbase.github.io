import torch, json, sys
sys.argv=['x','0']
exec(open('train.py').read().split('net = Net()')[0])
net = Net(); net.load_state_dict(torch.load('net.pt')); net.eval()
x = torch.ones(2, 1, 48, 48)
torch.onnx.export(net, x, 'nom.onnx', input_names=['x'], output_names=['logits'], dynamic_axes={'x': {0: 'n'}, 'logits': {0: 'n'}}, opset_version=17, dynamo=False)
print('ok')
