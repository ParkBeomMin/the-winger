/* 고난도 칭호 (v2.14.0) 조건 경계와 옛 저장 되살리기. 네 언어판을 모두 돌려요
 * 사용: node tools/tests/titles.test.cjs */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../..");
const LANGS = { ko: ["", "w2-"], en: ["en", "w2en-"], ja: ["ja", "w2ja-"], zh: ["zh", "w2zh-"] };
let n = 0;
const src = (dir, f) => { const p = path.join(ROOT, dir, f); return fs.readFileSync(fs.existsSync(p) ? p : path.join(ROOT, f), "utf8"); };

function boot(lang, { store = {}, S = null, save = null } = {}) {
  const [dir, pfx] = LANGS[lang], d = new Map(Object.entries(store));
  const cx = vm.createContext({
    console, window: { W2_LANG: lang }, S, T: (ko, en) => (lang === "en" ? en : ko), track() {}, toast() {}, HOF_KEY: "HOF", load: () => save, save() {},
    localStorage: { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) },
    document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] }, setTimeout() {}, setInterval() {},
  });
  vm.runInContext(src(dir, "data.js"), cx);
  vm.runInContext(src(dir, "ach.js"), cx);
  const js = (c) => vm.runInContext(c, cx);
  return { js, store: d, pfx, has: (id) => js(`!!TITLES.find((t) => t[0] === "${id}")[4]()`), wk: () => JSON.parse(js("JSON.stringify([...wkWon()].sort((a, b) => a - b))")) };
}
const se = (o) => ({ season: 1, league: 4, rank: 1, apps: 30, starts: 30, g: 5, a: 5, awards: [], ballon: 0, l: 3, cw: [], ...o });
const st = (seasons, career = {}) => ({ phase: "pro", title: "", career: { seasons, trophies: [], awards: [], wc: [], ...career }, h2h: {}, rival: {}, stats: {}, fame: 0 });
const t = (name, f) => { f(); n++; console.log("ok", name); };

for (const lang of Object.keys(LANGS)) {
  const has = (id, seasons, career) => boot(lang, { S: st(seasons, career) }).has(id);
  t(`${lang} 무패: 0패만, 1패와 옛 시즌과 2부와 2위는 안 됨`, () => {
    assert.equal(has("invincible", [se({ l: 0 })]), true);
    assert.equal(has("invincible", [se({ l: 1 })]), false);
    const old = se(); delete old.l; assert.equal(has("invincible", [old]), false);
    assert.equal(has("invincible", [se({ l: 0, league: 7 })]), boot(lang).js("LEAGUES[7].div") === 1);
    const second = boot(lang).js("LEAGUES.findIndex((l) => l.div === 2)"); assert.ok(second >= 0);
    assert.equal(has("invincible", [se({ l: 0, league: second })]), false);
    assert.equal(has("invincible", [se({ l: 0, rank: 2 })]), false);
  });
  t(`${lang} 유럽 그랜드슬램: 5개국만, 4개국과 중복은 안 됨`, () => {
    assert.equal(has("euslam", [4, 5, 12, 13, 14].map((league) => se({ league }))), true);
    assert.equal(has("euslam", [4, 5, 12, 13, 13].map((league) => se({ league }))), false);
    assert.equal(has("euslam", [4, 5, 12, 13].map((league) => se({ league })).concat(se({ league: 14, rank: 2 }))), false);
  });
  t(`${lang} 완벽한 한 해: 한 시즌에 네 개 모두`, () => {
    const all = se({ season: 4, ballon: 1, cw: ["eu"] });
    assert.equal(has("perfyear", [all], { wcW: [4] }), true);
    assert.equal(has("perfyear", [all], { wcW: [8] }), false);
    assert.equal(has("perfyear", [{ ...all, cw: [] }, se({ season: 5, cw: ["eu"] })], { wcW: [4] }), false);
    assert.equal(has("perfyear", [{ ...all, ballon: 2 }], { wcW: [4] }), false);
    assert.equal(has("perfyear", [{ ...all, rank: 2 }], { wcW: [4] }), false);
  });
  t(`${lang} 완벽한 한 해: 옛 저장(컵 이름, 월드컵 문구)도 인정`, () => {
    const cup = boot(lang).js("CUPS.eu.name"), old = se({ season: 14, ballon: 1, awards: [`🏆 ${cup}`] }); delete old.cw;
    assert.equal(has("perfyear", [old], { wc: ["14시즌 🏆 우승"] }), true);
    assert.equal(has("perfyear", [old], { wc: ["4시즌 🏆 우승"] }), false);
    assert.equal(has("perfyear", [old], { wc: ["14시즌 🥈 준우승"] }), false);
  });
  const TOP = [0, 1, 2, 3, 4, 5, 12, 13, 14, 18];
  t(`${lang} 세계 제패: 10개국만, 9개국은 안 됨. 1부 목록이 데이터와 같음`, () => {
    assert.deepEqual(JSON.parse(boot(lang).js("JSON.stringify(LEAGUES.map((l, i) => l.div === 1 ? i : -1).filter((i) => i >= 0))")), TOP);
    assert.equal(has("worldking", TOP.map((league) => se({ league }))), true);
    assert.equal(has("worldking", TOP.slice(1).map((league) => se({ league }))), false);
  });
  t(`${lang} 세계 제패 되살리기: 은퇴 선수, 저장된 선수, 깨진 기록`, () => {
    const row = (lg, rank) => [1, "x", lg, rank, 30];
    const hof = [{ name: "a", d: JSON.stringify({ s: [row(0, 1), row(1, 2), row(7, 1)] }) }, { name: "상세 없음" }, { d: "{깨짐" }, { d: { s: [null, row(12, 1)] } }, { d: { s: "x" } }, null];
    const b = boot(lang, { store: { HOF: JSON.stringify(hof) }, save: st([se({ league: 5 })]) });
    const want = [0, 5, 12].concat(TOP.includes(7) ? [7] : []).sort((x, y) => x - y);
    assert.deepEqual(JSON.parse(b.store.get(b.pfx + "lgwon")).w.sort((x, y) => x - y), want);   // 불러오자마자 저장
    b.js(`S = ${JSON.stringify(st([se({ league: 18 })]))}`); assert.deepEqual(b.wk(), want.concat(18));
    b.js(`S = ${JSON.stringify(st([]))}`); assert.deepEqual(b.wk(), want.concat(18));   // 새 선수를 시작해도 유지
    assert.deepEqual(boot(lang, { store: { HOF: "{깨짐" } }).wk(), []);
    assert.deepEqual(boot(lang, { store: { HOF: "5", [b.pfx + "lgwon"]: "깨짐" } }).wk(), []);
  });
  t(`${lang} 이미 딴 칭호와 장착 유지`, () => {
    const b = boot(lang, { store: { [LANGS[lang][1] + "titles"]: JSON.stringify({ king: "2026-12-01", taeguk: "2026-12-02" }) }, S: { ...st([se({ l: 0 })]), title: "king" } });
    b.js("titleCheck()"); const got = JSON.parse(b.store.get(b.pfx + "titles"));
    assert.equal(got.king, "2026-12-01"); assert.equal(got.taeguk, "2026-12-02"); assert.ok(got.invincible); assert.equal(b.js("S.title"), "king");
  });
  t(`${lang} 모든 칭호에 효과와 설명이 있음`, () => {
    const b = boot(lang, { S: st([]) });
    assert.deepEqual(JSON.parse(b.js("JSON.stringify(TITLES.filter((t) => !TITLE_FX[t[0]] || !titleFxText(t[0])).map((t) => t[0]))")), []);
    assert.deepEqual(JSON.parse(b.js("JSON.stringify(Object.keys(TITLE_TIER).filter((k) => !TITLES.some((t) => t[0] === k)))")), []);
  });
}
console.log(`${n}개 통과`);
