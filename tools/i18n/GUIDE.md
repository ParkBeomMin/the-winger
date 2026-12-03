# 더 윙어 2 영어판 번역 가이드

You translate Korean UI/game text of a browser football career game "더 윙어 2 : 라이벌" into natural, concise, friendly **English** (casual game tone, short sentences, keep emoji).

## Input
A JSON array of items `{id, kind, file, raw}`.
- `raw` is the **exact JavaScript source text of a literal** (kind `str` = '...' or "..." string, `tpl` = `...` template literal, `re` = /regex/), or for kind `html` plain HTML text / attribute value.

## Output
Write a JSON object `{ "<id>": "<translated raw>", ... }` covering EVERY id, to the output path you were given.
The value must be the full replacement **source text** of the literal:
- Keep the same delimiters (same opening/closing quote or backtick or slashes+flags). For `html` items, just the translated text (no quotes).
- In `tpl` items keep every `${ ... }` expression **exactly as written** (same code, same order is not required but every one must appear). Exception: if an expression itself contains Korean string literals, translate those inner strings too, following the same rules, but do not change code otherwise.
- `josa(x, "이/가")`-style calls: leave them unchanged (the English build makes josa return just the word).
- Money: Korean `${expr}만` (unit 만원) → `${fmtMoney(expr)}`; `${expr}억` → `${fmtMV(expr)}`. Plain words "만원" etc. → "₩".
- Keep HTML tags, attributes, class names, entities, `<br/>`, emoji, numbers, `\n` and other escape sequences. Do not introduce an unescaped delimiter (escape `'` inside '...' strings as `\'`, `"` inside "..." as `\"`, backticks inside templates as `` \` ``).
- `re` (regex) items: keep the Korean alternatives and ADD English equivalents (e.g. `/닫기|취소/` → `/닫기|취소|Close|Cancel/`). Keep it a valid regex.
- Korean counters after numbers become natural English: `${n}경기` → `${n} games`/`${n} apps` (context), `${n}골` → `${n} goals`, `${n}세` → `age ${n}`, `${n}위` → `#${n}` or `${n}th` (prefer `#${n}`), `${n}시즌` → `Season ${n}`, `${n}라운드`/`R${n}` → `Round ${n}`/`R${n}`.
- Keep length similar; UI buttons must stay short.

## Names & data (data.js items)
- Korean surnames/given names (e.g. "김", "민준") → standard romanization ("Kim", "Minjun"). Given names one word, capitalized.
- Foreign names written in Hangul → their original Latin spelling (데클란→Declan, 브라운→Brown, 하비에르→Javier, 히메네스→Jiménez, 티아구→Tiago, 소타→Sota, 이토→Ito, 마테이스→Matthijs, 피서르→Visser).
- Fictional club names → natural English rendering (전주 그린→Jeonju Green, 마드리드 로얄→Madrid Royal, 바르셀로 블라우→Barcelo Blau, 킹스브리지 유나이티드→Kingsbridge United, 셀타 스카이→Celta Sky). Keep them unique.
- Nations: 대한민국→South Korea, 일본→Japan, 브라질→Brazil, 아르헨티나→Argentina, 스페인→Spain, 포르투갈→Portugal, 잉글랜드→England, 프랑스→France, 독일→Germany, 네덜란드→Netherlands, 이탈리아→Italy.

## Glossary (use consistently)
더 윙어 2 : 라이벌 → The Winger 2: Rival · 라이벌 → Rival · 유스 → Youth · 프로 → Pro · 명성 → Fame · 폼 → Form · 컨디션 → Condition · 승부처 → Key moment · 감독 신뢰 → Coach trust · 숙련(도) → Mastery · 재능 → Talent · 재능 각성 → Talent awakening · 초월 → Transcend (초월 I/II/III → Transcend I/II/III) · 종합 → OVR · 평점 → Rating · MOM → MOTM · 발롱도르 → Ballon d'Or · 득점왕 → Golden Boot · 도움왕 → Assist King · 영플레이어상 → Young Player Award · 리그 MVP → League MVP · 챔피언스 컵 → Champions Cup · 아시아 챔피언스 컵 → Asian Champions Cup · 월드컵 → World Cup · A매치 → international match · 이적 시장 → Transfer window · 이적료 → transfer fee · 계약 → contract · 바이아웃 → release clause · 라운드 수당 → match fee · 재계약 → renewal · 전담팀 → Staff · 장비 → Gear · 소모품 → Consumables · 기부·생활 → Giving & Life · 상점 → Shop · 피버 타임 → Fever Time · 공지(사항) → Notices · 명예의 전당 → Hall of Fame · 이전 코드 → transfer code · 구글 연동 → Google link · 은퇴 → Retirement · 커리어 → Career · 유스 챔피언십 → Youth Championship · 상반기 유스 리그 → Spring Youth League · 조별리그 → Group stage · 4강 → Semi-final · 결승 → Final · 승부차기 → Penalty shoot-out · 경고 → Yellow card · 퇴장 → Sent off · 부상 → Injury · 출전 정지 → Suspension · 교체 → Substitution · 선발 → Starter/starting · 벤치 → Bench · 훈련 → Training · 휴식 → Rest · 자동 진행 → Auto-play · 결과만 보기 → Results only · 경기 보기 → Watch match · 직접 하기 → Manual · 자동 → Auto.
Positions: 공격수 Forward (FW) · 윙어 Winger (WG) · 미드필더 Midfielder (MF) · 수비수 Defender (DF) · 골키퍼 Goalkeeper (GK).
Stats: 슛 Shooting · 패스 Passing · 드리블 Dribbling · 수비 Defense · 체력 Stamina · 스피드 Speed.
Fame grades: 무명 Unknown · 유망주 Prospect · 주목받는 신예 Rising Talent · 리그 스타 League Star · 국가대표급 International Class · 월드스타 World Star · 레전드급 Legend Class · 축구 아이콘 Football Icon.
Leagues: K리그1 K League 1 · J리그 J.League · 네덜란드 리그 Dutch League · 포르투갈 리그 Portuguese League · 스페인 리가 Spanish Liga · 프리미어 디비전 Premier Division.

## Self-check before finishing
Run `node tools/i18n/validate.js <your task json> <your output json>` and fix every error it reports until it prints OK.
