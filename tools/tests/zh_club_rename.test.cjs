// 중국어판 구단 이름 바꾸기: 옛 이름이 든 저장, 백업, 은퇴 기록을 읽어도 새 이름으로 이어져요 (v2.19.4)
// OLD_ROOT=<v2.19.3 폴더>를 주면 그 버전이 실제로 만든 저장으로도 돌려요
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
let root = path.join(__dirname, "../..");
function boot(l) {
  const dir = path.join(root, l), els = {}, LATE = new Set(["b-heir", "heir-end", "btn-heir", "btn-quick", "save-warn", "loading"]);
  const mk = (id0) => {
    const st = { id: id0, hidden: false, innerHTML: "", textContent: "" };
    return new Proxy(function () {}, {
      get(t, k) {
        if (k in st) return st[k];
        if (k === "querySelectorAll") return () => [];
        if (k === "querySelector") return () => null;
        if (k === "getContext") return () => mk("ctx");
        if (k === "classList") return { toggle() {}, add() {}, remove() {}, contains: () => true };
        if (k === "style" || k === "dataset") return (st[k] = {});
        if (k === "measureText") return () => ({ width: 10 });
        if (k === "createLinearGradient" || k === "createRadialGradient") return () => ({ addColorStop() {} });
        if (k === "parentNode") return (st[k] = mk("parent"));
        if (k === "then" || k === "nextElementSibling") return undefined;
        if (k === Symbol.toPrimitive) return () => "";
        return typeof k === "string" ? () => mk("x") : undefined;
      },
      set(t, k, v, me) { st[k] = v; if (k === "id") els[v] = me; return true; },
      apply: () => mk("x"),
    });
  };
  const el = mk;
  const cx = {
    console, process, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {}, setImmediate, performance: { now: () => Date.now() }, requestAnimationFrame() {}, navigator: {}, location: { href: "" }, devicePixelRatio: 1,
    localStorage: { _d: {}, getItem(k) { return this._d[k] ?? null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } },
    document: { getElementById: (id) => els[id] || (LATE.has(id) ? null : (els[id] = el(id))), querySelectorAll: () => [], querySelector: () => null, createElement: () => el(""), body: el("body"), fonts: null, addEventListener() {} },
    window: { scrollTo() {}, addEventListener() {}, devicePixelRatio: 1, scrollY: 0, W2_LANG: l || undefined },
  };
  cx.globalThis = cx; vm.createContext(cx);
  vm.runInContext(`var addEventListener = () => {}, openCloud = () => {}, openNotices = () => {}, cloudAuto = () => {}, track = () => {}; var T = (ko, en) => ${l === "en"} ? en : ko;
    var W2Reward = new Proxy({}, { get: (t, k) => k === "active" || k === "has" ? () => false : () => 0 }), W2Ads = W2Reward, Sfx = new Proxy({}, { get: () => () => {} });`, cx);
  for (const f of ["data", "avatar", "match", "minigames", "events", "stories", "life", "world", "engine", "game"]) {
    const p = path.join(dir, f + ".js"); vm.runInContext(fs.readFileSync(fs.existsSync(p) ? p : path.join(root, f + ".js"), "utf8"), cx, { filename: l + "/" + f + ".js" });
  }
  vm.runInContext(`var __m = []; modal = async (o) => { __m.push(o); return 1; }; tip = async () => {}; show = () => {}; renderMain = () => {}; renderCreate = () => {}; toast = () => {}; drawCard = () => {}; showRivalIntro = () => {}; avatarCanvas = () => ({}); syncTrust = () => {}; roundTail = async () => {};`, cx);
  return { run: (c) => vm.runInContext(c, cx), els, cx };
}
const OLD = ["马德里竞技", "马德里皇家"], NEW = ["马德里红白", "马德里王冠"];
const has = (s, a) => a.some((n) => s.includes(n));
const make = (g, club) => g.run(`startCreate(); C.name = "A"; C.origin = "kr"; newGame(); initWorld(); initLeagues(); initCups(null); rivalPickClub();
  S.phase = "pro"; { const c = clubData(4, "${club}"); joinClub({ league: 4, club: c[0], str: c[1], kit: [c[2], c[3]] }); }
  news("${club} 2:1"); S.lgMem = LEAGUES.map((l) => l.clubs.map((c) => c[0])); JSON.stringify(S)`);
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });
(async () => {
  for (const i of [0, 1]) {
    let old;
    if (process.env.OLD_ROOT) { const now = root; root = path.resolve(process.env.OLD_ROOT); old = make(boot("zh"), OLD[i]); root = now; }
    else { old = make(boot("zh"), NEW[i]); NEW.forEach((n, k) => { old = old.split(n).join(OLD[k]); }); }
    assert.ok(old.includes(OLD[i]) && !has(old, NEW), "준비: 옛 이름만 든 저장");
    const g = boot("zh"); g.cx.__old = old;
    g.run(`localStorage.setItem(SAVE_KEY, __old)`); await g.run("resume()");
    assert.strictEqual(g.run("S.pro.club"), NEW[i]); assert.strictEqual(g.run("W.p.me.c"), NEW[i]);
    assert.ok(g.run(`!!clubData(S.pro.league, S.pro.club) && !!crestId(S.pro.club)`), "구단 정보와 엠블럼");
    assert.strictEqual(g.run("LEAGUES[4].clubs.length"), 10);
    assert.ok(g.run("LEAGUES.every((l) => l.clubs.every((c) => W.c[c[0]] && S.lgs[l.id].table[c[0]]))"), "모든 구단과 순위표");
    assert.strictEqual(g.run("Object.keys(W.c).length"), Object.keys(JSON.parse(old).world.c).length, "구단 수 그대로");
    assert.strictEqual(g.run("Object.keys(W.p).length"), Object.keys(JSON.parse(old).world.p).length, "선수 수 그대로");
    g.run("save(); flushSave()"); assert.ok(!has(g.run("localStorage.getItem(SAVE_KEY)"), OLD), "다시 저장하면 옛 이름이 없어요");
  }
  const src = (f) => fs.readFileSync(path.join(root, "zh", f), "utf8"), g = boot("zh");
  assert.ok(!has(g.run("JSON.stringify(LEAGUES)"), OLD));
  // 서버 백업과 이전 코드, 세계 명예의 전당
  const c = src("cloud.js"), a = c.indexOf("function cleanSave"), o = src("online.js");
  vm.runInContext(c.slice(a, c.indexOf("function saveSummary")) + o.match(/const fv = .*/)[0], g.cx);
  assert.strictEqual(g.run(`JSON.stringify(cleanSave({ "马德里竞技": { c: ["马德里皇家"] } }))`), '{"马德里红白":{"c":["马德里王冠"]}}');
  assert.strictEqual(g.run(`fv({ stringValue: '{"s":[[1,"马德里竞技",4]]}' })`), '{"s":[[1,"马德里红白",4]]}');
  // 기기의 은퇴 기록
  g.run(`localStorage.setItem(HOF_KEY, JSON.stringify([{ name: "A", pos: "fw", score: 1, peak: 1, g: 0, a: 0, trophies: 0, ballon: 0, rival: "B", h2h: { w: 0, d: 0, l: 0 }, d: { s: [[1, "马德里竞技", 4]] } }]));
    globalThis.__hof = null; hofAdj = (e) => { __hof = e; return 1; }; openHof("mine")`);
  assert.strictEqual(g.run("__hof.d.s[0][1]"), "马德里红白");
  done = true; console.log("zh_club_rename ok");
})().catch((e) => { console.error(e); process.exit(1); });
