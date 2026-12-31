// 리그 득점왕·도움왕 공동 수상 + 지난 시즌 보정 (v2.19.2)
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
  vm.runInContext(`var __m = []; modal = async (o) => { __m.push(o); return 1; }; tip = async () => {}; show = () => {}; renderMain = () => {}; renderCreate = () => {}; toast = () => {}; drawCard = () => {}; showRivalIntro = () => {}; avatarCanvas = () => ({}); syncTrust = () => {}; roundTail = youthEnd = async () => {};`, cx);
  return { run: (c) => vm.runInContext(c, cx), els, cx };
}
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });
(async () => {
  for (const l of ["", "en", "ja", "zh"]) {
    const { run, els } = boot(l), tag = l || "ko";
    run(`startCreate(); C.name = "A"; C.origin = "kr"; newGame(); S.phase = "pro"; initWorld(); initLeagues(); initCups(null); S.phase = "pro"; S.pro = {}; joinClub({ league: 0, club: LEAGUES[0].clubs[0][0] }); S.pro.season = 1; S.pro.round = 0; initSeason(true); rivalPickClub();`);
    const set = (g, a, og, oa) => run(`{ const ps = leaguePlayers(S.pro.league); for (const p of Object.values(W.p)) { p.s.ap = 17; p.s.g = 1; p.s.a = 1; p.s.rs = 17 * 6.5; }
      const me = W.p.me, o = ps.find((p) => p.id !== "me" && p.id !== "rv" && p.r === "fw") || ps.find((p) => p.id !== "me" && p.id !== "rv"); globalThis.__o = o.id;
      me.s.g = ${g}; me.s.a = ${a}; o.s.g = ${og}; o.s.a = ${oa}; S.pro.s.g = ${g}; S.pro.s.a = ${a}; S.pro.s.apps = 17; S.pro.s.ratings = Array(17).fill(7.6); }`);
    const ids = (k) => [...run(`leagueAwards(S.pro.league).${k}.map((p) => p.id)`)], o = () => run("__o");
    set(20, 2, 20, 9); assert.deepStrictEqual(ids("boots"), [o(), "me"], tag + " 공동 득점왕"); assert.deepStrictEqual(ids("asts"), [o()]);
    set(20, 9, 19, 9); assert.deepStrictEqual(ids("boots"), ["me"]); assert.deepStrictEqual(ids("asts"), ["me", o()], tag + " 공동 도움왕");
    set(19, 2, 20, 9); assert.deepStrictEqual(ids("boots"), [o()], tag + " 2위");
    // 실제 시즌 결산
    set(20, 2, 20, 9); run("leaguePlayers(1).slice(0, 2).forEach((p) => { p.s.g = 12; })"); run("loadingOn = async () => {}; offseason = worldCup = async () => {}"); run("seasonEnd()"); await new Promise((r) => setTimeout(r, 50));
    const last = run("S.career.seasons[S.career.seasons.length - 1]");
    assert(last && last.awards.some((x) => x.includes("👟")), tag + " 결산 지급"); assert(!last.awards.some((x) => x.includes("🎯")), tag + " 도움왕 아님");
    const row = els["ss-body"].innerHTML.split('class="aw-row"')[1]; assert.strictEqual((row.split("👑")[0].match(/data-pid/g) || []).length, 2, tag + " 다른 리그 공동 득점왕 두 명");
    if (l) assert(!/[가-힣]/.test(row.replace(/<a .*?<\/a>/g, "")), tag + " 한글 " + row);
    // 보정: 예전 기록에서 상만 빼고 되살리기, 두 번 불러도 한 번
    const strip = `{ const s = S.career.seasons[S.career.seasons.length - 1]; s.awards = s.awards.filter((x) => !x.includes("👟")); S.career.awards = S.career.awards.filter((x) => !x.includes("👟")); }`;
    const want = run(`S.career.awards.find((x) => x.includes("👟"))`);
    run(strip); const f0 = run("S.fame"), s0 = run("S.career.awardScore"); run("fixTiedBoot(); fixTiedBoot()");
    assert.deepStrictEqual([...run(`S.career.awards.filter((x) => x.includes("👟"))`)], [want], tag + " 보정 한 번");
    assert.strictEqual(run("S.career.awardScore") - s0, 8); assert.strictEqual(run("S.fame") - f0, 4); assert(run("S.log[0]").includes("👟")); if (l) assert(!/[가-힣]/.test(run("S.log[0]")));
    for (const c of ["s.g = 19", "s.apps = 8", "delete s.lgTop"]) { run(strip); run(`{ const s = S.career.seasons[S.career.seasons.length - 1]; const b = JSON.stringify(s); ${c}; fixTiedBoot(); globalThis.__n = s.awards.some((x) => x.includes("👟")); S.career.seasons[S.career.seasons.length - 1] = JSON.parse(b); }`); assert.strictEqual(run("__n"), false, tag + " 제외 " + c); }
    console.log("ok", tag);
  }
  done = true;
})().catch((e) => { console.error(e); process.exit(1); });
