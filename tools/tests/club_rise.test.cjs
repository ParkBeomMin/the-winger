/* 구단 인수와 왕조의 끝(clubMomentum): 4개 언어판의 실제 함수만 떼어 돌려요
 * 사용: node tools/tests/club_rise.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
for (const d of [".", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(ROOT, d, "world.js"), "utf8");
  const i = src.indexOf("const MOM_W ="), j = src.indexOf("const BUY = {", i);
  assert.ok(i > 0 && j > i, d);
  const make = (rnd) => {
    const names = [..."ABCDEFGHIJ"], W = { c: {}, p: {} }, CLUB_T = {}, said = [];
    names.forEach((n, k) => { W.c[n] = { l: 0, base: 80 - k, fund: 100, ids: [n] }; CLUB_T[n] = [n, 80 - k]; W.p[n] = { o: 80 - k }; });
    const env = { W, CLUB_T, S: { lgs: { 0: { table: { A: { p: 18 } } } } }, LEAGUES: [{ id: 0, pay: 100, clubs: names.map((n) => [n]) }],
      sortedTable: () => names.map((n) => [n]), clubPlayers: (n) => [W.p[n]], pOvr: (p) => p.o, clubFund: (n) => W.c[n].fund,
      clamp: (x, a, b) => Math.max(a, Math.min(b, x)), rand: (a, b) => (a + b) / 2, pick: (a) => a[a.length - 1], news: (x) => said.push(x), T: (a) => a,
      Math: Object.assign(Object.create(Math), { random: rnd, max: Math.max, min: Math.min, round: Math.round, floor: Math.floor, ceil: Math.ceil }) };
    return { ...new Function(...Object.keys(env), src.slice(i, j).replace(/\/\*[^/]*$/, "") + "\nreturn { clubMomentum, riseClub, clubHome, RISE };")(...Object.values(env)), W, said, names };
  };
  // 예전 저장(새 값 없음)도 그대로 돌아가고, 아무 일도 안 뽑히면 소식이 없어요
  const q = make(() => .99); q.clubMomentum();
  assert.equal(q.said.length, 0); assert.ok(q.names.every((n) => Number.isFinite(q.W.c[n].base)), d); assert.equal(q.clubHome("J"), 71);
  // 인수된 팀은 정해진 시즌 동안 전력과 자금이 오르고, 상한을 넘지 않고, 끝나면 원래 위상으로 돌아가요
  const r = make(() => .99); r.W.c.J.rise = r.RISE.years; const b0 = r.W.c.J.base;
  for (let k = 0; k < r.RISE.years; k++) r.clubMomentum();
  assert.equal(r.W.c.J.rise, 0); assert.ok(r.W.c.J.base > b0 + 5 && r.W.c.J.fund > 100, d);
  assert.ok(r.W.c.J.lift <= r.RISE.max, d);
  for (let k = 0; k < 40; k++) r.clubMomentum();
  assert.equal(r.W.c.J.lift, 0, d); assert.equal(r.clubHome("J"), 71);
  // 연속 우승이 이어지면 왕조가 끝나요
  const w = make(() => .3); w.W.c.A.run = 3; const a0 = w.W.c.A.base; w.clubMomentum();
  assert.ok(w.W.c.A.base < a0 - 3, d); assert.equal(w.W.c.A.run, 0);
  // 상위 팀은 인수되지 않고, 스타가 있는 팀이 더 자주 뽑혀요
  const s = make(Math.random); s.W.p.H.o = s.W.c.H.base + 24; const n = { H: 0, I: 0 };
  for (let k = 0; k < 6000; k++) { const c = s.riseClub(["H", "I", "J"]); if (c in n) n[c]++; }
  assert.ok(n.H > n.I * 2, d);
  console.log("ok", d);
}
