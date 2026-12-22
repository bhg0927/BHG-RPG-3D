# 잿빛 왕관 (BHG-RPG-3D)

브라우저에서 실행되는 싱글플레이 3D 액션 RPG입니다. 검사·궁수·마법사 중 하나로 새벽 마을, 들판, 지하 납골당, 서리 고개, 잿불 협곡을 탐험합니다.

## 실행
`index.html`을 내려받아 더블클릭하면 됩니다. 설치나 인터넷 연결이 필요 없는 단일 파일입니다.

## 조작
| 동작 | PC | 모바일 |
|---|---|---|
| 이동 | W A S D / 방향키 | 왼쪽 화면 끌기 |
| 시점 | 마우스 (잠금이 안 되면 우클릭 드래그) | 오른쪽 화면 끌기 |
| 공격 (누르고 있으면 연속) | 좌클릭 / J | 큰 버튼 |
| 회피 | Space | 💨 |
| 기술 (직업마다 다름) | 1 / 2 | 작은 버튼 2개 |
| 궁극기 (레벨 5부터) | 3 | 금색 테두리 버튼 |
| 가방 / 특성 / 의뢰 | I / T / Q | 🎒 |
| 물약 / 대화 | R / F | 🧪 / 화면 버튼 |
| 확대·축소 / 일시 정지 | 휠 / Esc, P | - / Ⅱ |

맞기 직전에 구르면 **완벽 회피**가 되어 적이 잠시 느려지고, 공격이 모두 치명타가 됩니다. 난이도(쉬움·보통·어려움)는 새로 시작할 때 고르고 일시 정지 화면에서 바꿀 수 있습니다.

직업은 마을 모닥불에서 바꿀 수 있습니다. 화질, 음량, 시점 감도와 거리는 일시 정지 화면에서 조절합니다. 느리면 화질을 '낮음'으로 바꾸세요.

첫 보스를 쓰러뜨리고 촌장에게 알리면 마을 북문 밖 **시련의 제단**에서 끝없이 강해지는 적에 도전할 수 있습니다.

진행 상황은 브라우저에 자동 저장됩니다. 다른 기기나 브라우저와는 공유되지 않습니다.

## 수정
`index.html`은 자동 생성 파일이므로 직접 고치지 않습니다. Node.js 설치 후 저장소 폴더에서:

```
npm install
npm run build
```

| 파일 | 내용 |
|---|---|
| `src/data.js` | **능력치, 난이도, 직업, 특성, 몬스터 배치, 의뢰, 대사** |
| `src/items.js` | **장비 능력치, 등급 확률, 가격** |
| `src/player.js` / `src/enemy.js` | 주인공 / 몬스터·보스 동작 |
| `src/world.js` / `src/dungeon.js` / `src/snow.js` / `src/fire.js` | 마을·들판 / 납골당 / 서리 고개 / 잿불 협곡 |
| `src/guide.js` | 조작 안내와 도움말 |
| `src/trial.js` | 시련의 제단 (단계별 적 구성, 보상) |
| `src/panel.js` / `src/options.js` | 가방·대장간·특성·의뢰 화면 / 설정 |
| `src/music.js` / `src/audio.js` | 배경음악 / 효과음 |
| `src/characters.js` / `src/props.js` | 캐릭터 / 건물·소품 모델 |
| `src/main.js` | 게임 진행, 카메라, 저장 |

`npm test`는 봇이 들판, 납골당, 서리 고개, 새 몬스터, 시련의 제단, 잿불 협곡을 차례로 플레이하는 자동 테스트입니다. (Playwright 필요)

## 에셋
- 해골 모델·애니메이션: [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0), Kay Lousberg, CC0 (`assets/LICENSE-KayKit.txt`)
- 마을 건물·던전·슬라임·박쥐·비룡: [Quaternius](https://quaternius.com) Medieval Village / Modular Dungeon / Animated Monster Pack, CC0 (`assets/LICENSE-Quaternius.txt`)
- 3D 엔진: [Three.js](https://threejs.org), MIT
- 주인공·NPC·지형·폐허·효과음·배경음악: 코드로 직접 제작
