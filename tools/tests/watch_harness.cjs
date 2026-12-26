/* 경기 보기 화면(playMatch)을 브라우저 없이 가짜 시계로 끝까지 돌려요. 네트워크는 쓰지 않아요
 *  · 엔진 난수와 화면 난수를 나눠서, 화면 코드가 달라도 같은 씨앗이면 같은 경기가 나와야 해요
 *  · 사용: const { load } = require("./watch_harness.cjs"); const h = load(<게임 폴더>); await h.play({ seed, pos, speed, away, bench, skip }) */
const fs = require("node:fs"), path = require("node:path");
const mul = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function load(root, patch) {   // patch(파일 이름, 내용): 시험용으로 상황을 만들 때만 써요. 게임 파일은 그대로
  globalThis.fetch = () => { throw new Error("network blocked"); };
  const here = path.join(__dirname, "../..");
  let src = fs.readFileSync(path.join(here, "tools/sim.js"), "utf8");
  src = src.slice(0, src.indexOf("(async () => {\n  const all = []"));
  process.argv = [process.argv[0], "sim", root, "1", "wg", "kr"];
  const fsx = { ...fs, readFileSync: (f, ...a) => { let s = fs.readFileSync(f, ...a); if (patch) s = patch(path.basename(String(f)), s); if (String(f).endsWith("match.js")) { s = s.replace(/Math\.random\(\) >= \(a\.ps/g, "ENG_R() >= (a.ps");
    /* 측정용 엿보기: 그리기 직전에 화면 상태를 넘겨요 (읽기만 해요. 게임 파일은 그대로) */
    if (s.split("    function render() {\n").length !== 2) throw new Error("render() 자리를 못 찾음");
    s = s.replace("    function render() {\n", "    function render() {\n      if (globalThis.PROBE) globalThis.PROBE({ teams, ball, carrier, flight, roster, active, minute, playback: !!playback });\n".replace("{ teams, ball, carrier, flight, roster, active, minute, playback: !!playback }", s.includes("makeReplay(") ? "{ ...RP.probe(), SM, minute, live, playback: !!playback }" : "{ teams, ball, carrier, flight, roster, active, minute, playback: !!playback }")); }
    /* 공을 잡는 순간마다 알려요. 프레임마다 보면 잡자마자 교체되거나 뺏긴 선수를 놓쳐요 */
    if (String(f).endsWith("replay.js")) { const k = "R.carrier = p; R.flight = null;"; if (s.split(k).length !== 2) throw new Error("공 잡는 자리를 못 찾음"); s = s.replace(k, k + " if (globalThis.TOUCH) globalThis.TOUCH(R.n, R.probe().roster[p.side][p.i]);"); }
    return s; } };
  const run = new Function("require", "process", src + "\nreturn run;")((m) => m === "fs" || m === "node:fs" ? fsx : require(m), process);
  const RND = globalThis.RND = { eng: Math.random, scr: Math.random };
  globalThis.ENG_R = () => RND.eng();
  Math.random = () => RND.scr();
  const inEng = globalThis.inEng = (f) => { const o = RND.scr; RND.scr = RND.eng; try { return f(); } finally { RND.scr = o; } };
  run(`{ const ns = newSim; newSim = (...a) => { const s = inEng(() => ns(...a)); globalThis.LAST_SIM = s; const st = s.step, rs = s.resolve; s.step = () => inEng(st); s.resolve = (...b) => inEng(() => rs(...b)); return s; }; const am = autoMoment; autoMoment = (e) => inEng(() => am(e)); }`);
  /* 가짜 시계 */
  const V = globalThis.V = { now: 0, timers: [], raf: [] };
  globalThis.performance = { now: () => V.now };
  globalThis.requestAnimationFrame = (f) => { V.raf.push(f); };
  globalThis.setTimeout = (f, ms = 0) => { V.timers.push({ at: V.now + ms, f }); };
  run("sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));");
  const mkEl = () => {
    const sub = {}, el = { style: {}, dataset: {}, hidden: false, clientWidth: 336, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, appendChild(c) { this.children.push(c); }, prepend(c) { this.children.push(c); }, querySelectorAll: () => [], querySelector(q) { if (!sub[q]) { sub[q] = mkEl(); /* 처음 HTML에 적힌 글자(0:0 점수 등)도 읽어요 */ const m = q[0] === "#" && String(this.innerHTML || "").match(new RegExp(`id="${q.slice(1)}"[^>]*>([^<]*)<`)); if (m) sub[q].textContent = m[1]; } return sub[q]; }, getContext: () => ctx2d };
    return el;
  };
  const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === "measureText" ? () => ({ width: 20 }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  globalThis.document.createElement = mkEl;
  async function play({ seed = 1, pos = "wg", speed = 1, away = false, bench = false, skip = false, opp = null, fps = 60, onFrame = null, extra = {} } = {}) {
    RND.scr = mul(seed); RND.eng = mul(seed * 7919 + 13);
    globalThis.P_ = { pos, away, bench, opp };
    run(`(() => { C.name = "테스트"; C.diff = "normal"; C.pos = P_.pos; C.foot = "R"; C.look = { skin: 0, hair: 0, hairColor: 0, number: 7 }; C.origin = "kr"; C.roll = rollStats(P_.pos);
      newGame(); initWorld(); initLeagues(); initCups(null); W = S.world; rivalPickClub(); S.phase = "pro"; S.age = 26; S.fame = 600; for (const k of STAT_KEYS) S.stats[k] = P_.bench ? 55 : 84;
      const lg = 5, club = LEAGUES[lg].clubs[0][0]; S.pro = {}; joinClub({ league: lg, club }); S.pro.season = 2; initSeason(true); S.pro.s.ratings = [7.2];
      const mine = teamFor(club, { home: !P_.away }), op = teamFor(P_.opp || LEAGUES[lg].clubs[6][0], { home: P_.away });
      const meIn = mine.xi.some((p) => p.id === "me"); globalThis.M_ = { mine, op, starter: meIn };
      const H = P_.away ? op : mine, A = P_.away ? mine : op;
      H.subs = H.subs || planSubs(H.xi, H.bench || [], H.meBench); A.subs = A.subs || planSubs(A.xi, A.bench || [], A.meBench);
      const ms = mine.subs.find((s) => s.in.id === "me");
      globalThis.CFG_ = { home: { name: mine.name, kit: mine.kit, str: tStr(mine) }, away: { name: op.name, kit: op.kit, str: tStr(op) }, m: null, live: { H, A }, mySide: P_.away ? "away" : "home", auto: true, diffShot: 1,
        me: { name: S.name, look: S.look, pos: S.pos, stats: S.stats, starter: meIn, subMin: ms ? ms.min : null }, rival: null }; })()`);
    Object.assign(globalThis.CFG_, extra);
    V.now = 0; V.timers = []; V.raf = [];
    const root = mkEl(), btns = [1, 2, 4].map((s) => ({ dataset: { s }, classList: { toggle() {} } }));
    root.querySelectorAll = (q) => /data-s/.test(q) ? btns : [];
    globalThis.ROOT_ = root;
    let out = null, err = null;
    run("playMatch(ROOT_, CFG_)").then((r) => { out = r; }, (e) => { err = e; });
    if (speed !== 1) btns.find((b) => b.dataset.s === speed).onclick();
    if (skip) root.querySelector("#m-skip").onclick();
    const tick = () => new Promise((r) => setImmediate(r));
    let frames = 0;
    while (!out && !err && V.now < 1.8e6) {
      await tick();
      V.now += 1000 / fps; frames++;
      const due = V.timers.filter((x) => x.at <= V.now); V.timers = V.timers.filter((x) => x.at > V.now); for (const d of due) d.f();
      if (due.length) await tick();
      const r = V.raf; V.raf = []; for (const f of r) f(V.now);
      if (onFrame) onFrame(V.now);
    }
    if (err) throw err; if (!out) throw new Error("경기가 끝나지 않음");
    const sm = out.sim, feed = root.querySelector("#m-feed").children.map((c) => c.innerHTML.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
    const all = [...sm.all.values()].map((x) => { const { p, ...r } = x; return [p.id || p.n, r]; });
    return { sec: V.now / 1000, frames, sim: sm, feed, score: [sm.hg, sm.ag], shown: [root.querySelector("#m-gf").textContent, root.querySelector("#m-ga").textContent], starter: globalThis.M_.starter,
      key: JSON.stringify([sm.hg, sm.ag, sm.acts.map((a) => [a.k, a.s, a.t, a.x0, a.y0, a.x1, a.y1, a.ok, a.out]), sm.evs.map((e) => [e.min, e.out, e.xg, e.mom]), all]) };
  }
  return { play, run, mul };
}
module.exports = { load };
