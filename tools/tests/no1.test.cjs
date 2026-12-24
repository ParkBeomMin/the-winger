/* 세계 랭킹 1위 칭호 (worldno1, v2.14.0): 교체, 동점, 오프라인 24시간, 은퇴 기록, 옛 기록 1위. 네 언어판을 모두 돌려요
 * online.js, ach.js, no1.js를 그대로 불러오고 서버만 가짜예요 (라이브에 접속하지 않아요)
 * 사용: node tools/tests/no1.test.cjs */
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm"), assert = require("node:assert/strict");
const ROOT = path.join(__dirname, "../.."), H = 3600e3;
const LANGS = { ko: ["", "w2-"], en: ["en", "w2en-"], ja: ["ja", "w2ja-"], zh: ["zh", "w2zh-"] };
const src = (dir, f) => { const p = path.join(ROOT, dir, f); return fs.readFileSync(fs.existsSync(p) ? p : path.join(ROOT, f), "utf8"); };
const rec = (id, score, o = {}) => ({ id, uid: "u-" + id, score, diff: "normal", name: id, t: "2026-12-10T00:00:00.000Z", d: '{"adj":1}', ...o });

function boot(lang, { rows = [], sent = [], uid = "", title = null, store = {}, player = true } = {}) {
  const [dir, pfx] = LANGS[lang], d = new Map(Object.entries({ "w2-hof-sent": JSON.stringify(sent), ...store }));
  const srv = { rows, down: false, asked: 0 }, clock = { now: Date.parse("2026-12-24T03:00:00Z") }, seen = { toast: [], log: [], modal: [], saves: 0 };
  class D extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.now); } static now() { return clock.now; } }
  const val = (v) => (typeof v === "number" ? { integerValue: String(v) } : { stringValue: String(v) });
  /* 점수 높은 순, 이름 역순, startAt까지 진짜 서버처럼 답해요 */
  const fbFetch = async (url, opt) => {
    const q = JSON.parse(opt.body).structuredQuery; srv.asked++;
    if (srv.down) throw new Error("offline");
    const ref = (r) => "x/w2hof/" + r.id; let l = [...srv.rows];
    if (q.where) l = l.filter((r) => r.t < q.where.fieldFilter.value.timestampValue);
    l.sort((a, b) => b.score - a.score || (ref(a) < ref(b) ? 1 : -1));
    if (q.startAt) { const [s, n] = q.startAt.values, k = l.findIndex((r) => ref(r) === n.referenceValue && r.score === +s.integerValue); assert.ok(k >= 0); l = l.slice(k + 1); }
    return { ok: true, json: async () => l.slice(0, q.limit).map((r) => ({ document: { name: ref(r), fields: Object.fromEntries(Object.entries(r).filter(([k]) => k !== "id").map(([k, v]) => [k, k === "t" ? { timestampValue: v } : val(v)])) } })) };
  };
  const el = () => ({ classList: { contains: () => false, toggle() {}, add() {}, remove() {} }, dataset: {}, hidden: true, querySelector: () => null });
  const cx = vm.createContext({
    console, Date: D, window: { W2_LANG: lang }, T: (ko, en) => (lang === "en" ? en : ko), track() {}, toast: (m) => seen.toast.push(m), addLog: (m) => seen.log.push(m), save() { seen.saves++; }, load: () => null, renderMain() {},
    modal: async (o) => { seen.modal.push(o); }, HOF_KEY: "HOF", FB_BASE: "http://fake", fbFetch, fbStore: () => ({ uid }), W2Reward: { sponsorCount: () => 0, sponsorVisible: () => false },
    esc: String, $: el, isNat: () => false, natTag: () => "", S: player ? { phase: "pro", title, career: { seasons: [], trophies: [], awards: [], wc: [] }, h2h: {}, rival: {}, stats: {}, fame: 0 } : null,
    localStorage: { getItem: (k) => (d.has(k) ? d.get(k) : null), setItem: (k, v) => d.set(k, String(v)), removeItem: (k) => d.delete(k) },
    document: { addEventListener() {}, getElementById: el, querySelectorAll: () => [], querySelector: () => null, body: el() }, setTimeout() {}, setInterval() {},
  });
  vm.runInContext(src(dir, "data.js"), cx);
  const g = src(dir, "game.js"), cut = (a, z) => { const i = g.indexOf(a), j = g.indexOf(z, i); assert.ok(i >= 0 && j > i, a); return g.slice(i, j); };
  vm.runInContext(cut("const DIFF = {", "\n};") + "\n};", cx);
  vm.runInContext(cut("function hofTtlCls(", "function careerScore()"), cx);
  vm.runInContext(cut("function hofDetailData()", "function openHofDetail("), cx);
  vm.runInContext("for (const [k, f] of Object.entries({ myNat: () => 'kr', fameGrade: () => ({ name: '' }), defTotals: () => ({}) })) if (eval('typeof ' + k) === 'undefined') globalThis[k] = f; if (S) S.look = {};", cx);
  vm.runInContext(src(dir, "online.js").replace(/\nonlineStart\(\);\s*$/, "\n"), cx);
  vm.runInContext(src(dir, "ach.js"), cx);
  vm.runInContext(src(dir, "no1.js"), cx);
  const js = (c) => vm.runInContext(c, cx);
  return { js, srv, clock, seen, store: d, pfx, check: (f) => js(`no1Check(${!!f})`), st: () => JSON.parse(d.get("w2-no1") || "null"), later: (ms) => { clock.now += ms; }, title: () => js("S.title"), fx: () => js("_tfxC.id = null; tfx('mast')"), titles: () => JSON.parse(d.get(pfx + "titles") || "{}") };
}
let n = 0; const t = async (name, f) => { await f(); n++; console.log("ok", name); };

(async () => {
  for (const lang of Object.keys(LANGS)) {
    await t(`${lang} 1위면 얻고, 영구 목록에는 안 들어감`, async () => {
      const b = boot(lang, { rows: [rec("me", 900), rec("x", 800)], sent: ["me"] }); assert.equal(b.fx(), 0);
      await b.check(); assert.equal(b.title(), "worldno1"); assert.equal(b.fx(), .3); assert.equal(b.js("tfx('fame')"), .3); assert.equal(b.js("trainTfx = TITLE_FX.worldno1.tr.sho"), .1);
      b.js("titleCheck()"); assert.ok(!("worldno1" in b.titles())); assert.equal(b.seen.toast.length, 1);
      b.js("openTitles()"); assert.match(b.seen.modal[0].html, /data-ttl="worldno1"/); assert.ok(!/[가-힣]/.test(lang === "ko" ? "" : b.js("titleName('worldno1') + NO1_L.join('')")));
    });
    await t(`${lang} 영구 목록에 누가 넣어도 1위가 아니면 효과 없음`, async () => {
      const b = boot(lang, { rows: [rec("x", 900)], sent: ["me"], title: "worldno1", store: { [LANGS[lang][1] + "titles"]: '{"worldno1":"2026-12-24"}' } });
      assert.equal(b.fx(), 0); await b.check(); assert.equal(b.title(), null); b.js("openTitles()"); assert.ok(!/data-ttl="worldno1"/.test(b.seen.modal[0].html));
    });
    await t(`${lang} 1위 교체: 이전 주인은 잠기고 떼이고 한 번만 알림`, async () => {
      const b = boot(lang, { rows: [rec("me", 900)], sent: ["me"] }); await b.check(); b.seen.toast.length = 0;
      b.srv.rows.push(rec("new", 901)); await b.check(); assert.equal(b.title(), "worldno1");   // 5분 안에는 다시 묻지 않음
      assert.equal(b.srv.asked, 1); b.later(6 * 60e3); assert.equal(await b.check(), true);
      assert.equal(b.title(), null); assert.equal(b.fx(), 0); assert.equal(b.js("no1Mine()"), false); assert.equal(b.seen.toast.length, 1); assert.equal(b.seen.log.length, 1);
      b.later(6 * 60e3); await b.check(); assert.equal(b.seen.toast.length, 1);
      const w = boot(lang, { rows: b.srv.rows, sent: ["new"], title: "king" }); await w.check(); assert.equal(w.js("no1Mine()"), true); assert.equal(w.title(), "king");   // 달던 칭호는 그대로
    });
    await t(`${lang} 시작 화면에서 얻으면 선수를 불러올 때 달아 주고, 직접 떼면 다시 달지 않음`, async () => {
      const b = boot(lang, { rows: [rec("me", 900)], sent: ["me"], player: false }); await b.check(); assert.equal(b.seen.toast.length, 1);
      b.js("S = { phase: 'pro', title: null, career: { seasons: [] } }"); assert.equal(await b.check(), true); assert.equal(b.title(), "worldno1"); assert.equal(b.fx(), .3);
      b.js("S.title = null"); b.later(6 * 60e3); await b.check(); assert.equal(b.title(), null); assert.equal(b.seen.toast.length, 1);
    });
    await t(`${lang} 선수 없이 빼앗기면 다음에 이어할 때 떼고 알림`, async () => {
      const b = boot(lang, { rows: [rec("x", 900)], sent: ["me"], player: false, store: { "w2-no1": JSON.stringify({ id: "me", uid: "", at: 0, own: 1, lost: 0 }) } });
      await b.check(); assert.equal(b.seen.toast.length, 0); assert.equal(b.st().lost, 1);
      b.js("S = { phase: 'pro', title: 'worldno1', career: { seasons: [] } }"); await b.check(); assert.equal(b.title(), null); assert.equal(b.seen.toast.length, 1); assert.equal(b.st().lost, 0);
    });
    await t(`${lang} 동점: 먼저 등록한 쪽, 같은 시각이면 id 순. 화면 순서도 같음`, async () => {
      const early = rec("zz", 900, { t: "2026-12-01T00:00:00.000Z" }), late = rec("aa", 900, { t: "2026-12-02T00:00:00.000Z" });
      for (const rows of [[early, late], [late, early]]) { const b = boot(lang, { rows, sent: ["zz"] }); await b.check(); assert.equal(b.st().id, "zz"); assert.equal(b.js("no1Mine()"), true); await b.js("(async () => { await hwInit(); await hwPage(); })()"); assert.equal(b.js("hwReady()[0].id"), "zz"); }
      const b = boot(lang, { rows: [rec("b", 900), rec("a", 900)] }); await b.check(); assert.equal(b.st().id, "a");
    });
    await t(`${lang} 동점이 여러 쪽에 걸쳐도 가장 먼저 등록한 기록`, async () => {
      const rows = Array.from({ length: 70 }, (_, i) => rec("r" + String(i).padStart(3, "0"), 900, { t: new Date(Date.UTC(2026, 11, 20)).toISOString() })); rows[0].t = "2026-12-01T00:00:00.000Z";
      const b = boot(lang, { rows }); await b.check(); assert.equal(b.st().id, "r000");
    });
    await t(`${lang} 오프라인: 24시간까지 유지, 넘으면 꺼지고, 다시 확인되면 돌아옴`, async () => {
      const b = boot(lang, { rows: [rec("me", 900)], sent: ["me"] }); await b.check(); b.srv.down = true;
      b.later(24 * H - 60e3); await b.check(); assert.equal(b.fx(), .3); assert.equal(b.title(), "worldno1");
      b.later(2 * 60e3); await b.check(); assert.equal(b.fx(), 0); assert.equal(b.title(), "worldno1"); assert.ok(!b.js("titleTag()").includes(b.js("titleName('worldno1')"))); assert.equal(b.js("no1Tag({ id: 'me' })"), "");
      b.js("openTitles()"); assert.ok(!/data-ttl="worldno1"/.test(b.seen.modal[0].html));
      b.srv.down = false; await b.check(); assert.equal(b.fx(), .3); assert.ok(b.js("titleTag()").includes(b.js("titleName('worldno1')")));
    });
    await t(`${lang} 기기 시계를 되돌려도 24시간 넘게 못 씀`, async () => { const b = boot(lang, { rows: [rec("me", 900)], sent: ["me"] }); await b.check(); b.srv.down = true; b.later(-25 * H); await b.check(); assert.equal(b.fx(), 0); });
    await t(`${lang} 등록 기록이 없어도 같은 계정(uid)이면 내 것`, async () => {
      const rows = [rec("me", 900)]; let b = boot(lang, { rows, uid: "u-me" }); await b.check(); assert.equal(b.js("no1Mine()"), true);
      b = boot(lang, { rows, uid: "u-else" }); await b.check(); assert.equal(b.js("no1Mine()"), false); b = boot(lang, { rows: [rec("me", 900, { uid: "" })], uid: "" }); await b.check(); assert.equal(b.js("no1Mine()"), false);
    });
    await t(`${lang} 달고 은퇴해도 기록에 안 남고, 1위 표시는 지금 1위에만`, async () => {
      const b = boot(lang, { rows: [rec("me", 900), rec("x", 800)], sent: ["me"], title: "worldno1" }); await b.check();
      const d = JSON.parse(b.js("JSON.stringify(hofDetailData())")); assert.equal(d.ti, ""); assert.equal(d.ttl, "");
      assert.ok(b.js("no1Tag({ id: 'me' })").includes("🥇")); assert.equal(b.js("no1Tag({ id: 'x' })"), ""); assert.equal(b.js("no1Tag({ name: '이 기기 기록' })"), "");
      b.srv.rows.push(rec("new", 1000)); b.later(6 * 60e3); await b.check(); assert.equal(b.js("no1Tag({ id: 'me' })"), ""); assert.ok(b.js("no1Tag({ id: 'new' })").includes("🥇"));
    });
    await t(`${lang} 은퇴 등록 직후는 5분 안이라도 다시 확인`, async () => { const b = boot(lang, { rows: [rec("x", 800)], sent: ["me"] }); await b.check(); b.srv.rows.push(rec("me", 900)); await b.check(true); assert.equal(b.js("no1Mine()"), true); assert.equal(b.srv.asked, 2); });
    await t(`${lang} 2026-11-21 이전 기록이 배율로 1위 (첫 쪽 밖에 있어도)`, async () => {
      const old = rec("old", 1000, { diff: "hard", d: "", t: "2026-11-10T00:00:00.000Z" }), rows = [old, ...Array.from({ length: 75 }, (_, i) => rec("n" + i, 1100 + i))];
      let b = boot(lang, { rows, sent: ["old"] }); await b.check(); assert.equal(b.st().id, "old"); assert.ok(b.srv.asked > 1);   // 1200점 > 1174점
      b = boot(lang, { rows: [rec("old", 1000, { diff: "easy", d: "", t: "2026-11-10T00:00:00.000Z" }), rec("n", 900)] }); await b.check(); assert.equal(b.st().id, "n");
    });
    await t(`${lang} 랭킹 화면과 칭호 주인이 어긋나면 맞춤`, async () => {
      const b = boot(lang, { rows: [rec("me", 900)], sent: ["me"] }); await b.check(); const at = b.st().at;
      assert.equal(b.js("no1Sync({ id: 'me' }, 0)"), false); assert.equal(b.js(`no1Sync({ id: 'new' }, ${at - 1})`), true); assert.equal(b.title(), "worldno1");
      assert.equal(b.js(`no1Sync({ id: 'new', uid: 'u' }, ${at})`), false); assert.equal(b.title(), null); assert.equal(b.st().id, "new");
    });
    await t(`${lang} 기록이 하나도 없으면 아무도 1위가 아님`, async () => { const b = boot(lang, { sent: ["me"] }); await b.check(); assert.equal(b.js("no1Mine()"), false); });
    await t(`${lang} 공유 카드, 은퇴 기록, 은퇴 화면에서 뺌`, async () => {
      const [dir] = LANGS[lang], g = src(dir, "game.js"); assert.ok(!g.includes('S.title && typeof titleName')); assert.equal(g.split('S.title !== "worldno1" && typeof titleName').length, 4);
      assert.ok(src(dir, "share.js").includes('if (S.title && S.title !== "worldno1" && typeof titleName')); assert.ok(src(dir, "online.js").includes("no1Check(true)")); assert.match(fs.readFileSync(path.join(ROOT, dir, "index.html"), "utf8"), /ach\.js[^\n]*\n<script src="no1\.js/);
    });
  }
  console.log(`${n}개 통과`);
})().catch((e) => { console.error(e); process.exit(1); });
