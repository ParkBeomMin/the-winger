// 일본어판 빌드: 원본 JS의 한글 리터럴을 일본어 번역본(ja/map_ja_*.json)으로 바꿔 ja/ 에 써요
// 사용: node tools/i18n/build_ja.js <레포 루트>
// 새 한국어 문자열이 생기면 "missing" 목록에 나와요. ja/items.json 갱신 → 번역(GUIDE_JA.md) → ja/merge.js 순서로 맵을 채워요.
const fs = require("fs"), path = require("path"), { scan } = require("./tok.js");
const ROOT = process.argv[2], OUT = path.join(ROOT, "ja");
const map = JSON.parse(fs.readFileSync(path.join(__dirname, "ja", "map_ja_js.json")));
const htmlMap = JSON.parse(fs.readFileSync(path.join(__dirname, "ja", "map_ja_html.json")));
// 중국어판처럼 share.js·ach.js도 번역본을 따로 둬요 (T(ko, en)의 한국어 자리를 일본어로)
const TRANSLATE = ["data.js", "match.js", "minigames.js", "events.js", "stories.js", "life.js", "world.js", "game.js", "cloud.js", "online.js", "nav.js", "ads.js", "share.js", "ach.js"];
fs.mkdirSync(OUT, { recursive: true });
const missing = [];
for (const f of TRANSLATE) {
  let src = fs.readFileSync(path.join(ROOT, f), "utf8");
  for (const t of scan(src).slice().reverse()) {
    const rep = map[t.raw];
    if (rep == null) { missing.push(`${f}: ${t.raw.slice(0, 80)}`); continue; }
    src = src.slice(0, t.s) + rep + src.slice(t.e);
  }
  const R = (a, b) => { if (!src.includes(a)) { missing.push(`${f}: special not found: ${a.slice(0, 70)}`); return; } src = src.split(a).join(b); };
  if (f === "game.js") {
    R(`const SAVE_KEY = "w2-save-v1", HOF_KEY = "w2-hof-v1", TIP_KEY = "w2-tips";`, `const SAVE_KEY = "w2ja-save-v1", HOF_KEY = "w2ja-hof-v1", TIP_KEY = "w2ja-tips";`);
    // 한국 이름은 가타카나라 성과 이름 사이를 띄워요 (라이벌 이름 만들기가 공백으로 성을 찾아요)
    R(`return origin === "kr" ? pick(KR_SUR) + pick(KR_GIVEN)`, `return origin === "kr" ? pick(KR_SUR) + " " + pick(KR_GIVEN)`);
    src = src.replace(/function shortName\(n\) \{ return n\.length > 7 \? n\.slice\(0, 7\) \+ "…" : n; \}/, `function shortName(n) { return n.length > 10 ? n.slice(0, 10) + "…" : n; }`);
    R(`window.open(window.W2_LANG === "en" ? "privacy.html#en" : "privacy.html", "_blank")`, `window.open("privacy.html#en", "_blank")`);
  }
  // 칭호 난이도 표기는 게임 난이도(むずかしい)와 달리 한자로 써요
  if (f === "ach.js") R(`T("むずかしい", "Hard")`, `T("難しい", "Hard")`);
  // 일본 이름은 성이 앞에 와요
  if (f === "game.js") R(` : NAME_POOL[origin] ? pick(`, ` : origin === "jp" ? pick(NAME_POOL.jp[1]) + " " + pick(NAME_POOL.jp[0]) : NAME_POOL[origin] ? pick(`);
  if (f === "world.js") {
    R(`nat === "kr" ? pick(KR_SUR) + pick([...KR_GIVEN, ...KR_GIVEN2])`, `nat === "kr" ? pick(KR_SUR) + " " + pick([...KR_GIVEN, ...KR_GIVEN2])`);
    // 일본 선수는 일본식으로 성 → 이름 (예: 佐藤 悠斗)
    R(`: pick(NAME_POOL[nat][0]) + " " + pick(NAME_POOL[nat][1]);`, `: nat === "jp" ? pick(NAME_POOL[nat][1]) + " " + pick(NAME_POOL[nat][0]) : pick(NAME_POOL[nat][0]) + " " + pick(NAME_POOL[nat][1]);`);
  }
  if (f === "cloud.js") R(`const FB_KEY = "winger2_fb2", CLOUD_SIG = "winger2_cloudsig2"`, `const FB_KEY = "winger2ja_fb", CLOUD_SIG = "winger2ja_cloudsig"`);
  if (f === "ach.js") R(`const ACH_PFX = window.W2_LANG === "en" ? "w2en-" : "w2-";`, `const ACH_PFX = "w2ja-";`);
  if (f === "share.js") {
    R(`const GAME_URL = "https://parkbeommin.github.io/the-winger/" + (window.W2_LANG === "en" ? "en/" : "");`, `const GAME_URL = "https://parkbeommin.github.io/the-winger/ja/";`);
    R(`loadImg(window.W2_LANG === "en" ? "assets/qr-en.png" : "assets/qr-ko.png")`, `loadImg("assets/qr-ja.png")`);
    R(`a.href = window.W2_LANG === "en" ? "privacy.html#en" : "privacy.html";`, `a.href = "privacy.html#en";`);
  }
  if (f === "online.js") {
    // 운영 공지·피버는 한국어/영어로만 쓰니 일본어판에선 영어가 있으면 영어로 보여 줘요 (중국어판과 같음)
    R(`(window.W2_LANG === "en" && o.title_en)`, `(o.title_en)`);
    R(`(window.W2_LANG === "en" && o.note_en)`, `(o.note_en)`);
    R(`window.W2_LANG === "en" && n.title_en ?`, `n.title_en ?`);
    R(`lang: window.W2_LANG === "en" ? "en" : "ko"`, `lang: "ja"`);
  }
  src = src.split(`"ko-KR"`).join(`"ja-JP"`);
  fs.writeFileSync(path.join(OUT, f), src);
}
fs.writeFileSync(path.join(OUT, "ja-patch.js"), `"use strict";\nfunction josa(w) { return String(w); }\n`);
// index.html
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const parts = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/);
for (let i = 0; i < parts.length; i += 2) {
  let p = parts[i];
  for (const [ko, ja] of Object.entries(htmlMap).sort((a, b) => b[0].length - a[0].length)) p = p.split(ko).join(ja);
  parts[i] = p;
}
html = parts.join("");
const H = (a, b) => { if (!html.includes(a)) { missing.push(`index.html: special not found: ${a.slice(0, 70)}`); return; } html = html.replace(a, b); };
H(`<html lang="ko">`, `<html lang="ja">`);
html = html.replace(/<head>/, `<head>\n<base href="../" />\n<script>window.W2_LANG = "ja";</script>`);
html = html.replace(/<script src="([a-z-]+)\.js(\?v=[^"]*)?"><\/script>/g, (m, n, v) => TRANSLATE.includes(n + ".js") ? `<script src="ja/${n}.js${v || ""}"></script>` : m);
html = html.replace(/(<script src="ja\/share\.js[^"]*"><\/script>)/, `<script src="ja/ja-patch.js"></script>\n$1`);
H(`<link rel="manifest" href="manifest.webmanifest" />`, `<link rel="manifest" href="ja/manifest.webmanifest" />`);
html = html.replace(`<meta property="og:image" content="https://parkbeommin.github.io/the-winger/assets/og.jpg" />\n<meta property="og:locale" content="ko_KR" />`, `<meta property="og:image" content="https://parkbeommin.github.io/the-winger/assets/og-ja.jpg" />\n<meta property="og:locale" content="ja_JP" />`);
if (!html.includes("og-ja.jpg")) missing.push("index.html: og image not replaced");
html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="https://parkbeommin.github.io/the-winger/ja/"`);
// 구글 글꼴(Jua, Gowun Dodum)에 가나가 없어 일본어 시스템 글꼴로 받쳐요. 글꼴 로딩이 화면을 막지 않게.
H(`family=Jua&family=Gowun+Dodum&display=swap" rel="stylesheet" />`, `family=Jua&family=Gowun+Dodum&display=swap" rel="stylesheet" media="print" onload="this.media='all'" />`);
H(`</style>`, `\n/* 日本語 글꼴 */\nbody,input,textarea,select{font-family:"Gowun Dodum","Hiragino Kaku Gothic ProN","Hiragino Sans","Yu Gothic UI","Yu Gothic","Meiryo","Noto Sans JP","Noto Sans CJK JP",sans-serif}\nh1,h2,h3,h4,b,.btn,button{font-family:"Jua","Hiragino Maru Gothic ProN","Hiragino Kaku Gothic ProN","Yu Gothic UI","Meiryo","Noto Sans JP",sans-serif}\n.ai-note{font-size:.72rem;opacity:.7;margin:-4px 0 10px}\n/* 가타카나 제목이 좁은 폰에서 두 줄로 갈라지지 않게 */\n.title-box .hero-txt h1{font-size:min(40px,10.5vw);white-space:nowrap}\n/* 상단 메뉴 8칸: 가나 4글자가 잘리지 않게 */\n.hud-btns button{font-size:.55rem;letter-spacing:-.05em}\n/* 이벤트 버튼까지 9칸이면 두 줄로 */\n.hud-btns:has(button:nth-child(9)){grid-template-columns:repeat(5,1fr)}\n.hud-btns:has(button:nth-child(9)) button{font-size:.66rem;letter-spacing:0}\n</style>`);
// AI 번역 표시 (타이틀)
html = html.replace(/(<p class="desc">[\s\S]*?<\/p>)/, `$1\n      <p class="ai-note">※ 日本語版はAIによる翻訳です。おかしな表現があればお知らせください。</p>`);
fs.writeFileSync(path.join(OUT, "index.html"), html);
const man = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
Object.assign(man, { name: "ザ・ウインガー2：ライバル", short_name: "ザ・ウインガー2", description: "運命のライバルと一緒に成長するサッカー選手育成ゲーム。ユースからバロンドールまで。", start_url: "./?src=pwa", scope: "./", lang: "ja" });
man.icons = man.icons.map((i) => ({ ...i, src: "../" + i.src }));
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify(man, null, 2));
console.log("missing", missing.length); missing.slice(0, 40).forEach((m) => console.log(" ", m));
// 남은 한글 검사 (주석, josa 인자, 정규식 제외)
for (const f of [...TRANSLATE, "index.html"]) {
  const s = fs.readFileSync(path.join(OUT, f), "utf8");
  const left = [...s.matchAll(/[^\n]{0,30}[\uac00-\ud7a3][^\n]{0,30}/g)].map((m) => m[0]).filter((l) => !/josa\(|charCodeAt|\/\/|\/\*|^\s*\*|\.test\(|\/[^/]*\|[^/]*\//.test(l));
  if (left.length) console.log("LEFT", f, left.length, left.slice(0, 4));
}
