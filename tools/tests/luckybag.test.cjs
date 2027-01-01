// 새해 이벤트 복주머니 잡기 (v2.22.0): 기간, 놀이 규칙, 세뱃돈 하루 한 번, 칭호, 네 언어 문구
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../.."), src = fs.readFileSync(path.join(root, "luckybag.js"), "utf8");
function boot(lang, date, host = "localhost") {
  const d = {}, cx = { console, URLSearchParams, Date, Math, JSON, setTimeout() {}, clearTimeout() {}, addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, navigator: {},
    location: { hostname: host, search: "?evdate=" + date }, localStorage: { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = String(v); } },
    document: { readyState: "complete", querySelector: () => null, getElementById: () => null, createElement: () => ({ style: {} }), head: { appendChild() {} }, body: {} },
    TITLES: [], TITLE_FX: {}, TITLE_PROG: {}, TITLE_KEY: "k", achRd: (k, v) => v, LEAGUES: [{ pay: 50 }], logs: [], addLog: (m) => cx.logs.push(m), fmtMoney: (m) => m + "", save() { cx.saved = 1; }, toast() {},
    S: { phase: "pro", pro: { league: 0 }, flags: {}, money: 100 } };
  cx.window = { W2_LANG: lang || undefined }; vm.createContext(cx); vm.runInContext(src + "\nthis.K = W2Lucky;", cx); return cx;
}
// 기간
for (const [d, v] of [["2026-12-31", false], ["2027-01-01", true], ["2027-01-07", true], ["2027-01-08", false]]) assert.strictEqual(boot("", d).K.on(), v, d);
assert.strictEqual(boot("", "2027-01-08").TITLES.length, 0, "끝나면 안 딴 칭호는 안 보여요");
assert.strictEqual(boot("", "2027-01-03", "parkbeommin.github.io").K._t, null, "라이브에는 테스트 통로가 없어요");
// 규칙
const k = boot("", "2027-01-02").K._t;
const hit = (kind, g) => { g.items = [{ kind, x: g.x, y: g.H - 80, v: 0, a: 0, w: 0 }]; g.next = 9; k.step(g, .001); };
{ const g = k.newRun(640); hit("bag", g); assert.deepStrictEqual([g.score, g.combo], [1, 1]); hit("ball", g); assert.strictEqual(g.score, 6);
  g.combo = 9; hit("bag", g); assert.strictEqual(g.score, 8, "10콤보 +1"); g.combo = 19; hit("bag", g); assert.strictEqual(g.score, 11, "20콤보 +2");
  hit("yellow", g); assert.deepStrictEqual([g.score, g.combo, g.over], [11, 0, ""]); hit("red", g); assert.strictEqual(g.over, "red"); const t = g.t; k.step(g, 1); assert.strictEqual(g.t, t, "퇴장 뒤엔 멈춰요"); }
// 봇으로 한 판씩: 점수 분포와 끝나는 시간
function bot(skill, H) { const g = k.newRun(H); let t = 0;
  while (!g.over && t < 40) { if (Math.random() < skill.react) { const c = g.items.filter((o) => o.y < g.H - 60).sort((a, b) => b.y - a.y); const good = c.find((o) => o.kind === "bag" || o.kind === "ball"), bad = c.find((o) => (o.kind === "red" || o.kind === "yellow") && o.y > g.H - 260 && Math.abs(o.x - g.x) < 50);
    if (good) g.tx = good.x + (Math.random() - .5) * skill.err; if (bad && Math.random() < skill.dodge) g.tx = bad.x + (g.x >= bad.x ? 60 : -60); }
    k.step(g, 1 / 120); t += 1 / 120; } return { s: g.score, t, o: g.over }; }
for (const H of [560, 780]) for (const [n, s] of Object.entries({ 초보: { react: .03, err: 70, dodge: .5 }, 보통: { react: .06, err: 40, dodge: .8 }, 잘함: { react: .2, err: 15, dodge: 1 } })) {
  const r = Array.from({ length: 300 }, () => bot(s, H)), a = r.map((x) => x.s).sort((p, q) => p - q);
  assert(r.every((x) => x.t <= 30.05 && x.o)); console.log(H, n, "점수 10/50/90%:", a[30], a[150], a[270], "퇴장", Math.round(r.filter((x) => x.o === "red").length / 3) + "%");
}
// 세뱃돈
assert.deepStrictEqual([k.payOf(0, 50), k.payOf(30, 50), k.payOf(60, 50), k.payOf(999, 50)], [50, 100, 150, 150]);
{ const c = boot("", "2027-01-02"), t = c.K._t; assert.strictEqual(t.grant(), 0, "안 하면 없어요"); t.record(30); assert.strictEqual(t.grant(), 100); assert.strictEqual(c.S.money, 200); assert.strictEqual(c.S.shopOpen, true);
  t.record(90); assert.strictEqual(t.grant(), 0, "하루 한 번"); c.S = { phase: "youth", flags: {}, money: 0 }; assert.strictEqual(t.grant(), 0, "새 선수로 또 받기 안 됨"); assert.strictEqual(t.rd().best, 90); assert.strictEqual(t.rd().first.s, 30); }
{ const c = boot("", "2027-01-02"), t = c.K._t, s = c.S; c.S = null; t.record(60); assert.strictEqual(t.grant(), 0); c.S = s; assert.strictEqual(t.grant(), 150, "시작 화면에서 한 판은 이어할 때"); assert(c.logs[0].includes("세뱃돈")); }
{ const c = boot("", "2027-01-02"), t = c.K._t; c.S.flags.lbag = { n: 1, last: "2027-01-02" }; t.record(60); assert.strictEqual(t.grant(), 0, "다른 기기에서 받은 선수"); }
// 칭호 3일
{ const c = boot("", "2027-01-03"), fn = c.TITLES.find((q) => q[0] === "luckybag")[4]; c.K._t.wr({ days: ["2027-01-01", "2027-01-02"] }); assert(!fn()); c.K._t.record(1); c.K._t.record(2); assert(fn()); assert.strictEqual(c.K._t.rd().days.length, 3); }
// 번역판에 한글이 없는지: 문구를 만드는 L(...)의 네 칸 확인
{ const c = boot("", "2027-01-03"); assert.strictEqual(JSON.stringify([c.TITLE_FX.luckyking, c.TITLE_FX.luckybag]), JSON.stringify([{ money: .2, fame: .1 }, { money: .1, mast: .03 }]), "칭호 효과: 훈련 효과는 없어요"); }
for (const l of ["en", "zh", "ja"]) { const c = boot(l, "2027-01-03"); c.K._t.record(10); c.K._t.grant(); assert(!/[가-힣]/.test(JSON.stringify([c.TITLES, c.TITLE_FX, c.logs])), l); }
// 순위표: 이름 정리, 최고 점수만 전송, 실패하면 다시
{ const c = boot("", "2027-01-02"), t = c.K._t; assert.strictEqual(t.cleanName("  a\u200b\n  b  "), "a b"); assert.strictEqual(t.cleanName("가".repeat(20)).length, 12); assert.strictEqual(t.cleanName("👍".repeat(9)), "👍".repeat(6)); assert.strictEqual(t.cleanName(" \u202e "), "");
  const w = []; let ok = false, srv = null; Object.assign(c, { VERSION: "x", FB_BASE: "b", fbAuth: async () => ({ uid: "u1", tok: "k" }), fsDoc: (p, d) => ({ p, d }), fbCommit: async ([d]) => { w.push(d); return { ok }; }, fbFetch: async () => ({ ok: !!srv, json: async () => srv }), docObj: (o) => o });
  module.exports = (async () => {
    t.record(30, 7); await t.rankSend(); assert.strictEqual(w.length, 0, "이름을 등록하기 전에는 안 보내요");
    t.wr({ ...t.rd(), nm: "베르" }); assert.strictEqual(await t.rankSend(), false); assert(!t.rd().sent, "실패하면 보낸 걸로 치지 않아요");
    ok = true; assert.strictEqual(await t.rankSend(), true); assert.deepStrictEqual([w[1].p, w[1].d.name, w[1].d.score, w[1].d.top], ["w2lucky/2027ny/r/u1", "베르", 30, 7]); assert.strictEqual(t.rd().sent, 30);
    t.record(20, 3); await t.rankSend(); assert.strictEqual(w.length, 2, "낮은 점수는 안 보내요");
    ok = false; srv = { score: 99 }; t.record(40, 9); assert.strictEqual(await t.rankSend(), true, "서버 점수가 더 높으면 그대로");
    const e = boot("", "2027-01-08"); e.K._t.wr({ nm: "a", best: 5 }); assert.strictEqual(await e.K._t.rankSend(), true); assert(!e.K._t.rd().sent, "끝난 뒤엔 안 보내요");
    // 순위 보상: 끝난 뒤 최종 순위로 한 번
    assert.deepStrictEqual([0, 1, 2, 3, 4, 10, 11, 30, 31, 100, 101].map(t.prizeOf), [3, 30, 20, 20, 12, 12, 8, 8, 5, 5, 3]);
    const after = (date, rank, lang = "", host) => { const z = boot(lang, date, host); z.pops = []; z.fails = 0;
      Object.assign(z, { FB_BASE: "b", docObj: (o) => o, popLine: (k, run) => z.pops.push(run), modal: (o) => { z.shown = o; }, titleCheck: () => { const f = z.TITLES.find((q) => q[0] === "luckyking"); return f && f[4]() ? ["KING"] : []; },
        fbFetch: async () => { if (z.fails) throw new Error("x"); return { ok: true, json: async () => Array.from({ length: 100 }, (_, i) => ({ document: { id: i + 1 === rank ? "u1" : "o" + i, score: 300 - i, t: i } })) }; } });
      z.K._t.wr({ nm: "a", best: 9, sent: 9, uid: "u1" }); return z; };
    for (const [d, r, pay] of [["2027-01-07", 1, 0], ["2027-01-08", 1, 1500], ["2027-01-31", 3, 1000], ["2027-02-01", 1, 0], ["2027-01-09", 100, 250], ["2027-01-09", 0, 150]]) { const z = after(d, r); assert.strictEqual(await z.K._t.claimRank(), pay, d + " " + r); assert.strictEqual(z.S.money, 100 + pay); assert.strictEqual(z.pops.length, pay ? 1 : 0); if (pay) { z.pops[0](); assert.strictEqual(z.shown.html.includes("KING"), r > 0 && r <= 3); } }
    { const z = after("2027-01-09", 2), q = z.K._t; z.S.flags.lbag = { n: 1, last: "", rk: "2027ny" }; assert.strictEqual(await q.claimRank(), 0, "다른 기기에서 이미 받은 선수"); }
    { const z = after("2027-01-09", 2), q = z.K._t; z.fails = 1; assert.strictEqual(await q.claimRank(), 0); assert.strictEqual(z.localStorage.getItem("w2-lucky-rank-paid"), null, "연결 실패면 나중에 다시"); }
    { const z = after("2027-01-09", 2), q = z.K._t, s = z.S; z.S = null; assert.strictEqual(await q.claimRank(), 0); z.S = s; assert.strictEqual(await q.claimRank(), 1000, "선수를 이어할 때"); z.S = { phase: "pro", pro: { league: 0 }, flags: {}, money: 0 }; assert.strictEqual(await q.claimRank(), 0, "새 선수로 또 받기 안 됨"); }
    for (const l of ["en", "zh", "ja"]) { for (const r of [0, 1]) { const z = after("2027-01-09", r, l); await z.K._t.claimRank(); z.pops[0](); assert(!/[가-힣]/.test(JSON.stringify([z.shown, z.logs, z.TITLES])), l); } }
    console.log("rank ok");
  })().catch((e) => { console.error(e); process.exit(1); }); }
// 점수 카드 QR: 네 언어 모두 칸 수가 맞고 서로 달라요.
// 다시 만들기: python qrcode(version=5, ERROR_CORRECT_M, border=0) 행렬을 왼쪽 위부터 1/0으로 잇고 4칸씩 16진수로. 만든 뒤에는 카드 그림을 실제로 읽혀 봐요
{ const n = +src.match(/const QN = (\d+)/)[1], q = JSON.parse(src.match(/QR = (\{[^}]+\})\[LANG\]/)[1]);
  assert.deepStrictEqual(Object.keys(q).sort(), ["en", "ja", "ko", "zh"]); assert.strictEqual(new Set(Object.values(q)).size, 4);
  for (const v of Object.values(q)) { assert(/^[0-9a-f]+$/.test(v)); assert.strictEqual(v.length, Math.ceil(n * n / 4)); } }
console.log("ok");
