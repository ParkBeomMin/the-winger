# AGENTS.md · 더 윙어 2 : 라이벌 (the-winger)

이 파일을 먼저 읽는다. 다른 기기나 다른 AI가 이 게임을 이어받을 때 필요한 것만 모았다.

## 한 줄 소개
운명의 라이벌과 함께 15세 유스부터 은퇴까지 크는 축구선수 육성 브라우저 게임. 빌드 도구 없는 정적 HTML/바닐라 JS 한 페이지 앱이다.

## 링크
- 라이브(한국어): https://parkbeommin.github.io/the-winger/
- 라이브(영어): https://parkbeommin.github.io/the-winger/en/
- 라이브(중국어 간체): https://parkbeommin.github.io/the-winger/zh/
- 라이브(일본어): https://parkbeommin.github.io/the-winger/ja/
- 운영 페이지: https://parkbeommin.github.io/the-winger/admin.html (관리자 구글 계정 로그인 필요)
- 레포(public, GitHub Pages가 main 루트를 그대로 띄움): https://github.com/ParkBeomMin/the-winger
- 이 레포가 원본이자 배포 레포다. 루트의 웹 파일이 곧 라이브 사이트이고, 여기에 도구(`tools/`), 그림 원본(`art-src/`), 문서(`docs/`)를 같이 둔다.

## 원본과 작업 위치 (중요)
- 이 public 레포 main이 원본이다. 작업 전에 항상 `git pull`부터 한다.
- 로컬 작업 사본(Aside 맥): `/Users/bmpark/.aside/u/0/repos/the-winger-2`
- 2026-12-03 기준으로 배포 작업은 아직 Aside 세션 폴더 `sessions/2026-11-19_cu27rXLdcIKQzzfz/artifacts/the-winger`에서 GitHub 웹 업로드로 하고 있다. 그쪽에서 배포한 뒤에는 이 레포를 pull해서 맞춘다.
- 운영 문서(통계 수집, 홍보, 운영 페이지 사용, 계정·보안 메모)는 공개 레포에 두지 않는다. 옵시디언 볼트 `범민/Projects/the-winger-2/운영/`에 있다.

## 폴더 지도
| 경로 | 내용 |
|-|-|
| 루트의 `*.html`, `*.js`, `sw.js`, `manifest.webmanifest` | 배포되는 게임 전체 (Pages 루트) |
| `en/` | 영어판. `tools/i18n/build_en.js`가 만든 결과물 + `en-patch.js`. 손으로 고치지 않는다 |
| `zh/` | 중국어(간체)판. 빌더 없이 손으로 맞춘다 (루트를 고치면 zh/*.js에 같은 수정) |
| `ja/` | 일본어판. `node tools/i18n/build_ja.js .`가 만든 결과물(번역 맵 `tools/i18n/ja/map_ja_*.json`, 가이드 `tools/i18n/GUIDE_JA.md`). 손으로 고치지 않는다 |
| `assets/` | 배포용 그림(webp/png), `crests/` 구단 엠블럼, `faces/` 초상화 |
| `art-src/` | 그림 원본(배포 전 큰 파일): `raw`, `raw_alt`, `crests_raw`, `crests_raw_alt`, `faces_raw` |
| `tools/i18n/` | 영어판 추출·번역·빌드 도구와 번역 맵(`map_js.json`, `map_html.json`, `manual*.json`) |
| `tools/sim.js` | 헤드리스 커리어 시뮬레이터 (현재 코드와 안 맞음, `docs/OPEN_ISSUES.md`) |
| `tools/ops/ga-collect.js` | GA4 통계 수집기 (Aside REPL 전용) |
| `docs/` | 아래 문서 목록 |

### 루트 웹 파일별 역할 (index.html 로드 순서)
| 파일 | 역할 |
|-|-|
| `ads.js` | GA4(G-BN3LZG4ZSS), 애드센스 하단 배너(the-winger-bottom), H5 전면 광고(adBreak), 광고 문의 하우스 배너. 실서비스 주소에서만 켜짐 |
| `data.js` | 상수와 데이터, `VERSION` 문자열, 번역 도우미 `T()` 예비 정의 |
| `avatar.js` | 캔버스 아바타 그리기 |
| `match.js` | 2D 경기 화면, 효과음(Sfx), 리플레이 |
| `sound.js` | WebAudio 배경음악과 관중 소리 (외부 파일 없음) |
| `minigames.js` | 포지션별 승부처 미니게임(슈팅, 침투 패스, 1:1 돌파, 태클, PK) |
| `events.js` | 선택형 이벤트와 상황 이벤트 |
| `stories.js` | 선택형 이벤트 추가분(v2.15.0), 문구 3가지, 최근 이벤트 기록, 앞선 답을 기억하는 이야기 |
| `life.js` | 명성 등급, 상점, 감독 신뢰, 계약 |
| `world.js` | 리그 세계(12개 리그 120개 구단, 1부·2부, 승강), 대륙컵, 월드컵, 이적, 성장·노쇠 |
| `engine.js` | 경기 엔진 v5: 액션 단위 시뮬레이션(패스·드리블·태클·슈팅을 위치와 능력치로 판정) |
| `game.js` | 게임 본체: 화면 흐름, 저장, 시즌 결산, 발롱도르, 명예의 전당 표시, 오류 수집 |
| `cloud.js` | Firebase 익명/구글 로그인, 클라우드 저장, 8자리 기기 이전 코드 |
| `online.js` | 피버 타임, 공지, 세계 명예의 전당, 주간 랭킹과 보상, 광고 문의 |
| `nav.js` | 브라우저·안드로이드 뒤로가기 처리 |
| `share.js` | PWA 설치, 공유, 개인정보처리방침 링크, `T(ko, en)` |
| `ach.js` | 시즌 감독 목표, 업적, 출석, 칭호 |
| `admin.html`, `admin.js` | 운영 페이지: 피버·공지 등록/삭제, 명예의 전당 정리, 문의함 |
| `sw.js` | 서비스워커 (HTML 네트워크 우선, 스크립트는 `?v=` 기준 캐시) |
| `privacy.html`, `manifest.webmanifest` | 개인정보처리방침, PWA |

## 로컬 실행
```bash
python3 -m http.server 8767   # 레포 루트에서
# http://localhost:8767/  (광고·GA는 실서비스 주소에서만 켜져서 로컬에선 꺼짐)
```
- 포트 8765는 이 맥에서 다른 서비스(자동화 브리핑)가 쓰고 있었다. 다른 포트를 쓴다.
- 저장 데이터는 localStorage `w2-save-v1`. 테스트 세이브를 넣을 때 이 키를 쓴다.

## 버전 올리는 법
1. `index.html`의 스크립트 쿼리 `?v=X.Y.Z`를 모두 새 번호로 바꾼다 (캐시 무효화의 실제 기준). v2.7.8부터 `data.js`의 `VERSION`은 이 `?v=` 값을 읽어서 표시한다.
2. 영어판을 다시 빌드한다: `node tools/i18n/build_en.js .` (인자는 레포 루트). `en/`의 `?v=`도 같이 바뀌는지 확인. 주의: v2.7.8에서 `VERSION` 정의가 바뀐 뒤 이 레포의 `build_en.js`는 그 줄을 못 찾아 실패할 수 있다 (`docs/OPEN_ISSUES.md`).
3. 일본어판도 다시 빌드한다: `node tools/i18n/build_ja.js .`. `missing`에 새 한국어 문자열이 나오면 `node tools/i18n/ja_extract.js`로 items.json을 다시 뽑고, 빠진 것만 GUIDE_JA.md대로 번역해 `tools/i18n/ja/out_N.json`으로 넣은 뒤 `node tools/i18n/ja/merge.js` → 다시 빌드.
4. `docs/CHANGELOG.md`에 한 줄 추가.

## 반드시 지킬 규칙
- **질문에는 답과 제안 먼저.** 사용자가 "되어 있지?", "~하면 어때?"처럼 물으면 바로 고쳐서 배포하지 않는다. 답하고 제안한 뒤, 분명한 승인("응", "ㄱㄱ")이 오면 만든다. 짧은 승인이 여러 항목을 묶어 승인하는 경우가 많으니, 숫자나 밸런스 값은 배포 전에 다시 확인한다.
- **배포는 승인 후에만.** 배포하면 라이브 URL의 파일에서 버전 문자열을 확인한다 (`docs/DEPLOY.md`).
- **폰 너비로 확인.** 버그 제보는 주로 삼성 브라우저 폰 캡처로 온다. 고쳤다고 하기 전에 같은 화면을 폰 너비(약 360~412px)로 확인한다. 하단 광고 띠가 화면을 가리는지도 본다.
- **테스트가 라이브 Firestore에 쓰지 않게.** `w2hof`(세계 명예의 전당), `w2notices`, `w2fever`, `w2saves`, `w2transfers`, `w2contact`는 실서비스 데이터다. 테스트 전에 `window.fetch`를 가로채 가짜 응답을 주거나 쓰기를 막는다. 나중에 지우는 방식에 기대지 않는다.
- **한국어판과 영어판을 같이.** 기능을 바꾸면 영어판을 다시 빌드해 `en/`도 같이 배포한다. 새 한국어 문자열이 번역 맵에 없으면 빌드가 누락 목록을 출력한다.
- **그림은 자체 제작만.** 일러스트, 엠블럼, 초상화는 Muse/이미지 생성으로 만든 것이다. 실제 구단 이름·엠블럼·선수 이름을 쓰지 않는다.
- **비밀값은 레포에 넣지 않는다.** 관리자 계정, Firebase 콘솔 권한, 애드센스 계정 정보는 여기 없다. 웹에 들어 있는 Firebase 브라우저 API 키(`cloud.js`)는 공개용 키이고 도메인 제한이 걸려 있다.
- 사용자에게 보이는 문장에 em dash(긴 줄표)를 쓰지 않는다. 사용자와는 한국어로 대화한다.
- 결정된 것(`docs/DECISIONS.md`)을 다시 제안하지 않는다. 예: "선호 역할" 기능은 거절됨.

## 문서 목록
- `docs/DEPLOY.md`: 배포 절차, 확인 방법, 동기화
- `docs/ARCHITECTURE.md`: 모듈 구조, 저장 키, Firestore 컬렉션, 관리자 페이지, GA/광고
- `docs/GAME_DESIGN.md`: 게임 규칙과 시스템 요약
- `docs/DECISIONS.md`: 사용자가 정한 것과 그 이유
- `docs/CHANGELOG.md`: 버전 기록 (public 레포 커밋 메시지 기준)
- `docs/OPEN_ISSUES.md`: 코드와 밸런스의 열린 문제
- 운영 문서(레포 밖): 옵시디언 `범민/Projects/the-winger-2/운영/` (OPS.md 통계·홍보·운영 페이지, 운영 메모의 보안·광고·결정 대기)
