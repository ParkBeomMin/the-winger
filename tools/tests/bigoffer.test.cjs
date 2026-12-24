/* 거액 제안과 선택지 이벤트 (v2.15.0). 실제 게임 코드를 화면 없이 돌려요. 네트워크는 쓰지 않아요
 * 사용: node tools/tests/bigoffer.test.cjs */
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
globalThis.fetch = () => { throw new Error("network blocked"); };
let src = fs.readFileSync(path.join(ROOT, "tools/sim.js"), "utf8");
src = src.slice(0, src.indexOf("(async () => {\n  const all = []"));
process.argv = [process.argv[0], "sim", ROOT, "1", "wg", "kr"];
const run = new Function("require", "process", src + "\nreturn run;")(require, process);
let n = 0; const t = async (name, f) => { await f(); n++; console.log("ok", name); };
run(`
  playAI = playAILite;
  /* 킹스브리지(전력 90)에서 뛰는 종합 98, 28세, 발롱 수상자 */
  setup = (o = {}) => {
    C.name = "테스트"; C.diff = "normal"; C.pos = "wg"; C.foot = "R"; C.look = { skin: 0, hair: 0, hairColor: 0, number: 7 }; C.origin = "kr"; C.roll = rollStats("wg");
    newGame(); initWorld(); initLeagues(); initCups(null); W = S.world; rivalPickClub();
    S.phase = "pro"; S.age = o.age || 28; S.rival.age = S.age; S.fame = 1500; S.career.ballon = o.ballon == null ? 1 : o.ballon;
    for (const k of STAT_KEYS) { S.talent[k] = 5; S.stats[k] = o.stat || 98; }
    const lg = o.league == null ? 5 : o.league, club = o.club || LEAGUES[lg].clubs[0][0];
    S.pro = {}; joinClub({ league: lg, club }); S.pro.season = 3; initSeason(true); S.pro.s.ratings = [7.5];
    if (o.str) { const C = W.c[club]; for (let i = 0; i < 99 && clubStr(lg, club) < o.str; i++) for (const p of clubPlayers(club)) if (p.id !== "me" && p.id !== "rv" && p.st) { for (const k in p.st) p.st[k] = Math.min(99, p.st[k] + 1); refreshO(p); } }
    if (o.rivalMate) { S.rival.league = lg; S.rival.club = club; moveToClub("rv", club); }
    S.contract = { club, years: o.years == null ? 3 : o.years, sal: Math.round(plainSalary(lg, clubStr(lg, club)) * (o.sal || 1)), rel: 1, since: 1 };
    return clubStr(lg, club);
  };
`);
(async () => {
  await t("종합 98, 전력 90 구단, 28세, 발롱: 이적 시장 200번 모두 거액 제안 1~2곳", () => {
    const r = run(`(() => { const st = setup({ str: 90 }), c = [0, 0, 0], muls = [], gaps = []; let inv = 0, dup = 0, bad = 0;
      for (let i = 0; i < 200; i++) { const reg = offerList(OVR(), { exclude: S.pro.club, transfer: true }).filter((o) => o.gulf || o.str >= st - 2); const b = bigOffers(reg, false); c[b.length]++;
        for (const o of b) { muls.push(o.big.mul); gaps.push(st - o.str); inv += o.big.inv ? 1 : 0; if (reg.some((x) => x.club === o.club) || o.club === S.pro.club) dup++; if (LEAGUES[o.league].gulf || LEAGUES[o.league].div !== 1 || st - o.str < 3) bad++; } }
      return { st, ovr: OVR(), c, min: Math.min(...muls), max: Math.max(...muls), gmin: Math.min(...gaps), gmax: Math.max(...gaps), inv, dup, bad }; })()`);
    console.log("  ", JSON.stringify(r));
    assert.ok(r.st >= 89.5, "전력 " + r.st); assert.equal(r.c[0], 0); assert.equal(r.dup, 0); assert.equal(r.bad, 0); assert.ok(r.min >= 1.1 && r.max <= 2.01);
  });
  await t("대상이 아니면 없음: 종합 90 미만에 발롱 없음", () => assert.equal(run(`(setup({ ballon: 0, stat: 85 }), bigOffers([], false).length)`), 0));
  await t("투자금: 제안만으로는 자금이 그대로, 성사되면 모자란 만큼만", () => {
    const r = run(`(() => { setup({ str: 90 }); const f0 = JSON.stringify(LEAGUES.flatMap((l) => l.clubs.map((c) => clubFund(c[0])))); let o; do o = bigOffers([], false).find((x) => x.big.inv); while (!o);
      const same = f0 === JSON.stringify(LEAGUES.flatMap((l) => l.clubs.map((c) => clubFund(c[0])))), fee = bigFee(), b = clubFund(o.club), s = clubFund(S.pro.club), add = investorTopUp(o, fee); payFee(o.club, S.pro.club, fee);
      return { same, fee, b, add, after: clubFund(o.club), sell: clubFund(S.pro.club) - s, free: investorTopUp(o, 0) }; })()`);
    console.log("  ", JSON.stringify(r));
    assert.ok(r.same); assert.equal(r.add, r.fee - Math.max(0, r.b)); assert.equal(r.after, Math.min(0, r.b)); assert.equal(r.sell, r.fee); assert.equal(r.free, 0);
  });
  await t("자금이 넉넉한 구단이 있으면 그 구단이 먼저, 투자자 없이", () => {
    const r = run(`(() => { setup({ str: 90 }); const x = LEAGUES[4].clubs.find((c) => clubStr(5, S.pro.club) - clubStr(4, c[0]) >= 3)[0]; W.c[x].fund = 9999; return Array.from({ length: 30 }, () => bigOffers([], false)[0]).every((o) => o.club === x && !o.big.inv); })()`);
    assert.ok(r);
  });
  await t("동의 확률 +0.35, 계약 만료면 투자자 없이 1곳 이상", () => {
    const r = run(`(() => { setup({ str: 90 }); const o = bigOffers([], false)[0], d = releaseChance(o) - releaseChance({ ...o, big: null }); S.contract.years = 0; const f = bigOffers([], true); return { d, n: f.length, inv: f.some((x) => x.big.inv), rc: releaseChance(o) }; })()`);
    assert.ok(r.d > .2 && r.d <= .351, r.d); assert.ok(r.n >= 1); assert.equal(r.inv, false); assert.equal(r.rc, 1);
  });
  await t("5시즌 연속 거액 이적(협상 +35%까지 매번 성공)해도 수당이 한없이 늘지 않음", () => {
    const r = run(`(() => { const best = []; for (let k = 0; k < 60; k++) { setup({ str: 90 }); const s0 = S.contract.sal, row = [1]; for (let y = 0; y < 5; y++) { const b = bigOffers([], false).sort((a, z) => z.floor - a.floor)[0]; if (b) { const sal = Math.round(Math.max(baseSalary(b.league, b.str), b.floor) * 1.35); joinClub(b); S.contract = { club: b.club, years: 3, sal, rel: 1, since: 1 }; } row.push(+(S.contract.sal / s0).toFixed(2)); } best.push(row); }
      const avg = [0, 1, 2, 3, 4, 5].map((i) => +(best.reduce((a, x) => a + x[i], 0) / best.length).toFixed(2)); return { avg, max: Math.max(...best.flat()) }; })()`);
    console.log("  ", JSON.stringify(r));
    assert.ok(r.max <= 2 * 1.35 + .05, "max " + r.max); assert.ok(r.avg[5] <= r.avg[1] + .05);
  });
  await t("걸프 소속, 라이벌이 같은 팀, 옛 저장(새 키 없음)에서도 오류 없음", () => {
    const r = run(`(() => { const g = LEAGUES.find((l) => l.gulf); setup({ league: g.id, age: 30, sal: 1.2 }); const a = bigOffers([], false); setup({ str: 90, rivalMate: 1 }); const b = bigOffers([], false).length; delete S.evr; delete S.evc; delete S.mem; S.turn = 60; S.pro.round = 3; const e = pickEvent(S); noteEvent(e.id, 0); S.contract = null; const c = bigOffers([], true).length; return { a: a.map((o) => +o.big.mul.toFixed(2)), b, e: e.id, evr: S.evr, c }; })()`);
    console.log("  ", JSON.stringify(r));
    assert.ok(r.b >= 1); assert.equal(r.evr.length, 1); assert.ok(r.c >= 1);
  });
  await t("새 이벤트 24개, 선택지마다 결과 문구, 최근 8개 안 겹침, 이야기 4개가 답에 따라 다름", () => {
    const r = run(`(() => { setup({ str: 90 }); S.turn = 100; S.pro.round = 3; S.gear.agent = 1; S.money = 1e6; S.career.clubs.push(S.pro.schedule[3]);
      const ids = ["ballonweight","docu","numberask","statue","paparazzi","idol","newrival","capcoach","foreignmate","tacticsay","kidmistake","penrow","exclub","awayboo","investdinner","agentplan","st_junior","st_press","st_rival","st_invest"], sg = ["winnergoal","drought","bigfans","bigfirst"], bad = [];
      for (const id of ids.concat(sg)) for (const c of [1, -1]) { S.mem = { junior: { t: 1, c }, press: { t: 1, c }, rival: { t: 1, c }, invest: { t: 1, c } }; const e = EVENTS.find((x) => x.id === id) || SIG_EVENTS[id], tx = e.text(S, { opp: "A", n: 5, club: "B" }), ch = typeof e.choices === "function" ? e.choices(S) : e.choices;
        if (!tx || /undefined|NaN/.test(tx) || ch.length < 2) bad.push(id); for (const x of ch) for (let i = 0; i < 6; i++) { S.cond = 50; S.form = 0; const o = x.fx(S); if (!o || /undefined|NaN|null/.test(o)) bad.push(id + ":" + x.label + ":" + o); } }
      const d = { r: 8.8, rank: 2, gap: 1, xi: 1, opp: "br", cup: "컵", club: "B", n: 3 }, vars = Object.entries(EV_VAR).map(([id, v]) => { const e = EVENTS.find((x) => x.id === id) || SIG_EVENTS[id], s = new Set(); S.evc = {}; for (let i = 0; i < 3; i++) { s.add(evText({ ...e, id }, S, d)); S.evc[id] = i + 1; } return s.size; });
      S.evr = []; S.evc = {}; S.ev = {}; S.mem = {}; let rep = 0; for (let i = 0; i < 400; i++) { S.turn += 3; const e = pickEvent(S); if (S.evr.includes(e.id)) rep++; S.ev[e.id] = S.turn; noteEvent(e.id, 0); }
      const w = [1, -1].map((c) => { S.mem = { junior: { t: 1, c }, press: { t: 1, c }, rival: { t: 1, c }, invest: { t: 1, c } }; return ["st_junior","st_press","st_rival","st_invest"].map((id) => EVENTS.find((x) => x.id === id).text(S)); });
      return { n: ids.length + sg.length, miss: ids.filter((id) => !EVENTS.some((e) => e.id === id)), bad, vars, rep, diff: w[0].every((x, i) => x !== w[1][i]) }; })()`);
    console.log("  ", JSON.stringify(r));
    assert.equal(r.n, 24); assert.deepEqual([...r.miss], []); assert.deepEqual([...r.bad], []); assert.ok(r.vars.length === 10 && r.vars.every((x) => x === 3)); assert.equal(r.rep, 0); assert.ok(r.diff);
  });
  console.log(`${n} passed`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
