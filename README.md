# 잿빛 왕관 (BHG-RPG-3D)

브라우저에서 실행되는 싱글플레이 3D 액션 RPG입니다. (1차 버전)

## 실행
`index.html`을 내려받아 더블클릭하면 됩니다. 설치나 인터넷 연결이 필요 없는 단일 파일입니다.

## 조작
| 동작 | PC | 모바일 |
|---|---|---|
| 이동 | W A S D / 방향키 | 왼쪽 화면 끌기 |
| 시점 | 마우스 (잠금이 안 되면 우클릭 드래그) | 오른쪽 화면 끌기 |
| 공격 (3연속) | 좌클릭 / J | ⚔️ |
| 회피 | Space | 💨 |
| 회전 베기 / 검기 방출 | 1 / 2 | 🌀 / 🌙 |
| 물약 / 대화 | R / F | 🧪 / 화면 버튼 |
| 확대·축소 / 일시 정지 | 휠 / Esc, P | - / Ⅱ |

진행 상황은 브라우저에 자동 저장됩니다. 다른 기기나 브라우저와는 공유되지 않습니다.

## 수정
`index.html`은 자동 생성 파일이므로 직접 고치지 않습니다. Node.js 설치 후 저장소 폴더에서:

```
npm install
npm run build
```

| 파일 | 내용 |
|---|---|
| `src/data.js` | **능력치, 난이도, 몬스터 배치, 대사** |
| `src/player.js` / `src/enemy.js` | 주인공 / 몬스터·보스 동작 |
| `src/world.js` | 지형, 마을, 폐허 |
| `src/characters.js` | 캐릭터 모델 |
| `src/main.js` | 게임 진행, 카메라, 저장 |

`npm test`는 봇이 처음부터 보스 처치까지 플레이하는 자동 테스트입니다. (Playwright 필요)

## 에셋
- 해골 모델·애니메이션: [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0), Kay Lousberg, CC0 (`assets/LICENSE-KayKit.txt`)
- 3D 엔진: [Three.js](https://threejs.org), MIT
- 주인공·NPC·지형·건물·효과음: 코드로 직접 제작
