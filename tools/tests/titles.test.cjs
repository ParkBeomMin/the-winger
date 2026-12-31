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
const se = (o) => ({ season: 1, league: 4, rank: 1, apps: 30, starts: 30, g: 5, a: 5, awards: [], ballon: 0, l: 3, gp: 38, cw: [], ...o });
const st = (seasons, career = {}) => ({ phase: "pro", title: "", career: { seasons, trophies: [], awards: [], wc: [], ...career }, h2h: {}, rival: {}, stats: {}, fame: 0 });
const t = (name, f) => { f(); n++; console.log("ok", name); };

for (const lang of Object.keys(LANGS)) {
  const has = (id, seasons, career) => boot(lang, { S: st(seasons, career) }).has(id);
  const x4 = Array.from({ length: 4 }, () => se({ l: 0 })), inv = (...s) => has("invincible", [...x4, ...s]);   // 이미 4번 채운 선수
  t(`${lang} 무패: 4번은 안 되고 5번부터, 진행도 n / 5`, () => {
    const prog = (s) => { const b = boot(lang, { S: st(s) }); return [JSON.parse(b.js("JSON.stringify(TITLE_PROG.invincible())")), b.js("progBar(TITLE_PROG.invincible)")]; };
    assert.equal(inv(), false); assert.equal(inv(se({ l: 0 })), true); assert.equal(inv(se({ l: 0 }), se({ l: 0 })), true);
    assert.deepEqual(prog([])[0], [0, 5]); assert.deepEqual(prog(x4)[0], [4, 5]); assert.match(prog(x4)[1], /4\s*\/\s*5/);
    assert.ok(boot(lang).js("TITLES.find((t) => t[0] === 'invincible')[3].every((d) => d.includes('5'))"));
  });
  t(`${lang} 무패: 중간에 진 시즌이 있어도 누적, 출전이 모자란 시즌은 빠짐`, () => {
    const w = se({ l: 0 }), lose = se({ l: 2 }), few = se({ l: 0, apps: 18 });
    assert.equal(has("invincible", [w, lose, w, w, lose, se({ rank: 5 }), w, w]), true);
    assert.equal(has("invincible", [w, lose, w, w, lose, w]), false);
    assert.equal(has("invincible", [w, w, few, w, w]), false); assert.equal(has("invincible", [w, w, few, w, w, w]), true);
  });
  t(`${lang} 무패: 새 선수는 0부터, 이미 딴 칭호는 유지`, () => {
    const b = boot(lang, { S: st(x4) }); b.js("titleCheck()"); assert.ok(!JSON.parse(b.store.get(b.pfx + "titles") || "{}").invincible);
    b.js(`S = ${JSON.stringify(st([se({ l: 0 })]))}`); assert.equal(b.js("unbeatenN()"), 1); assert.equal(b.has("invincible"), false);
    b.js(`S = ${JSON.stringify(st([...x4, se({ l: 0 })]))}; titleCheck()`); assert.ok(JSON.parse(b.store.get(b.pfx + "titles")).invincible);
    b.js(`S = ${JSON.stringify(st([]))}; titleCheck()`); assert.equal(b.js("unbeatenN()"), 0); assert.ok(JSON.parse(b.store.get(b.pfx + "titles")).invincible);
  });
  t(`${lang} 무패: 0패만, 1패와 옛 시즌과 2부와 2위는 안 됨`, () => {
    assert.equal(inv(se({ l: 0 })), true);
    assert.equal(inv(se({ l: 1 })), false);
    const old = se(); delete old.l; assert.equal(inv(old), false);
    assert.equal(inv(se({ l: 0, league: 7 })), boot(lang).js("LEAGUES[7].div") === 1);
    const second = boot(lang).js("LEAGUES.findIndex((l) => l.div === 2)"); assert.ok(second >= 0);
    assert.equal(inv(se({ l: 0, league: second })), false);
    assert.equal(inv(se({ l: 0, rank: 2 })), false);
  });
  t(`${lang} 무패: 리그 경기의 절반 이상 출전`, () => {
    assert.equal(inv(se({ l: 0, apps: 19 })), true);
    assert.equal(inv(se({ l: 0, apps: 18 })), false);
    assert.equal(inv(se({ l: 0, apps: 0 })), false);
    const x = se({ l: 0 }); delete x.gp; assert.equal(inv(x), false);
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
    const b = boot(lang, { store: { [LANGS[lang][1] + "titles"]: JSON.stringify({ king: "2026-12-01", taeguk: "2026-12-02" }) }, S: { ...st([...x4, se({ l: 0 })]), title: "king" } });
    b.js("titleCheck()"); const got = JSON.parse(b.store.get(b.pfx + "titles"));
    assert.equal(got.king, "2026-12-01"); assert.equal(got.taeguk, "2026-12-02"); assert.ok(got.invincible); assert.equal(b.js("S.title"), "king");
  });
  t(`${lang} 모든 칭호에 효과와 설명이 있음`, () => {
    const b = boot(lang, { S: st([]) });
    assert.deepEqual(JSON.parse(b.js("JSON.stringify(TITLES.filter((t) => !TITLE_FX[t[0]] || !titleFxText(t[0])).map((t) => t[0]))")), []);
    assert.deepEqual(JSON.parse(b.js("JSON.stringify(Object.keys(TITLE_TIER).filter((k) => !TITLES.some((t) => t[0] === k)))")), []);
  });
}
/* 주간 챔피언: online.js의 실제 weeklyClaimCheck와 weekStart를 가짜 서버 응답으로 돌려요 */
async function week(lang, { rank, player = true, store = {}, times = 1, cur = false }) {
  const [dir, pfx] = LANGS[lang], b = boot(lang, { store: { "w2-hof-sent": '["me"]', ...store }, S: player ? st([]) : null });
  const on = src(dir, "online.js"), cut = (a, z) => { const i = on.indexOf(a), j = on.indexOf(z, i); assert.ok(i >= 0 && j > i, a); return on.slice(i, j); };
  b.js(`var asked = [], shown = [], SHOP2 = [], popLine = (k, run) => run(); var modal = async (o) => { shown.push(o); }; var esc = String;
    const HOF_SENT = "w2-hof-sent", rdj = (k) => JSON.parse(localStorage.getItem(k)), wrj = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    ${cut("function weekStart(", "/* 나라별 순위")} ${cut("const LEGACY =", "/* 새 선수 시작 때")}
    var hofWeek = async (ws) => { asked.push([ws, weekStart()]); const l = Array.from({ length: 12 }, (_, i) => ({ id: "x" + i, name: "x" })); if (!${cur} || ws === weekStart()) l.splice(${rank} - 1, 0, { id: "me", name: "나" }); return l; };`);
  for (let i = 0; i < times; i++) await b.js("weeklyClaimCheck()");
  return { ...b, got: JSON.parse(b.store.get(pfx + "titles") || "{}"), rec: b.store.get("w2-wkchamp"), leg: JSON.parse(b.store.get("w2-legacy") || "[]"), shown: b.js("shown"), asked: b.js("asked") };
}
const ta = async (name, f) => { await f(); n++; console.log("ok", name); };
(async () => {
  for (const lang of Object.keys(LANGS)) {
    await ta(`${lang} 주간 챔피언: 1위만, 2위는 보상만`, async () => {
      const a = await week(lang, { rank: 1 }); assert.ok(a.got.weekchamp && a.rec); assert.equal(a.leg.length, 1); assert.equal(a.leg[0].rank, 1);
      assert.ok(a.shown[0].html.includes(a.js('titleName("weekchamp")'))); assert.ok(a.asked[0][0] < a.asked[0][1]);
      const b = await week(lang, { rank: 2 }); assert.ok(!b.got.weekchamp && !b.rec); assert.equal(b.leg[0].rank, 2); assert.equal(b.shown.length, 1);
    });
    await ta(`${lang} 주간 챔피언: 진행 중인 주의 1위는 안 됨`, async () => { const a = await week(lang, { rank: 1, cur: true }); assert.ok(!a.got.weekchamp && !a.rec); assert.equal(a.leg.length, 0); });
    await ta(`${lang} 주간 챔피언: 선수가 없어도 열림`, async () => { const a = await week(lang, { rank: 1, player: false }); assert.ok(a.got.weekchamp); assert.equal(a.leg.length, 1); });
    await ta(`${lang} 주간 챔피언: 같은 주를 다시 확인해도 한 번만`, async () => { const a = await week(lang, { rank: 1, times: 3 }); assert.equal(a.leg.length, 1); assert.equal(a.shown.length, 1); assert.equal(a.asked.length, 1); });
    await ta(`${lang} 주간 챔피언: 안 쓴 1위 보상과 다른 언어판 기록 인정`, async () => {
      const pfx = LANGS[lang][1], ttl = (store) => JSON.parse(boot(lang, { store }).store.get(pfx + "titles") || "{}");
      assert.ok(ttl({ "w2-legacy": '[{"wk":"2026-12-07","rank":3},{"wk":"2026-12-14","rank":1}]' }).weekchamp);
      assert.ok(!ttl({ "w2-legacy": '[{"wk":"2026-12-07","rank":2}]' }).weekchamp); assert.ok(!ttl({ "w2-legacy": "깨짐" }).weekchamp); assert.ok(!ttl({}).weekchamp);
      assert.ok(ttl({ "w2-wkchamp": '{"wk":"2026-12-14"}' }).weekchamp);
      assert.equal(ttl({ "w2-wkchamp": '{"wk":"2026-12-14"}', [pfx + "titles"]: '{"weekchamp":"2026-12-15","king":"2026-12-01"}' }).weekchamp, "2026-12-15");
    });
  }
  console.log(`${n}개 통과`);
})().catch((e) => { console.error(e); process.exit(1); });
