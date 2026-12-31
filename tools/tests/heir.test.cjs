// 2세 상속 규칙 (v2.18.0): 재산 90%, 2세까지만, 명예의 전당 세대 표시, 옛 2세 3억 한 번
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
  vm.runInContext(`popup = (k, run) => run(); var __m = []; modal = async (o) => { __m.push(o); return 1; }; tip = async () => {}; show = () => {}; renderMain = () => {}; renderCreate = () => {}; toast = () => {}; drawCard = () => {}; showRivalIntro = () => {}; avatarCanvas = () => ({}); syncTrust = () => {}; seasonEnd = roundTail = youthEnd = async () => {};`, cx);
  return { run: (c) => vm.runInContext(c, cx), els, cx };
}
(async () => {
  for (const l of ["", "en", "ja", "zh"]) {
    const { run, els } = boot(l), tag = l || "ko";
    const gen1 = () => run(`startCreate(); C.name = "부모"; C.origin = "kr"; newGame(); S.heirV === undefined && S.gen === undefined`);
    const proNow = () => run(`S.phase = "pro"; S.pro = { season: 3, round: 0, club: "FC", league: 0, kit: ["#fff", "#000"] };`);
    const kid = () => run(`startHeir(); C.origin = "kr"; newGame();`);
    const key = () => run("localStorage.getItem(HEIR_KEY)");
    // 상속액: 재산 0, 2억, 13억. 명성과 재능 규칙은 그대로
    for (const [m, w] of [[0, 0], [20000, 18000], [130000, 117000], [-5, 0]]) assert.strictEqual(run(`heirGift({ money: ${m} }).money`), w, tag + " 상속액 " + m);
    assert.deepStrictEqual({ ...run(`heirGift({ score: 1000, money: 1, top: "sho" })`) }, { fame: 50, money: 1, star: "sho" });
    assert.strictEqual(run("heirGift({ score: 9999 }).fame"), 150);
    // 1세 은퇴: 기록과 버튼
    assert(gen1(), "1세"); proNow(); run("S.money = 130000"); await run("retire()");
    assert.strictEqual(JSON.parse(key()).gen, 1); assert.strictEqual(els["b-heir"].hidden, false); assert.strictEqual(els["heir-end"].hidden, true);
    assert(/10%/.test(els["b-heir"].innerHTML) && /10%/.test(run("heirBanner(heirRd())")), tag + " 세금 문구");
    run("initTitle()"); assert.strictEqual(els["btn-heir"].hidden, false); assert(/10%/.test(els["btn-heir"].innerHTML));
    // 2세 시작: 90%, 새 규칙 표시, 3억 제외
    kid(); assert.strictEqual(run("S.gen"), 2); assert.strictEqual(run("S.money"), 117000); assert.strictEqual(key(), null);
    assert.strictEqual(run("heirBonus()"), false); assert.strictEqual(run("S.money"), 117000);
    // 2세 은퇴: 기록 없음, 버튼 숨김, 안내
    proNow(); await run("retire()");
    assert.strictEqual(key(), null, tag + " 2세 기록"); assert.strictEqual(els["b-heir"].hidden, true); assert.strictEqual(els["heir-end"].hidden, false); assert(els["heir-end"].textContent);
    run("initTitle()"); assert.strictEqual(els["btn-heir"].hidden, true);
    // 새 1세 은퇴: 다시 2세
    gen1(); assert.strictEqual(run("S.gen"), undefined); proNow(); await run("retire()");
    assert.strictEqual(els["b-heir"].hidden, false); assert.strictEqual(els["heir-end"].hidden, true); assert.strictEqual(JSON.parse(key()).gen, 1);
    // 예전 버전이 남긴 2세 이상의 기록, gen이 없는 기록
    for (const g of [2, 3]) { run(`localStorage.setItem(HEIR_KEY, JSON.stringify({ name: "옛", gen: ${g}, money: 9 }))`); assert.strictEqual(run("heirRd()"), null); run("startHeir()"); assert.strictEqual(run("C.heir"), null); }
    run(`localStorage.setItem(HEIR_KEY, JSON.stringify({ name: "옛", money: 100 }))`); assert(run("heirRd()"));
    // 옛 2세, 3세 저장: 유스와 프로 모두 한 번만. 실제 이어하기를 두 번
    for (const g of [2, 3]) for (const ph of ["youth", "pro"]) {
      gen1(); run(`S.gen = ${g}; S.money = 500; S.contract = {};`); if (ph === "pro") run(`S.phase = "pro"; ensureWorld = () => { W = W || {}; }; S.pro = { season: 3, round: 0, club: "FC", league: 0, kit: [] };`);
      run("flushSave(); __m.length = 0");
      await run("resume()"); assert.strictEqual(run("S.money"), 30500, `${tag} ${ph} ${g}세 지급`);
      assert.strictEqual(run("load().money"), 30500, "바로 저장"); assert.strictEqual(run("load().heirV"), 1);
      assert(run("S.log[0]").includes("👨‍👦"));
      run("$('modal').hidden = true; heirBonusTell()"); const o = run("__m[__m.length - 1]"); assert(/💰/.test(o.html));
      if (l) for (const s of [o.title, o.html, o.buttons[0].label, run("S.log[0]")]) assert(!/[가-힣]/.test(s), tag + " 한글: " + s);
      await run("resume()"); assert.strictEqual(run("S.money"), 30500, `${tag} ${ph} 두 번째`);
      assert.strictEqual(run("S.gen"), g);
    }
    gen1(); run("S.money = 500; flushSave()"); await run("resume()"); assert.strictEqual(run("S.money"), 500, "1세 제외");
    run(`S.gen = 2; S.phase = "retired"`); assert.strictEqual(run("heirBonus()"), false, "은퇴 제외");
    // 명예의 전당: 새 기록에 세대, 표시
    gen1(); proNow(); assert.strictEqual(run("hofDetailData().gen"), 1); run("S.gen = 2"); assert.strictEqual(run("hofDetailData().gen"), 2);
    const W = { "": "2세", en: "Gen 2", ja: "2世", zh: "第2代" }[l];
    assert(run("hofGen({ d: { gen: 2 } })").includes(W)); assert(run(`hofGen({ d: '{"gen":2}' })`).includes(W));
    for (const d of ["{ gen: 1 }", "{}", "null", "'깨짐'", "{ gen: '<b>' }", "{ gen: 1e9 }"]) assert.strictEqual(run(`hofGen({ d: ${d} })`), "", d);
    if (l) { const t = els["heir-end"].textContent + els["b-heir"].innerHTML.replace(/<small>.*?<\/small>/, "") + run("heirBanner({ name: 'A', grade: '', money: 1 })"); assert(!/[가-힣]/.test(t), tag + " 한글 " + t); }
    console.log("ok", tag);
  }
})().catch((e) => { console.error(e); process.exit(1); });
