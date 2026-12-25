/* 시즌이 끝난 저장의 일정 문구. 4개 언어판의 실제 함수만 떼어 돌려요
 * 사용: node tools/tests/season_end_text.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
for (const d of [".", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(ROOT, d, "game.js"), "utf8"), i = src.indexOf("function nextScheduleText()"), j = src.indexOf("\nfunction ", i + 1);
  const f = (round) => new Function("S", "ROUNDS", "esc", "clubStr", src.slice(i, j) + "\nreturn nextScheduleText();")({ phase: "pro", rival: { club: "B" }, pro: { league: 0, round, schedule: Array(18).fill("B") } }, 18, String, () => 70);
  const end = f(18), mid = f(17);
  assert.equal(end.over, true); assert.ok(!/undefined|NaN|R19/.test(end.text), end.text);
  assert.ok(/R18\/18/.test(mid.text) && !mid.over, mid.text);
  console.log("ok", d, end.text);
}
