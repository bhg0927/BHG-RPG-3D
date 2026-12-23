# 잿빛 왕관 (BHG-RPG-3D)

브라우저에서 실행되는 싱글플레이 3D 액션 RPG입니다. 검사·궁수·마법사 중 하나로 새벽 마을, 들판, 지하 납골당, 서리 고개, 잿불 협곡, 밤하늘의 별무덤을 탐험합니다.

## 실행
`index.html`을 내려받아 더블클릭하면 됩니다. 설치나 인터넷 연결이 필요 없는 단일 파일입니다.

## 조작
| 동작 | PC | 모바일 |
|---|---|---|
| 이동 | W A S D / 방향키 | 왼쪽 화면 끌기 |
| 시점 | 마우스 (잠금이 안 되면 우클릭 드래그) | 오른쪽 화면 끌기 |
| 공격 (누르고 있으면 연속) | 좌클릭 / J | 큰 버튼 |
| 회피 | Space | 발 모양 버튼 |
| 기술 (직업마다 다름) | 1 / 2 | 작은 버튼 2개 |
| 궁극기 (레벨 5부터) | 3 | 금색 테두리 버튼 |
| 가방 / 특성 / 의뢰 | I / T / Q | 가방 버튼 |
| 물약 / 대화 | R / F | 물약 버튼 / 화면 버튼 |
| 확대·축소 / 일시 정지 | 휠 / Esc, P | - / Ⅱ |

맞기 직전에 구르면 **완벽 회피**가 되어 적이 잠시 느려지고, 공격이 모두 치명타가 됩니다. 난이도(쉬움·보통·어려움)는 새로 시작할 때 고르고 일시 정지 화면에서 바꿀 수 있습니다.

재의 군주를 쓰러뜨리면 마을 북문 밖 **시련의 제단**이 열립니다. 적이 끝없이 몰려오는 시련과, 쓰러뜨린 보스를 1~10단계로 다시 겨루는 **기억의 결투**를 할 수 있고 져도 잃는 것이 없습니다.

전체 지도는 `M` 키(휴대폰은 가방 버튼 → 지도)로 엽니다. 마을은 전투 중만 아니면 어디서나, 다른 지점은 모닥불 옆에서 빠르게 이동할 수 있습니다. 대장간에서는 같은 등급 장비 3개를 한 단계 높은 장비 1개로 합성합니다.

저장은 브라우저에 보관됩니다. 다른 기기로 옮기거나 백업하려면 일시 정지 → **저장 백업·옮기기**에서 코드나 파일로 내보내고, 새 기기의 첫 화면에서 **저장 불러오기**를 누르세요.

직업은 마을 모닥불에서 바꿀 수 있습니다. 화질, 음량, 시점 감도와 거리는 일시 정지 화면에서 조절합니다. 느리면 화질을 '낮음'으로 바꾸세요.

### 휴대폰에서 앱처럼 하기
공개 주소를 연 뒤 브라우저 메뉴에서 **홈 화면에 추가**를 누르면 앱처럼 열리고, 한 번 연 뒤에는 인터넷이 없어도 실행됩니다. 일시 정지 화면에서 전체 화면, 버튼 크기, 진동, 시점 자동 회전을 바꿀 수 있습니다.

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
| `src/world.js` / `src/dungeon.js` / `src/snow.js` / `src/fire.js` / `src/star.js` | 마을·들판 / 납골당 / 서리 고개 / 잿불 협곡 / 별무덤 |
| `src/save.js` | 저장 백업(코드·파일), 불러온 내용 검사 |
| `src/wilds.js` | 지역 전용 몬스터(늑대·골렘·전갈·딱정벌레)의 모양과 공격 |
| `src/phone.js` | 휴대폰 기능(전체 화면, 진동, 버튼 크기, 시점 자동 회전, 홈 화면 앱) |
| `sw.js`, `manifest.webmanifest`, `icons/` | 공개 주소에서 홈 화면 앱과 오프라인 실행에 쓰는 파일 |
| `src/altar.js` | 시련의 제단 화면(끝없는 시련 · 기억의 결투)과 기록 |
| `src/style.css` | 화면 색·크기·배치. 창·버튼 색은 맨 위 `:root`에서 한 번에 바꿉니다 |
| `src/map.js` | 전체 지도(양피지 그림). 장소 이름과 표식은 `places`에서 바꿉니다 |
| `src/icons.js` | 장비·기술·단추 그림. 장비는 단계가 모양을, 등급이 색을 정합니다 |
| `src/portrait.js` | 대화창 초상화와 가방의 주인공 그림(3D 인물을 찍어서 사용) |
| `assets/fonts/` | 글꼴 원본. 빌드할 때 게임에 나오는 글자만 골라 넣습니다 |
| `src/guide.js` | 조작 안내와 도움말 |
| `src/trial.js` | 시련의 제단 (단계별 적 구성, 보상) |
| `src/panel.js` / `src/smith.js` / `src/options.js` | 가방·특성·의뢰 화면 / 대장간(강화·합성·사고팔기) / 설정 |
| `src/music.js` / `src/audio.js` | 배경음악 / 효과음 |
| `src/characters.js` / `src/props.js` | 캐릭터 / 건물·소품 모델 |
| `src/main.js` | 게임 진행, 카메라, 저장 |

`npm test`는 봇이 들판, 납골당, 서리 고개, 새 몬스터, 시련의 제단, 잿불 협곡, 별무덤을 차례로 플레이하는 자동 테스트입니다. (Playwright 필요)

## 에셋
- 해골 모델·애니메이션: [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0), Kay Lousberg, CC0 (`assets/LICENSE-KayKit.txt`)
- 마을 건물·던전·슬라임·박쥐·비룡: [Quaternius](https://quaternius.com) Medieval Village / Modular Dungeon / Animated Monster Pack, CC0 (`assets/LICENSE-Quaternius.txt`)
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard)와 [고운바탕](https://github.com/yangheeryu/Gowun-Batang)에서 필요한 글자만 추린 것, SIL OFL 1.1 (`assets/LICENSE-Pretendard.txt`, `assets/LICENSE-GowunBatang.txt`)
- 3D 엔진: [Three.js](https://threejs.org), MIT
- 주인공·NPC·지형·폐허·효과음·배경음악·화면 아이콘: 코드로 직접 제작
