// 구단 이름 바꾸기 (네 언어판): 옛 이름이 든 저장, 백업, 은퇴 기록을 읽어도 새 이름으로 이어져요 (v2.19.5)
// OLD_ROOT=<v2.19.3 폴더>를 주면 그 버전이 실제로 만든 저장으로도 돌려요 (v2.19.4부터는 중국어판 마드리드 두 팀이 이미 새 이름)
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
  for (const f of ["data", "avatar", "match", "minigames", "events", "stories", "life", "world", "derby", "engine", "game"]) {
    const p = path.join(dir, f + ".js"); vm.runInContext(fs.readFileSync(fs.existsSync(p) ? p : path.join(root, f + ".js"), "utf8"), cx, { filename: l + "/" + f + ".js" });
  }
  vm.runInContext(`var __m = []; modal = async (o) => { __m.push(o); return 1; }; tip = async () => {}; show = () => {}; renderMain = () => {}; renderCreate = () => {}; toast = () => {}; drawCard = () => {}; showRivalIntro = () => {}; avatarCanvas = () => ({}); syncTrust = () => {}; roundTail = async () => {};`, cx);
  return { run: (c) => vm.runInContext(c, cx), els, cx };
}
const P = {
  ko: [["가시마 앤트러스", "가시마 포레스트"], ["우라와 레드다이아", "우라와 크림슨"], ["오이타 트리니티", "오이타 스프링스"], ["코임브라 아카데미카", "코임브라 스칼라스"], ["세투발 비토리아", "세투발 하버"], ["비세우 아카데미", "비세우 그래닛"], ["마스트리 VV", "마스트리 브리지"], ["위트레 SC", "위트레 타워"], ["교토 퍼플상가", "교토 바이올렛"], ["나고야 그램퍼스톤", "나고야 캐슬"], ["마드리드 로얄", "마드리드 크라운"], ["마드리드 아틀레틱", "마드리드 레드스트라이프"]],
  en: [["Kashima Antlers", "Kashima Forest"], ["Urawa Red Diamonds", "Urawa Crimson"], ["Oita Trinity", "Oita Springs"], ["Coimbra Académica", "Coimbra Scholars"], ["Setúbal Vitória", "Setúbal Harbour"], ["Viseu Academy", "Viseu Granite"], ["Maastricht VV", "Maastricht Bridge"], ["Utrecht SC", "Utrecht Tower"], ["Kyoto Purple Sanga", "Kyoto Violet"], ["Nagoya Grampustone", "Nagoya Castle"], ["Madrid Royal", "Madrid Crown"], ["Madrid Atlético", "Madrid Redstripe"]],
  ja: [["鹿島アントラス", "鹿島フォレスト"], ["浦和レッドダイヤ", "浦和クリムゾン"], ["大分トリニティ", "大分スプリングス"], ["コインブラ・アカデミカ", "コインブラ・スカラーズ"], ["セトゥーバル・ヴィトーリア", "セトゥーバル・ハーバー"], ["ヴィゼウ・アカデミー", "ヴィゼウ・グラナイト"], ["マーストリVV", "マーストリ・ブリッジ"], ["ユトレSC", "ユトレ・タワー"], ["京都パープルサンガ", "京都バイオレット"], ["名古屋グランパストーン", "名古屋キャッスル"], ["マドリード・ロイヤル", "マドリード・クラウン"], ["マドリード・アトレティック", "マドリード・レッドストライプ"]],
  zh: [["鹿岛鹿角", "鹿岛森林"], ["浦和红钻", "浦和绯红"], ["大分三位一体", "大分温泉"], ["科英布拉学院", "科英布拉书院"], ["塞图巴尔胜利", "塞图巴尔港湾"], ["维塞乌学院", "维塞乌花岗岩"], ["马斯特里赫特VV", "马斯特里赫特石桥"], ["乌得勒支SC", "乌得勒支钟楼"], ["马德里皇家", "马德里王冠"], ["马德里竞技", "马德里红白"], ["大阪樱花FC", "大阪花火"], ["川崎先锋", "川崎开拓者"], ["新潟白天鹅", "新潟雪国"], ["浦项钢铁", "浦项熔炉"]],
};
const swap = (s, ps, back) => ps.reduce((t, [a, b]) => back ? t.split(b).join(a) : t.split(a).join(b), s);
const make = (g, club) => { g.cx.__c = club; return g.run(`startCreate(); C.name = "A"; C.origin = "kr"; newGame(); initWorld(); initLeagues(); initCups(null); rivalPickClub();
  S.phase = "pro"; { const l = LEAGUES.find((l) => l.clubs.some((c) => c[0] === __c)), c = clubData(l.id, __c); joinClub({ league: l.id, club: c[0], str: c[1], kit: [c[2], c[3]] }); }
  S.pro.season = 1; S.pro.round = 0; initSeason(true); news(__c + " 2:1"); S.lgMem = LEAGUES.map((l) => l.clubs.map((c) => c[0])); JSON.stringify(S)`); };
let done = false; process.on("exit", (c) => { if (!c && !done) { console.error("중간에 멈춤"); process.exitCode = 1; } });
(async () => {
  for (const [k, ps] of Object.entries(P)) {
    const l = k === "ko" ? "" : k, has = (s, i) => ps.some((p) => s.includes(p[i]));
    for (const [a, b] of ps) {
      let old;
      if (process.env.OLD_ROOT) { const now = root; root = path.resolve(process.env.OLD_ROOT); old = make(boot(l), a); root = now; }
      else old = swap(make(boot(l), b), ps, true);
      assert.ok(old.includes(a) && !has(old, 1), "준비: 옛 이름만 든 저장 " + a);
      const g = boot(l); g.cx.__old = old; g.run("localStorage.setItem(SAVE_KEY, __old)");
      assert.strictEqual(g.run("JSON.stringify(load())"), swap(old, ps), "이름 말고는 저장이 그대로");
      await g.run("resume()");
      assert.strictEqual(g.run("S.pro.club"), b); assert.strictEqual(g.run("W.p.me.c"), b);
      assert.ok(g.run("!!clubData(S.pro.league, S.pro.club) && !!crestId(S.pro.club)"), "구단 정보와 엠블럼");
      assert.strictEqual(g.run("LEAGUES.reduce((n, l) => n + l.clubs.length, 0)"), 190);
      assert.strictEqual(g.run("new Set(LEAGUES.flatMap((l) => l.clubs.map((c) => c[0]))).size"), 190, "겹치는 이름 없음");
      assert.strictEqual(g.run("Object.keys(W.c).length"), 190);
      assert.ok(g.run("LEAGUES.every((l) => l.clubs.every((c) => W.c[c[0]] && S.lgs[l.id].table[c[0]]))"), "모든 구단과 순위표");
      assert.strictEqual(g.run("Object.keys(W.p).length"), Object.keys(JSON.parse(old).world.p).length, "선수 수 그대로");
      g.run("save(); flushSave()"); assert.ok(!has(g.run("localStorage.getItem(SAVE_KEY)"), 0), "다시 저장하면 옛 이름이 없어요");
    }
    const src = (f) => fs.readFileSync(path.join(root, l, f), "utf8"), g = boot(l);
    // 서버 백업과 이전 코드, 세계 명예의 전당 (다른 언어판 기록도)
    const c = src("cloud.js"), i = c.indexOf("function cleanSave"), o = src("online.js");
    vm.runInContext(c.slice(i, c.indexOf("function saveSummary")) + o.match(/const fv = .*/)[0], g.cx);
    for (const [a, b] of Object.values(P).flat()) {
      g.cx.__a = a;
      assert.strictEqual(g.run("JSON.stringify(cleanSave({ [__a]: [__a] }))"), JSON.stringify({ [b]: [b] }));
      assert.strictEqual(g.run("fv({ stringValue: JSON.stringify([__a]) })"), JSON.stringify([b]));
    }
    // 잘려 저장된 이름: 옛 이름은 바뀌고, 지금 구단의 잘린 이름은 건드리지 않아요
    for (const [a, b] of ps) { g.cx.__a = a; g.cx.__b = b; assert.strictEqual(g.run("shortName(clubFix(shortName(__a)))"), g.run("shortName(__b)")); }   // 옛 이름이 안 잘릴 만큼 짧으면 새 이름이 통째로 나와요
    assert.ok(g.run("LEAGUES.every((l) => l.clubs.every((c) => clubFix(c[0]) === c[0] && clubFix(shortName(c[0])) === shortName(c[0])))"));
    // 기기의 은퇴 기록
    g.cx.__a = ps[0][0];
    g.run(`localStorage.setItem(HOF_KEY, JSON.stringify([{ name: "A", pos: "fw", score: 1, peak: 1, g: 0, a: 0, trophies: 0, ballon: 0, rival: "B", h2h: { w: 0, d: 0, l: 0 }, d: { s: [[1, __a, 4]] } }]));
      globalThis.__hof = null; hofAdj = (e) => { __hof = e; return 1; }; openHof("mine")`);
    assert.strictEqual(g.run("__hof.d.s[0][1]"), ps[0][1]);
    console.log(k, ps.length, "ok");
  }
  done = true; console.log("club_rename ok");
})().catch((e) => { console.error(e); process.exit(1); });
