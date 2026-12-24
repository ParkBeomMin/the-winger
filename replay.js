/* 2D 경기 재생기 (v2.16.0)
 * 엔진(engine.js)이 정하는 것: 누가 공을 잡고, 어디로 차고, 뺏기고, 넣는지. 여기서는 절대 바꾸지 않아요
 * 여기서 정하는 것: 공 없는 선수가 그 플레이에 맞춰 어떻게 뛰는지 (경기 결과와 상관없어요)
 *  · 플레이마다 엔진이 남긴 기록: a.pos(그 순간 22명 위치), a.nb(끝난 뒤 공), a.nh(공 가진 선수), a.nr(이어질 세트피스)
 *  · 다음 플레이 2개를 미리 읽어서, 받을 선수는 공이 떠나기 전에 뛰고 동료와 수비는 다음 공 위치에 맞춰 움직여요
 *  · 모든 이동은 가속 9 m/s², 최고 속도(7.6 m/s x 주력) 안. 늦으면 조금 늦게 도착하고, 공 받을 선수가 늦으면 공이 기다려요
 *  · 좌표는 0~1(내 팀이 항상 왼쪽), 거리 계산은 미터(105 x 68) */
const RP_DEAD = { kickoff: 1, goalkick: 1, throw: 1, fk: 1, corner: 1 };
const rpHasMe = (a) => a.k !== "kickoff" && [a.p, a.q, a.vs, a.to].some((p) => p && p.id === "me");

function makeReplay(o) {
  const PW = 105, PH = 68, TOP = 7.6, ACC = 9, HOLD = 2.6, PACE = .62;
  const DIR = { home: 1, away: -1 }, opp = (s) => s === "home" ? "away" : "home";
  const roster = o.roster, vis = (s) => s === o.mySide ? "home" : "away";
  const at = (x, y) => o.mySide === "home" ? { x, y } : { x: 1 - x, y: 1 - y };
  const mk = (side) => roster[side].map((_, i) => ({ i, side, role: i ? "mf" : "gk", x: side === "home" ? .3 : .7, y: .5, vx: 0, vy: 0, tx: .5, ty: .5, tv: 0, ph: 0, stun: 0, dive: 0, diveY: 0, lunge: 0, key: false }));
  const teams = { home: mk("home"), away: mk("away") };
  const R = { teams, ball: { x: .5, y: .5, z: 0 }, carrier: null, flight: null, fade: 1, slow: 1, n: -1, late: 0, skip: false, onPitch: !!o.starter, att: "home" };
  let still = false, cx = null, thinkT = 0, turnT = 0, tasks = [];

  const isMe = (p) => p.side === "home" && roster.home[p.i] && roster.home[p.i].id === "me";
  const active = (p) => !!p && !p.gone && !(isMe(p) && !R.onPitch);
  const each = (f) => { for (const s of ["home", "away"]) for (const p of teams[s]) if (active(p)) f(p); };
  const dm = (a, b) => Math.hypot((a.x - b.x) * PW, (a.y - b.y) * PH);
  const up = (side, x) => side === "home" ? x : 1 - x;            // 이 팀 기준 전진도 (0 우리 골문, 1 상대 골문)
  const top = (p) => TOP * (p.pace || 1);
  const need = (p, pt) => { const d = dm(p, pt); return d < .8 ? 0 : d / (top(p) * .92) + .4; };   // 거기까지 걸리는 시간(초)
  const inP = (pt) => ({ x: clamp(pt.x, .006, .994), y: clamp(pt.y, .01, .99) });
  const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
  const spr = (pl, es) => { const s = vis(es), i = roster[s].indexOf(pl); return i >= 0 ? teams[s][i] : null; };
  const eOpp = (es) => es === "home" ? "away" : "home";
  const holderOf = (a) => a.k === "tackle" ? spr(a.q, eOpp(a.s)) : spr(a.p, a.s);   // 이 플레이를 시작할 때 공 가진 선수
  const sideOf = (a) => a.k === "tackle" ? opp(vis(a.s)) : vis(a.s);

  /* 엔진 명단에 화면 명단 맞추기 (교체, 퇴장) */
  function sync(pos) {
    for (const es of ["home", "away"]) {
      const s = vis(es), on = new Set(pos[es].map((q) => q[0]));
      for (const q of pos[es]) {
        let i = roster[s].indexOf(q[0]);
        if (i < 0) { i = roster[s].findIndex((p, k) => !on.has(p) && teams[s][k].role === q[3]); if (i < 0) i = roster[s].findIndex((p) => !on.has(p)); if (i < 0) continue; roster[s][i] = q[0]; maps = new WeakMap(); }
        const p = teams[s][i]; p.role = q[3]; p.gone = false; p.pace = .86 + clamp(o.spd(q[0]), 35, 105) / 420;
        if (q[0].id === "me" && s === "home") R.onPitch = true;
      }
      roster[s].forEach((pl, i) => { teams[s][i].gone = !on.has(pl); });
    }
  }
  let maps = new WeakMap();
  function mapOf(pos) {   // 엔진 위치 → 화면 선수별 자리
    let m = maps.get(pos); if (m) return m;
    m = new Map(); for (const es of ["home", "away"]) for (const q of pos[es]) { const p = spr(q[0], es); if (p) m.set(p, at(q[1], q[2])); }
    maps.set(pos, m); return m;
  }

  /* ================= 이동 ================= */
  function go(p, pt, v) { pt = inP(pt); p.tx = pt.x; p.ty = pt.y; p.tv = Math.min(v, top(p)); }
  /* 남은 시간에 맞춰 뛰기: 멀면 전력, 가까우면 걷기 */
  function pace(p, pt, eta) { const d = dm(p, inP(pt)); go(p, pt, clamp(d / Math.max(.5, eta) * 1.25, Math.min(1.9, d * 1.4), top(p))); }
  function keep(p, pt, v) { if (!p) return; p.key = true; go(p, pt, v || top(p)); }
  const freeAll = () => each((p) => { p.key = false; });

  function stepPlayers(dt) {
    const all = []; each((p) => all.push(p));
    for (const p of all) {
      for (const k of ["stun", "lunge", "dive"]) p[k] = Math.max(0, p[k] - dt);
      const tp = top(p); p.cx = p.vx * PW; p.cy = p.vy * PH; p.lim = ACC;
      if (p.dive > 0) { p.wx = 0; p.wy = clamp((p.diveY - p.y) * PH * 8, -tp, tp); p.lim = 60; }   // 키퍼 다이빙
      else if (p.stun > 0) p.wx = p.wy = 0;
      else { const dx = (p.tx - p.x) * PW, dy = (p.ty - p.y) * PH, d = Math.hypot(dx, dy) || 1e-6, v = d < .12 ? 0 : Math.min(p.tv, d * 2.4); p.wx = dx / d * v; p.wy = dy / d * v; }
    }
    /* 서로 1.7m 안이면 비켜 가요. 속도에 더해서 최고 속도를 넘지 않아요 */
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = (b.x - a.x) * PW, dy = (b.y - a.y) * PH; if (Math.abs(dx) > 1.7 || Math.abs(dy) > 1.7) continue;
      const d = Math.hypot(dx, dy); if (d >= 1.7) continue;
      const k = (1.7 - d) * 1.8, ux = d > .01 ? dx / d : 0, uy = d > .01 ? dy / d : 1;
      if (a !== R.carrier && !a.key) { a.wx -= ux * k; a.wy -= uy * k; } if (b !== R.carrier && !b.key) { b.wx += ux * k; b.wy += uy * k; }
    }
    for (const p of all) {
      const ax = p.wx - p.cx, ay = p.wy - p.cy, am = Math.hypot(ax, ay), k = am > p.lim * dt ? p.lim * dt / am : 1, tp = top(p);
      let vx = p.cx + ax * k, vy = p.cy + ay * k; const v = Math.hypot(vx, vy); if (v > tp) { vx *= tp / v; vy *= tp / v; }
      p.vx = vx / PW; p.vy = vy / PH; p.x = clamp(p.x + p.vx * dt, .002, .998); p.y = clamp(p.y + p.vy * dt, .002, .998);
    }
  }
  function stepBall(dt) {
    const b = R.ball, f = R.flight, c = R.carrier;
    if (f) {
      f.t += dt; const k = clamp(f.t / f.dur, 0, 1), e = f.h ? k : k * (2 - k) * .6 + k * .4;   // 땅볼은 점점 느려져요
      b.x = f.from.x + (f.to.x - f.from.x) * e; b.y = f.from.y + (f.to.y - f.from.y) * e; b.z = f.h * 4 * k * (1 - k);
      if (k >= 1) { R.flight = null; b.z = 0; }
    } else if (c && !still) {
      const vx = c.vx * PW, vy = c.vy * PH, v = Math.hypot(vx, vy), ux = v > .8 ? vx / v : DIR[c.side], uy = v > .8 ? vy / v : 0, k = Math.min(1, dt * 12);
      b.x += (c.x + ux * .9 / PW - b.x) * k; b.y += (c.y + uy * .9 / PH - b.y) * k; b.z = 0;
    }
  }
  function take(p) {
    if (!p) return; R.carrier = p; R.flight = null; still = false;
    if (p.side !== R.att) { R.att = p.side; turnT = 2.4; if (cx) { cx.done = true; cx.runs.clear(); } }   // 공이 넘어간 순간부터 전환
    thinkT = 0;
  }
  function kick(to, k = {}) {
    const d = dm(R.ball, to); R.flight = { from: { x: R.ball.x, y: R.ball.y }, to: { x: to.x, y: to.y }, t: 0, dur: clamp(d / (k.mps || 14), .2, 3.4), h: k.h || 0 };
    R.carrier = null; still = false; thinkT = 0; if (d > 18 || k.shot) o.sfx("kick");
  }

  /* ================= 공 없는 선수 20명의 판단 (0.12초마다) =================
   * 엔진 위치가 기준점이고, 역할에 따라 거기서 움직여요 */
  function begin(a, nx, nx2, corner) {
    const ok = (x) => x && x.pos && !["kickoff", "half", "end", "corner"].includes(x.k) && !x.pen;
    cx = { a, nx: ok(nx) ? nx : null, m0: mapOf(a.pos), m1: ok(nx) ? mapOf(nx.pos) : null, m2: ok(nx) && ok(nx2) && sideOf(nx2) === sideOf(nx) ? mapOf(nx2.pos) : null,
      turn: !!nx && sideOf(nx) !== sideOf(a), done: false, corner: !!corner, runs: new Set(), sup: new Map(), supT: 0, T: Math.max(1, (a.d || 2) * PACE), el: 0, fest: null };
    R.att = sideOf(a); thinkT = 0; planRuns();
  }
  /* 뒷공간 침투: 이번이나 다음 플레이가 앞으로 가는 공이면 받지 않는 공격수와 윙어도 같이 뛰어요 */
  function planRuns() {
    const s = R.att, fwd = (x) => x && sideOf(x) === s && ["pass", "cross", "carry", "drib"].includes(x.k) && x.nb && (up(s, at(x.x1, x.y1).x) - up(s, at(x.x0, x.y0).x)) * PW > 6 && up(s, at(x.x1, x.y1).x) > .45;
    if (!fwd(cx.a) && !fwd(cx.nx)) return;
    const c = teams[s].filter((p) => active(p) && (p.role === "fw" || p.role === "wg") && p !== R.carrier).sort((p, q) => up(s, q.x) - up(s, p.x));
    c.slice(0, 2).forEach((p) => cx.runs.add(p));
  }
  function anchor(p) {
    const q0 = cx.m0.get(p) || { x: p.x, y: p.y }, q1 = cx.m1 && cx.m1.get(p);
    if (!q1) return q0;
    if (cx.turn && !cx.done) {   // 뺏길 걸 미리 알고 움직이면 안 돼요: 넘어가기 전엔 지금 대형으로 공만 따라가요
      const a = cx.a, f = at(a.x0, a.y0), t = at(a.x1, a.y1), own = p.side === R.att;
      return { x: q0.x + (t.x - f.x) * (own ? .45 : .4), y: q0.y + (t.y - f.y) * (own ? .15 : .3) };
    }
    const q2 = cx.m2 && cx.m2.get(p); return q2 ? mix(q1, q2, .3) : q1;
  }
  const laneGap = (a, b, foes) => {   // 패스 길에서 가장 가까운 상대까지 거리
    const ax = a.x * PW, ay = a.y * PH, bx = b.x * PW - ax, by = b.y * PH - ay, L = bx * bx + by * by || 1; let m = 9;
    for (const f of foes) { const fx = f.x * PW - ax, fy = f.y * PH - ay, k = clamp((fx * bx + fy * by) / L, 0, 1); m = Math.min(m, Math.hypot(fx - bx * k, fy - by * k)); } return m;
  };
  function cornerPt(p, s) {
    const X = (u) => up(s, u), atk = p.side === s;
    if (p.role === "gk") return { x: X(atk ? .1 : .985), y: .5 };
    if (atk && (p.role === "fw" || p.role === "wg" || (p.role === "df" && Math.abs((cx.m0.get(p) || p).y - .5) < .25))) return { x: X(.86 + (p.i % 3) * .025), y: .37 + (p.i % 5) * .065 };
    if (!atk && p.role !== "fw") return { x: X(.9 + (p.i % 2) * .035), y: .35 + (p.i % 6) * .06 };
    return atk ? { x: X(p.role === "mf" ? .76 : .55), y: .3 + (p.i % 3) * .2 } : { x: X(.62), y: .5 };
  }
  /* 자리에 먼저 온 먼 선수는 서 있지 않고 공 쪽으로 천천히 간격을 좁혀요 (걷는 속도, 많아야 6m). line: 넘으면 안 되는 전진선(m) */
  function tighten(p, u, y, ref, e, o = {}) {
    const to = { x: up(p.side, clamp(u, 2, 101) / PW), y: clamp(y, .03, .97) }, far = dm(to, ref), max = clamp((far - 12) * .4, 0, 6), q = p.sq || 0;
    const near = dm(p, { x: p.tx, y: p.ty }) < 1.6;
    p.sq = Math.min(max, near ? q + .15 : Math.max(0, q - .1));
    const k = p.sq / Math.max(far, 1); let x = o.flat ? to.x : to.x + (ref.x - to.x) * k; const ny = to.y + (ref.y - to.y) * k;
    if (o.line != null && up(p.side, x) * PW > Math.max(u, o.line)) x = to.x;
    pace(p, { x, y: ny }, e);
  }
  function keeper(p, ref) {   // 공과 골문 가운데를 잇는 선 위에서, 공이 멀면 앞으로
    const s = p.side, gx = up(s, 0), d = dm({ x: gx, y: .5 }, ref), out = clamp(d * .16, 1.6, s === R.att ? 15 : 11), k = out / Math.max(d, 1);
    pace(p, { x: gx + (ref.x - gx) * k, y: .5 + (ref.y - .5) * k }, 1);
  }
  function think() {
    if (!cx) return;
    const s = R.att, D = opp(s), ref = inP(R.flight ? R.flight.to : R.ball), eta = Math.max(.7, cx.T - cx.el), quick = turnT > 0 ? .55 : 1;
    const mates = teams[s].filter(active), foes = teams[D].filter(active);
    if (cx.fest) {   // 골: 넣은 선수는 코너로, 동료는 따라가고, 상대는 돌아가요
      const h = cx.fest, spot = { x: up(h.side, .955), y: h.y < .5 ? .05 : .95 }; go(h, spot, 6.4);
      const near = teams[h.side].filter((p) => active(p) && p !== h && p.role !== "gk").sort((a, b) => dm(a, h) - dm(b, h));
      near.forEach((p, i) => i < 6 ? go(p, { x: spot.x - DIR[h.side] * (2 + i % 3 * 1.6) / PW, y: spot.y + (h.y < .5 ? 1 : -1) * (1.5 + i * .8) / PH }, 5.8) : go(p, { x: up(h.side, .5), y: p.y }, 2.6));
      teams[opp(h.side)].forEach((p) => { if (active(p) && p.role !== "gk") go(p, { x: up(p.side, .35), y: p.y }, 2); }); return;
    }
    if (cx.corner) { each((p) => { if (!p.key) pace(p, cornerPt(p, vis(cx.a.s)), 1.2); }); return; }
    const uA = (x) => up(s, x) * PW, uD = (x) => up(D, x) * PW, refU = uA(ref.x);

    /* ---- 공격 팀 ---- */
    const back = foes.map((p) => uA(p.x)).sort((a, b) => b - a), line = Math.max(back[1] || 60, refU, PW / 2);   // 오프사이드 라인
    const named = cx.nx && sideOf(cx.nx) === s && (cx.nx.k === "pass" || cx.nx.k === "cross") ? spr(cx.nx.ok ? cx.nx.q : null, cx.nx.s) : null;   // 다음 플레이에서 받을 선수
    if ((cx.supT -= .12) <= 0) {   // 가까운 2명은 삼각형으로 패스 길을 만들어요
      cx.supT = .5; cx.sup.clear();
      const c = mates.filter((p) => p !== R.carrier && !p.key && p !== named && p.role !== "gk" && !cx.runs.has(p) && dm(p, ref) < 30).sort((a, b) => dm(a, ref) - dm(b, ref)).slice(0, 2);
      for (const p of c) {
        const b = anchor(p); let best = b, bs = -99;
        for (const [ox, oy] of [[0, 0], [5, 0], [-5, 0], [0, 6], [0, -6], [4, 5], [4, -5], [-4, 5], [-4, -5]]) {
          const pt = inP({ x: b.x + ox / PW, y: b.y + oy / PH }); let sp = 8; for (const f of foes) sp = Math.min(sp, dm(f, pt));
          let mate = 0; for (const q of cx.sup.values()) mate = Math.max(mate, 9 - dm(q, pt));
          const sc = Math.min(5, laneGap(ref, pt, foes)) + sp * .4 - Math.abs(dm(ref, pt) - 13) / 5 - (Math.abs(ox) + Math.abs(oy)) / 14 - mate * .5;
          if (sc > bs) { bs = sc; best = pt; }
        }
        cx.sup.set(p, best);
      }
    }
    for (const p of mates) {
      if (p.key || p === R.carrier) continue;
      if (p.role === "gk") { keeper(p, ref); continue; }
      const b = anchor(p); let u = uA(b.x), y = b.y, e = eta * quick;
      const fw = p.role === "fw" || p.role === "wg", wide = Math.abs(b.y - .5) > .25, ballSide = (b.y - .5) * (ref.y - .5) > 0;
      if (p === named) {   // 다음에 받을 선수: 받을 자리 근처에서 준비하다가 공 쪽으로 나와요
        const away = Math.max(1, dm(ref, b));
        if (fw) u -= 4; else { u += (u - refU) / away * 3.5; y += (y - ref.y) * PH / away * 3.5 / PH; }
      } else if (cx.runs.has(p)) {
        if (R.flight || turnT > 0 || cx.a.k === "carry" || cx.a.k === "drib") { u = Math.min(98, Math.max(u, line + 6)); y += (.5 - y) * .22; e = .6; } else u = Math.min(u, line - .8);
      } else if (cx.sup.has(p)) { const q = cx.sup.get(p); u = uA(q.x); y = q.y; e *= .8; }
      else if (p.role === "df" && wide) { if (ballSide && refU > 45) { u += 6; y += (y - .5) * .12; } else { u -= 2; y += (.5 - y) * .15; } }   // 공 쪽 풀백은 올라가고 반대쪽은 남아요
      if (fw && !cx.runs.has(p)) u = Math.min(u, line - .8);
      if (cx.shot && p.role !== "df") { u = Math.max(u, Math.min(97, u + 4)); e = .7; }   // 슈팅 때는 흘러나올 공을 노려요
      tighten(p, u, y, ref, e, { line: line - .8 });
    }

    /* ---- 수비 팀 ---- */
    const an = new Map(); for (const p of foes) an.set(p, anchor(p));
    const dfs = foes.filter((p) => p.role === "df"), refD = uD(ref.x);
    let lineD = dfs.length ? dfs.reduce((n, p) => n + uD(an.get(p).x), 0) / dfs.length : 25;
    lineD = clamp(Math.min(lineD, refD - (refD < 24 ? .5 : 3)), 5.5, 58);   // 네 명이 같은 줄. 공보다 골문 쪽에 있어요
    const man = cx.a.k === "drib" ? spr(cx.a.vs, eOpp(cx.a.s)) : cx.nx && cx.nx.k === "tackle" ? spr(cx.nx.p, cx.nx.s) : cx.nx && cx.nx.k === "drib" ? spr(cx.nx.vs, eOpp(cx.nx.s)) : null;
    const cost = (p) => dm(p, ref) + (p.role === "df" ? Math.max(0, refD - lineD - 7) : 0) - (p === man && dm(p, ref) < 14 ? 9 : 0) - (p === cx.press ? 1.5 : 0);
    const ord = foes.filter((p) => p.role !== "gk" && p.stun <= 0 && !p.key).sort((a, b) => cost(a) - cost(b)), press = ord[0], cover = ord[1];
    cx.press = press;
    for (const p of foes) {
      if (p.key || p === R.carrier) continue;
      if (p.role === "gk") { keeper(p, ref); continue; }
      const b = an.get(p), g = { x: up(D, 0), y: .5 }, gd = Math.max(1, dm(ref, g));
      if (p === press) { const pt = mix(ref, g, Math.min(.9, 1.9 / gd)), d = dm(p, pt); go(p, pt, d > 3 ? top(p) : clamp(d * 2.2, 1.6, 6)); continue; }   // 한 명은 압박
      let u = uD(b.x), y = b.y, e = eta * quick;
      if (p === cover) { const c = mix(ref, g, Math.min(.9, 7 / gd)); u = p.role === "df" ? Math.min(lineD + 1.5, uD(c.x)) : uD(c.x); y = y * .35 + c.y * .65; e = Math.min(e, 1); }   // 한 명은 뒤를 받쳐요
      else if (p.role === "df") { u = lineD + clamp((u - lineD) * .2, -1.5, 1.5); y += (ref.y - y) * .1; e = Math.min(e, 1.4); }
      else {   // 나머지는 맡은 선수와 공 사이로
        let m = null, md = 9; for (const q of mates) { if (q.role === "gk" || q === R.carrier) continue; const d = dm(q, b); if (d < md) { md = d; m = q; } }
        if (m) { const L = Math.max(1, dm(m, ref)), k = mix(m, ref, Math.min(.4, 2 / L)); u = u * .55 + (uD(k.x) - .8) * .45; y = y * .55 + k.y * .45; }
        u = Math.max(u, lineD + 3);
      }
      tighten(p, u, y, ref, e, { flat: p.role === "df" });   // 수비수는 옆으로만 좁혀서 줄을 지켜요
    }
  }

  /* ================= 시간 ================= */
  const until = (fn, max = 5) => new Promise((res) => { if (R.skip || fn(0)) return res(true); tasks.push({ fn, left: max, res }); });
  const wait = (t) => until((dt) => (t -= dt) <= 0, 99);
  const landed = () => until(() => !R.flight);
  R.step = (dt, run) => {   // dt: 경기 시간(초). run이면 장면도 진행해요
    while (dt > 1e-6) {
      const h = Math.min(1 / 40, dt); dt -= h;
      if (run || (cx && cx.fest)) { turnT = Math.max(0, turnT - h); if (cx) cx.el += h; }
      if ((thinkT -= h) <= 0) { thinkT = .12; think(); }
      stepPlayers(h); stepBall(h);
      if (run) R.flush(h);
    }
  };
  R.flush = (h) => { if (tasks.length) tasks = tasks.filter((q) => { q.left -= h; if (R.skip || q.fn(h)) { q.res(true); return false; } if (q.left <= 0) { R.late++; q.res(false); return false; } return true; }); };

  /* ================= 장면 바꾸기 ================= */
  function place(a, corner) {
    sync(a.pos); freeAll(); tasks = []; R.flight = null; turnT = 0;
    const s = vis(a.s), b = at(a.x0, a.y0), h = holderOf(a); begin(a, null, null, corner);
    each((p) => {
      let { x, y } = corner ? cornerPt(p, s) : cx.m0.get(p) || p;
      if (a.k === "kickoff") { x = p.side === "home" ? Math.min(x, .488) : Math.max(x, .512); if (p !== h && dm({ x, y }, b) < 9.2 && p.side !== s) x = up(p.side, .41); }
      if (a.pen && p !== h) { x = p.role === "gk" ? (p.side === s ? x : up(s, .996)) : s === "home" ? Math.min(x, .825) : Math.max(x, .175); if (p.role === "gk" && p.side !== s) y = .5; }
      p.x = clamp(x, .004, .996); p.y = clamp(y, .01, .99); p.vx = p.vy = 0; p.sq = 0; p.stun = p.dive = p.lunge = 0; p.tx = p.x; p.ty = p.y; p.tv = 1.5;
    });
    /* 수비 라인은 처음부터 맞춰 서요 */
    if (!corner && !a.pen) for (const sd of ["home", "away"]) { const d = teams[sd].filter((p) => active(p) && p.role === "df"), m = d.reduce((n, p) => n + p.x, 0) / (d.length || 1); if (sd !== sideOf(a)) d.forEach((p) => { p.x = m + (p.x - m) * .3; }); }
    R.ball = { x: b.x, y: b.y, z: 0 }; R.att = sideOf(a);
    if (h) { h.x = clamp(b.x - DIR[h.side] * (a.pen ? 3 : .8) / PW, .002, .998); h.y = clamp(b.y, .004, .996); h.tx = h.x; h.ty = h.y; take(h); }
    still = !!(a.pen || RP_DEAD[a.k]);
  }
  R.cut = async (a, n, corner, clock) => {   // 잠깐 흐려졌다가 엔진 위치에서 다시 시작
    if (R.skip) { sync(a.pos); R.n = n; return clock(); }
    let t = 0; await until((dt) => { R.fade = clamp(1 - (t += dt) / .3, 0, 1); return t >= .3; });
    await clock(); R.n = n; place(a, corner);
    t = 0; await until((dt) => { R.fade = clamp((t += dt) / .3, 0, 1); return t >= .3; }); R.fade = 1;
  };
  /* 끊지 않고 이어 가기: 공 가진 선수가 엔진 좌표까지 가요. 너무 멀면 false (장면을 끊어요) */
  R.ready = async (a, n) => {
    if (R.skip) { sync(a.pos); R.n = n; return true; }
    if (a.pen || a.k === "corner" || a.k === "kickoff") return false;
    sync(a.pos); const h = holderOf(a), b = inP(at(a.x0, a.y0)); /* 엔진 공은 라인 밖에 있을 때도 있어요 */ if (!active(h) || need(h, b) > HOLD) return false;
    if (RP_DEAD[a.k]) { if (Math.hypot((R.ball.x - b.x) * PW, (R.ball.y - b.y) * PH) > 1) return false;   // 공을 다시 놓아야 하면 화면이 어두워진 사이에 (켜진 채 튀지 않게)
      R.n = n; begin(a, null, null); R.flight = null; R.carrier = null; R.ball = { x: b.x, y: b.y, z: 0 }; keep(h, b); await until(() => dm(h, b) < 1.1); take(h); still = true; h.key = false; return true; }
    if (R.carrier !== h) return false;
    R.n = n; if (dm(h, b) > 2.2) { keep(h, b, 5.5); await until(() => dm(h, b) < 1.8); h.key = false; }
    return true;
  };

  /* ================= 플레이 하나 재생 ================= */
  /* 공을 차고, 받을 선수가 공에 닿으면 잡아요. 늦는 선수가 있으면 차기 전에 기다려요 */
  async function send(P, pt, Q, k, hold) {
    const f = clamp(dm(R.ball, pt) / (k.mps || 14), .2, 3.4), w = Q ? need(Q, pt) : 0, h = Math.max(hold, Math.min(HOLD, w - f));
    if (Q) {   // 패스가 나가기 0.65초 전에는 출발해요 (다른 쪽으로 뛰던 선수가 돌아설 틈)
      const go0 = clamp(Math.min(h - .65, h + f - w - .25), 0, 9); if (go0 > .05) await wait(go0);
      keep(Q, pt); await wait(h - go0);
    } else await wait(h);
    if (Q !== P) P.key = false;   // 엔진이 코너를 찬 선수를 받는 선수로도 고르는 때가 있어요
    kick(pt, k); await landed();
    if (Q) { await until(() => dm(Q, R.ball) < 1.5); if (!R.skip) take(Q); Q.key = false; }
  }
  /* 걷어내기, 흘러나온 공: 다음에 공을 갖는 선수에게. 코너킥이면 골라인 밖으로 */
  async function onward(a, P) {
    if (a.nr === "corner") { kick({ x: up(vis(a.s), 1.02), y: R.ball.y < .5 ? .2 : .8 }, { h: .3 }); await landed(); return; }
    const Q = a.nh && spr(a.nh[1], a.nh[0]); if (Q && Q !== P) await send(P, at(a.nb[0], a.nb[1]), Q, { h: .8, mps: 20 }, .1);
  }
  R.play = async (a, n, nx, nx2, corner) => {
    if (R.skip) return;
    begin(a, nx, nx2, corner && a.k !== "corner" ? true : a.k === "corner");
    const s = vis(a.s), eo = eOpp(a.s), P = spr(a.p, a.s), to = at(a.x1, a.y1), b0 = { ...R.ball }; if (!P) return;
    if (a.k === "pass" || a.k === "cross") {
      const Q = a.ok ? spr(a.q, a.s) : a.to ? spr(a.to, eo) : a.clear ? spr(a.q, eo) : null, pt = a.ok && a.nb ? at(a.nb[0], a.nb[1]) : to;
      const L = dm(R.ball, pt), k = a.k === "cross" ? { h: 1, mps: 19 } : L > 32 ? { h: .5, mps: 20 } : { mps: clamp(11 + L * .18, 12, 17) }, f = L / k.mps;
      const hold = still ? .5 : clamp(a.d * PACE - f, .6, 1.5); cx.T = hold + f + .3;
      if (!still && hold > .45) keep(P, { x: P.x + (pt.x - b0.x) / Math.max(L, 1) * 1.8, y: P.y + (pt.y - b0.y) / Math.max(L, 1) * 1.8 }, 2.6);   // 차기 전에 한 번 치고 나가요
      if (a.k === "cross") o.say("cross"); else if (a.ok && (up(s, pt.x) - up(s, b0.x)) * PW > 16 && up(s, pt.x) > .7 && Math.abs(pt.y - .5) < .3) o.say("through"); else if (a.ok && Math.abs(pt.y - b0.y) > .5) o.say("switch");
      if (a.out === "out") {   // 아무도 못 받고 밖으로
        const e = a.nr === "goalkick" ? { x: up(s, 1.02), y: pt.y } : { x: pt.x, y: pt.y < .5 ? -.02 : 1.02 }, M = spr(a.q, a.s);
        await wait(hold); if (M) keep(M, inP(e)); kick(e, k); await landed(); await wait(.25);
      } else {
        const M = !a.ok && a.to ? spr(a.q, a.s) : null; if (M) wait(Math.max(0, hold - .3)).then(() => { if (!R.skip) keep(M, pt, 6); });   // 원래 받으려던 동료도 공으로 뛰어요
        await send(P, pt, Q, k, hold); if (cx) cx.corner = false;
        if (Q && a.clear) { await wait(.15); await onward(a, Q); }
      }
    } else if (a.k === "carry" || a.k === "drib") {
      const D = a.vs ? spr(a.vs, eo) : null, W = !a.ok && !a.foul && a.nh ? spr(a.nh[1], a.nh[0]) : null, dx = (to.x - P.x) * PW, dy = (to.y - P.y) * PH, L = Math.hypot(dx, dy) || 1;
      cx.T = L / 5.5 + .4;
      if (a.k === "carry" || !D) { keep(P, to, 5.8); await until(() => dm(P, to) < 1.2); }
      else {   // 수비가 길을 막으러 나오고, 성공하면 반대쪽으로 꺾어서 제쳐요
        const m = L > 3 ? mix(P, to, .5) : { x: P.x + DIR[s] * 1.6 / PW, y: P.y }, sd = (D.y - P.y) * PH * dx - (D.x - P.x) * PW * dy > 0 ? -1 : 1;
        keep(D, m); const w = need(D, m) - need(P, m); if (w > .1) { keep(P, mix(P, m, .25), 2.4); await wait(Math.min(HOLD, w)); }
        if (a.ok) {
          const side = inP({ x: m.x - dy / L * sd * 2 / PW, y: m.y + dx / L * sd * 2 / PH }); keep(P, side); await until(() => dm(P, side) < 1.2); D.lunge = .35; D.stun = .7; D.key = false;
          const e = dm(m, to) > 2 ? to : side; keep(P, e); await until(() => dm(P, e) < 1.2);
        } else { keep(P, m, 5.5); await until(() => dm(P, D) < 1.8); D.lunge = .35; P.stun = .6; if (W) { keep(W, R.ball); await until(() => dm(W, R.ball) < 1.6); take(W); } await wait(.2); }
      }
    } else if (a.k === "tackle") {
      const V = spr(a.q, eo); if (!V) return; cx.T = 1;
      keep(V, { x: V.x + DIR[V.side] * 2 / PW, y: V.y }, 2.4); await until(() => { keep(P, V); return dm(P, V) < 1.7; }); P.lunge = .35;
      if (a.ok && !a.foul) { V.stun = .6; take(P); } else if (!a.ok) P.stun = .7; else V.stun = .7;
      await wait(.25);
    } else if (a.k === "clear") { cx.T = 2; await wait(.15); await onward(a, P); }
    else if (RP_DEAD[a.k]) { o.say(a.k); if (a.k === "fk") o.sfx("whistle"); cx.T = 1; await wait(a.k === "corner" ? .8 : .45); }
    freeAll();
  };

  /* 슈팅: 엔진이 정한 자리에서, 엔진이 정한 결과(ev.out)대로 */
  R.shot = async (a, n, ev) => {
    if (R.skip) return;
    begin(a, null, null, false); cx.shot = true;
    const s = vis(a.s), eo = eOpp(a.s), d = DIR[s], gx = up(s, 1), out = ev.out, P = spr(ev.sh, a.s), K = spr(ev.gk, eo), D = ev.df && spr(ev.df, eo), ty = clamp(at(a.x1, a.y1).y, .455, .545); if (!P) return;
    cx.T = 1; const b = R.ball;
    if (K) keep(K, ev.pen ? { x: gx - d * .4 / PW, y: .5 } : mix({ x: gx, y: .5 }, b, clamp(2.2 / Math.max(3, dm(b, { x: gx, y: .5 })), 0, .4)));
    if (ev.pen) { await wait(1.1); keep(P, b, 6); await until(() => dm(P, b) < 1.1); }
    let t;
    if (out === "goal") t = { x: gx + d * .012, y: ty };
    else if (out === "save") t = { x: gx - d * 1.4 / PW, y: clamp(K ? .5 + (ty - .5) * 1.1 : ty, .455, .545) };
    else if (out === "block" && D) {   // 막는 수비가 길목까지 왔을 때 차요
      const g = { x: gx, y: .5 }, L = Math.max(3, dm(b, g)); t = mix(b, g, clamp(dm(b, D), 2.2, Math.max(2.4, Math.min(7, L * .6))) / L); keep(D, t); const w = need(D, t); if (w > .05) await wait(Math.min(HOLD, w));
    } else t = Math.abs(ty - .5) < .015 ? { x: gx + d * .03, y: ty, over: true } : { x: gx + d * .03, y: ty < .5 ? rand(.34, .41) : rand(.59, .66) };
    await wait(a.head ? .03 : .22);
    if (K && out !== "block") { K.dive = .6; K.diveY = out === "save" ? t.y : out === "goal" ? clamp(t.y + (t.y > K.y ? -1 : 1) * 1.7 / PH, .44, .56) : clamp(t.y, .45, .55); }
    R.slow = out === "goal" ? .75 : 1; P.key = false; kick(t, { mps: 28, shot: true, h: t.over ? .55 : a.head ? .15 : .1 }); await landed(); R.slow = 1;
    const by = out === "save" ? K : out === "block" ? D : null;
    if (by && a.nr === "corner") { kick({ x: gx + d * .02, y: R.ball.y < .5 ? .3 : .7 }, { h: .4 }); await landed(); }
    else if (by) { keep(by, R.ball); await until(() => dm(by, R.ball) < 2.2, 2); if (!R.skip) take(by); if (out === "save") o.say("catch"); }
    await wait(out === "goal" ? .3 : .35); freeAll();
    if (out === "goal") { cx.fest = P; thinkT = 0; }
  };

  Object.assign(R, { active, isMe, spr, vis, sync });
  R.me = () => teams.home.find(isMe);
  R.probe = () => ({ teams, roster, active, ball: R.ball, carrier: R.carrier, flight: R.flight, n: R.n, late: R.late, fade: R.fade });
  return R;
}

/* 무엇을 보여 줄까: 슈팅까지 이어진 플레이, 내 플레이, 전후반 시작. 나머지는 시계만 빨리 가요
 * buf: 다음 슈팅(또는 승부처, 하프타임, 종료)까지의 플레이. late: 계획보다 몇 초 밀렸는지(음수면 남음) */
function replayPick(buf, first, late) {
  const n = buf.length, show = new Array(n).fill(false), last = buf[n - 1];
  if (first) for (let i = 0; i < Math.min(3, n); i++) show[i] = true;
  const back = (i, k) => { for (let j = i; j >= 0 && k >= 0; j--, k--) { if (j !== i && (buf[j].k === "shot" || buf[j].k === "half")) break; show[j] = true; if (RP_DEAD[buf[j].k]) break; } };
  for (let i = 0; i < n; i++) if (buf[i].k === "shot" || buf[i].pending) back(i, buf[i].out === "goal" || buf[i].pending ? 5 : clamp(4 - Math.round(late / 6), 2, 6));
  const j = replayAssist(buf); if (j >= 0 && last.pending && last.ev.mom === "pass") for (let i = j; i < n; i++) show[i] = true;
  if (late < 8) {   // 내 플레이: 태클, 드리블, 크로스, 끊어내기가 먼저
    const val = (a) => a.k === "tackle" || a.k === "drib" || a.k === "cross" ? 3 : !a.ok && a.to ? 2.5 : a.k === "clear" ? 2 : a.k === "carry" ? 1.2 : 1 + Math.max(0, (a.x1 - a.x0) * (a.s === "home" ? 1 : -1)) * 5;
    const c = []; for (let i = 0; i < n; i++) if (!show[i] && buf[i].k !== "half" && buf[i].k !== "end" && rpHasMe(buf[i])) c.push([i, val(buf[i])]);
    c.sort((x, y) => y[1] - x[1]); for (const [i] of c.slice(0, late < -14 ? 5 : late < -4 ? 3 : late < 3 ? 2 : 1)) back(i, 1);
  }
  for (let i = 1; i < n - 1; i++) if (!show[i] && show[i - 1] && show[i + 1] && buf[i].k !== "half") show[i] = true;   // 하나만 비면 이어서 보여 줘요
  return show;
}
/* 내 킬패스 승부처: 슈팅 직전에 내가 준 패스 */
function replayAssist(buf) { for (let i = buf.length - 2; i >= 0 && i >= buf.length - 6; i--) if ((buf[i].k === "pass" || buf[i].k === "cross") && buf[i].ok && buf[i].p.id === "me") return i; return -1; }
