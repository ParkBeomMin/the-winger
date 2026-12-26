// 시즌 끝 전면 광고: 3시즌부터 홀수 시즌에만 (v2.18.0)
const fs = require("fs"), path = require("path"), assert = require("assert");
const root = path.join(__dirname, "../..");
for (const l of ["", "en/", "ja/", "zh/"]) {
  const ads = fs.readFileSync(path.join(root, l + "ads.js"), "utf8"), game = fs.readFileSync(path.join(root, l + "game.js"), "utf8");
  const seasonAd = new Function("return " + ads.match(/const seasonAd = (.*);/)[1])();
  assert.deepStrictEqual(Array.from({ length: 20 }, (_, i) => i + 1).filter(seasonAd), [3, 5, 7, 9, 11, 13, 15, 17, 19]);
  const calls = game.split("\n").filter((x) => x.includes('adNext("season_end")'));
  assert.strictEqual(calls.length, 1); assert(calls[0].includes("&& seasonAd(P.season)"));
  assert(!/adNext\("youth_cup"\)/.test(game), "유스 대회 끝 광고는 없음 (v2.17.1)");
  console.log("ok", l || "ko");
}
