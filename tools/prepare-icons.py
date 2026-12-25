# 장비 아이콘 묶음(assets/icons/items.webp)과 칸 번호(src/itemart.js 의 ART)를 만든다. 평소에는 돌릴 필요가 없다
# 쓰는 법: python3 tools/prepare-icons.py <flare icons.png> <Flare Item Variation "New Icons(1.0).png">
# 원본: github.com/flareteam/flare-game (mods/fantasycore/images/icons/icons.png, CC-BY-SA 3.0)
#       opengameart.org/content/flare-item-variation-60x60-only (Mumu, CC0)
import sys, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter
A, V, C = Image.open(sys.argv[1]).convert('RGBA'), Image.open(sys.argv[2]).convert('RGB'), 96
VX, VY = [12,108,204,300,396,492,588,684,780,873,974,1067,1159,1255], [12,108,203,299,394,490,586,678]
def flare(c, r):
    p = A.crop((c*64, r*64, c*64+64, r*64+64)); p = p.crop(p.getbbox()); o = Image.new('RGB', p.size); o.paste(p, (0, 0), p); return o.resize((C, C), Image.LANCZOS)
def var(c, r):
    x, y = round(VX[c]/1.5), round(VY[r]/1.5); return V.crop((x+1, y+1, x+59, y+59)).resize((C, C), Image.LANCZOS)
f = lambda im: np.asarray(im).astype(float) / 255
back = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
screen = lambda a, b: 1 - (1 - np.clip(a, 0, 1)) * (1 - np.clip(b, 0, 1))
def blur(m, r): return f(Image.fromarray((np.clip(m, 0, 1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)))
def cloud(rng, n):
    a = np.zeros((C, C))
    for k, w in ((n, .6), (n*2, .4)): a += w * f(Image.fromarray((rng.random((k, k))*255).astype('uint8')).resize((C, C), Image.BICUBIC))
    return a
def fx(im, kind, seed=1):
    rng, rnd, a = np.random.default_rng(seed), random.Random(seed), f(im); lum = a.max(2); mask = np.clip(blur(lum, 1.5) * 3, 0, 1)
    col, hot, amt = {'fire': ((1,.42,.08),(1,.85,.35),.2), 'ice': ((.25,.7,1),(.85,.97,1),.22), 'bolt': ((.35,.42,1),(.85,.9,1),.16), 'venom': ((.3,.85,.12),(.8,1,.45),.22), 'holy': ((1,.72,.2),(1,.95,.7),.24), 'dark': ((.6,.2,1),(.88,.6,1),.2)}[kind]
    col, hot = np.array(col), np.array(hot); l = lum[..., None]; tone = np.where(l < .5, col*l*2*.8, col*(1-(l-.5)*2) + hot*((l-.5)*2)); a = a*(1-amt) + tone*amt
    body = mask[..., None]; glow = blur(mask, 8)[..., None] * col * (1.05 - .92*body)
    if kind in ('fire', 'dark', 'venom'):  # 위(독은 아래)로 번지는 기운
        n, up = cloud(rng, 9), np.zeros((C, C)); step = 1 if kind == 'venom' else -1
        for i in range(0, 22, 2): up = np.maximum(up, np.roll(mask, step*i, 0) * (1 - i/24))
        t = np.clip((n*1.5 + up*.9 - 1.0) * 2.4, 0, 1) * (up > 0) * np.clip(up*2, 0, 1); t = blur(t, .8)[..., None]; wisp = t * (col*(1-t*.6) + hot*t*.6)
        b = screen(screen(a, glow*.8), wisp * (1 - .55*body) * (.95 if kind == 'fire' else .75))
    else: b = screen(a, glow)
    lay = Image.new('RGB', (C*2, C*2)); d = ImageDraw.Draw(lay); ys, xs = np.where(mask > .75); H = tuple(int(v*255) for v in hot)
    if kind == 'bolt':
        for _ in range(5):
            i = rnd.randrange(len(xs)); x, y, ang = xs[i]*2, ys[i]*2, rnd.random()*6.28
            for _ in range(7): ang += rnd.uniform(-1, 1); q = (x + 13*np.cos(ang), y + 13*np.sin(ang)); d.line([(x, y), q], fill=H, width=3); x, y = q
    elif kind in ('ice', 'holy', 'fire'):
        for _ in range(9 if kind != 'fire' else 12):
            i = rnd.randrange(len(xs)); x, y = xs[i]*2 + rnd.uniform(-16, 16), ys[i]*2 + rnd.uniform(-16, 16); s = rnd.uniform(4, 13) if kind != 'fire' else rnd.uniform(1.5, 3)
            d.polygon([(x, y-s), (x+s*.18, y-s*.18), (x+s, y), (x+s*.18, y+s*.18), (x, y+s), (x-s*.18, y+s*.18), (x-s, y), (x-s*.18, y-s*.18)], fill=H)
    L = f(lay.resize((C, C), Image.LANCZOS)); g = f(lay.resize((C, C)).filter(ImageFilter.GaussianBlur(3))); return back(screen(screen(b, L), g*1.3*col))
F = {'knife': (0,12), 'sword1': (1,12), 'sword2': (2,12), 'sword4': (4,12), 'hammer0': (5,12), 'hammer1': (6,12), 'hammer2': (7,12), 'club': (5,13), 'mace1': (6,13), 'mace2': (7,13), 'axe0': (5,14), 'axe1': (6,14), 'axe2': (7,14),
     'staff1': (1,13), 'staff2': (2,13), 'staff3': (3,13), 'bow1': (1,14), 'bow2': (2,14), 'bow3': (3,14), 'shield0': (0,15), 'shield1': (1,15), 'shield2': (2,15), 'shield3': (3,15),
     'cloth0': (1,16), 'cloth1': (1,17), 'leather': (1,18), 'mail': (1,19), 'plate': (1,20), 'robe1': (1,23), 'robe2': (1,24), 'ringS': (6,24), 'ringG': (7,24), **{f'ring{i}': (i,25) for i in range(8)}}
W = {'vsword_bolt': (10,0), 'vsword_fire': (10,1), 'vsword_ice': (10,2), 'vsword_star': (10,5), 'vsword_gold': (10,4), 'vlong_fire': (4,3), 'vlong_ice': (4,4), 'vlong_bolt': (4,2), 'vlong_venom': (4,7), 'vlong_rune': (4,6), 'vlong_star': (4,5), 'vbat': (12,0), 'vhorn': (9,5), 'vsaber': (2,2),
     'twig': (8,2), 'branch': (2,6), 'lantern': (5,2), 'vstaff_star': (5,7), 'vstaff_ice': (3,5), 'vstaff_bolt': (3,3), 'vstaff_dark': (4,1), 'vstaff_sun': (5,4), 'vstaff_holy': (3,7), 'vstaff_smoke': (5,5),
     'vplate_iron': (13,0), 'vplate_moss': (13,3), 'vplate_ice': (13,4), 'vplate_gold': (13,6), 'vplate_steel': (13,7), 'vleather_red': (12,5), 'vleather_green': (12,4), 'vleather_strap': (12,6), 'vring_ice': (0,0), 'vring_dark': (0,3), 'vring_sun': (0,4), 'vring_bolt': (0,7), 'vring_blood': (6,3), 'vring_night': (6,4), 'vring_fire': (6,5), 'vring_blue': (6,6)}
X = [(b, k) for b in ('bow1', 'bow2', 'bow3') for k in ('fire', 'ice', 'bolt', 'venom', 'holy', 'dark')] + [('axe1','ice'),('axe1','venom'),('axe2','fire'),('axe2','bolt'),('axe2','dark'),('mace2','fire'),('mace2','dark'),('mace1','holy'),('hammer1','ice'),('hammer2','bolt'),('hammer2','holy'),('sword4','dark'),
     ('staff2','holy'),('staff3','ice'),('staff3','fire'),('staff1','dark'),('shield1','ice'),('shield1','fire'),('shield2','holy'),('shield2','bolt'),('shield2','dark'),('shield3','ice'),('shield3','fire'),('shield3','holy'),('shield3','venom'),('shield3','dark'),
     ('mail','ice'),('mail','dark'),('plate','fire'),('plate','holy'),('plate','bolt'),('plate','dark'),('robe1','bolt'),('robe2','fire'),('robe2','dark'),('ring4','ice'),('ring7','fire'),('ring3','venom'),('ring5','holy'),('ring6','dark')]
cells = {**{k: flare(*v) for k, v in F.items()}, **{k: var(*v) for k, v in W.items()}}
for i, (b, k) in enumerate(X): cells[f'{b}_{k}'] = fx(cells[b], k, i + 3)
N, n = 12, len(cells); R = -(-n // N); S = Image.new('RGB', (N*C, R*C))
for i, im in enumerate(cells.values()): S.paste(im, (i % N * C, i // N * C))
S.save('assets/icons/items.webp', quality=86, method=6); print(n, S.size)
p = 'src/itemart.js'
try: s = open(p, encoding='utf8').read()
except FileNotFoundError: s = '// ART\n'
import re; line = f"export const COLS = {N}, ROWS = {R}, ART = '{' '.join(cells)}'.split(' '); // ART"
open(p, 'w', encoding='utf8').write(re.sub(r'^.*// ART$', lambda m: line, s, flags=re.M))
