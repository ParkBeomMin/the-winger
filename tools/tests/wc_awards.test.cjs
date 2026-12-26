/* 월드컵 개인상과 자동 진행 훈련 고르기. 4개 언어판의 실제 함수만 떼어 돌려요
 * 사용: node tools/tests/wc_awards.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
for (const d of [".", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(ROOT, d, "game.js"), "utf8");
  const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i > 0 && j > i, d + a); return src.slice(i, j); };
  const T = (k, e) => d === "en" ? e : k;
  const { wcAddStat, wcAwards } = new Function("T", "ageOf", cut("function wcAddStat(", "async function worldCup(") + "\nreturn { wcAddStat, wcAwards };")(T, (p) => p.a);
  const st = {}, P = (id, r, a) => ({ id, n: id, r, a });
  const fw = P("me", "fw", 20), mf = P("mf", "mf", 27), gk = P("gk", "gk", 30), sub = P("sub", "fw", 19), opp = P("opp", "fw", 28);
  const x = (side, g, a, mins = 90) => ({ side, g, a, mins });
  for (let i = 0; i < 6; i++) wcAddStat(st, { hg: 2, ag: i ? 0 : 1, ratings: new Map([[fw, 8.4], [mf, 7.6], [gk, 7], [sub, 6], [opp, 6.5]]), all: new Map([[fw, x("home", 1, 0)], [mf, x("home", 0, 1)], [gk, x("home", 0, 0)], [sub, x("home", 0, 0, 0)], [opp, x("away", i ? 0 : 1, 0)]]) }, "kr", "br");
  assert.equal(st.sub, undefined);                       // 안 뛴 선수는 빠져요
  assert.deepEqual([st.gk.cs, st.me.g, st.mf.a, st.opp.nat], [5, 6, 6, "br"]);
  const aw = wcAwards(JSON.parse(JSON.stringify(st)), "kr", "br"), by = Object.fromEntries(aw.map((a) => [a.k, a.id]));
  assert.deepEqual(by, { mvp: "me", boot: "me", ast: "mf", gk: "gk", yp: "me" });
  for (const a of aw) { assert.ok(!/👟|👑/.test(a.rec)); if (d !== ".") assert.ok(!/[가-힣]/.test(a.name + a.rec + a.txt), d + a.rec + a.txt); }
  assert.deepEqual(wcAwards({}, "kr", "br"), []);
  // 자동 진행: 핵심 능력치가 모두 90 이상이면 최대치에 닿은 능력치의 각성·초월도 제 순번에 골라요
  const mk = new Function("S", "statCap", "trOf", "POS", "trainGain", "mainStatOf", cut("function balanceCycle(", "function renderMain(") + "\nreturn bestTrainKey;");
  const POS = { t: { w: { sho: .5, pas: .5 } } }, S = { pos: "t", turn: 0, stats: { sho: 99, pas: 89 } }, tr = { sho: 0, pas: 0 };
  const best = mk(S, () => 99, (k) => tr[k], POS, () => [1, 1], () => "sho");
  const seen = () => new Set([...Array(20).keys()].map((t) => (S.turn = t, best())));
  assert.deepEqual([...seen()], ["pas"]);               // 90 전인 능력치가 있으면 그것부터
  S.stats.pas = 90; assert.deepEqual([...seen()].sort(), ["pas", "sho"]);
  tr.sho = 3; assert.deepEqual([...seen()], ["pas"]);    // 초월 III까지 끝난 능력치는 건너뛰어요
  tr.pas = 3; S.stats.pas = 99; assert.deepEqual([...seen()], ["sho"]);
  console.log("ok", d);
}
