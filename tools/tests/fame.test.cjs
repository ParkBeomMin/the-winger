/* 명성 등급 18단계, 최고 무대 명성, 월드컵 승리 최소 명성, 이름 입력 한 번. 4개 언어판의 실제 코드를 떼어 돌려요
 * 사용: node tools/tests/fame.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
for (const d of [".", "en", "ja", "zh"]) {
  const rd = (f) => { const p = path.join(ROOT, d, f); return fs.readFileSync(fs.existsSync(p) ? p : path.join(ROOT, f), "utf8"); }, g = rd("game.js"), l = rd("life.js"), a = rd("ach.js");
  const cut = (s, from, to) => { const i = s.indexOf(from), j = s.indexOf(to, i); assert.ok(i >= 0 && j > i, `${d} ${from}`); return s.slice(i, j); };
  const G = new Function(cut(l, "const FAME_GRADES", "];") + "]; return FAME_GRADES;")();
  assert.equal(G.length, 18); assert.deepEqual(G.slice(-4).map((x) => x[0]), [4400, 5200, 6200, 7500]);
  assert.ok(G.every((x, i) => !i || x[0] > G[i - 1][0])); assert.equal(new Set(G.map((x) => x[1])).size, 18);
  const S = { phase: "pro", fame: 0 };
  const fameGrade = (f) => { let i = 0; while (i + 1 < G.length && f >= G[i + 1][0]) i++; return { i }; };
  const { fameDelta, wcFameMin } = new Function("S", "fameGrade", cut(g, "const FAME_RES", "function applyMatch(") + "\nreturn { fameDelta, wcFameMin };")(S, fameGrade);
  const at = (fame, r, p) => { S.fame = fame; return fameDelta(r, p); };
  const good = { rating: 9.1, goals: 1, assists: 1, mom: true, res: "W" }, bad = { rating: 5.8, goals: 0, assists: 0, mom: false, res: "L" };
  for (const [f] of G) { assert.ok(at(f, good, 3) > 0, `${d} ${f} 활약하면 올라요`); assert.ok(at(f, bad, 3) < 0, `${d} ${f} 부진하면 깎여요`); }
  assert.ok(at(7500, good, 1) < 0, "작은 리그에서는 높은 명성이 내려와요");
  assert.equal(wcFameMin(-9, { rating: 6 }, true), 3); assert.equal(wcFameMin(0, { rating: 7 }, true), 8);
  assert.equal(wcFameMin(30, { rating: 9 }, true), 30); assert.equal(wcFameMin(-9, { rating: 6 }, false), -9);
  assert.ok(g.includes("wc: true, won: win === MN")); assert.ok(a.includes("S.fame >= 3800]"));
  const c = cut(g, "function renderCreate()", "\n}\n"); assert.equal(c.split('id="in-name"').length, 2, `${d} 이름 칸은 하나`); assert.equal(c.split('$("in-name").oninput').length, 2);
  console.log("ok", d, G.slice(-4).map((x) => x[1]).join(" / "));
}
