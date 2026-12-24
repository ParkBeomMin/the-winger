/* 2D 경기 화면의 움직임을 숫자로 재요. 고치기 전과 후를 같은 방법으로 비교하는 용도예요
 * 사용: node tools/tests/motion_metrics.cjs <게임 폴더> [경기 수=30] [결과 JSON 파일]
 *  · 1배속, 60fps 가짜 시계. 속도는 경기 시간 기준 m/s (화면 1초 = 경기 VIS초)
 *  · 구간: 화면 1초 동안 공이 10m 넘게 움직인 때. 리플레이와 장면 전환(한 프레임 3m 넘는 이동)이 낀 구간은 빼요 */
const fs = require("node:fs"), crypto = require("node:crypto");
const [, , DIR_, N_ = "30", OUT] = process.argv;
const { load } = require("./watch_harness.cjs");
const PW = 105, PH = 68, VIS = 1.9, FPS = 60, WIN = FPS, CAP = 7.6 * 1.11 + .3;
const h = load(DIR_);
const sum = { win: 0, moved: 0, along: 0, still: 0, cosA: 0, cosD: 0, nA: 0, nD: 0, shiftA: 0, shiftD: 0, indiv: 0, passes: 0, early: 0, there: 0, lineN: 0, lineRange: 0, lineStd: 0, pf: 0, slow: 0, over: 0, jumps: 0, trans: 0, transOk: 0, sec: 0 };
const hash = {};
(async () => {
  for (let g = 1; g <= +N_; g++) {
    let F = [], prevRaw = null, lastC = null, kickAt = null, prevFlight = null, holds = [];
    const flush = () => { F = []; };
    globalThis.PROBE = (s) => {
      if (s.playback) { flush(); prevRaw = null; kickAt = null; return; }
      const ps = [];
      for (const side of ["home", "away"]) for (const p of s.teams[side]) if (s.active(p) && s.roster[side][p.i]) ps.push({ id: s.roster[side][p.i], side, role: p.i === 0 ? "gk" : p.role, x: p.x * PW, y: p.y * PH, dive: p.dive > 0 });
      const f = { ps: new Map(ps.map((p) => [p.id, p])), b: { x: s.ball.x * PW, y: s.ball.y * PH }, c: s.carrier && s.roster[s.carrier.side][s.carrier.i], side: s.carrier ? s.carrier.side : null };
      if (prevRaw) {
        /* 장면이 바뀐 프레임(누구든 3m 넘게 이동)은 속도도 재지 않아요 */
        let cut = ps.some((p) => { const q = prevRaw.ps.get(p.id); return q && Math.hypot(p.x - q.x, p.y - q.y) > 3; });
        if (!cut) for (const p of ps) { const q = prevRaw.ps.get(p.id); if (!q) continue; const d = Math.hypot(p.x - q.x, p.y - q.y); const v = d / (VIS / FPS); p.v = v; p.vx = (p.x - q.x) / (VIS / FPS); p.vy = (p.y - q.y) / (VIS / FPS); if (p.role !== "gk") { sum.pf++; if (v < .5) sum.slow++; if (v > CAP && !p.dive) sum.over++; } }
        if (cut) { sum.jumps++; flush(); kickAt = null; }
      }
      /* 패스: 공이 떠난 순간의 모습을 기억했다가, 같은 팀 선수가 받으면 그 선수가 먼저 뛰고 있었는지 봐요 */
      if (s.flight && s.flight !== prevFlight && lastC) kickAt = { f: prevRaw || f, from: lastC, to: { x: s.flight.to.x * PW, y: s.flight.to.y * PH } };
      prevFlight = s.flight;
      if (f.c && f.c !== lastC) {
        if (lastC) holds.push([lastC, f.c, s.minute]);
        if (kickAt && kickAt.from !== f.c) {
          const r = kickAt.f.ps.get(f.c), o = kickAt.f.ps.get(kickAt.from);
          if (r && o && r.side === o.side) { const dx = kickAt.to.x - r.x, dy = kickAt.to.y - r.y, d = Math.hypot(dx, dy); sum.passes++; if (d < 1.5) sum.there++; else if (((r.vx || 0) * dx + (r.vy || 0) * dy) / d > 1.5) sum.early++; }
        }
        kickAt = null;
      }
      if (f.c) { lastC = f.c; f.poss = f.side; } else f.poss = prevRaw ? prevRaw.poss : null;
      prevRaw = f; F.push(f);
      if (F.length <= WIN) return;
      const a = F[0], bdx = f.b.x - a.b.x, bdy = f.b.y - a.b.y, bd = Math.hypot(bdx, bdy); F = [f];
      if (bd <= 10 || !a.poss) return;
      sum.win++;
      const cen = { home: [0, 0, 0], away: [0, 0, 0] }, mv = [];
      for (const p of f.ps.values()) { const q = a.ps.get(p.id); if (!q || p.role === "gk") continue; const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); mv.push([p.side, dx, dy]); if (d >= 2) { sum.moved++; if (dx * bdx + dy * bdy > 0) sum.along++; } if (d < .5) sum.still++; const c = cen[p.side]; c[0] += dx; c[1] += dy; c[2]++; }
      for (const side of ["home", "away"]) {
        const c = cen[side]; if (!c[2]) continue; const x = c[0] / c[2], y = c[1] / c[2], m = Math.hypot(x, y), cos = m > .05 ? (x * bdx + y * bdy) / m / bd : 0, sh = (x * bdx + y * bdy) / bd;
        if (side === a.poss) { sum.cosA += cos; sum.shiftA += sh; sum.nA++; } else { sum.cosD += cos; sum.shiftD += sh; sum.nD++; }
        const T = mv.filter((z) => z[0] === side); sum.indiv += T.reduce((n, z) => n + Math.hypot(z[1] - x, z[2] - y), 0) / T.length / 2;
      }
      const D = [...f.ps.values()].filter((p) => p.side !== f.poss && p.role === "df").map((p) => p.x);
      if (D.length >= 3) { const m = D.reduce((x, y) => x + y) / D.length; sum.lineN++; sum.lineRange += Math.max(...D) - Math.min(...D); sum.lineStd += Math.sqrt(D.reduce((n, x) => n + (x - m) ** 2, 0) / D.length); }
    };
    const r = await h.play({ seed: g, pos: ["fw", "wg", "mf", "df"][g % 4], away: g % 3 === 0, bench: g % 5 === 0, speed: 1, fps: FPS });
    globalThis.PROBE = null; sum.sec += r.sec;
    hash[g] = crypto.createHash("md5").update(r.key).digest("hex");
    /* 화면에서 공이 A → B로 넘어갈 때, 엔진에도 같은 때(±2분) A → B가 있었는지 */
    const E = []; let last = null;
    for (const a of r.sim.acts) { const c = a.k === "tackle" ? a.q : a.p; if (c && c !== last) { if (last) E.push([last, c, a.t / 60 + 1]); last = c; } if (a.k === "tackle" && a.ok && !a.foul && a.p !== last) { E.push([last, a.p, a.t / 60 + 1]); last = a.p; } }
    for (const [x, y, m] of holds) { sum.trans++; if (E.some((e) => e[0] === x && e[1] === y && Math.abs(e[2] - m) <= 2)) sum.transOk++; }
  }
  const R = (x, d = 2) => +x.toFixed(d), pc = (a, b) => R(a / Math.max(1, b) * 100, 1), W = sum.win;
  const res = {
    "경기": +N_, "평균 경기 시간(초)": R(sum.sec / N_, 1), "잰 구간 수": W,
    "함께 움직인 필드 선수(20명 중, 2m 이상)": R(sum.moved / W, 1), "그중 공과 같은 쪽으로 움직인 선수": R(sum.along / W, 1), "거의 서 있던 선수(0.5m 미만)": R(sum.still / W, 1),
    "공 방향 일치도: 공격 팀(-1~1)": R(sum.cosA / sum.nA), "공 방향 일치도: 수비 팀(-1~1)": R(sum.cosD / sum.nD),
    "공 방향으로 옮긴 거리(m): 공격 팀": R(sum.shiftA / sum.nA), "공 방향으로 옮긴 거리(m): 수비 팀": R(sum.shiftD / sum.nD),
    "팀 전체 이동과 다른 개인 움직임(m)": R(sum.indiv / W),
    "받은 패스 수": sum.passes, "받을 선수가 먼저 출발(%)": pc(sum.early, sum.passes), "이미 받을 자리에 있음(%)": pc(sum.there, sum.passes),
    "수비 라인 앞뒤 간격(m, 최대-최소)": R(sum.lineRange / sum.lineN), "수비 라인 앞뒤 흩어짐(m, 표준편차)": R(sum.lineStd / sum.lineN),
    "서 있는 비율(0.5m/s 미만, %)": pc(sum.slow, sum.pf), "최고 속도 초과 프레임(선수별 합)": sum.over, "순간이동 프레임(3m 넘게)": sum.jumps,
    "공 넘어간 횟수": sum.trans, "엔진 기록과 같은 비율(%)": pc(sum.transOk, sum.trans),
  };
  for (const [k, v] of Object.entries(res)) console.log(k + ": " + v);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ res, hash }, null, 1));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
