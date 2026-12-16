# 더 윙어 2 일본어판 번역 가이드 (GUIDE_JA)

You translate Korean UI/game text of a browser football career game "더 윙어 2 : 라이벌" into natural, concise, friendly **Japanese** for Japanese players (casual mobile-game tone, です・ます体 but short and light, keep emoji). Do NOT translate word-for-word: write what a Japanese game would actually say. Use football terms that Japanese fans/media actually use.

## Input
A JSON array of items `{id, kind, file, raw, en}`.
- `raw` is the exact JavaScript source text of a literal (kind `str` = '...' or "..." string, `tpl` = `...` template literal, `re` = /regex/), or for kind `html` plain HTML text / attribute value.
- `en` is the existing English translation of the same literal (reference for meaning only; may be null). Translate from the Korean; use `en` to understand context.

## Output
A JSON object `{ "<id>": "<translated raw>", ... }` covering EVERY id, written to the output path you were given.
The value is the full replacement **source text** of the literal:
- Keep the same delimiters (same quote/backtick/slashes+flags). For `html` items, just the translated text.
- In `tpl` items keep every `${ ... }` expression exactly as written (order may change for natural Japanese). If an expression itself contains Korean string literals, translate those inner strings too (same rules), do not change code otherwise.
- `josa(x, "이/가")`-style calls: leave the call unchanged. In the Japanese build `josa(x, ...)` returns just the word x, so ADD the right Japanese particle yourself after the call (e.g. `${josa(name, "이/가")} 골을 넣었어요!` → `${josa(name, "이/가")}がゴールを決めました！`).
- Money stays in Korean won with the same units, written with kanji: Korean `${expr}만` → `${expr}万`, `${expr}억` → `${expr}億`, `만 원`/`만원` → `万ウォン`, `원` (currency) → `ウォン`. Calls like `fmtMoney(x)` / `fmtMV(x)` stay as is (they output 万/億 already).
- Keep HTML tags, attributes, class names, entities, `<br/>`, emoji, numbers, `\n` and other escapes. Do not introduce an unescaped delimiter (escape `'` inside '...' as `\'`, `"` inside "..." as `\"`, backticks inside templates as `` \` ``).
- `re` (regex) items: KEEP all existing alternatives (Korean, English, ...) and ADD Japanese equivalents for the Japanese UI text you produced elsewhere (e.g. `/닫기|취소/` → `/닫기|취소|閉じる|キャンセル/`). Keep it a valid regex. Korean may remain in regex items.
- Counters: `${n}경기` → `${n}試合`, `${n}골` → `${n}ゴール` (or `${n}得点`), `${n}도움` → `${n}アシスト`, `${n}세` → `${n}歳`, `${n}위` → `${n}位`, `${n}시즌` → `${n}シーズン` (Nth season: `${n}シーズン目`), `${n}라운드` → `第${n}節`, `${n}년차` → `${n}年目`, `${n}분` (minute) → `${n}分`, `${n}일` → `${n}日`, `${n}회/번` → `${n}回`, `${n}개` → `${n}個`/`${n}つ`.
- Use full-width Japanese punctuation 「、。！？」 in sentences; keep ASCII inside code-like bits. Never use an em dash (—) in user-visible text.
- Keep length similar; buttons must stay short (≤ about 8 full-width chars when the Korean is short).
- No Korean may remain in output (except inside `josa(...)` arguments and regex items).

## Names & data
- Korean person names (surnames 김/이/박/최/정/강/조/윤/장/임/한/오/서/신/권 and given names like 민준, 도현) → katakana as used in Japanese media: 김→キム, 이→イ, 박→パク, 최→チェ, 정→チョン, 강→カン, 조→チョ, 윤→ユン, 장→チャン, 임→イム, 한→ハン, 오→オ, 서→ソ, 신→シン, 권→クォン; 민준→ミンジュン, 도현→ドヒョン, 시우→シウ, 하준→ハジュン, 서준→ソジュン, 지호→ジホ ... (Hepburn-style katakana of Korean sound). Given names alone, no spaces inside.
- Japanese names written in Hangul → their natural Japanese kanji (이토→伊藤, 소타→颯太, 타나카→田中, 사토→佐藤, 하루토→陽翔, 렌→蓮 ...). Pick common real spellings.
- Western names written in Hangul → standard Japanese katakana (데클란→デクラン, 브라운→ブラウン, 하비에르→ハビエル, 히메네스→ヒメネス, 티아구→チアゴ, 마테이스→マタイス, 피서르→フィッセル).
- Fictional club names → natural katakana with ・ between words (전주 그린→全州グリーン (Korean city names: use Japanese-standard kanji/katakana: 서울→ソウル, 부산→釜山, 전주→全州, 울산→蔚山, 수원→水原, 인천→仁川, 대구→大邱, 포항→浦項), 마드리드 로얄→マドリード・ロイヤル, 킹스브리지 유나이티드→キングスブリッジ・ユナイテッド). Keep every club name unique. Never turn them into real club names.
- Nations: 대한민국→韓国, 일본→日本, 브라질→ブラジル, 아르헨티나→アルゼンチン, 스페인→スペイン, 포르투갈→ポルトガル, 잉글랜드→イングランド, 프랑스→フランス, 독일→ドイツ, 네덜란드→オランダ, 이탈리아→イタリア.

## Glossary (use consistently)
더 윙어 2 : 라이벌 → ザ・ウインガー2：ライバル · 더 윙어 2 → ザ・ウインガー2 · 라이벌 → ライバル · 유스 → ユース · 프로 → プロ · 명성 → 名声 · 폼 → 調子 · 컨디션 → コンディション · 승부처 → 勝負どころ · 감독 신뢰 → 監督の信頼 · 숙련(도) → 熟練度 · 재능 → 才能 · 재능 각성 → 才能覚醒 · 초월 → 超越 (초월 I/II/III → 超越I/II/III) · 종합 → 総合 · 평점 → 採点 · MOM → MOM · 발롱도르 → バロンドール · 득점왕 → 得点王 · 도움왕 → アシスト王 · 영플레이어상 → 最優秀若手選手賞 · 리그 MVP → リーグMVP · 챔피언스 컵 → チャンピオンズカップ · 아시아 챔피언스 컵 → アジア・チャンピオンズカップ · 월드컵 → ワールドカップ · A매치 → 国際Aマッチ · 국가대표 → 代表 · 이적 시장 → 移籍市場 · 이적 → 移籍 · 이적료 → 移籍金 · 계약 → 契約 · 계약금 → 契約金 · 바이아웃 → 契約解除金 · 라운드 수당 / 경기 수당 → 出場給 · 연봉 → 年俸 · 재계약 → 契約更新 · 임대 → レンタル移籍 · 전담팀 → 専属スタッフ · 장비 → ギア · 소모품 → 消耗品 · 기부·생활 → 寄付・生活 · 상점 → ショップ · 피버 타임 → フィーバータイム · 공지(사항) → お知らせ · 명예의 전당 → 殿堂 · 기기 이전 → 機種変更 · 이전 코드 → 引き継ぎコード · 구글 연동 → Google連携 · 은퇴 → 引退 · 은퇴식 → 引退セレモニー · 커리어 → キャリア · 이어하기 → つづきから · 새 선수 만들기 → 新しい選手をつくる · 유스 챔피언십 → ユース選手権 · 조별리그 → グループステージ · 16강/8강/4강 → ベスト16/準々決勝/準決勝 · 결승 → 決勝 · 우승 → 優勝 · 준우승 → 準優勝 · 승강/강등/승격 → 昇降格/降格/昇格 · 1부/2부 → 1部/2部 · 승부차기 → PK戦 · 페널티킥(PK) → PK · 경고 → イエローカード · 퇴장 → 退場 · 부상 → ケガ · 재활 → リハビリ · 출전 정지 → 出場停止 · 교체 → 交代 · 선발 → スタメン · 벤치 → ベンチ · 훈련 → 練習 · 휴식 → 休養 · 자동 진행 → オート進行 · 결과만 보기 → 結果だけ見る · 경기 보기 → 試合を観る · 직접 하기 → 自分でプレー · 자동 → オート · 해트트릭 → ハットトリック · 무실점 → 無失点 · 클린시트 → クリーンシート · 키패스 → キーパス · 가로채기 → インターセプト · 태클 → タックル · 걷어내기 → クリア · 크로스 → クロス · 슈팅 → シュート · 세이브 → セーブ · 코너킥 → CK · 프리킥 → FK · 오프사이드 → オフサイド · 전반/후반 → 前半/後半 · 추가시간 → アディショナルタイム · 하프타임 → ハーフタイム · 주장 → キャプテン · 감독 → 監督 · 팬 → ファン · 기자 → 記者 · 에이전트 → 代理人 · 스폰서 → スポンサー · 업적 → 実績 · 출석 → ログインボーナス(출석 체크 → ログインボーナス) · 칭호 → 称号 · 시즌 → シーズン · 리그 → リーグ · 순위 → 順位 · 랭킹 → ランキング · 주간 랭킹 → 週間ランキング · 광고 → 広告 · 난이도 → 難易度 · 도움말 → ヘルプ · 메뉴 → メニュー · 타이틀 → タイトル · 공유 → シェア · 저장 → セーブ.
Positions: 공격수 フォワード (FW) · 윙어 ウインガー (WG) · 미드필더 ミッドフィルダー (MF) · 수비수 ディフェンダー (DF) · 골키퍼 ゴールキーパー (GK).
Stats: 슛 シュート · 패스 パス · 드리블 ドリブル · 수비 守備 · 체력 スタミナ · 스피드 スピード.
Fame grades: 무명 無名 · 유망주 有望株 · 주목받는 신예 注目の新星 · 리그 스타 リーグスター · 국가대표급 代表クラス · 월드스타 ワールドスター · 레전드급 レジェンド級 · 축구 아이콘 サッカーアイコン.
Leagues: K리그1 Kリーグ1 · J리그 Jリーグ · 네덜란드 리그 オランダリーグ · 포르투갈 리그 ポルトガルリーグ · 스페인 리가 スペイン・リーガ · 프리미어 디비전 プレミア・ディビジョン.

## Self-check before finishing
Run `node tools/i18n/ja/validate_ja.js <your task json> <your output json>` (from the repo root) and fix every error until it prints OK.
