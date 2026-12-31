// 유스 끝 입단 제안에서 멈춘 옛 저장: 월드에 없는 구단을 골라도 입단돼요 (v2.19.3)
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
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
  for (const f of ["data", "avatar", "match", "minigames", "events", "stories", "life", "world", "derby", "engine", "game"]) {
    const p = path.join(dir, f + ".js"); vm.runInContext(fs.readFileSync(fs.existsSync(p) ? p : path.join(root, f + ".js"), "utf8"), cx, { filename: l + "/" + f + ".js" });
  }
  vm.runInContext(`var __m = []; modal = async (o) => { __m.push(o); return 1; }; tip = async () => {}; show = () => {}; renderMain = () => {}; renderCreate = () => {}; toast = () => {}; drawCard = () => {}; showRivalIntro = () => {}; avatarCanvas = () => ({}); syncTrust = () => {}; roundTail = async () => {};`, cx);
  return { run: (c) => vm.runInContext(c, cx), els, cx };
}
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });
(async () => {
  for (const l of ["", "en", "ja", "zh"]) {
    const { run } = boot(l), tag = l || "ko";
    // 구단이 추가되기 전 버전에서 제안 화면까지 온 저장: 월드와 순위표에 새 리그가 통째로 없어요
    run(`startCreate(); C.name = "A"; C.origin = "kr"; newGame(); initWorld(); initLeagues(); initCups(null); rivalPickClub();
      loadingOn = async () => {}; negotiate = async () => {}; S.pending = "offers";
      globalThis.__lg = LEAGUES.find((x) => !x.gulf && x.id !== S.rival.league && !x.clubs.some((c) => c[0] === S.rival.club)).id;
      globalThis.__club = LEAGUES[__lg].clubs[0][0]; globalThis.__shown = null;
      { const gone = new Set(LEAGUES[__lg].clubs.map((c) => c[0]));
        for (const n of gone) delete W.c[n]; for (const p of Object.values(W.p)) if (gone.has(p.c)) delete W.p[p.id]; delete S.lgs[__lg]; }
      offerScreen = async () => { __shown = !!S.world.c[__club]; const c = clubData(__lg, __club); return { league: __lg, club: __club, str: c[1], kit: [c[2], c[3]] }; };
      save(); flushSave();`);
    assert.strictEqual(run("!!S.world.c[__club]"), false, tag + " 준비: 구단이 없어야 해요");
    await run("resume()");
    assert.strictEqual(run("__shown"), true, tag + " 제안 화면 전에 구단이 채워져요");
    assert.strictEqual(run("S.phase"), "pro", tag); assert.strictEqual(run("S.pro.club === __club && W.p.me.c === __club"), true, tag + " 입단");
    assert.strictEqual(run("W.c[__club].ids.filter((x) => x === 'me').length"), 1, tag + " 명단에 한 번만");
    assert.strictEqual(run("LEAGUES.every((x) => x.clubs.every((c) => W.c[c[0]] && S.lgs[x.id].table[c[0]]))"), true, tag + " 모든 구단과 순위표");
    assert.strictEqual(run("S.pending"), null, tag);
  }
  done = true; console.log("youth_offers ok");
})().catch((e) => { console.error(e); process.exit(1); });
