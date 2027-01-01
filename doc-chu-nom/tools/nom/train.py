import numpy as np, torch, torch.nn as nn, torch.nn.functional as F, time, json, sys
torch.manual_seed(0); np.random.seed(0); torch.set_num_threads(4)
d = np.load('data.npz'); X = torch.tensor(d['X']).float().div(255).unsqueeze(1); Y = torch.tensor(d['Y']).long(); V = torch.tensor(d['V'])
NC = len(json.load(open('classes.json')))
Xt, Yt, Xv, Yv = X[~V], Y[~V], X[V], Y[V]
def block(i, o): return nn.Sequential(nn.Conv2d(i, o, 3, padding=1, bias=False), nn.BatchNorm2d(o), nn.ReLU(inplace=True))
class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.f = nn.Sequential(block(1, 32), block(32, 32), nn.MaxPool2d(2), block(32, 64), block(64, 64), nn.MaxPool2d(2),
                            block(64, 128), block(128, 128), nn.MaxPool2d(2), block(128, 256), block(256, 256))
        s.drop = nn.Dropout(0.3); s.fc = nn.Linear(256, NC)
    def forward(s, x):  # x: [B,1,48,48], 0 = mực, 1 = giấy
        x = 1 - x
        return s.fc(s.drop(F.adaptive_avg_pool2d(s.f(x), 1).flatten(1)))
def augment(x):
    B = x.shape[0]
    ang = (torch.rand(B) - .5) * 0.14; sc = 0.85 + torch.rand(B) * 0.35; asp = 1 + (torch.rand(B) - .5) * 0.2
    tx = (torch.rand(B) - .5) * 0.12; ty = (torch.rand(B) - .5) * 0.12
    th = torch.zeros(B, 2, 3)
    th[:, 0, 0] = torch.cos(ang) * sc * asp; th[:, 0, 1] = -torch.sin(ang) * sc; th[:, 1, 0] = torch.sin(ang) * sc; th[:, 1, 1] = torch.cos(ang) * sc / asp
    th[:, 0, 2] = tx; th[:, 1, 2] = ty
    g = F.affine_grid(th, x.shape, align_corners=False)
    y = 1 - F.grid_sample(1 - x, g, align_corners=False, padding_mode='zeros')
    m = torch.rand(B) 
    ero = F.max_pool2d(y, 3, 1, 1); dil = -F.max_pool2d(-y, 3, 1, 1)
    y = torch.where((m < .15).view(B, 1, 1, 1), ero, torch.where((m > .85).view(B, 1, 1, 1), dil, y))
    k = torch.tensor([[1, 2, 1], [2, 4, 2], [1, 2, 1]]).float().div(16).view(1, 1, 3, 3)
    bl = torch.rand(B) < .3
    y = torch.where(bl.view(B, 1, 1, 1), F.conv2d(y, k, padding=1), y)
    c = 0.6 + torch.rand(B, 1, 1, 1) * 0.4; y = 1 - (1 - y) * c
    y = y + torch.randn_like(y) * (torch.rand(B, 1, 1, 1) * 0.08)
    return y.clamp(0, 1)
net = Net(); print(sum(p.numel() for p in net.parameters()))
EP = int(sys.argv[1]) if len(sys.argv) > 1 else 20; BS = 128
opt = torch.optim.AdamW(net.parameters(), 2e-3, weight_decay=5e-4)
steps = EP * (len(Xt) // BS); sched = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, total_steps=steps)
def evaluate():
    net.eval(); ok = 0; ok5 = 0
    with torch.no_grad():
        for i in range(0, len(Xv), 512):
            o = net(Xv[i:i + 512]); t5 = o.topk(5, 1).indices; y = Yv[i:i + 512]
            ok += (t5[:, 0] == y).sum().item(); ok5 += (t5 == y[:, None]).any(1).sum().item()
    net.train(); return ok / len(Xv), ok5 / len(Xv)
for ep in range(EP):
    t0 = time.time(); perm = torch.randperm(len(Xt)); tl = 0
    for i in range(0, len(Xt) - BS + 1, BS):
        b = perm[i:i + BS]; x = augment(Xt[b])
        loss = F.cross_entropy(net(x), Yt[b], label_smoothing=0.1)
        opt.zero_grad(); loss.backward(); opt.step(); sched.step(); tl += loss.item()
    print(ep, round(tl / (len(Xt) // BS), 3), evaluate(), round(time.time() - t0), flush=True)
torch.save(net.state_dict(), 'net.pt')
