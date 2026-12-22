# 잿빛 왕관 (BHG-RPG-3D)

브라우저에서 실행되는 싱글플레이 3D 액션 RPG입니다. 검사·궁수·마법사 중 하나로 새벽 마을, 들판, 지하 납골당, 서리 고개를 탐험합니다.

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
| 가방 / 의뢰 | I / Q | 🎒 |
| 물약 / 대화 | R / F | 🧪 / 화면 버튼 |
| 확대·축소 / 일시 정지 | 휠 / Esc, P | - / Ⅱ |

직업은 마을 모닥불에서 바꿀 수 있고, 시점 거리와 소리는 일시 정지 화면에서 조절합니다.

진행 상황은 브라우저에 자동 저장됩니다. 다른 기기나 브라우저와는 공유되지 않습니다.

## 수정
`index.html`은 자동 생성 파일이므로 직접 고치지 않습니다. Node.js 설치 후 저장소 폴더에서:

```
npm install
npm run build
```

| 파일 | 내용 |
|---|---|
| `src/data.js` | **능력치, 난이도, 직업, 몬스터 배치, 의뢰, 대사** |
| `src/items.js` | **장비 능력치, 등급 확률, 가격** |
| `src/player.js` / `src/enemy.js` | 주인공 / 몬스터·보스 동작 |
| `src/world.js` / `src/dungeon.js` / `src/snow.js` | 마을·들판 / 납골당 / 서리 고개 |
| `src/panel.js` / `src/music.js` | 가방·대장간·의뢰 화면 / 배경음악 |
| `src/characters.js` / `src/props.js` | 캐릭터 / 건물·소품 모델 |
| `src/main.js` | 게임 진행, 카메라, 저장 |

`npm test`는 봇이 들판, 납골당, 서리 고개, 새 몬스터를 차례로 플레이하는 자동 테스트입니다. (Playwright 필요)

## 에셋
- 해골 모델·애니메이션: [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0), Kay Lousberg, CC0 (`assets/LICENSE-KayKit.txt`)
- 마을 건물·던전·슬라임·박쥐·비룡: [Quaternius](https://quaternius.com) Medieval Village / Modular Dungeon / Animated Monster Pack, CC0 (`assets/LICENSE-Quaternius.txt`)
- 3D 엔진: [Three.js](https://threejs.org), MIT
- 주인공·NPC·지형·폐허·효과음·배경음악: 코드로 직접 제작
