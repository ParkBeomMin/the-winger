/* 우승과 수상 시즌별 묶기. 4개 언어판의 실제 함수만 떼어 돌려요
 * 사용: node tools/tests/honors.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
const F = { ".": ["8시즌", "8시즌", " ", "월드컵"], en: ["Season 8", "Season 8", " ", "World Cup"], ja: ["8シーズン目", "8シーズン", " ", "ワールドカップ"], zh: ["第8赛季", "8赛季", "", "世界杯"] };
for (const [d, [lb, lbWc, sp, cup]] of Object.entries(F)) {
  const src = fs.readFileSync(path.join(ROOT, d, "game.js"), "utf8"), i = src.indexOf("function awardsBySeason("), j = src.indexOf("\nfunction ", i + 1);
  assert.ok(i > 0, d);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const f = new Function("esc", src.slice(i, j) + "\nreturn awardsBySeason;")(esc);
  const rows = (h) => h.split('<div class="aw-season">').slice(1).map((x) => [/<b>(.*?)<\/b>/.exec(x)[1], [...x.matchAll(/<span>(.*?)<\/span>/g)].map((m) => m[1])]);
  const s = (n, t) => lb.replace("8", n) + " " + t;
  // 순서가 섞이고 10시즌이 있어도 숫자 순서, 시즌마다 한 줄
  assert.deepEqual(rows(f([[s(10, "🏅 B")], [s(8, "👑 MVP")], [s(9, "👟 G")], [s(8, "🏆 L win")], ["🎁 x<y"]])),
    [[lb, ["👑 MVP", "🏆 L win"]], [lb.replace("8", 9), ["👟 G"]], [lb.replace("8", 10), ["🏅 B"]], ["", ["🎁 x&lt;y"]]]);
  // 명예의 전당: 수상에 있는 우승은 한 번만, 수상에서 잘려 나간 옛 우승은 남아요
  assert.deepEqual(rows(f([[s(3, "Old"), "🏆 ", "tr"], [s(8, "L"), "🏆 ", "tr"], [lbWc + sp + cup, "🏆 ", "tr"], [lbWc + " 🏆 W", "🌍 ", "wc"], [lbWc.replace("8", 4) + " out", "🌍 ", "wc"], [s(8, "🏆 L win")], [lbWc + " 🌍 " + cup + " W"]])).map((r) => r[1]),
    [["🏆 Old"], ["🌍 out"], ["🏆 L win", "🌍 " + cup + " W"]]);
  console.log("ok", d);
}
