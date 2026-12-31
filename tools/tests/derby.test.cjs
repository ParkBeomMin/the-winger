// 구단 더비와 라이벌 팀 이적 (v2.21.0). 네 언어판 실제 코드를 화면 없이 돌려요
// DERBY_SAVES=폴더 를 주면 확인 메뉴용 저장도 만들어요
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
const sb = fs.readFileSync(path.join(__dirname, "shared_boot.test.cjs"), "utf8");
const boot = new Function("require", "process", "root", "fs", "path", "vm", sb.slice(sb.indexOf("function boot(l)"), sb.indexOf("let done = false")).replace("roundTail = youthEnd = async () => {};", "") + "\nreturn boot;")(require, process, root, fs, path, vm);
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });
const HAN = /[가-힣]/;
(async () => {
  const pairs = {};
  for (const l of ["", "en", "ja", "zh"]) {
    const { run, cx } = boot(l), tag = l || "ko";
    // 표: 한 구단은 더비 하나, 같은 리그, 번호 중복 없음
    const D = JSON.parse(run("JSON.stringify(DERBIES)")), clubs = D.flatMap((d) => [d.a, d.b]);
    assert(clubs.every(Boolean), tag); assert.strictEqual(new Set(clubs).size, clubs.length, tag + " 한 구단에 더비 하나"); assert.strictEqual(new Set(D.map((d) => d.id)).size, D.length);
    assert(D.every((d) => d.n && (!l || !HAN.test(d.n))), tag + " 이름"); pairs[tag] = D;
    run(`var fresh = (lg, ci, stat = 80) => { startCreate(); C.name = "A"; C.origin = "kr"; newGame(); S.phase = "pro"; initWorld(); initLeagues(); initCups(null); W = S.world; S.phase = "pro"; S.pro = {};
      S.fame = 500; S.trust = 50; S.age = 25; for (const k of STAT_KEYS) S.stats[k] = stat; joinClub({ league: lg, club: LEAGUES[lg].clubs[ci][0] }); S.pro.season = 3; initSeason(true); S.pro.round = 0; rivalPickClub(); syncTrust(); S.sig = [];
      S.contract = { club: S.pro.club, years: 2, sal: 100, rel: 100, since: 1 }; };
      var foeNext = () => { const P = S.pro, f = derbyFoe(P.club), i = P.schedule.indexOf(f), r = S.lgs[P.league].rounds, k = P.round; for (const a of [P.schedule, P.home, r]) { const t = a[k]; a[k] = a[i]; a[i] = t; } return f; };
      var R0 = (o) => ({ played: true, res: "W", gf: 2, ga: 1, goals: 1, assists: 0, rating: 7.5, ...o });`);
    const txt = []; const see = (x) => { if (x) txt.push(String(x)); return x; };
    // 1) 전적·배너·돌아온 더비
    run(`fresh(4, 0); foeNext(); globalThis.foe = derbyFoe(S.pro.club);`);
    assert.strictEqual(run("nextOpp(S) === foe"), true);
    see(run("derbyBanner(S.pro.club, foe)")); assert.strictEqual(run(`derbyBanner(S.pro.club, LEAGUES[4].clubs[5][0])`), "");
    run(`recordGame(4, S.pro.club, foe, 2, 1); recordGame(4, foe, S.pro.club, 0, 0); recordGame(4, foe, S.pro.club, 3, 0);`);
    assert.deepStrictEqual([...run("dyRecOf(derbyOf(foe, S.pro.club), S.pro.club)")], [1, 1, 1]); assert.deepStrictEqual([...run("dyRecOf(derbyOf(foe, S.pro.club), foe)")], [1, 1, 1]);
    run("S.pro.season = 7"); assert(run("derbyBanner(S.pro.club, foe)").includes("<em>")); see(run("derbyBanner(S.pro.club, foe)")); run("S.pro.season = 3"); see(run("derbyLine(S.pro.club)"));
    // 2) 보통 더비 결과: 명성·신뢰, 못 뛰면 그대로
    const out = (o) => run(`(() => { S.fame = 500; S.trust = 50; const L = derbyAfter(R0(${JSON.stringify(o)}), foe); return JSON.stringify({ L, f: S.fame - 500, t: S.trust - 50, nw: S.news[0] }); })()`);
    const J = (o) => { const r = JSON.parse(out(o)); r.L.forEach(see); see(JSON.stringify(r.nw)); return r; };
    let r = J({}); assert(r.f > 0 && r.t > 0, tag + JSON.stringify(r)); r = J({ res: "L", gf: 0, ga: 1, goals: 0 }); assert(r.f < 0 && r.t < 0); r = J({ res: "D", gf: 1, ga: 1 }); assert(r.f === 0 && r.t === 0);
    r = J({ played: false }); assert(r.f === 0 && r.t === 0);
    // 3) 전야: 시즌 첫 더비는 꼭, 다른 상대면 없음
    run("S.sig = []; derbyEve()"); assert.strictEqual(run("S.sig[0].k"), "dyeve"); run("derbyEve()"); assert.strictEqual(run("S.sig.length"), 1, "겹쳐 쌓이지 않음");
    run(`fresh(4, 5); S.sig = []; derbyEve();`); assert.strictEqual(run("S.sig.length"), 0);
    // 4) 라이벌 팀 이적: 카드, 되묻기, 명성, 이야기 순서
    const move = `fresh(4, 0); globalThis.foe = derbyFoe(S.pro.club); globalThis.from = S.pro.club;`;
    run(move); assert(see(run("derbyCard({ club: foe })")).length > 10); assert.strictEqual(run("derbyCard({ club: LEAGUES[4].clubs[5][0] })"), "");
    assert(run("releaseChance({ league: 4, club: foe, str: 80 }) <= releaseChance({ league: 4, club: LEAGUES[4].clubs[5][0], str: 80 })"));
    assert.strictEqual(await run("derbyAsk({ club: foe })"), true); see(run("JSON.stringify(__m[__m.length - 1])")); run("modal = async (o) => { __m.push(o); return 0; }"); assert.strictEqual(await run("derbyAsk({ club: foe })"), false); assert.strictEqual(await run("derbyAsk({ club: LEAGUES[4].clubs[5][0] })"), true);
    const go = `joinClub({ league: 4, club: foe }); S.fame += 5; S.sig = []; globalThis.mv = derbyMove(from, foe); S.pro.season++; initSeason(false); foeNext(); globalThis.foe = from;`;
    run(move + go); assert.strictEqual(run("mv"), true); assert.strictEqual(run("S.fame"), 490); assert.strictEqual(run("S.sig[0].k"), "betray"); see(run("JSON.stringify([S.log[0], S.news[0]])"));
    run("derbyEve()"); assert.strictEqual(run("S.sig.length"), 1, tag + " 배신자 이야기가 먼저"); run("S.sig = []; derbyEve()"); assert.strictEqual(run("S.sig[0].k"), "dyhome"); run("S.sig = []; derbyEve()"); assert.strictEqual(run("S.sig.length"), 0, "한 번만");
    run(move + go + "S.turn = 5; S.sig[0].t = 5; __m.length = 0; evText = (e, S, d) => e.text(S, d); modal = async (o) => { __m.push(o); return 0; }"); await run("maybeEvent()");
    assert.strictEqual(run("__m.length"), 4, tag + " 개막전이 친정팀이면 두 이야기가 이어서"); assert.strictEqual(run("S.derby.jw.cele"), "no"); run("S.derby.jw.seen = 1");
    // 5) 이벤트 글과 모든 선택지
    for (const k of ["betray", "dyback", "dyhome", "dyeve"]) { const n = run(`SIG_EVENTS.${k}.choices.length`); assert(n >= 2);
      for (const tone of [1, 0, -1]) for (const v of [0, 1, 2]) see(run(`S.derby.jw.tone = ${tone}; SIG_EVENTS.${k}.text(S, { from, opp: from, v: ${v} })`));
      see(run(`SIG_EVENTS.${k}.title`)); for (let i = 0; i < n; i++) { run("S.fame = 500; S.trust = 50; S.cond = 50; S.form = 0; S.buff = 1"); const o = run(`SIG_EVENTS.${k}.choices[${i}].fx(S)`); assert(o && !/undefined|NaN/.test(o), tag + k + i + o); see(o); see(run(`SIG_EVENTS.${k}.choices[${i}].label + SIG_EVENTS.${k}.choices[${i}].hint`)); } }
    // 6) 친정팀 첫 만남: 약속에 따라 결과가 달라요
    const first = (c, o) => { run(`delete S.derby.jw.met; delete S.derby.jw.peace; S.derby.jw.cele = ${JSON.stringify(c)}`); see(run("derbyBanner(S.pro.club, from)")); const x = J(o); assert.strictEqual(run("S.derby.jw.met"), 1); see(run("derbyBanner(S.pro.club, from)")); return x.f; };
    const L0 = { res: "L", gf: 0, ga: 2, goals: 0 }, f = [first("yes", {}), first("no", {}), first("focus", {}), first("focus", L0), first("yes", L0), first("focus", { goals: 0 })];
    assert(f[0] > f[2] && f[2] > f[1] && f[1] > 0 && f[4] < f[3] && f[3] < 0, tag + f); 
    // 7) 돌아가면 dyback, 다른 팀으로 가면 이야기 끝
    run(`globalThis.now = S.pro.club; S.sig = []; joinClub({ league: 4, club: from }); derbyMove(now, from)`); assert.strictEqual(run("S.sig[0].k"), "dyback"); see(run("JSON.stringify(S.news[0])"));
    run(`derbyMove(from, LEAGUES[4].clubs[5][0])`); assert.strictEqual(run("S.derby.jw"), undefined);
    // 8) 옛 저장(S.derby 없음)도 그대로
    run("fresh(4, 0); delete S.derby; foeNext(); derbyBanner(S.pro.club, derbyFoe(S.pro.club)); derbyLine(S.pro.club); derbyEve(); derbyAfter(R0({}), derbyFoe(S.pro.club))");
    // 9) 라이벌 구단 제안이 실제로 오는지
    const hit = run(`(() => { fresh(4, 0, 85); let n = 0; for (let i = 0; i < 400; i++) { const o = []; derbyOffer(o, clubStr(4, derbyFoe(S.pro.club))); n += o.length; } return n / 400; })()`); assert(hit > .25 && hit < .45, tag + hit);
    if (l) for (const t of txt) assert(!HAN.test(t), tag + " 한글: " + t); for (const t of txt) assert(!/undefined|NaN|\[object/.test(t), tag + " 빈 값: " + t);
    if (!l) for (const t of txt) for (const m of t.replace(/<[^>]+>/g, "").matchAll(/([가-힣])(를|와|는) (?:만나요|앞두고|첫 맞대결|마드리드)/g)) assert.strictEqual((m[1].charCodeAt(0) - 0xac00) % 28, 0, "조사: " + t);
    // 10) 실제 경기 코드로 한 시즌
    run("fresh(4, 0, 84); S.fame = 500; runCups = async () => {}; roundTail = async () => {}; showResult = async () => {}; seasonEnd = async () => {};");
    const t0 = Date.now(); for (let i = 0; i < 18; i++) { run(`S.pro.round = ${i}; S.injured = 0; S.ban = 0; derbyEve(); S.sig = [];`); await run("proRound(true)"); }
    const rec = JSON.parse(run("JSON.stringify(S.derby.h)")); assert.strictEqual(rec.es1.slice(0, 3).reduce((a, b) => a + b), 2, tag + " 한 시즌 두 번 " + JSON.stringify(rec)); assert(Object.keys(rec).length >= 20, tag + " 다른 리그 더비도 기록 " + Object.keys(rec).length);
    console.log("ok", tag, "글", txt.length, "더비", Object.keys(rec).length, "시즌", Date.now() - t0 + "ms", "첫 만남 명성", f.join("/"));
    if (process.env.DERBY_SAVES) { const put = (n) => fs.writeFileSync(path.join(process.env.DERBY_SAVES, `${tag}-${n}.json`), run("S.name = " + JSON.stringify({ ko: "테스트", en: "Tester", ja: "テスト", zh: "测试" }[tag]) + "; JSON.stringify(S)"));
      run("fresh(4, 0, 85); foeNext()"); put("eve"); run(move.replace("0)", "0, 85)") + go); put("betray");
      run(`fresh(4, 0, 85); S.pro.round = 18; S.pro.s.apps = 18; S.pro.s.ratings = Array(18).fill(7.5); S.contract.years = 1; S.pending = "season"; S.ssDone = 3;`); put("offer"); }
  }
  for (const t of ["en", "ja", "zh"]) assert.deepStrictEqual(pairs[t].map((d) => d.id), pairs.ko.map((d) => d.id));
  done = true;
})();
