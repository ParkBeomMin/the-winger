/* 📲 설치 권유 창 · 설치 선물 · 아이폰 선수 옮기기 (v2.20.0). 네 언어판을 모두 돌려요. 서버에는 접속하지 않아요
 * 사용: node tools/tests/install.test.cjs */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../.."), DAY = 86400e3;
const LANGS = { ko: "", en: "en", ja: "ja", zh: "zh" };
const src = (dir, f) => { const p = path.join(ROOT, dir, f); return fs.readFileSync(fs.existsSync(p) ? p : path.join(ROOT, f), "utf8"); };
const UA = { chrome: "Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile", ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Safari/604", ipad: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605", pc: "Mozilla/5.0 (Windows NT 10.0) Chrome/130", kakaoA: "Mozilla/5.0 (Linux; Android 14; wv) KAKAOTALK 11", kakaoI: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) KAKAOTALK 11", threadsA: "Mozilla/5.0 (Linux; Android 14; wv) Barcelona 350", threadsI: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Barcelona 350" };
const settle = () => new Promise((r) => setImmediate(() => setImmediate(r)));

function boot(lang, { ua = UA.chrome, app = false, prompt = false, touch = 0, save = { name: "A", _ts: 5 }, S = {}, store = {}, search = "", answers = [], input = [], redeem = {} } = {}) {
  const dir = LANGS[lang], d = new Map(Object.entries(store)); if (save) d.set("SAVE", JSON.stringify(save));
  const clock = { now: Date.parse("2026-12-29T03:00:00Z") }, seen = { modal: [], toast: [], track: [], log: [], made: 0, del: [], applied: null, prompted: 0, timers: [], every: [], ev: {} };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.now); } static now() { return clock.now; } }
  const scr = (on) => { const e = { classList: { contains: on }, contains: (x) => x === e }; return e; }, main = scr(() => !!cx.S), title = scr(() => !cx.S), md = { hidden: true };
  let inp = null; const codeBox = { innerHTML: "", querySelector: () => ({}) };
  const cx = vm.createContext({
    console, Date: D, window: { W2_LANG: lang }, T: (ko, en) => (lang === "en" ? en : ko), URL, encodeURIComponent, location: { search, href: "" }, innerWidth: 390, innerHeight: 800,
    navigator: { userAgent: ua, maxTouchPoints: touch }, isStandalone: () => app, isIOS: () => /iphone|ipad/i.test(ua), GAME_URL: "https://parkbeommin.github.io/the-winger/" + (dir ? dir + "/" : ""), titleExtras() {},
    track: (n, p) => seen.track.push([n, p]), toast: (m) => seen.toast.push(m), addLog: (m) => seen.log.push(m), renderMain() {}, save() {}, flushSave() {}, saveTimer: 0, busy: false, SAVE_KEY: "SAVE",
    load: () => JSON.parse(d.get("SAVE") || "null"), esc: String, isNat: () => false, natTag: () => "", W2Reward: { sponsorCount: () => 0, sponsorVisible: () => false },
    modal: async (o) => { seen.modal.push(o); if (/inst-in/.test(o.html)) { inp = { value: "" }; await null; inp.value = input.shift() || ""; if (inp.oninput) inp.oninput(); } return answers.length ? answers.shift() : 0; },
    makeTransfer: async () => { seen.made++; return "ABCD2345"; }, trFmt: (c) => c.slice(0, 4) + "-" + c.slice(4), trNorm: (c) => c.toUpperCase().replace(/[^A-Z0-9]/g, ""),
    redeemTransfer: async (c) => redeem[c] || null, deleteTransfer: async (c) => seen.del.push(c), applySave: (o) => { seen.applied = o; },
    S: S && { phase: "pro", title: null, money: 100, flags: {}, career: { seasons: [], trophies: [], awards: [], wc: [] }, h2h: {}, rival: {}, stats: {}, fame: 0, ...S },
    localStorage: { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) },
    document: { hidden: false, head: { appendChild() {} }, createElement: () => ({}), addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, elementFromPoint: () => (cx.S ? main : title), getElementById: (id) => ({ "scr-main": main, "scr-title": title, modal: md, "inst-code": codeBox, "inst-in": inp })[id] || null },
    addEventListener: (n, f) => { seen.ev[n] = f; }, setTimeout: (f) => seen.timers.push(f), setInterval: (f) => seen.every.push(f),
  });
  vm.runInContext(src(dir, "data.js"), cx); vm.runInContext("var no1Own = () => false;", cx);
  vm.runInContext(src(dir, "ach.js"), cx);
  vm.runInContext(`var installEvt = ${prompt ? "{ prompt: async () => { __p(); }, userChoice: Promise.resolve({ outcome: 'accepted' }) }" : "null"};`, Object.assign(cx, { __p: () => seen.prompted++ }));
  const g = src(dir, "game.js"); vm.runInContext("var $ = (id) => document.getElementById(id);" + g.slice(g.indexOf("const POP_ORDER"), g.indexOf("function modal(")), cx);   // 진짜 창 대기열
  vm.runInContext(src("", "install.js"), cx);
  const js = (c) => vm.runInContext(c, cx);
  const tick = async () => { for (const f of [...seen.every].reverse()) await f(); };   // 선물 확인 다음 대기열
  return { js, tick, seen, clock, md, codeBox, rec: () => JSON.parse(d.get("w2-install") || "{}"), store: d };
}
const names = (b) => b.seen.track.map((x) => x[0]);
let n = 0; const t = async (name, f) => { await f(); n++; console.log("ok", name); };
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });

(async () => {
  await t("기기 구분", () => {
    const env = (o) => boot("ko", o).js("instEnv()");
    assert.equal(env({ prompt: true }), "prompt"); assert.equal(env({}), "menu"); assert.equal(env({ ua: UA.ios }), "ios"); assert.equal(env({ ua: UA.ipad, touch: 5 }), "ios"); assert.equal(env({ ua: UA.ipad }), "");
    assert.equal(env({ ua: UA.pc }), ""); assert.equal(env({ ua: UA.pc, prompt: true }), "prompt"); for (const k of ["kakaoA", "kakaoI", "threadsA", "threadsI"]) assert.equal(env({ ua: UA[k] }), "inapp", k);
    assert.equal(env({ app: true, ua: UA.ios }), "app");
  });
  await t("7일 간격, 최대 3번", async () => {
    const b = boot("ko"), go = () => b.js("instOffer()"), c = () => b.seen.modal.length;
    await go(); await go(); assert.equal(c(), 1); b.clock.now += 7 * DAY - 1; await go(); assert.equal(c(), 1); b.clock.now += 1; await go(); assert.equal(c(), 2);
    b.clock.now += 7 * DAY; await go(); assert.equal(c(), 3); b.clock.now += 99 * DAY; await go(); assert.equal(c(), 3); assert.deepEqual(names(b), Array(3).fill("pwa_offer_view"));
  });
  await t("다른 자동 창과 붙으면 건너뛰고 횟수도 안 씀", async () => {
    const no = async (b) => { await b.js("instOffer()"); assert.equal(b.seen.modal.length, 0); assert.equal(b.rec().n, undefined); };
    const b = boot("ko"); b.js("popup('fever', () => {})"); await no(b); b.js("popQ = []; popAt = Date.now()"); await no(b); b.clock.now += 59999; await no(b); b.md.hidden = false; b.clock.now += 1; await no(b);
    b.md.hidden = true; await b.js("instOffer()"); assert.equal(b.seen.modal.length, 1); assert.equal(b.rec().n, 1);
  });
  await t("안 띄우는 때: 앱, 설치함, 받음, PC", async () => {
    for (const o of [{ app: true }, { store: { "w2-install": '{"inst":1}' } }, { store: { "w2-install": '{"got":"x"}' } }, { ua: UA.pc }, { ua: UA.pc, prompt: true }]) { const b = boot("ko", o); await b.js("instOffer()"); assert.equal(b.seen.modal.length, 0); }
  });
  await t("PC: 첫 화면 버튼으로 설치, 앱으로 열면 선물", async () => {
    const b = boot("ko", { ua: UA.pc, prompt: true }); await b.js("instGo('title')"); assert.equal(b.seen.prompted, 1);
    const a = boot("ko", { ua: UA.pc, app: true, answers: [1] }); await a.tick(); await a.tick(); assert.equal(a.js("S.money"), 1100);
  });
  await t("폰과 태블릿은 뜸", () => { for (const o of [{ prompt: true }, {}, { ua: UA.ios }, { ua: UA.ipad, touch: 5 }, { ua: UA.kakaoI }]) assert.equal(boot("ko", o).js("instCan()"), true); });
  await t("안드로이드는 설치 창을 바로", async () => {
    const b = boot("ko", { prompt: true, answers: [1] }); await b.js("instOffer()"); assert.equal(b.seen.prompted, 1); assert.equal(b.seen.modal.length, 1); assert.equal(b.seen.made, 0); assert.equal(b.js("installEvt"), null);
    b.seen.ev.appinstalled(); assert.equal(b.rec().inst, 1); assert.equal(b.rec().n, 1); assert.equal(b.seen.toast.length, 1);
  });
  await t("아이폰: 선수가 있으면 코드, 없으면 방법만. 같은 저장은 코드 한 번", async () => {
    const b = boot("ko", { ua: UA.ios }); await b.js("instGo('title')"); await settle(); assert.equal(b.seen.made, 1); assert.match(b.codeBox.innerHTML, /ABCD-2345/); await b.js("instGo('title')"); await settle(); assert.equal(b.seen.made, 1);
    const e = boot("ko", { ua: UA.ios, save: null }); await e.js("instGo('title')"); await settle(); assert.equal(e.seen.made, 0); assert.doesNotMatch(e.seen.modal[0].html, /inst-code/);
  });
  await t("앱 안 브라우저: 밖에서 열기", async () => {
    const url = (ua) => boot("ko", { ua }).js("instExtUrl()");
    assert.match(url(UA.kakaoA), /^kakaotalk:\/\/web\/openExternal\?url=https%3A/); assert.match(url(UA.kakaoI), /^kakaotalk:/); assert.match(url(UA.threadsA), /^intent:\/\/parkbeommin\.github\.io\/the-winger\/\?src=move#Intent;.*chrome;end$/); assert.equal(url(UA.threadsI), "");
    const b = boot("ko", { ua: UA.kakaoA, answers: [1] }); await b.js("instGo('title')"); assert.match(b.js("location.href"), /^kakaotalk:/);
    const c = boot("ko", { ua: UA.threadsI, answers: [0] }); await c.js("instGo('title')"); assert.equal(c.js("location.href"), "");
  });
  await t("코드 입력 창이 뜨는 때", () => {
    const up = (o) => boot("ko", { S: null, save: null, ...o }).js("popQ.filter((x) => x.k === 'bring').length");
    assert.equal(up({ app: true, ua: UA.ios }), 1); assert.equal(up({ app: true, ua: UA.chrome }), 0); assert.equal(up({ ua: UA.ios }), 0); assert.equal(up({ ua: UA.ios, search: "?src=move" }), 1); assert.equal(up({ ua: UA.kakaoI, search: "?src=move" }), 0);
    assert.equal(up({ app: true, ua: UA.ios, save: { name: "A" } }), 0); assert.equal(up({ app: true, ua: UA.ios, store: { "w2-install": '{"skip":1}' } }), 0);
  });
  await t("선수 옮기기: 틀린 코드 뒤 다시, 저장한 다음 코드 삭제", async () => {
    const b = boot("ko", { app: true, ua: UA.ios, S: null, save: null, answers: [1, 1, 1], input: ["abc", "zzzz-9999", "abcd-2345"], redeem: { ABCD2345: { name: "Kim" } } });
    await b.tick(); await b.tick(); assert.equal(b.seen.modal.length, 3); assert.deepEqual(b.seen.del, ["ABCD2345"]); assert.equal(b.seen.applied.name, "Kim"); assert.equal(JSON.parse(b.store.get("SAVE")).name, "Kim");
    const s = boot("ko", { app: true, ua: UA.ios, S: null, save: null, answers: [0] }); await s.tick(); await s.tick(); assert.equal(s.rec().skip, 1); assert.equal(s.seen.applied, null);
  });
  await t("선물: 앱에서만, 창이 비었을 때, 한 번만", async () => {
    const b = boot("ko", { app: true, answers: [1] }), tick = b.tick;
    b.md.hidden = false; await tick(); await tick(); await tick(); assert.equal(b.seen.modal.length, 0); b.md.hidden = true; await tick(); assert.equal(b.seen.modal.length, 0); await tick(); assert.equal(b.seen.modal.length, 1);
    assert.equal(b.js("S.money"), 1100); assert.equal(b.js("S.title"), "homescr"); assert.ok(b.rec().got); await tick(); await tick(); assert.equal(b.js("instClaim()"), false); assert.equal(b.js("S.money"), 1100);
    assert.equal(boot("ko").seen.every.length, 1);   // 대기열만
  });
  await t("선물 안 뜨는 때: 첫 경기 전, 결산 중, 은퇴. 이미 받은 선수를 옮겨도 다시 안 줌", async () => {
    for (const S of [{ phase: "youth", year: 1, youth: { apps: 0 } }, { pending: "season" }, { phase: "retired" }, null]) { const b = boot("ko", { app: true, S }); for (let i = 0; i < 4; i++) await b.tick(); assert.equal(b.seen.modal.length, 0); }
    const m = boot("ko", { app: true, S: { flags: { inst: 1 } } }); for (let i = 0; i < 4; i++) await m.tick(); assert.equal(m.seen.modal.length, 0); assert.equal(m.js("S.money"), 100); assert.ok(m.rec().got);
  });
  await t("달고 있던 칭호는 그대로, 앱 실행은 하루 한 번", () => {
    const b = boot("ko", { app: true, S: { title: "sniper" } }); assert.equal(b.js("instClaim()"), true); assert.equal(b.js("S.title"), "sniper");
    assert.equal(names(boot("ko", { app: true })).filter((x) => x === "pwa_open").length, 1); assert.equal(names(boot("ko", { app: true, store: { "w2-install": JSON.stringify({ day: b.js("kstDay()") }) } })).length, 0); assert.equal(names(boot("ko")).length, 0);
  });
  for (const lang of Object.keys(LANGS)) await t(lang + " 문구, 연결, 닫기 버튼", async () => {
    const dir = LANGS[lang], b = boot(lang, { ua: UA.ios }), L = JSON.parse(b.js("JSON.stringify(INST_L)")), ko = JSON.parse(boot("ko").js("JSON.stringify(INST_L)"));
    assert.deepEqual(Object.keys(L), Object.keys(ko)); for (const [k, v] of Object.entries(L)) { assert.ok(v && !v.includes("\u2014"), k); if (lang !== "ko") assert.doesNotMatch(v, /[가-힣]/, k); }
    assert.equal(b.js("titleFxText('homescr')"), L.fx); assert.equal(b.js("tfx('fame')"), 0);
    const CLOSE = new RegExp(src(dir, "nav.js").match(/const CLOSE = \/(.*)\/;/)[1]); assert.match(L.later, CLOSE); assert.match(L.ok, CLOSE);
    const html = src(dir, "index.html"), at = (s) => html.indexOf(s + ".js?v="); assert.ok(at("ach") > 0 && at("install") > at("ach") && at("install") > at("share"));
    const g = src(dir, "game.js"), i = g.indexOf("await instOffer()"); assert.ok(i > 0 && i < g.indexOf('adNext("season_end")')); assert.match(g.slice(i - 120, i), /!seasonAd\(P\.season\)/);
    assert.match(src(dir, "share.js"), /return instGo\("title"\)/);
  });
  done = true; console.log(n + "개 통과");
})().catch((e) => { console.error(e); process.exit(1); });
