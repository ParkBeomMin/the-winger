// 발롱도르 계산식 표: 긴 항목 이름이 옆 칸과 겹치지 않게 줄바꿈하고, 괄호 설명은 아랫줄로 나눈다 (4개 언어)
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "../..");
for (const l of ["", "en", "ja", "zh"]) {
  const js = fs.readFileSync(path.join(root, l, "game.js"), "utf8");
  const a = js.indexOf("const BALLON_W ="), b = js.indexOf("function ballonScore(o)");
  assert(a > 0 && b > a, l + ": 코드 위치");
  const o = { ovr: 90, tier: 3, avg: 8.45, g: 29, bg: 4, a: 4, rank: 1, rp: 8, pos: "wg", nat: "it", name: "A", boot: 1, sc: 112.3 };
  const T = (x, y) => (l === "en" ? y : x);
  let html = "";
  new Function("window", "T", "esc", "NATIONS", "POS_FB", "modal", js.slice(a, b) + ";openBallonInfo();")(
    { __ballon: { top: o, me: { ...o, name: "B" }, myRank: 9 } }, T, (x) => x, {}, { wg: 1 }, (m) => { html = m.html; });
  const labels = [...html.matchAll(/<tr><td>(.*?)<\/td>/g)].map((m) => m[1]);
  assert.strictEqual(labels.length, 10, l + ": 항목 수");
  assert.strictEqual(labels.filter((x) => /<small>.+<\/small>$/.test(x)).length, 3, l + ": 설명 줄 " + labels);
  assert(!labels.some((x) => /[()（）]/.test(x)), l + ": 괄호 남음");
  const css = fs.readFileSync(path.join(root, l, "index.html"), "utf8");
  assert(css.includes(".mbox .tbl.bf td,.mbox .tbl.bf th{white-space:normal"), l + ": 줄바꿈 CSS");
}
console.log("ok ballon_table");
