# 스킬·룬·특성 그림 묶음(assets/icons/skills.webp)과 칸 번호(src/skillart.js)를 만든다. 평소에는 돌릴 필요가 없다
# 쓰는 법: python3 tools/prepare-skill-icons.py <Painterly Spell Icons 1~4 를 푼 폴더> <flare icons.png> <game-icons 폴더>
# 원본: opengameart.org/content/painterly-spell-icons-part-1 (~4), J. W. Bjerk, CC-BY 3.0
#       github.com/flareteam/flare-game (물약, CC-BY-SA 3.0) · github.com/game-icons/icons (문양, CC-BY 3.0)
import sys, glob, os, re, subprocess, io, base64, numpy as np
from PIL import Image, ImageFilter
src, C = sys.argv[1], 112
files = {os.path.basename(f)[:-4]: f for f in glob.glob(src + '/**/*.png', recursive=True) if 'MACOSX' not in f}
def paint(n):
    for i in (3, 2, 1):
        if f'{n}-{i}' in files:
            im = Image.open(files[f'{n}-{i}']).convert('RGBA'); o = Image.new('RGB', im.size); o.paste(im, (0, 0), im); return o.resize((C, C), Image.LANCZOS)
    raise SystemExit('없음: ' + n)
def glyph(path, base, hot, rim):  # 어두운 바탕 그림 위에 빛나는 문양
    d = ''.join(x for x in re.findall(r' d="([^"]+)"', open(f'{sys.argv[3]}/{path}.svg').read()) if not x.startswith('M0 0h512v512H0'))
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 612 612" width="{C*2}" height="{C*2}"><path d="{d}" fill="#fff"/></svg>'
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:%d,height:%d}});await p.setContent('<body style=\"margin:0;background:#000\">'+require('fs').readFileSync(0,'utf8'));process.stdout.write((await p.screenshot()).toString('base64'));await b.close()})()" % (C*2, C*2)
    m = Image.open(io.BytesIO(base64.b64decode(subprocess.run(['node', '-e', js], input=svg.encode(), capture_output=True, check=True).stdout))).convert('L').resize((C, C), Image.LANCZOS)
    f = lambda x: np.asarray(x).astype(float)[..., None] / 255; hot, rim = np.array(hot), np.array(rim); a = np.asarray(paint(base)).astype(float) / 255 * .5
    soft, wide, edge = f(m.filter(ImageFilter.GaussianBlur(2.5))), f(m.filter(ImageFilter.GaussianBlur(9))), f(m) - f(m.filter(ImageFilter.MinFilter(5))); y = np.linspace(1.1, .55, C)[:, None, None]
    a = 1 - (1 - a) * (1 - np.clip(wide * rim * 1.1, 0, 1)) * (1 - np.clip(soft * rim * .6, 0, 1)); g = f(m); a = a * (1 - g) + np.clip(rim * .55 * y + edge * hot, 0, 1) * g; return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
def potion():
    p = Image.open(sys.argv[2]).convert('RGBA').crop((0, 8*64, 64, 9*64)); p = p.crop(p.getbbox()); o = Image.new('RGB', p.size); o.paste(p, (0, 0), p); return o.resize((C, C), Image.LANCZOS)
gold, amber, red, crim, sky, blue, green, leaf = (1,.97,.8), (1,.6,.15), (1,.85,.75), (1,.22,.12), (.9,.97,1), (.35,.65,1), (.9,1,.8), (.35,.9,.35)
M = dict(x.split('=') for x in '''combo=enchant-sky spin=air-burst-sky wave=slice-spirit slam=rock-orange dash=wind-grasp-air throw=slice-orange rain=fire-arrows-sky fan=needles-acid home=fire-arrows-jade ball=fireball-red nova=explosion-red meteor=rock-royal arc=lighting-sky lance=ice-blue ray=beam-blue
judge=enchant-royal cyclone=wind-red berserk=horror-red storm=fire-arrows-royal hawk=evil-eye-eerie meteors=fire-arrows blizzard=fog-sky surge=runes-magenta
combo_1=enchant-blue combo_2=wind-blue spin_1=wind-sky spin_2=air-burst-air wave_1=slice-sky wave_2=beam-sky slam_1=rock-acid slam_2=lighting-fire dash_1=wind-grasp-eerie dash_2=wind-grasp-magenta throw_1=wind-magenta throw_2=slice-acid shot_2=needles-fire rain_1=fire-arrows-magenta rain_2=needles-blue pierce_2=needles-sky fan_1=explosion-sky fan_2=light-jade trap_1=explosion-royal trap_2=vines-acid home_1=ice-jade home_2=beam-jade ball_1=light-air-fire ball_2=explosion-magenta nova_1=explosion-royal nova_2=air-burst-magenta meteor_1=fireball-eerie meteor_2=rock-sky arc_1=lightning-blue arc_2=lighting-eerie lance_1=ice-sky lance_2=explosion-sky ray_1=beam-eerie ray_2=beam-royal
multi=needles-royal chain=link-blue boom=explosion-orange wide=light-sky focus=light-royal haste=haste-sky fire=beam-red ice=fog-blue volt=lightning-orange exec=evil-eye-red leech=heal-royal echo=shielding-spirit corpse=horror-acid gamble=runes-royal rage=rip-magenta thrift=leaf-jade sync=link-royal
beat=enchant-red perfect=haste-royal hurt=protect-red dodge=wind-grasp-sky solo=light-magenta link=link-eerie over=lightning-magenta glass=beam-magenta undying=heal-sky hunt=wild-jade
t_atk=enchant-orange t_hp=heal-jade t_crit=protect-orange t_regen=fog-magenta t_cdr=runes-blue t_ult=runes-orange portal=air-burst-jade'''.split())
cells = {k: paint(v) for k, v in M.items()}
for k, a in {'shot': ('lorc/pocket-bow', 'fog-acid', green, leaf), 'pierce': ('lorc/heavy-arrow', 'fog-sky', sky, blue), 'trap': ('lorc/mantrap', 'fog-orange', gold, amber), 'minefield': ('lorc/land-mine', 'explosion-orange', gold, amber), 'shot_1': ('lorc/archery-target', 'fog-orange', gold, amber), 'pierce_1': ('lorc/archery-target', 'fog-blue', sky, blue),
             'crit': ('delapouite/convergence-target', 'fog-orange', gold, amber), 'kill': ('lorc/crowned-skull', 'fog-orange', red, crim), 'ride': ('delapouite/horse-head', 'fog-air', gold, amber)}.items():
    if not os.path.exists(f'{sys.argv[3]}/{a[0]}.svg'): print('문양 없음', a[0]); continue
    cells[k] = glyph(*a)
cells['potion'] = potion(); N = 12; R = -(-len(cells) // N); S = Image.new('RGB', (N*C, R*C))
for i, im in enumerate(cells.values()): S.paste(im, (i % N * C, i // N * C))
S.save('assets/icons/skills.webp', quality=84, method=6); print(len(cells), S.size, os.path.getsize('assets/icons/skills.webp') // 1024, 'KB')
p = 'src/skillart.js'
if os.path.exists(p):
    s = open(p, encoding='utf8').read(); open(p, 'w', encoding='utf8').write(re.sub(r'^.*// ART$', lambda m: f"const COLS = {N}, ROWS = {R}, ART = '{' '.join(cells)}'.split(' '); // ART", s, flags=re.M))
