/* 커리어 자동 시뮬 (화면 없이)
 * 사용: node tools/sim.js <게임 폴더> <커리어 수> <포지션> <유스>
 *   TITLE=<칭호 id>  그 칭호를 처음부터 달고 시작해요 (none: 칭호를 달지 않아요, 비우면 처음 딴 칭호를 달아요)
 *   HUNT=euslam|worldking  아직 우승하지 않은 대상 리그의 제안을 먼저 골라요 (칭호를 노리는 사람 흉내)
 *   KEEP=1  커리어가 바뀌어도 기기 기록(칭호, 우승한 리그)을 남겨요 (여러 선수 합산 확인)
 *   STRONG=1  재능 ★5와 최고 트레이너로 시작해요 (잘 키우는 사람 흉내)
 *   STORE=<파일>  기기 기록을 파일에 남겨 다음 실행이 이어받아요 (KEEP=1과 같이)
 *   JSONL=1  커리어마다 결과를 한 줄 JSON으로 찍어요 */
const vm = require("vm"), fs = require("fs"), path = require("path");
const dir = process.argv[2], N = +process.argv[3] || 20, POSARG = process.argv[4] || "wg", ORG = process.argv[5] || "kr";
function fakeEl(id) {
  const store = {};
  return new Proxy(function () {}, {
    get(t, k) {
      if (k === "id") return id;
      if (k in store) return store[k];
      if (k === "querySelectorAll") return () => [];
      if (k === "querySelector") return () => null;
      if (k === "getContext") return () => fakeEl("ctx");
      if (k === "classList") return { toggle() {}, add() {}, remove() {}, contains: () => false };
      if (k === "style" || k === "dataset") return (store[k] = store[k] || {});
      if (k === "getBoundingClientRect") return () => ({ left: 0, top: 0, width: 10, height: 10 });
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "createLinearGradient") return () => ({ addColorStop() {} });
      if (k === "then") return undefined;
      if (k === Symbol.toPrimitive) return () => "";
      return typeof k === "string" && /^[a-z]/.test(k) ? (...a) => fakeEl("x") : undefined;
    },
    set(t, k, v) {
      store[k] = v;
      if (k === "onclick" && typeof v === "function" && !["b-watch", "ss-retire", "btn-new", "btn-continue", "btn-hof", "btn-hof-back", "btn-create-home", "b-again", "b-share", "rival-card"].includes(id)) setImmediate(() => v({ currentTarget: null }));
      return true;
    },
    apply() { return fakeEl("x"); },
  });
}
const ctx = {
  process, console, Math, JSON, Date, Promise, setTimeout: (f) => setImmediate(f), clearTimeout() {}, setInterval() { return 0; }, clearInterval() {}, setImmediate,
  localStorage: { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } },
  document: { getElementById: (id) => fakeEl(id), querySelectorAll: () => [], querySelector: () => null, createElement: () => fakeEl("new"), body: fakeEl("body"), fonts: null, addEventListener: () => {} },
  window: { scrollTo() {}, addEventListener() {}, devicePixelRatio: 1, scrollY: 0 }, devicePixelRatio: 1, performance: { now: () => Date.now() }, requestAnimationFrame() {}, navigator: {}, location: { href: "" },
};
/* 별도 컨텍스트는 전역을 찾을 때마다 느려서, 이 프로세스의 전역에 그대로 얹어요 */
ctx.window.AudioContext = undefined;
for (const k of Object.keys(ctx)) if (!["process", "console", "Math", "JSON", "Date", "Promise", "setImmediate"].includes(k)) Object.defineProperty(globalThis, k, { value: ctx[k], writable: true, configurable: true });
const STORE = process.env.STORE;
if (STORE && fs.existsSync(STORE)) localStorage._d = JSON.parse(fs.readFileSync(STORE, "utf8"));
const run = (code, name) => vm.runInThisContext(code, { filename: name || "sim" });
run("var addEventListener = () => {}, openCloud = () => {}, openNotices = () => {}, cloudAuto = () => {}, cloudPut = () => {}, cloudTimer = 0;");
const quiet = (vals) => new Proxy({}, { get: (t, k) => vals[k] || (() => 0) }), no = () => false;
const STUB = { T: (ko) => ko, track() {}, Sfx: quiet({}), W2Reward: quiet({ active: no, has: no, sponsorVisible: no }) }; STUB.W2Ads = STUB.W2Reward;
for (const k of Object.keys(STUB)) Object.defineProperty(globalThis, k, { value: STUB[k], writable: true, configurable: true });
for (const f of ["data.js", "avatar.js", "replay.js", "match.js", "minigames.js", "events.js", "stories.js", "life.js", "world.js", "derby.js", "engine.js", "game.js", "ach.js", "no1.js"]) if (fs.existsSync(path.join(dir, f))) run(fs.readFileSync(path.join(dir, f), "utf8").replace("const sleepMs =", "var sleepMs ="), f);
/* 세계 랭킹 1위 칭호: 서버에 묻지 않고, TITLE=worldno1일 때만 계속 1위인 것으로 봐요 */
run(`no1Check = async () => false; no1Mine = () => process.env.TITLE === "worldno1";`);
run(`
  modal = async (o) => { const bs = o.buttons || [{value:true}]; const real = bs.filter(b => b.value !== null && b.value !== false); return (real.length ? real[Math.floor(Math.random()*real.length)] : bs[0]).value; };
  shootoutUI = async (a, b) => shootoutAuto(a, b); tip = async () => {}; sleepMs = async () => {}; show = () => {}; renderMain = () => {}; floatFx = () => {}; toast = () => {};
  offerScreen = async ({ offers, stay }) => { if (!offers.length) return null; const v = (o) => o.str * Math.min(1, starterProb(o.club) + .2); const best = [...offers].sort((a,b)=> v(b) - v(a))[0]; if (stay && v(best) <= clubStr(S.pro.league,S.pro.club) * Math.min(1, starterProb(S.pro.club) + .2) + 1) return null; return best; };
  globalThis.__run = async function(pos, org) {
    C.name = "테스트"; C.diff = process.env.DIFF || "normal"; C.pos = pos; C.foot = "R"; C.look = {skin:0,hair:0,hairColor:0,number:7}; C.origin = org; C.roll = rollStats(pos);
    const HUNT = { euslam: [4, 5, 12, 13, 14], worldking: [0, 1, 2, 3, 4, 5, 12, 13, 14, 18] }[process.env.HUNT];
    if (!globalThis.__off) { globalThis.__off = offerScreen; offerScreen = async (o) => {
      if (HUNT) { const won = new Set(S.career.seasons.filter((s) => s.rank === 1).map((s) => s.league)); if (process.env.HUNT === "worldking" && typeof wkWon === "function") wkWon().forEach((x) => won.add(x));
        const c = o.offers.filter((x) => HUNT.includes(x.league) && !won.has(x.league) && x.league !== (S.pro && S.pro.league)).sort((a, b) => b.str - a.str)[0];
        if (c && (!S.pro || won.has(S.pro.league) || !HUNT.includes(S.pro.league))) return c;
        if (o.stay && S.pro && HUNT.includes(S.pro.league) && !won.has(S.pro.league)) { const same = o.offers.filter((x) => x.league === S.pro.league && x.str > clubStr(S.pro.league, S.pro.club) + 2).sort((a, b) => b.str - a.str)[0]; return same || null; } }
      return globalThis.__off(o); }; }
    if (!process.env.KEEP) for (const k of Object.keys(localStorage._d)) localStorage.removeItem(k);
    newGame();
    if (process.env.STRONG) { for (const k of STAT_KEYS) S.talent[k] = 5; S.gear.trainer = 3; }
    const TT = process.env.TITLE;
    if (TT && TT !== "none") { achWr(TITLE_KEY, { ...achRd(TITLE_KEY, {}), [TT]: "sim" }); S.title = TT; }
    const had = new Set(Object.keys(achRd(TITLE_KEY, {})));
    const fixTitle = () => { if (TT) S.title = TT === "none" ? "none" : TT; };   // "none": 자동 장착도 막아요 (없는 칭호라 효과 0)
    fixTitle();
    const out = { youth: [], seasons: [] };
    if (process.env.DUMP === "start") return JSON.stringify(S);
    // 유스: 자동 진행과 같은 규칙
    while (S.phase === "youth") {
      if (S.pending === "tournament") { busy = false; await runTournament(); for (let k = 0; k < 20000 && S.pending === "tournament"; k++) await new Promise(r => setImmediate(r)); continue; }
      const left = S.month <= 6 ? 6 - S.month : 12 - S.month;
      let a;
      if (S.injured > 0 || S.cond < 42 || (left <= 1 && S.cond < 62)) a = { kind: "rest" };
      else { const ws = Object.entries(POS[S.pos].w).filter(([, w]) => w > 0); a = { kind: "train", key: ws.sort((x, y) => (S.stats[x[0]] / x[1]) - (S.stats[y[0]] / y[1]))[0][0] }; }
      await turn(a, null, true);
      if (S.month === 1 || S.phase !== "youth") out.youth.push({ y: S.year, ovr: OVR(), rv: ROVR(), fame: Math.round(S.fame), money: S.money, tro: S.youth.trophies });
    }
    if (!out.youth.length) out.youth.push({ y: S.year, ovr: OVR(), rv: ROVR(), fame: Math.round(S.fame), money: S.money, tro: S.youth.trophies });
    if (process.env.DUMP === "pro") return JSON.stringify(S);
    if (process.env.RAT) { const by = {}, ps = {}, tm = []; const names = Object.keys(W.c); for (let i = 0; i < 400; i++) { const a = pick(names), b = pick(names.filter(x => W.c[x].l === W.c[a].l && x !== a)); const r = playAI(teamFor(a, { home: true }), teamFor(b)); for (const [p, v] of r.ratings) { const x = r.all.get(p); if (x.mins < 60) continue; (by[p.r] = by[p.r] || []).push(v); const q = ps[p.r] = ps[p.r] || { pa: 0, pc: 0, da: 0, dc: 0, ta: 0, tc: 0, n: 0 }; q.pa += x.pa; q.pc += x.pc; q.da += x.da; q.dc += x.dc; q.ta += x.ta; q.tc += x.tc; q.n++; } if (r.team) tm.push(r.team); } return JSON.stringify({ rat: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2)])), per: Object.fromEntries(Object.entries(ps).map(([k, q]) => [k, { pa: (q.pa / q.n).toFixed(1), acc: (q.pc / Math.max(1,q.pa) * 100).toFixed(0), dr: (q.da / q.n).toFixed(2), tk: (q.ta / q.n).toFixed(2) }])), team: tm.length ? { pa: (tm.reduce((s, t) => s + t.home.pa + t.away.pa, 0) / tm.length / 2).toFixed(0), acc: (tm.reduce((s, t) => s + t.home.pc / t.home.pa + t.away.pc / t.away.pa, 0) / tm.length / 2 * 100).toFixed(0), sh: (tm.reduce((s, t) => s + t.home.sh + t.away.sh, 0) / tm.length / 2).toFixed(1), xg: (tm.reduce((s, t) => s + t.home.xg + t.away.xg, 0) / tm.length / 2).toFixed(2) } : null }); }
    if (process.env.STAT) { const out = []; const names = Object.keys(W.c); for (let i = 0; i < 400; i++) { const a = pick(names), b = pick(names.filter(x => W.c[x].l === W.c[a].l && x !== a)); const H = teamFor(a, { home: true }), A = teamFor(b); const m = genMatch(H, A); const nH = m.evs.filter(e => e.side === "home").length, nA = m.evs.length - nH; const r = finishMatch(m); out.push([xiAvg(a) - xiAvg(b), nH, nA, r.hg, r.ag, r.cards.filter(c=>c.kind==="yc").length, r.cards.filter(c=>c.kind!=="yc"&&c.kind!=="inj").length, r.cards.filter(c=>c.kind==="inj").length]); } return JSON.stringify(out); }
    while (S.phase === "pro") {
      if (process.env.DUMP === "late" && S.age >= 33) return JSON.stringify(S);
      if (process.env.DUMP === "wc" && S.pro.season === 4) return JSON.stringify(S);
      const before = S.career.seasons.length;
      const ssn = S.pro.season;
      await quickSeason(true);
      for (let k = 0; k < 20000 && S.phase === "pro" && S.pro.season === ssn; k++) await new Promise(r => setImmediate(r));
      const last = S.career.seasons[S.career.seasons.length - 1];
      if (last && S.career.seasons.length > before) out.seasons.push({ ...last, fame: Math.round(S.fame), rvovr: ROVR(), tier: LEAGUES[last.league].tier, st: Object.values(S.stats).map(v=>Math.round(v)).join("/"), rvpos: S.rival.pos, topG: (last.lgTop || []).join(","), gpm: last.gpm });
      if (S.phase === "retired") break;
      if (S.age >= 35 && S.phase === "pro") { await retire(); break; }
      if (S.career.seasons.length > 25) break;
    }
    out.titles = Object.keys(achRd(TITLE_KEY, {})).filter((k) => !had.has(k)); out.wk = typeof wkWon === "function" ? [...wkWon()] : []; out.fameEnd = Math.round(S.fame); out.moneyEnd = S.money;
    out.score = careerScore(); out.grade = gradeOf(out.score); out.c = S.career; out.rv = S.rival.career;
    return out;
  };
`);
(async () => {
  const all = [];
  if (process.env.DUMP || process.env.RAT) { console.log(await globalThis.__run(POSARG, ORG)); process.exit(0); }
  for (let i = 0; i < N; i++) { const o = await globalThis.__run(POSARG, ORG); all.push(o);
    if (STORE) { fs.writeFileSync(STORE + ".tmp", JSON.stringify(localStorage._d)); fs.renameSync(STORE + ".tmp", STORE); }
    if (process.env.JSONL) console.log(JSON.stringify({ pos: POSARG, title: process.env.TITLE || "", peak: o.c.peakOvr, ballon: o.c.ballon, score: o.score, fame: o.fameEnd, money: o.moneyEnd, trophies: o.c.trophies.length, titles: o.titles, wk: o.wk, s: o.seasons.map((s) => [s.age, s.league, s.rank, s.l, s.ballon, (s.cw || []).length, s.ovr, s.apps, s.gp, s.starts]), wc: o.c.wc || [] })); }
  const verbose = process.env.V;
  if (verbose) { const o = all[0]; console.log(o.youth.map(y => `Y${y.y} ovr ${y.ovr} rv ${y.rv} fame ${y.fame} $${y.money} tro ${y.tro}`).join("\n")); console.log(o.seasons.map(s => `S${s.season} age${s.age} ${s.club}(T${s.tier}) rank${s.rank} ovr${s.ovr} apps${s.apps}/${s.starts} g${s.g} a${s.a} avg${s.avg} bal#${s.ballon} ${s.awards.join(",")} | rv ${s.rv.club} g${s.rv.g} a${s.rv.a} b#${s.rv.b} rvovr${s.rvovr} fame${s.fame} st ${s.st} topG ${s.topG}`).join("\n")); }
  const avg = (f) => (all.reduce((x, o) => x + f(o), 0) / all.length).toFixed(2);
  const firstT3 = all.map(o => (o.seasons.find(s => s.tier === 3) || {}).age || 0);
  console.log(`N=${N} pos=${POSARG} org=${ORG}`);
  console.log(`youth end ovr ${avg(o => o.youth[o.youth.length - 1].ovr)} rv ${avg(o => o.youth[o.youth.length - 1].rv)} fame ${avg(o => o.youth[o.youth.length - 1].fame)}`);
  console.log(`debut tier ${avg(o => o.seasons[0].tier)} peakOvr ${avg(o => o.c.peakOvr)} seasons ${avg(o => o.seasons.length)}  reachT3 ${firstT3.filter(Boolean).length}/${N} avgAgeT3 ${(firstT3.filter(Boolean).reduce((a, b) => a + b, 0) / Math.max(1, firstT3.filter(Boolean).length)).toFixed(1)}`);
  console.log(`career g ${avg(o => o.c.g)} a ${avg(o => o.c.a)} ballon ${avg(o => o.c.ballon)} top3 ${avg(o => o.c.ballonTop3)} awards ${avg(o => o.c.awards.length)} trophies ${avg(o => o.c.trophies.length)} | rival g ${avg(o => o.rv.g)} ballon ${avg(o => o.rv.ballon)}`);
  console.log(`score ${avg(o => o.score)} grades: ` + Object.entries(all.reduce((m, o) => (m[o.grade] = (m[o.grade] || 0) + 1, m), {})).map(([g, n]) => `${g}:${n}`).join("  "));
  const tg = all.flatMap(o => o.seasons.map(s => s.topG.split(",").map(Number))); console.log("league top scorers avg by league:", [0,1,2,3,4,5].map(i => (tg.reduce((a,x)=>a+x[i],0)/tg.length).toFixed(1)).join(" "));
  const gpg = all.map(o => o.c.g / Math.max(1, o.c.apps)); console.log("goals/match", (all.flatMap(o=>o.seasons.map(s=>s.gpm)).reduce((a,b)=>a+b,0)/all.flatMap(o=>o.seasons).length).toFixed(2)); console.log("my goals/app", (gpg.reduce((a,b)=>a+b,0)/gpg.length).toFixed(2), "apps", avg(o=>o.c.apps));
  const tc = {}; for (const o of all) for (const t of o.titles) tc[t] = (tc[t] || 0) + 1;
  console.log("titles " + Object.entries(tc).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}:${(n / N * 100).toFixed(0)}%`).join(" "));
  console.log(`fame end ${avg(o => o.seasons[o.seasons.length - 1].fame)}`);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
