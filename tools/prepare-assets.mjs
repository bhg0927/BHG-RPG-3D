// KayKit Skeletons 원본(CC0)에서 게임에 필요한 모델·애니메이션만 추려 assets/에 저장한다.
// 사용: node tools/prepare-assets.mjs <원본 addons/kaykit_character_pack_skeletons 폴더>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, dedup, resample } from '@gltf-transform/functions';
import { copyFileSync, statSync } from 'node:fs';

const SRC = process.argv[2];
if (!SRC) throw new Error('원본 폴더 경로가 필요합니다');
const KEEP = new Set(['Idle', 'Unarmed_Idle', 'Idle_Combat', 'Running_A', 'Walking_A', 'Walking_D_Skeletons',
  '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop',
  '2H_Melee_Attack_Spinning', '2H_Melee_Attack_Chop', '2H_Ranged_Aiming', '2H_Ranged_Shoot', 'Dodge_Forward',
  'Hit_A', 'Death_A', 'Death_C_Skeletons', 'Skeletons_Awaken_Floor', 'Spellcast_Shoot',
  'Spellcast_Raise', 'Spellcasting', 'Spellcast_Summon', 'Taunt', 'Cheer', 'Use_Item', 'Interact']);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

async function convert(from, to, withAnims) {
  const doc = await io.read(from);
  const root = doc.getRoot();
  for (const m of root.listMaterials()) if (m.getBaseColorTexture()) m.setExtras({ textured: true });
  for (const t of root.listTextures()) t.dispose();
  for (const a of root.listAnimations()) {
    if (withAnims && KEEP.has(a.getName())) continue;
    a.listChannels().forEach((c) => c.dispose());
    a.listSamplers().forEach((s) => s.dispose());
    a.dispose();
  }
  await doc.transform(resample(), dedup(), prune({ keepLeaves: true, keepAttributes: true }));
  // GLB는 버퍼가 하나여야 한다
  const [first, ...rest] = root.listBuffers();
  root.listAccessors().forEach((a) => a.setBuffer(first));
  rest.forEach((b) => b.dispose());
  await io.write(to, doc);
  console.log(to, Math.round(statSync(to).size / 1024) + 'KB');
}
for (const n of ['Minion', 'Rogue', 'Warrior', 'Mage'])
  await convert(`${SRC}/Characters/gltf/Skeleton_${n}.glb`, `assets/models/${n.toLowerCase()}.glb`, n === 'Minion');
for (const n of ['Blade', 'Axe', 'Crossbow', 'Staff', 'Shield_Large_A', 'Arrow'])
  await convert(`${SRC}/Assets/gltf/Skeleton_${n}.gltf`, `assets/models/${n.toLowerCase()}.glb`, false);
copyFileSync(`${SRC}/Assets/gltf/skeleton_texture.png`, 'assets/skeleton_texture.png');
copyFileSync(`${SRC}/LICENSE.txt`, 'assets/LICENSE-KayKit.txt');
