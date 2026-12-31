/* 🪟 저절로 뜨는 창의 순서 (v2.20.0). 네 언어판 game.js의 진짜 대기열과 modal을 가짜 화면에서 돌려요
 * 사용: node tools/tests/popup.test.cjs */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
function boot(l) {
  const g = fs.readFileSync(path.join(ROOT, l, "game.js"), "utf8"), a = g.indexOf("const POP_ORDER"), z = g.indexOf("let toastTimer", a); assert.ok(a > 0 && z > a);
  const at = { now: 1e12, scr: "main", cover: false }, every = [];
  const scr = (n) => { const e = { classList: { contains: () => at.scr === n }, contains: (x) => x === e }; return e; };
  const els = { "scr-title": scr("title"), "scr-main": scr("main"), "scr-match": scr("match") };
  const md = els.modal = { hidden: true, _h: "", box: null, btns: [], get firstElementChild() { return this.box; }, get innerHTML() { return this._h; },
    set innerHTML(h) { this._h = h; this.box = h ? { scrollTop: 0, classList: { add() {} } } : null; this.btns = [...h.matchAll(/data-i="(\d+)"/g)].map((m) => ({ dataset: { i: m[1] } })); },
    querySelector() { return this.box; }, querySelectorAll(s) { return s === "[data-i]" ? this.btns : []; } };
  class D extends Date { static now() { return at.now; } }
  const cx = vm.createContext({ console, Date: D, S: {}, busy: false, innerWidth: 390, innerHeight: 800, loadingOff() {}, Sfx: { tap() {} }, setInterval: (f) => every.push(f), $: (id) => els[id],
    document: { hidden: false, elementFromPoint: () => (at.cover ? {} : els["scr-" + at.scr]) } });
  vm.runInContext(g.slice(a, z), cx);
  const js = (c) => vm.runInContext(c, cx), flush = () => new Promise((r) => setImmediate(r));
  const tick = async (n = 2) => { for (let i = 0; i < n; i++) { every[0](); await flush(); } };
  const now = () => (md.hidden ? "" : (md._h.match(/<h3>(.*?)<\/h3>/) || [])[1]);
  const tap = async (i = 0) => { md.btns[i].onclick(); await flush(); };
  js("var got = {}; var auto = (k) => popup(k, () => modal({ title: k }).then((v) => { got[k] = v; })); var hand = (k) => { modal({ title: k }).then((v) => { got[k] = v; }); };");
  return { js, at, cx, tick, now, tap };
}
(async () => {
  for (const l of ["", "en", "ja", "zh"]) {
    let b = boot(l);
    // 피버 창이 떠 있을 때 설치 선물이 와도 덮지 않고, 닫은 다음에 떠요
    b.js("auto('fever')"); await b.tick(); assert.equal(b.now(), "fever"); b.js("auto('gift')"); await b.tick(9); assert.equal(b.now(), "fever"); await b.tap(); assert.equal(b.now(), ""); await b.tick(); assert.equal(b.now(), "gift"); await b.tap(); await b.tick(9); assert.equal(b.now(), "");
    // 한꺼번에 와도 한 번에 하나, 정한 순서. 같은 종류는 한 번만
    b = boot(l); for (const k of ["fever", "daily", "gift", "week", "heir", "bring", "fever"]) b.js(`auto('${k}')`);
    const seen = []; for (let i = 0; i < 9; i++) { await b.tick(); if (b.now()) { seen.push(b.now()); await b.tap(); } } assert.deepEqual(seen, ["bring", "heir", "week", "gift", "daily", "fever"]);
    // 누른 창이 먼저. 덮인 자동 창은 잃지 않고 다시 떠요
    b = boot(l); b.js("auto('daily')"); await b.tick(); b.js("hand('shop')"); assert.equal(b.now(), "shop"); await b.tick(9); assert.equal(b.now(), "shop"); await b.tap(); assert.equal(b.js("got.daily"), undefined); await b.tick(); assert.equal(b.now(), "daily"); await b.tap(); assert.equal(b.js("got.daily"), true);
    await b.tick(9); assert.equal(b.now(), "");
    // 기다리는 때: 열린 창, 경기 화면, 결산, 바쁨, 가려짐
    b = boot(l); b.js("hand('menu'); auto('fever')"); await b.tick(9); assert.equal(b.now(), "menu"); await b.tap();
    b.at.scr = "match"; await b.tick(9); assert.equal(b.now(), ""); b.at.scr = "main";
    for (const p of ["season", "cups", "offers"]) { b.cx.S.pending = p; await b.tick(9); assert.equal(b.now(), "", p); } b.cx.S.pending = null;
    b.cx.busy = true; await b.tick(9); assert.equal(b.now(), ""); b.cx.busy = false; b.at.cover = true; await b.tick(9); assert.equal(b.now(), ""); b.at.cover = false; await b.tick(1); assert.equal(b.now(), ""); await b.tick(1); assert.equal(b.now(), "fever");
    // 시작 화면에서는 선수가 필요한 창을 건너뛰어요
    b = boot(l); b.at.scr = "title"; b.js("auto('daily'); auto('fever')"); await b.tick(); assert.equal(b.now(), "fever"); await b.tap(); await b.tick(9); assert.equal(b.now(), ""); b.at.scr = "main"; await b.tick(); assert.equal(b.now(), "daily");
    // 설치 권유(popCalm): 열린 창, 기다리는 창, 1분 안에 뜬 자동 창이 없을 때만
    assert.equal(b.js("popCalm()"), false); await b.tap(); assert.equal(b.js("popCalm()"), false); b.at.now += 59999; assert.equal(b.js("popCalm()"), false); b.at.now += 1; assert.equal(b.js("popCalm()"), true); b.js("auto('fever')"); assert.equal(b.js("popCalm()"), false);
    console.log("ok", l || "ko");
  }
})().catch((e) => { console.error(e); process.exit(1); });
