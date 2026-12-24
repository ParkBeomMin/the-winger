// 영어판 빌드: 원본 JS의 한글 리터럴을 번역본으로 바꿔 artifacts/the-winger/en/ 에 써요
const fs = require("fs"), path = require("path"), { scan } = require("./tok.js");
const ROOT = process.argv[2], OUT = path.join(ROOT, "en");
const map = JSON.parse(fs.readFileSync(path.join(__dirname, "map_js.json")));
const htmlMap = JSON.parse(fs.readFileSync(path.join(__dirname, "map_html.json")));
const manual = JSON.parse(fs.readFileSync(path.join(__dirname, "manual.json")));
Object.assign(map, manual);
Object.assign(htmlMap, JSON.parse(fs.readFileSync(path.join(__dirname, "manual_html.json"))));
const TRANSLATE = ["data.js", "match.js", "minigames.js", "events.js", "stories.js", "life.js", "world.js", "game.js", "cloud.js", "online.js", "nav.js", "ads.js"];
fs.mkdirSync(OUT, { recursive: true });
const missing = [];
for (const f of TRANSLATE) {
  let src = fs.readFileSync(path.join(ROOT, f), "utf8");
  const lits = scan(src);
  for (const t of lits.slice().reverse()) {
    // T("한국어", "영어") 안의 한국어는 그대로 둬요(이미 두 언어)
    const before = src.slice(Math.max(0, t.s - 3), t.s);
    if (/T\($/.test(before)) continue;
    const rep = map[t.raw];
    if (rep == null) { missing.push(`${f}: ${t.raw.slice(0, 80)}`); continue; }
    src = src.slice(0, t.s) + rep + src.slice(t.e);
  }
  // 언어 의존 함수와 저장 키
  const R = (a, b) => { if (!src.includes(a)) { missing.push(`${f}: special not found: ${a.slice(0, 60)}`); return; } src = src.split(a).join(b); };
  // VERSION은 data.js가 index.html의 ?v= 값에서 자동으로 읽어요 (v2.7.8부터)
  if (f === "data.js") R(`"César", "Ruiz", "Diego"`, `"César", "Luis", "Diego"`); // 멕시코 이름 루이스. 스페인 성 Ruiz와 한글이 같아요
  if (f === "game.js") {
    R(`const SAVE_KEY = "w2-save-v1", HOF_KEY = "w2-hof-v1", TIP_KEY = "w2-tips";`, `const SAVE_KEY = "w2en-save-v1", HOF_KEY = "w2en-hof-v1", TIP_KEY = "w2en-tips";`);
    src = src.replace(/function fmtMoney\(m\) \{[^\n]*\}/, `function fmtMoney(m) { return m >= 100 ? "₩" + (m / 100).toFixed(m >= 1000 ? 0 : 1) + "M" : "₩" + Math.round(m * 10) + "K"; }`);
    R(`return origin === "kr" ? pick(KR_SUR) + pick(KR_GIVEN)`, `return origin === "kr" ? pick(KR_GIVEN) + " " + pick(KR_SUR)`);
    src = src.replace(/function shortName\(n\) \{ return n\.length > 7 \? n\.slice\(0, 7\) \+ "…" : n; \}/, `function shortName(n) { return n.length > 12 ? n.slice(0, 12) + "…" : n; }`);
  }
  if (f === "world.js") {
    src = src.replace(/const fmtMV = \(v\) => [^\n]*;/, `const fmtMV = (v) => v >= 10 ? "₩" + (v / 10).toFixed(v >= 100 ? 0 : 1) + "B" : "₩" + (v * 100) + "M";`);
    R(`nat === "kr" ? pick(KR_SUR) + pick([...KR_GIVEN, ...KR_GIVEN2])`, `nat === "kr" ? pick([...KR_GIVEN, ...KR_GIVEN2]) + " " + pick(KR_SUR)`);
  }
  if (f === "cloud.js") R(`const FB_KEY = "winger2_fb2", CLOUD_SIG = "winger2_cloudsig2"`, `const FB_KEY = "winger2en_fb", CLOUD_SIG = "winger2en_cloudsig"`);
  src = src.split(`"ko-KR"`).join(`"en-US"`);
  fs.writeFileSync(path.join(OUT, f), src);
}
// 영어판 덧붙임: josa는 단어만, 날짜 형식
fs.writeFileSync(path.join(OUT, "en-patch.js"), `"use strict";\nfunction josa(w) { return String(w); }\n`);
// index.html
let html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const parts = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>)/);
for (let i = 0; i < parts.length; i += 2) {
  let p = parts[i];
  for (const [ko, en] of Object.entries(htmlMap).sort((a, b) => b[0].length - a[0].length)) p = p.split(ko).join(en);
  parts[i] = p;
}
html = parts.join("");
html = html.replace(`<html lang="ko">`, `<html lang="en">`);
html = html.replace(`</style>`, `/* 상단 메뉴 9칸(이벤트 버튼 포함): Career, Notices가 잘리지 않게 */\n.hud-btns button{font-size:.58rem;letter-spacing:-.04em}\n</style>`);
html = html.replace(/<head>/, `<head>\n<base href="../" />\n<script>window.W2_LANG = "en";</script>`);
html = html.replace(/<script src="([a-z-]+)\.js(\?v=[^"]*)?"><\/script>/g, (m, n, v) => TRANSLATE.includes(n + ".js") ? `<script src="en/${n}.js${v || ""}"></script>` : m);
html = html.replace(/(<script src="share\.js[^"]*"><\/script>)/, `<script src="en/en-patch.js"></script>\n$1`);
html = html.replace(`<link rel="manifest" href="manifest.webmanifest" />`, `<link rel="manifest" href="en/manifest.webmanifest" />`);
html = html.replace(`<meta property="og:image" content="https://parkbeommin.github.io/the-winger/assets/og.jpg" />\n<meta property="og:locale" content="ko_KR" />`, `<meta property="og:image" content="https://parkbeommin.github.io/the-winger/assets/og-en.jpg" />\n<meta property="og:locale" content="en_US" />`);
if (!html.includes("og-en.jpg")) missing.push("index.html: og image not replaced");
html = html.replace(/<link rel="canonical" href="[^"]*"/, `<link rel="canonical" href="https://parkbeommin.github.io/the-winger/en/"`);
fs.writeFileSync(path.join(OUT, "index.html"), html);
const man = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
Object.assign(man, { name: "The Winger 2: Rival", short_name: "The Winger 2", description: "Raise a footballer alongside your destined rival. From youth to the Ballon d'Or.", start_url: "./?src=pwa", scope: "./", lang: "en" });
man.icons = man.icons.map((i) => ({ ...i, src: "../" + i.src }));
fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify(man, null, 2));
console.log("missing", missing.length); missing.slice(0, 30).forEach((m) => console.log(" ", m));
// 남은 한글 검사 (T(...) 와 josa 인자 제외)
for (const f of [...TRANSLATE, "index.html"]) {
  const s = fs.readFileSync(path.join(OUT, f), "utf8");
  const left = [...s.matchAll(/[^\n]{0,30}[\uac00-\ud7a3][^\n]{0,30}/g)].map((m) => m[0]).filter((l) => !/T\(|josa\(|charCodeAt|\/\/|\/\*|^\s*\*/.test(l));
  if (left.length) console.log("LEFT", f, left.length, left.slice(0, 3));
}
