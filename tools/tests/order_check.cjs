/* 화면에서 공 잡은 순서가 엔진 기록과 같은지, 플레이 번호로 순서대로 비교해요
 * 사용: node tools/tests/order_check.cjs <게임 폴더> [경기 수=30]
 *  · 보여 준 구간(플레이 번호가 끊기지 않고 이어진 묶음)마다 따로 비교하고, 건너뛴 곳을 사이에 둔 연결은 빼요
 *  · 엔진 쪽 순서는 SM.acts에서만 만들어요 (화면 코드의 판단을 쓰지 않아요). ?는 있어도 없어도 되는 터치: 막거나 걷어낸 순간, 구간의 마지막 */
const { load } = require("./watch_harness.cjs");
const [, , DIR_, N_ = "30"] = process.argv, h = load(DIR_);
const nm = (p) => p ? p.id || p.n : "-";
(async () => {
  let runs = 0, okRuns = 0, holds = 0, plays = 0, total = 0, late = 0, badCut = 0, cuts = 0, badBall = 0; const bad = [];
  for (let g = 1; g <= +N_; g++) {
    const seen = []; let prev = null, lastN = -1, pl = 0;
    const at = (n) => { if (n >= 0 && n !== lastN) { lastN = n; seen.push({ n, who: [] }); } };
    globalThis.TOUCH = (n, c) => { at(n); if (!seen.length) return; const w = seen[seen.length - 1].who; if (w[w.length - 1] !== c) w.push(c); };
    globalThis.PROBE = (s) => {
      if (s.playback) { prev = null; return; }
      pl = s.late;
      at(s.n);
      /* 순간이동(3m 넘게)은 화면이 꺼진 순간에만 있어야 해요 */
      const now = new Map(); for (const sd of ["home", "away"]) for (const p of s.teams[sd]) if (s.active(p)) now.set(s.roster[sd][p.i], [p.x * 105, p.y * 68]);
      if (prev) { let j = 0; for (const [k, v] of now) { const o = prev.now.get(k); if (o && Math.hypot(v[0] - o[0], v[1] - o[1]) > 3) j++; } if (j) { cuts++; if (Math.min(s.fade, prev.fade) > .2) { badCut++; if (badCut < 6) console.log("화면이 켜진 채 순간이동", g, "플레이", s.n, "명", j, s.fade); } } }
      /* 공도 켜진 화면에서 한 프레임에 2m 넘게 튀면 안 돼요 (가장 빠른 슈팅이 1m 안쪽) */
      const ball = [s.ball.x * 105, s.ball.y * 68];
      if (prev && Math.min(s.fade, prev.fade) > .2) { const d = Math.hypot(ball[0] - prev.ball[0], ball[1] - prev.ball[1]); if (d > 2) { badBall++; if (badBall < 8) console.log("화면이 켜진 채 공이 튐", g, "플레이", s.n, s.SM && s.SM.acts[s.n].k, d.toFixed(1) + "m"); } }
      prev = { now, ball, fade: s.fade };
    };
    const r = await h.play({ seed: g, pos: ["fw", "wg", "mf", "df"][g % 4], away: g % 3 === 0, bench: g % 5 === 0, speed: 1 });
    globalThis.PROBE = globalThis.TOUCH = null; late += pl; const A = r.sim.acts; total += A.length; plays += seen.length;
    for (let i = 1; i < seen.length; i++) if (seen[i].n <= seen[i - 1].n) bad.push(`경기 ${g}: 플레이 번호가 거꾸로 ${seen[i - 1].n} → ${seen[i].n}`);
    let i = 0;
    while (i < seen.length) {
      let j = i; while (j + 1 < seen.length && seen[j + 1].n === seen[j].n + 1) j++;
      const got = []; for (let k = i; k <= j; k++) for (const c of seen[k].who) if (got[got.length - 1] !== c) got.push(c);
      const want = [];
      for (let k = i; k <= j; k++) {
        const a = A[seen[k].n]; want.push([a.k === "tackle" ? a.q : a.p]);
        if (a.k === "pass" || a.k === "cross") { if (!a.ok && a.clear) want.push([a.to || a.q, 0]); /* 걷어낸 수비: 엔진은 a.to에 적어요 (코너킥 크로스만 a.q) */ }
        if (a.k === "shot" && (a.out === "save" || a.out === "block")) want.push([a.out === "save" ? a.ev.gk : a.ev.df, 1]);
        if (a.nh) want.push([a.nh[1], k === j ? 1 : 0]);
      }
      let w = 0, x = 0, last = null, ok = true;
      while (w < want.length) { const [p, opt] = want[w]; if (p === last) { w++; continue; } if (got[x] === p) { last = p; x++; w++; } else if (opt) w++; else { ok = false; break; } }
      if (x < got.length) ok = false;
      runs++; holds += got.length; if (ok) okRuns++; else bad.push(`경기 ${g} 플레이 ${seen[i].n}~${seen[j].n} [${A.slice(seen[i].n, seen[j].n + 1).map((a) => a.k + (a.ok ? "+" : "-") + (a.out || "") + (a.nr ? ">" + a.nr : ""))}] 엔진 ${want.map((q) => nm(q[0]) + (q[1] ? "?" : ""))} | 화면 ${got.map(nm)}`);
      i = j + 1;
    }
  }
  bad.slice(0, 12).forEach((b) => console.log("다름:", b));
  console.log(`보여 준 구간 ${runs}개, 순서가 같은 구간 ${okRuns}개 (${(okRuns / Math.max(1, runs) * 100).toFixed(2)}%) | 공 잡은 횟수 ${holds} | 보여 준 플레이 ${plays}/${total} | 기다리다 시간 초과 ${late} | 장면 전환 ${cuts}, 화면이 켜진 채 순간이동 선수 ${badCut}, 공 ${badBall}`);
  process.exit(bad.length || badCut || badBall || !runs ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
