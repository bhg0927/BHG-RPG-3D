// 장비의 그림과 종류 이름. 그림은 tools/prepare-icons.py 가 만든 assets/icons/items.webp 한 장에 모여 있다
import sheet from '../assets/icons/items.webp';
export const COLS = 12, ROWS = 12, ART = 'knife sword1 sword2 sword4 hammer0 hammer1 hammer2 club mace1 mace2 axe0 axe1 axe2 staff1 staff2 staff3 bow1 bow2 bow3 shield0 shield1 shield2 shield3 cloth0 cloth1 leather mail plate robe1 robe2 ringS ringG ring0 ring1 ring2 ring3 ring4 ring5 ring6 ring7 vsword_bolt vsword_fire vsword_ice vsword_star vsword_gold vlong_fire vlong_ice vlong_bolt vlong_venom vlong_rune vlong_star vbat vhorn vsaber twig branch lantern vstaff_star vstaff_ice vstaff_bolt vstaff_dark vstaff_sun vstaff_holy vstaff_smoke vplate_iron vplate_moss vplate_ice vplate_gold vplate_steel vleather_red vleather_green vleather_strap vring_ice vring_dark vring_sun vring_bolt vring_blood vring_night vring_fire vring_blue bow1_fire bow1_ice bow1_bolt bow1_venom bow1_holy bow1_dark bow2_fire bow2_ice bow2_bolt bow2_venom bow2_holy bow2_dark bow3_fire bow3_ice bow3_bolt bow3_venom bow3_holy bow3_dark axe1_ice axe1_venom axe2_fire axe2_bolt axe2_dark mace2_fire mace2_dark mace1_holy hammer1_ice hammer2_bolt hammer2_holy sword4_dark staff2_holy staff3_ice staff3_fire staff1_dark shield1_ice shield1_fire shield2_holy shield2_bolt shield2_dark shield3_ice shield3_fire shield3_holy shield3_venom shield3_dark mail_ice mail_dark plate_fire plate_holy plate_bolt plate_dark robe1_bolt robe2_fire robe2_dark ring4_ice ring7_fire ring3_venom ring5_holy ring6_dark'.split(' '); // ART
// '그림:종류' 목록. 낮은 단계(1~2) / 중간(3~4) / 높은 단계(5~6) / 영웅 / 전설 순서이고, 아이템마다 정해진 번호 g 로 하나를 고른다
const L = (...a) => a.map((s) => s.split(' ').map((x) => x.split(':')));
export const LOOK = {
  warrior: L('sword1:장검 axe0:손도끼 club:곤봉 knife:단도 hammer0:망치', 'sword2:기사검 axe1:전투도끼 mace1:철퇴 vsaber:곡도 hammer1:전투망치 sword1:장검', 'sword4:대검 axe2:양날도끼 hammer2:대형망치 mace2:뿔철퇴 sword2:기사검',
    'vlong_ice:장검 axe1_ice:전투도끼 hammer1_ice:전투망치 vlong_venom:장검 axe2_bolt:양날도끼 vhorn:뿔검 mace2_dark:뿔철퇴 vsword_bolt:기사검 axe2_dark:양날도끼 hammer2_bolt:대형망치 vsword_ice:기사검 axe1_venom:전투도끼 sword4_dark:대검 vlong_bolt:장검', 'vsword_fire:기사검 axe2_fire:양날도끼 hammer2_holy:대형망치 vbat:날개검 mace2_fire:뿔철퇴 vsword_gold:기사검 vlong_rune:룬검 mace1_holy:철퇴 vlong_fire:장검'),
  ranger: L('bow1:석궁 bow2:사냥석궁', 'bow2:사냥석궁 bow1:석궁 bow3:강철석궁', 'bow3:강철석궁 bow2:사냥석궁',
    'bow1_ice:석궁 bow3_dark:강철석궁 bow2_venom:사냥석궁 bow1_bolt:석궁 bow2_ice:사냥석궁 bow3_venom:강철석궁 bow1_dark:석궁 bow2_bolt:사냥석궁 bow3_ice:강철석궁 bow1_venom:석궁 bow3_bolt:강철석궁 bow2_dark:사냥석궁', 'bow3_fire:강철석궁 bow2_holy:사냥석궁 bow1_fire:석궁 bow3_holy:강철석궁 bow2_fire:사냥석궁 bow1_holy:석궁'),
  mage: L('twig:지팡이 branch:가지지팡이 lantern:등불지팡이', 'staff2:창날지팡이 staff1:홍옥지팡이 lantern:등불지팡이 branch:가지지팡이', 'staff3:별지팡이 staff1:홍옥지팡이 staff2:창날지팡이',
    'vstaff_ice:지팡이 staff1_dark:홍옥지팡이 vstaff_star:지팡이 staff3_ice:별지팡이 vstaff_dark:지팡이 vstaff_bolt:번개지팡이 vstaff_smoke:지팡이', 'staff3_fire:별지팡이 vstaff_sun:태양지팡이 staff2_holy:창날지팡이 vstaff_holy:지팡이'),
  shield: L('shield0:나무방패 shield1:둥근방패', 'shield1:둥근방패 shield2:문장방패', 'shield2:문장방패 shield3:가시방패',
    'shield3_ice:가시방패 shield2_bolt:문장방패 shield1_ice:둥근방패 shield3_dark:가시방패 shield2_dark:문장방패 shield3_venom:가시방패', 'shield3_fire:가시방패 shield2_holy:문장방패 shield3_holy:가시방패 shield1_fire:둥근방패'),
  armor: L('cloth0:천옷 leather:가죽갑옷 cloth1:여행복', 'mail:사슬갑옷 vleather_strap:가죽갑옷 robe1:예복 vleather_red:가죽갑옷 vplate_iron:판금갑옷', 'plate:판금갑옷 vplate_steel:판금갑옷 mail:사슬갑옷 robe2:예복',
    'vplate_ice:판금갑옷 mail_dark:사슬갑옷 vplate_moss:판금갑옷 robe1_bolt:예복 plate_dark:판금갑옷 vleather_green:가죽갑옷 mail_ice:사슬갑옷 robe2_dark:예복 plate_bolt:판금갑옷', 'plate_fire:판금갑옷 vplate_gold:판금갑옷 robe2_fire:예복 plate_holy:판금갑옷'),
  ring: L('ringS:반지 ringG:금반지 ring2:무늬반지', 'ring0:인장반지 ring1:뿔반지 ring2:무늬반지 vring_night:반지', 'ring3:뱀반지 ring6:보석반지 ring5:녹옥반지 ring4:청옥반지 ring7:홍옥반지',
    'vring_ice:인장반지 ring4_ice:청옥반지 vring_dark:인장반지 ring3_venom:뱀반지 vring_blood:인장반지 ring6_dark:보석반지 vring_blue:인장반지 vring_bolt:인장반지', 'ring7_fire:홍옥반지 vring_sun:태양반지 ring5_holy:녹옥반지 vring_fire:인장반지'),
};
const BASE = { weapon: '장검', shield: '방패', armor: '갑옷', ring: '반지' };
// 무기는 어느 직업이 보느냐에 따라 그 직업의 무기로 보인다
export function lookOf(it, cls) { const p = LOOK[it.k === 'weapon' ? cls : it.k], q = p[it.r >= 3 ? 4 : it.r === 2 ? 3 : it.t >= 5 ? 2 : it.t >= 3 ? 1 : 0], [art, name] = q[Math.abs(Math.floor(+it.g || 0)) % q.length]; return { art, name }; }
export const itemName = (it, cls) => { const b = BASE[it.k], i = it.n.lastIndexOf(b); return i < 0 ? it.n : it.n.slice(0, i) + lookOf(it, cls).name + it.n.slice(i + b.length); };
// 손에 드는 3D 모양(gear.js)
export const shape = (it, cls) => { if (!it) return ''; const a = lookOf(it, cls).art; return it.k === 'shield' ? a[6] : /^axe2/.test(a) ? 'axe2' : /^axe/.test(a) ? 'axe' : /^hammer/.test(a) ? 'hammer' : /^(club|mace)/.test(a) ? 'mace' : ''; };
const css = document.createElement('style'); css.textContent = `.pic{background-image:url(${sheet});background-size:${COLS * 100}% ${ROWS * 100}%}`; document.head.append(css);
export const itemIcon = (it, cls) => { const i = Math.max(0, ART.indexOf(lookOf(it, cls).art)); return `<i class="ico pic" aria-hidden="true" style="background-position:${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / (ROWS - 1) * 100}%"></i>`; };
