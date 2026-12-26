/* 구단 이적(needBuys, keepTransfers): 4개 언어판의 실제 함수만 떼어 돌려요
 * 사용: node tools/tests/transfers.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
for (const d of [".", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(ROOT, d, "world.js"), "utf8");
  const i = src.indexOf("const BUY = {"), j = src.indexOf("/* AI 이적시장", i) > 0 ? src.indexOf("/* AI 이적시장", i) : src.indexOf("function aiTransfers()", i);
  assert.ok(i > 0 && j > i, d);
  const make = (fund, order = 0) => {
    const W = { c: {}, p: {} }, base = { Rich: 70, Poor: 70, Top: 90 };
    for (const c in base) {
      W.c[c] = { base: base[c], ids: [] };
      for (let k = 0; k < 11; k++) { const id = c + k; W.p[id] = { id, c, r: "mf", a: 25, o: base[c] + (c === "Poor" ? 4 : 0) + k % 2 }; W.c[c].ids.push(id); }
    }
    W.p.me = { id: "me", c: "Poor", r: "mf", a: 20, o: 75 }; W.p.rv = { id: "rv", c: "Poor", r: "mf", a: 20, o: 75 };
    const clubPlayers = (n) => Object.values(W.p).filter((p) => p.c === n);
    const paid = [], shifts = {};
    const env = { W, LEAGUES: [{ clubs: Object.keys(base).map((c) => [c]) }], clubPlayers, formOf: () => 0,
      bestXI: (ps) => [...ps].sort((a, b) => b.o - a.o).slice(0, 11), clubFund: (n) => fund[n], fundTarget: () => 100, marketValue: () => 40,
      moveToClub: (id, n) => { W.p[id].c = n; return null; }, pick: (a) => a[0],
      payFee: (b, s, f) => { fund[b] -= f; fund[s] += f; paid.push([b, s, f]); }, BASE_KEEP: .8, shiftBase: (n, x) => { shifts[n] = x; },
      mateAvg: (n) => ({ Rich: 73, Poor: 70, Top: 90 })[n], Math: Object.assign(Object.create(Math), { random: () => order, min: Math.min, max: Math.max }) };
    const f = new Function(...Object.keys(env), src.slice(i, j) + "\nreturn { needBuys, keepTransfers, BUY };")(...Object.values(env));
    return { ...f, W, fund, paid, shifts };
  };
  // 자금이 넉넉한 팀은 사고, 없는 팀은 못 사요. 돈은 파는 팀으로 그대로 가요
  const a = make({ Rich: 300, Poor: 0, Top: 0 }), out = a.needBuys({});
  assert.ok(out.length > 0, d); assert.ok(out.every((x) => x[2] === "Rich"), d);
  assert.equal(a.fund.Rich + a.fund.Poor + a.fund.Top, 300);
  assert.ok(a.fund.Rich >= 0, d);
  // 나와 라이벌은 팔리지 않고, 훨씬 강한 팀의 주전은 안 와요. 한 팀에서 BUY.sell명까지만
  assert.ok(out.every((x) => !["me", "rv"].includes(x[0].id) && x[1] !== "Top"), d);
  assert.ok(out.length <= a.BUY.max && out.filter((x) => x[1] === "Poor").length <= a.BUY.sell, d);
  // 돈이 없으면 이적도 없어요
  assert.equal(make({ Rich: 0, Poor: 0, Top: 0 }).needBuys({}).length, 0);
  // 전력 변화는 기준 전력에 남고, 다 같이 오른 몫은 빠져요 (합 0)
  a.keepTransfers({ Rich: 70, Poor: 72, Top: 90 });
  assert.ok(a.shifts.Rich > 0 && a.shifts.Poor < 0, d);
  assert.ok(Math.abs(Object.values(a.shifts).reduce((s, x) => s + x, 0)) < 1e-9, d);
  console.log("ok", d);
}
