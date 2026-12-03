# 구조

## 전체
- 정적 HTML + 바닐라 JS. 번들러, 프레임워크, 빌드 단계 없음. `index.html`이 스크립트 16개를 `?v=버전`을 붙여 순서대로 읽는다 (순서는 AGENTS.md 표).
- 모든 스크립트가 전역 스코프를 공유한다. 로드 순서가 중요하다. 예: v2.5.2 장애는 `events.js`가 `T()` 정의 전에 읽혀 이벤트 전체가 멈춘 것이었다. 그래서 `data.js` 맨 위에 `T()` 예비 정의가 있다.
- 번역: `T(한국어, 영어)`로 두 언어를 같이 쓰는 파일(share.js, ach.js 등)은 번역 빌드를 거치지 않는다. 나머지 파일(data, match, minigames, events, life, world, game, cloud, online, nav, ads)은 `tools/i18n/build_en.js`가 한글 리터럴을 번역 맵으로 바꿔 `en/`에 쓴다. 영어판에서는 `window.W2_LANG === "en"`.
- 서비스워커 `sw.js` (캐시 이름 `w2-v1`): 페이지와 매니페스트는 네트워크 우선, 스크립트는 저장본 먼저 + 뒤에서 갱신. 그래서 버전 쿼리를 꼭 올려야 한다.

## 경기 엔진
- `engine.js` v5 (v2.7.0부터): 결과를 미리 정하지 않고, 공을 가진 선수가 매 순간 패스·드리블·슈팅을 고르고 위치(거리·압박·각도)와 능력치로 성공을 굴린다. 경기장 좌표는 105 x 68 m 기준 0~1.
- 모든 경기(내 경기와 다른 구단 경기)가 같은 엔진을 쓴다.
- `match.js`가 2D 화면을 그리고, 승부처가 오면 `minigames.js`의 포지션별 미니게임으로 넘긴다. 미니게임은 실제 시간 기준(v2.4.1에서 120Hz 화면 2배속 버그를 고침).

## 저장 (localStorage)
| 키 | 내용 |
|-|-|
| `w2-save-v1` | 진행 중 세이브 (game.js `SAVE_KEY`) |
| `w2-hof-v1` | 내 기록 명예의 전당, 상위 30개 (`HOF_KEY`) |
| `w2-tips` | 본 도움말 |
| `w2-set`, `w2-mute`, `w2-bgm` | 설정, 소리 |
| `w2-ach`, `w2-daily`, `w2-titles` | 업적, 출석, 칭호 (영어판은 접두사 `w2en-`) |
| `w2-fever`, `w2-fever-seen`, `w2-notices`, `w2-notice-seen` | 피버·공지 캐시와 읽음 표시 |
| `w2-legacy`, `w2-wk-claim` | 주간 랭킹 보상 수령 기록 |
| `winger2_fb2`, `winger2_cloudsig2` | Firebase 로그인 정보, 클라우드 저장 서명 |

세이브는 gzip + base64로 줄여 저장한다. 옛 세이브(2부 리그 이전 등)는 불러올 때 마이그레이션한다 (`world.js`).

## Firebase (프로젝트 TheWinger, ID `fir-test-2e554`)
REST(Firestore `:commit`, `:runQuery`)로 직접 호출한다. 로그인은 익명이 기본, 구글 계정 연동은 선택. Realtime Database는 잠금, Storage는 미사용.

| 컬렉션 | 용도 | 규칙 (확인된 것) |
|-|-|-|
| `w2saves` | 클라우드 세이브 | 본인만 |
| `w2transfers` | 8자리 기기 이전 코드, 24시간 만료 | 만든 사람이 owner |
| `w2hof` | 세계 명예의 전당 | 읽기 공개, 생성은 로그인한 본인 기록만 |
| `w2fever` | 피버 타임 (기간, 반복 매일·매주) | 읽기 공개, 쓰기는 관리자 |
| `w2notices` | 공지 (한/영 제목·본문, 고정) | 읽기 공개, 쓰기는 관리자 |
| `w2contact` | 광고 문의 | 로그인 사용자 쓰기, 관리자만 읽기 |

- 세계 명예의 전당: `hofTop(50)`이 score 내림차순으로 서버에서 가져오고, 화면에서 난이도 배율(쉬움 0.8, 보통 1, 어려움 1.2)을 곱해 다시 정렬한다. v2.7.3에서 50명씩 더보기, 주간 랭킹 탭(`hofWeek`, 필드 `t` 기준)을 넣었다.
- 주간 랭킹 보상 테마는 주 번호 해시로 정해 모든 사용자에게 같다 (8개 테마, 1위/2~3위/4~10위 구간). 보상은 다음 주에 앱을 열면 지난주 기준으로 새 선수에게 들어간다.
- 문서 필드 예(w2hof): uid, name, pos, origin, diff, score, grade, peak, apps, g, a, ballon, trophies, club, rival, face, kit0, v, d, t.
- 보안 규칙 원문은 Firebase 콘솔 Firestore > 규칙에 있다. 이 레포에는 없다.

## 운영 페이지 (admin.html, admin.js)
- 구글 로그인 후 피버 등록/삭제, 공지 등록/삭제(한/영 제목·본문, 상단 고정), 명예의 전당 정리, 광고 문의함을 본다.
- 쓰기 권한은 Firestore 규칙의 관리자 이메일 확인으로 막는다. 관리자 계정 정보는 레포에 없다.
- 게임에는 최대 10분 캐시 뒤 반영된다.
- 공지 입력칸: `#nt-title`, `#nt-title-en`, `#nt-body`, `#nt-body-en`, 고정 `#nt-pin`, 저장 `#nt-save`. 등록 전에 같은 제목 공지가 있는지 먼저 본다.

## 분석과 광고 (ads.js)
- 실서비스 주소(parkbeommin.github.io)에서만 켜진다. `?noga=1`, `?noads=1`로 끌 수 있고, `?adbg=1`은 하단 띠 진단 모드다.
- GA4 측정 ID `G-BN3LZG4ZSS`. 주요 이벤트: game_start, pro_debut, season_end, retire, shop_buy, share, pwa_install, ad_break, js_error(오류 수집).
- 애드센스 하단 배너 슬롯 `4368581183` (the-winger-bottom, 320x50). v2.3.1부터 화면 고정이 아니라 콘텐츠 맨 아래(모바일 고정 광고 정책 때문). 광고가 비면 "광고 문의" 하우스 배너를 띄운다.
- H5 게임 광고 전면 광고(`adNext`, adBreak type next)는 시즌 결산(`season_end`)과 유스 대회 끝 같은 쉬는 지점에서만 부른다. 2초 안에 안 뜨면 기다리지 않고 넘어가고, 뜬 광고는 최대 60초. 애드센스 H5 승인 전에는 아무것도 안 뜬다. 노출 빈도 간격은 코드가 아니라 구글 쪽 설정에 맡긴다.
