/* 더 윙어 2 - 경기 엔진 v5: 액션 시뮬레이션
 * 결과를 먼저 정하지 않아요. 공을 가진 선수가 매 순간 패스·드리블·슈팅을 고르고,
 * 그 성공 여부를 위치(거리·압박·각도)와 능력치로 굴려서 경기가 실제로 흘러가요.
 *  · 좌표: x 0(홈 골문) → 1(원정 골문), y 0~1 (경기장 105 x 68 m)
 *  · 선수 위치: 감독 포메이션 자리 + 공 위치 + 공격/수비 여부로 매 순간 계산 (팀 블록이 같이 움직여요)
 *  · 기록(패스·드리블·태클·가로채기·걷어내기·슈팅·선방·도움)은 실제로 일어난 일만 세요
 *  · 2D 화면은 이 액션 기록(acts)을 그대로 재생해요 → 화면에서 본 게 곧 결과
 *  · 모든 경기(AI끼리 포함)가 같은 엔진. 경기 하나에 1~3ms 정도라 폰에서도 라운드 전체를 금방 돌려요 */
const ENG5 = { on: true };
/* 역할별 평점 보정: v5 기록 분포가 예전과 달라서 역할 평균 평점을 예전 수준에 맞춰요 */
const RT_ADJ = { "df:cb": .14, "df:fb": .18, "df:wb": .38, "fw:ss": -.45, "fw:tg": -.4, gk: -.44, "mf:am": -.74, "mf:cm": -.26, "mf:dm": -.24, "wg:if": -.34, "wg:tw": -.18, df: 0, mf: -.3, wg: -.35, fw: -.45 };
/* 조정값 (시뮬로 맞춘 값) */
/* v2.10.0 엔진 조정: 득점이 공격수 한 명에게 덜 몰리고(득점왕 18→15골/18경기), 중앙 미드 침투·풀백 오버래핑 슈팅이 늘고, 드리블 시도는 27→21회/경기, 센터백 빌드업 패스 51→53. 경기당 골·평점은 그대로 */
const ENGP = { shotMin: .055, shotK: 4.5, longShot: .06, clearP: .35, contestD: 4.2, dribP: .07, carryP: .08, dribS: 80, passS: 150, densP: .12, safeExp: 3, prog: 2, thrW: 3, crossW: 1, tackleP: .011, passT: 1.65, dead: 1.6, mk1: .65, mk2: .2, mk3: .12, pgMid: 3.5, pgHigh: 3, icP: .5, clrP: .6, passB: .86, defS: 150, recycle: 2.2, fwMax: .88, leadDamp: .45, spaceM: 1.8, spaceP: .06, fwRecv: .7, arrive: 1.2, homeP: .02, homeS: 1.12, dwCb: 3, dwFb: 1.3, dwDm: 1.4, dwZone: .45, dwDist: 8, dwReach: 16, dwLine: .66, dwPow: 1.5, dwIc: 1, tendPow: .45, amT: .35, mfT: 1.5, longU: .66, longMf: 2, penW: .035, penF: .15, cv0: .95, cvS: 115, saveP: .36, conv: 1.8, crossXg: .7, icAll: 1, cbHead: 6, ifT: 1.8, twT: 1.4, cnB: .55, cnS: .45, cnC: .3, amArr: .35, ifIn: .4, blk0: .12, cvMax: 1.15, bdDf: 3.2, bdGk: .8, shDecay: .3, xgRep: 1.17, gDecay: 5, bkU: .7, recycle0: 2.2, dmT: 3, fbT: 4, cmArr: .9, fbUp: 1.1, fwT: .75 };
const PLM = 105, PWM = 68;
const ENG_T = { pass: 2.6, carry: 2.4, drib: 2.6, shot: 2, cross: 3 };   // 액션 평균 시간(초). 공이 실제로 굴러가는 시간 ≈ 55~60분이 되게
const lenM = (a, b) => { const dx = (a.x - b.x) * PLM, dy = (a.y - b.y) * PWM; return Math.sqrt(dx * dx + dy * dy); };
function segDistM(p, a, b) {   // 점 p와 선분 ab 사이 거리(m)
  const ax = a.x * PLM, ay = a.y * PWM, bx = b.x * PLM, by = b.y * PWM, px = p.x * PLM, py = p.y * PWM;
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / L; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - (ax + t * dx), ey = py - (ay + t * dy);
  return Math.sqrt(ex * ex + ey * ey);
}
/* 골문까지 거리·각도로 슈팅 기대값(xG) */
function xgAt(u, y) {
  const dx = (1 - u) * PLM, dy = Math.abs(y - .5) * PWM, d = Math.sqrt(dx * dx + dy * dy);
  if (d > 40) return .005;
  const ang = Math.atan2(7.32 * Math.max(.5, dx), dx * dx + dy * dy - 13.4);   // 골대 두 기둥 사이 각
  return clamp(.07 * Math.max(0, ang) * 6.5 * Math.exp(-d / 26) + Math.exp(-d / 5.5) * .25, .005, .62);
}
/* 이 위치에서 공을 가지면 얼마나 위험한가 (패스 선택용 '위협도') */
function threatAt(u, y) { return .004 + (u > .6 ? xgAt(u, y) * .9 : .005) + Math.max(0, u - .35) * .05; }

/* 골 확률 (AI 경기·내 승부처 자동 판정 공통). 기록용 xG는 실제 득점과 평균이 맞게 xgRep배로 보여줘요 */
function goalPSim(ev, bonus = 0) {
  const sk = (ev.head ? (ev.sh.r === "df" ? eff(ev.sh, "def") * .45 + eff(ev.sh, "sho") * .3 + eff(ev.sh, "sta") * .25 : eff(ev.sh, "sho") * .6 + eff(ev.sh, "def") * .2 + eff(ev.sh, "sta") * .2) + (ev.sh.id === "me" && typeof G === "function" ? G("jump") * 4 : 0) : eff(ev.sh, "sho"));   // 헤더: 공격수는 슛 위주, 수비수는 몸싸움(수비·체력) 위주 · 🦘 점프 트레이너   // 헤더: 마무리(슛) 위주 + 몸싸움(수비·체력)
  const f = clamp(ENGP.cv0 + (sk - eff(ev.gk, "def") * .92) / ENGP.cvS, .55, ENGP.cvMax);
  return clamp((ev.xg / ENGP.xgRep + bonus) * f * ENGP.conv, .01, .85);
}
function newSim(H, A, opt = {}) {
  /* --- 준비: 교체·반칙·부상은 지금과 같은 규칙으로 미리 (나간 선수는 그 뒤 액션에 못 끼어요) --- */
  H.subs = H.subs || planSubs(H.xi, H.bench || [], H.meBench);
  A.subs = A.subs || planSubs(A.xi, A.bench || [], A.meBench);
  const inc = [];
  for (const [T, side] of [[H, "home"], [A, "away"]]) {
    T.off = [];
    for (const i of genIncidents(T, side)) {
      if (T.off.some((o) => o.p === i.p)) continue;
      if (i.kind === "yc" && inc.some((x) => x.p === i.p && x.kind === "yc")) continue;
      inc.push(i);
      if (i.kind === "rc" || i.kind === "yc2") T.off.push({ p: i.p, min: i.min });
      if (i.kind === "inj") {
        const used = new Set(T.subs.map((s) => s.in));
        const sub = T.subs.length < 3 ? (T.bench || []).find((b) => !used.has(b) && b.r === i.p.r && b.id !== "me") || (T.bench || []).find((b) => !used.has(b) && b.r !== "gk" && b.id !== "me") : null;
        T.subs = T.subs.filter((s) => !(s.out === i.p && s.min > i.min));
        if (sub) { T.subs.push({ min: i.min, in: sub, out: i.p, inj: true }); i.sub = sub; }
        else T.off.push({ p: i.p, min: i.min });
      }
    }
  }
  inc.sort((a, b) => a.min - b.min);
  const uH = unitsT(H), uA = unitsT(A);
  const TM = { home: H, away: A }, side2 = (s) => s === "home" ? "away" : "home";
  const STY = { home: STYLES[H.style] || STYLES.bal, away: STYLES[A.style] || STYLES.bal };
  const FP = { home: (FORMS[H.form] || FORMS["4-3-3"]).pos, away: (FORMS[A.form] || FORMS["4-3-3"]).pos };
  const all = new Map();
  const X = (p, side) => { let x = all.get(p); if (!x) { x = { p, side, mins: 0, start: false, g: 0, a: 0, sh: 0, sot: 0, xg: 0, kp: 0, blk: 0, sv: 0, fail: 0, okm: 0, okmG: 0, pa: 0, pc: 0, da: 0, dc: 0, ta: 0, tc: 0, ic: 0, cl: 0 }; all.set(p, x); } return x; };
  for (const [T, side] of [[H, "home"], [A, "away"]]) {
    const offAt = (p) => { const o = (T.off || []).find((x) => x.p === p); return o ? o.min : 90; };
    T.xi.forEach((p) => { const s = T.subs.find((x) => x.out === p); const x = X(p, side); x.mins = Math.min(s ? s.min : 90, offAt(p)); x.start = true; });
    T.subs.forEach((s) => { const x = X(s.in, side); x.mins = Math.max(1, Math.min(offAt(s.in), (T.subs.find((y) => y.out === s.in) || { min: 90 }).min) - s.min); });
  }
  /* 자리(슬롯)별 지금 뛰는 선수 — 교체로 들어온 선수는 나간 선수 자리, 퇴장이면 빈자리 */
  const slotsOf = (T) => T.xi.map((p, i) => ({ p0: p, slot: T.xi.slots ? T.xi.slots[i] : i, role: T.xi.roles ? T.xi.roles[i] : p.r }));
  const SL = { home: slotsOf(H), away: slotsOf(A) };
  let onMin = -1; const ON = { home: [], away: [] };
  function refreshOn(min) {
    if (min === onMin) return; onMin = min;
    for (const side of ["home", "away"]) {
      const T = TM[side];
      ON[side] = SL[side].map((s) => { let q = s.p0, x; while ((x = T.subs.find((y) => y.out === q && y.min <= min))) q = x.in; return { p: q, slot: s.slot, role: s.role }; })
        .filter((o) => !T.off.some((f) => f.p === o.p && f.min <= min));
      const old = P[side]; P[side] = ON[side].map((o) => { const k = old.find((q) => q.p === o.p); if (k) { k.slot = o.slot; k.role = o.role; return k; } return { p: o.p, slot: o.slot, role: o.role, x: .5, y: .5 }; });
    }
  }
  /* --- 팀 블록: 포메이션 자리 + 공 위치(+공격/수비)로 각 선수 위치 계산 --- */
  const P = { home: [], away: [] };   // [{p, slot, role, x, y}]
  const PRESS = { prs: 1.6, bal: 2.4, pos: 2.6, cnt: 3.2, def: 3.8 };
  function layout(ball, poss) {
    for (const side of [poss, side2(poss)]) {
      const att = side === poss, bu = side === "home" ? ball.x : 1 - ball.x, st = STY[side];
      const line = st === STYLES.prs ? .04 : st === STYLES.def ? -.05 : st === STYLES.cnt ? -.02 : 0;
      const arr = P[side];
      for (let i = 0; i < ON[side].length; i++) { const o = ON[side][i];
        const f = FP[side][o.slot] || [.4, .5], gk = o.role === "gk";
        let u, y;
        const push = o.p.sr === "fb" || o.p.sr === "wb" ? .06 : o.p.sr === "dm" ? -.03 : o.p.sr === "am" ? .04 : 0;
        if (gk) { u = att ? .07 + Math.max(0, bu - .5) * .1 : .03; y = .5 + (ball.y - .5) * .15; }
        else if (att) {
          u = clamp(f[0] * .95 + (bu - .35) * .55 + .06 + push, .05, o.role === "fw" ? ENGP.fwMax : .94); y = clamp(.5 + (f[1] - .5) * 1.12, .03, .97);
          // 마지막 3분의 1: 공격형·중앙 미드는 박스 쪽으로 올라오고, 인사이드 포워드는 안으로 좁혀 들어와요
          if (bu > .68) {
            if (o.role === "mf" && o.p.sr !== "dm") u = Math.min(.88, u + (bu - .68) * ENGP.arrive * (o.p.sr === "am" ? ENGP.amArr : ENGP.cmArr));
            if (o.role === "wg" && o.p.sr === "if") { y = .5 + (y - .5) * ENGP.ifIn; u = Math.min(.9, u + .03); }
            if (o.role === "wg" && o.p.sr === "tw" && bu > .78) { y = .5 + (y - .5) * .8; }
            if ((o.p.sr === "fb" || o.p.sr === "wb") && ENGP.fbUp) u = Math.min(.86, u + (bu - .68) * ENGP.fbUp);   // 풀백 오버래핑
          }
        }
        else { u = clamp(.02 + f[0] * .8 + (bu - .45) * .4 + line + (push > 0 ? push * .3 : push), .04, .85); y = clamp(f[1] * .7 + ball.y * .3, .05, .95); }
        const q = arr[i]; q.x = side === "home" ? u : 1 - u; q.y = y; q.press = false;
      }
    }
    // 마킹: 수비 팀 필드 선수는 자기 구역 근처 공격수를 골문 쪽에서 따라붙고, 공에 가장 가까운 한 명은 압박
    const D = side2(poss), atk = P[poss], gsx = D === "home" ? -.018 : .018;
    let pr = null, prd = 1e9;
    for (const d of P[D]) {
      if (d.role === "gk") continue;
      const db0 = lenM(d, ball); if (db0 < prd) { prd = db0; pr = d; }
      if (db0 > 35) continue;
      let best = null, bd = 15;
      for (const a of atk) { if (a.role === "gk") continue; const dd = lenM(d, a); if (dd < bd) { bd = dd; best = a; } }
      const du = up(D, d.x);   // 수비 팀 기준 위치: 우리 진영이면 바짝, 상대 진영이면 느슨하게
      if (best) { const w = (1 - bd / 15) * (du < .33 ? ENGP.mk1 : du < .6 ? ENGP.mk2 : ENGP.mk3); d.x += (best.x + gsx - d.x) * w; d.y += (best.y + (.5 - best.y) * .08 - d.y) * w; }
    }
    if (pr) { const bD = up(D, ball.x), gap = ((PRESS[TM[D].style] || 2.4) + (bD > .6 ? ENGP.pgHigh : bD > .33 ? ENGP.pgMid : 0)) / PLM; pr.x = ball.x + (D === "home" ? -gap : gap); pr.y = ball.y + (.5 - ball.y) * .05; pr.press = true; }
  }
  const up = (side, x) => side === "home" ? x : 1 - x;    // 이 팀 기준 전진도
  const DEF_W = (q) => q.role === "gk" ? 0 : q.role === "df" ? (q.p.sr === "fb" || q.p.sr === "wb" ? ENGP.dwFb : ENGP.dwCb) : q.role === "mf" ? (q.p.sr === "dm" ? ENGP.dwDm : q.p.sr === "am" ? .5 : .9) : .35;
  function pickDef(D, pt, maxD = 9) {
    const c = []; for (const q of P[D]) { if (q.role === "gk") continue; const d = lenM(q, pt); if (d < maxD) c.push([q, d]); }
    if (!c.length) return near(P[D], pt);
    c.sort((a, b) => a[1] - b[1]); c.length = Math.min(3, c.length);
    let ws = 0; const w = c.map(([q, d]) => { const v = DEF_W(q) * Math.pow(ef(q.p, "def") / 70, ENGP.dwPow) / (1 + d / ENGP.dwDist); ws += v; return v; });
    let r = Math.random() * ws; for (let i = 0; i < c.length; i++) { if ((r -= w[i]) <= 0) return c[i]; }
    return c[0];
  }
  const near = (list, pt, not) => { let b = null, bd = 1e9; for (const q of list) { if (q.p === not) continue; const d = lenM(q, pt); if (d < bd) { bd = d; b = q; } } return [b, bd]; };
  // 능력치는 경기 시작 때 한 번 계산해 두고(빠르게), 후반엔 체력만큼 조금씩 떨어져요
  const EFC = new Map();
  const efo = (p) => { let o = EFC.get(p); if (!o) { o = { sho: eff(p, "sho"), pas: eff(p, "pas"), dri: eff(p, "dri"), def: eff(p, "def"), sta: eff(p, "sta"), spd: eff(p, "spd") }; EFC.set(p, o); } return o; };
  const ef = (p, k) => { const o = efo(p), m = t / 60; return m < 60 ? o[k] : o[k] * (1 - Math.max(0, 1 - o.sta / 100) * .1 * (m - 60) / 30); };

  // 상대 수비 평균(필드 선수): 패스 성공은 상대 수준과 비교해서 (리그 수준이 달라도 경기 흐름이 비슷하게)
  const DEFAVG = {};
  for (const [T, side] of [[H, "home"], [A, "away"]]) { const fs = T.xi.filter((p) => p.r !== "gk"); DEFAVG[side] = fs.reduce((s, p) => s + (eff(p, "def") * .5 + eff(p, "spd") * .2 + eff(p, "sta") * .3), 0) / Math.max(1, fs.length); }
  /* --- 상태 --- */
  let t = 0, hg = 0, ag = 0, poss = Math.random() < .5 ? "home" : "away", half = 1, done = false;
  const END1 = 45 * 60 + randi(0, 2) * 60, END2 = 90 * 60 + randi(1, 4) * 60;
  let carrier = null, ball = { x: .5, y: .5 }, lastPass = null, restart = "kickoff", restartAt = null;
  const acts = [], evs = [], goals = [];
  const possT = { home: 0, away: 0 }, stall = { home: 0, away: 0 };
  const minute = () => Math.min(90, Math.floor(t / 60) + 1);
  /* 경기 보기 화면용 기록(opt.rec): 플레이 순간 22명의 위치. 난수를 안 써서 결과는 그대로고, 자동 시즌에서는 꺼져 있어요 */
  const snapP = () => ({ home: P.home.map((q) => [q.p, q.x, q.y, q.role]), away: P.away.map((q) => [q.p, q.x, q.y, q.role]) });
  const lg = (a) => { a.t = t; a.min = minute(); if (opt.rec) a.pos = snapP(); acts.push(a); return a; };
  const meOn = (side) => P[side].find((q) => q.p.id === "me");
  let momLast = -99, momN = 0;
  const canMom = (p) => opt.moments && p && p.id === "me" && minute() - momLast >= 6 && momN < 5;
  /* 수비수·미드필더 장비/전담팀 (life.js SHOP2, v2.9.6): 내 선수가 그 장면의 주인공일 때만 실제 확률이 바뀌어요 */
  const GL = (id) => (typeof G === "function" ? G(id) : 0);
  const MG = { studs: GL("studs"), aerial: GL("aerial"), cover: GL("cover"), reader: GL("reader"), balance: GL("balance"), vision: GL("vision"), creator: GL("creator") };
  const isMe = (p) => !!p && p.id === "me";

  function give(side, q, at) { poss = side; carrier = q; ball = { x: at ? at.x : q.x, y: at ? at.y : q.y }; }
  function kickoff(side) {
    refreshOn(minute()); ball = { x: .5, y: .5 }; poss = side; layout(ball, poss);
    const cands = P[side].filter((q) => q.role === "mf" || q.role === "fw"); const q = cands.sort((a, b) => Math.abs(a.y - .5) - Math.abs(b.y - .5))[0] || P[side][1] || P[side][0];
    give(side, q, ball); lastPass = null; lg({ k: "kickoff", s: side, p: q.p, x0: .5, y0: .5, x1: .5, y1: .5, d: 4 });
  }

  /* --- 한 액션: 공 가진 선수가 고르고, 결과가 굴려져요 --- */
  function step() {
    if (done) return null;
    refreshOn(minute());
    if (restart) { const r = restart; restart = null; doRestart(r); return acts[acts.length - 1]; }
    // 공 가진 선수가 교체·퇴장됐으면 가까운 동료에게
    layout(ball, poss);
    const mine = P[poss], opp = P[side2(poss)];
    if (!carrier || !mine.some((q) => q.p === carrier.p)) { const [q] = near(mine, ball); if (!q) { poss = side2(poss); return step(); } carrier = q; }
    const c = mine.find((q) => q.p === carrier.p); c.x = ball.x; c.y = ball.y; carrier = c;
    const side = poss, D = side2(side), bu = up(side, ball.x);
    let [nd, ndD] = near(opp, ball);
    const K0 = ENGP;
    if (up(side2(side), ball.x) < ENGP.dwZone && nd) { const pk = pickDef(side2(side), ball, ndD + (up(side2(side), ball.x) < .4 ? ENGP.dwReach : 4)); if (pk[0]) nd = pk[0]; }   // 가까운 압박은 그대로, 막는 사람은 수비 라인(센터백 위주)이 나서요
    // 골문 쪽에서 막는 수비(커버)가 있으면 그 선수가 상대 — 우리 진영 깊은 곳에선 센터백이 맡아요
    if (up(side, ball.x) > .6) { const D0 = side2(side); let gb = null, gd = 1e9; for (const o of opp) { if (o.role === "gk" || up(D0, o.x) > up(D0, ball.x) + .02) continue; const d = lenM(o, ball); if (d < gd) { gd = d; gb = o; } } if (gb && gd < ndD + 3) { nd = gb; ndD = Math.max(ndD, gd * .8); } }
    // 압박 태클: 붙은 수비가 공을 뺏으려 들어와요 (성공하면 뺏고, 실패하면 공 가진 선수가 제친 것)
    if (nd && ndD < 3 && c.role !== "gk" && !c.fresh) {
      const tryP = K0.tackleP * (1 + (TM[side2(side)].style === "prs" ? .6 : 0) + Math.max(0, 1.8 - ndD) * .5 + (up(side, ball.x) > .7 ? 1.5 : 0));
      if (Math.random() < tryP) {
        const xt = X(nd.p, side2(side)), xd = X(c.p, side); xt.ta++; xd.da++;
        const wP = clamp(clamp(.48 + (ef(nd.p, "def") - (ef(c.p, "dri") * .7 + ef(c.p, "spd") * .3)) / 110, .2, .78) + (isMe(nd.p) ? MG.studs * .03 : 0) - (isMe(c.p) ? MG.balance * .03 : 0), .12, .86);
        const a = lg({ k: "tackle", s: side2(side), p: nd.p, q: c.p, x0: ball.x, y0: ball.y, x1: ball.x, y1: ball.y, d: 1.4 });
        if (canMomDefDrib(nd.p, up(side, ball.x)) && up(side, ball.x) > .55) { a.pending = true; a.ps = 1 - wP; a.k = "drib"; a.s = side; a.p = c.p; a.vs = nd.p; xt.ta--; xd.da--; X(c.p, side).da++; X(nd.p, side2(side)).ta++; a.ev = { mom: "tackle", min: minute(), side, sh: c.p, df: nd.p, gk: (P[side2(side)].find((o) => o.role === "gk") || P[side2(side)][0]).p, xg: xgAt(up(side, ball.x), ball.y), dd: 1 }; momLast = minute(); momN++; return a; }
        if (Math.random() < wP) { xt.tc++; a.ok = true; if (Math.random() < .1) { a.foul = true; restart = "fk"; restartAt = side; } else give(side2(side), nd); lastPass = null; tick(a); return a; }
        xd.dc++; a.ok = false; c.fresh = true; tick(a); return a;
      }
    }
    c.fresh = false;
    const K = ENGP, lead = side === "home" ? hg - ag : ag - hg, gs = lead >= 2 ? ENGP.leadDamp : lead <= -1 && t > 60 * 60 ? 1.15 : 1;
    const pas0 = (q) => ef(q.p, "pas");
    const dens = (u) => u < .5 ? 0 : u < .7 ? (u - .5) * 2.5 : u < .84 ? .5 + (u - .7) * 5 : 1.2;   // 골문 가까울수록 수비가 촘촘
    const gkSide = c.role === "gk";
    // 1) 슈팅: 좋은 자리면 (기대값 × 슈팅 성향) 확률로
    if (bu > .62 && !gkSide) {
      const press = clamp(.6 + ndD / 8, .6, 1.1), xg = clamp(xgAt(bu, ball.y) * press, .01, .6);
      const tend = clamp(rwt(G_W, c.p, "g") / 2.2, .35, 1.2) * Math.pow(ef(c.p, "sho") / 70, K.tendPow) * (c.p.sr === "am" ? K.amT : c.role === "mf" ? (c.p.sr === "dm" ? K.dmT : K.mfT) : c.p.sr === "if" ? K.ifT : c.p.sr === "tw" ? K.twT : c.p.sr === "fb" || c.p.sr === "wb" ? K.fbT : c.role === "fw" ? K.fwT : 1) / (1 + (all.get(c.p) ? all.get(c.p).sh + all.get(c.p).g * K.gDecay : 0) * K.shDecay);
      const pS = xg > K.shotMin ? clamp(xg * K.shotK * gs * tend * (side === "home" ? K.homeS : 1), 0, .92) : K.longShot * tend * (bu > K.longU ? (c.role === "mf" || c.role === "df" ? K.longMf : 1) : 0);
      if (Math.random() < pS) return act({ k: "shot", xg }, c, nd, ndD, side, D, bu);
    }
    // 2) 걷어내기 (우리 골문 앞에서 압박받을 때)
    if (bu < .17 && ndD < 2.8 && !gkSide && Math.random() < K.clearP * (2.8 - ndD)) return act({ k: "clear" }, c, nd, ndD, side, D, bu);
    // 3) 드리블 / 운반
    if (!gkSide) {
      const contest = ndD < K.contestD;
      const tendD = rwt(DRIB_W, c.p, "dr") / 1.3 * Math.pow(ef(c.p, "dri") / 70, 1.5);
      const pD = contest ? K.dribP * tendD * (bu < .45 ? .25 : bu < .65 ? .7 : 1.2) : K.carryP * (1 + bu);
      if (Math.random() < pD) {
        const gain = rand(.05, .1), dir = side === "home" ? 1 : -1;
        const ny = clamp(ball.y + (.5 - ball.y) * (bu > .7 ? .25 : .05) + rand(-.04, .04), .03, .97);
        const to = { x: clamp(ball.x + dir * gain, .01, .99), y: ny }, tu = up(side, to.x);
        const dri = ef(c.p, "dri") * .7 + ef(c.p, "spd") * .3, dfv = nd ? ef(nd.p, "def") : 50;
        const ps = contest ? clamp(.5 + (dri - dfv) / K.dribS - dens(tu) * .1, .12, .88) : clamp(.97 - dens(tu) * .4, .4, .97);
        return act({ k: contest ? "drib" : "carry", ps, to, nd }, c, nd, ndD, side, D, bu);
      }
    }
    // 4) 패스: 받을 동료를 (역할 비중 × 성공 확률² × 전진 이득) 비율로 골라요
    const pas = ef(c.p, "pas"), sty = STY[side], cand = [];

    let wsum = 0;
    // 압박 없는 우리 진영: 가까운 동료와 편하게 주고받기 (자세한 계산 생략 → 빠르게)
    if (bu < .48 && ndD > 5 && Math.random() < .75) {
      let ws = 0; const qq = [];
      for (const q of mine) { if (q === c || (q.role === "gk" && bu > .3)) continue; const L = lenM(c, q); if (L < 5 || L > 40) continue; const w = rwt(PASS_W, q.p, "p") * (q.role === "df" ? ENGP.bdDf : q.role === "gk" ? ENGP.bdGk : 1) * Math.exp((up(side, q.x) - bu) * K.prog); qq.push([q, w, L]); ws += w; }
      if (qq.length) { let r = Math.random() * ws, pk = qq[0]; for (const z of qq) { if ((r -= z[1]) <= 0) { pk = z; break; } } return act({ k: "pass", q: pk[0], ps: clamp(.955 + (pas0(c) - DEFAVG[D]) / 400, .85, .99), L: pk[2], lane: 9 }, c, nd, ndD, side, D, bu); }
    }
    // 후보 거르기: 가까운 동료와 앞쪽 동료 위주로 최대 6명만 자세히 따져요 (빠르게)
    const pre = [];
    for (const q of mine) {
      if (q === c) continue;
      if (q.role === "gk" && (bu > .3 || ndD > 3)) continue;
      const L = lenM(c, q); if (L < 4 || L > 52) continue;
      pre.push([q, L, up(side, q.x) * 2.2 - L / 35 + Math.random() * .5]);
    }
    if (pre.length > 5) {
      pre.sort((a, b) => b[2] - a[2]);
      // 뒤로 돌릴 길: 가장 가까운 수비수(센터백 우선)는 후보에 꼭 넣어요 (실제 빌드업처럼 수비 라인으로 공이 돌아와요)
      let bk = null, bkL = 1e9; if (bu < ENGP.bkU) for (const z of pre) { if (z[0].role !== "df" || up(side, z[0].x) > bu + .02) continue; const s = z[1] / (z[0].p.sr === "cb" || !z[0].p.sr ? 1.3 : 1); if (s < bkL) { bkL = s; bk = z; } }
      const top = pre.slice(0, 5); if (bk && !top.includes(bk)) top[4] = bk; pre.length = 0; pre.push(...top);
    }
    for (const [q, L] of pre) {
      const qu = up(side, q.x);
      let lane = 99; const x0 = Math.min(c.x, q.x) - .03, x1 = Math.max(c.x, q.x) + .03, y0 = Math.min(c.y, q.y) - .045, y1 = Math.max(c.y, q.y) + .045;
      for (const o of opp) { if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue; const d = segDistM(o, c, q); if (d < lane) lane = d; }
      const [mk, space] = near(opp, q);
      const vsDef = mk ? (ef(mk.p, "def") + ef(q.p, "dri") * 0 ) : 60;
      let ps = ENGP.passB - Math.max(0, L - 14) * .006 - Math.max(0, 2.6 - lane) * .08 - Math.max(0, ENGP.spaceM - space) * ENGP.spaceP + (pas - DEFAVG[D]) / K.passS - (mk && space < 6 ? (vsDef - DEFAVG[D]) / K.defS : 0) - dens(qu) * K.densP;
      ps = clamp(ps, .08, .985);
      const fwd = qu - bu;
      const cross = Math.abs(ball.y - .5) > .3 && bu > .7 && qu > .82;
      if (isMe(c.p) && MG.vision && fwd > .05) ps = clamp(ps + MG.vision * .015, .08, .985);
      if (isMe(c.p) && MG.balance && ndD < 4) ps = clamp(ps + MG.balance * .012, .08, .985);   // 2) 밸런스 보드: 압박 속에서도 패스가 덜 끊겨요
      if (isMe(mk && mk.p) && MG.reader && space < 6) ps = clamp(ps - MG.reader * .015, .08, .985);   // 4) 인터셉트 코치: 내가 붙은 선수에게 가는 패스는 덜 통해요
      let w = rwt(PASS_W, q.p, "p") * (q.role === "gk" ? .25 : q.role === "fw" ? ENGP.fwRecv : 1) * ps * ps * ps * Math.exp(fwd * K.prog * gs * (1 + stall[side] * .3) * (isMe(c.p) && fwd > 0 ? 1 + MG.vision * .1 : 1)) * (1 + threatAt(qu, q.y) * K.thrW * (isMe(c.p) ? 1 + MG.creator * .2 : 1));
      if (sty === STYLES.pos) w *= Math.pow(ps, 1.5); else if (sty === STYLES.cnt) w *= Math.exp(fwd * 2);
      if (cross) w *= K.crossW;
      if (fwd < -.03 && (q.role === "df" || q.role === "gk") && bu < .7) w *= ndD < 5 ? K.recycle : K.recycle0;   // 압박받으면 뒤로 돌려 다시 만들기
      cand.push({ k: cross ? "cross" : "pass", q, w, ps: cross ? ps * .8 : ps, L, lane }); wsum += w;
    }
    if (!cand.length) return act({ k: "clear" }, c, nd, ndD, side, D, bu);
    let r = Math.random() * wsum, best = cand[0];
    for (const ch of cand) { if ((r -= ch.w) <= 0) { best = ch; break; } }
    return act(best, c, nd, ndD, side, D, bu);
  }

  function shotEv(c, side, D, xg, extra = {}) {
    const opp = P[D];
    const gk = opp.find((q) => q.role === "gk") || opp[0];
    let df = null, dd = 99; for (const o of opp) { if (o === gk) continue; const d = segDistM(o, c, { x: side === "home" ? 1 : 0, y: .5 }) / (isMe(o.p) ? 1 + MG.cover * .15 : 1); if (d < dd) { dd = d; df = o; } }
    const as = lastPass && lastPass.side === side && acts.length - lastPass.n <= 4 && lastPass.p !== c.p ? lastPass.p : null;
    if (isMe(as) && MG.creator) xg = Math.min(.65, xg * (1 + MG.creator * .05));
    return { min: minute(), side, sh: c.p, as, df: (df || gk).p, gk: gk.p, xg: Math.round(xg * (extra.pen ? 1 : ENGP.xgRep) * 100) / 100, dd, sx: ball.x, sy: ball.y, ...extra };
  }
  function resolveShot(ev) {
    const pBlock = clamp(ENGP.blk0 + (eff(ev.df, "def") - eff(ev.sh, "dri")) / 220 + Math.max(0, 2.5 - ev.dd) * .06 , .02, .38) + (isMe(ev.df) ? MG.cover * .03 : 0);
    if (!ev.pen && Math.random() < pBlock) return "block";
    return Math.random() < (ev.pen ? goalP(ev) : goalP5(ev)) ? "goal" : Math.random() < ENGP.saveP ? "save" : "miss";
  }
  const goalP5 = (ev) => goalPSim(ev);
  /* 슈팅 마무리: 기록 + 다음 상황(골이면 킥오프, 선방이면 키퍼/코너, 막히면 흘러나온 공) */
  function finishShot(ev, c, side, D) {
    const xs = X(ev.sh, side); xs.sh++; xs.xg += ev.xg;
    const asX = ev.as ? X(ev.as, side) : null;
    if (ev.out === "goal" || ev.out === "save") xs.sot++;
    if (ev.out === "goal") {
      side === "home" ? hg++ : ag++; xs.g++; if (asX) asX.a++;
      goals.push({ min: ev.min, side, sh: ev.sh, as: ev.as });
      restart = "kickoff"; restartAt = D;
    } else {
      if (asX) asX.kp++;
      if (ev.out === "block") { X(ev.df, D).blk++; if (Math.random() < ENGP.cnB) { restart = "corner"; restartAt = side; } else { const q = P[D].find((o) => o.p === ev.df); give(D, q); } }
      else if (ev.out === "save") { X(ev.gk, D).sv++; if (Math.random() < ENGP.cnS) { restart = "corner"; restartAt = side; } else { const q = P[D].find((o) => o.p === ev.gk); give(D, q); } }
      else { restart = "goalkick"; restartAt = D; }
    }
    evs.push(ev); lastPass = null;
  }

  function act(ch, c, nd, ndD, side, D, bu) {
    const x0 = ball.x, y0 = ball.y;
    if (ch.k === "shot") {
      const ev = shotEv(c, side, D, ch.xg);
      const a = lg({ k: "shot", s: side, p: c.p, x0, y0, x1: side === "home" ? 1 : 0, y1: .5 + rand(-.06, .06), d: ENG_T.shot, ev });
      if (canMom(c.p)) { ev.mom = (S.pos === "wg" || S.pos === "fw") && ndD < 4 && Math.random() < .45 ? "dribble" : "shot"; a.pending = true; momLast = minute(); momN++; return a; }
      if (canMomDef(ev)) { ev.mom = "tackle"; a.pending = true; momLast = minute(); momN++; return a; }
      if (ev.as && canMom(ev.as)) { ev.mom = "pass"; a.pending = true; momLast = minute(); momN++; return a; }
      ev.out = resolveShot(ev); a.out = ev.out; finishShot(ev, c, side, D); tick(a); return a;
    }
    if (ch.k === "pass" || ch.k === "cross") {
      const q = ch.q, xp = X(c.p, side); xp.pa++;
      let ok = Math.random() < ch.ps + (side === "home" ? ENGP.homeP : 0) - (ch.k === "cross" && MG.aerial ? (() => { const [o, d] = near(P[D], q); return isMe(o && o.p) && d < 6 ? MG.aerial * .04 : 0; })() : 0);
      const a = lg({ k: ch.k, s: side, p: c.p, q: q.p, x0, y0, x1: q.x, y1: q.y, d: ENGP.passT + ch.L / 16 + rand(.4, 1.4) });
      if (ok) {
        xp.pc++; lastPass = { p: c.p, side, t, n: acts.length }; stall[side] = up(side, q.x) - up(side, x0) > .04 ? 0 : stall[side] + 1; give(side, q, { x: q.x + (side === "home" ? .012 : -.012), y: q.y });
        if (ch.k === "cross") { // 크로스는 받자마자 헤더·발리
          tick(a, true);
          const xg = clamp(xgAt(up(side, ball.x), ball.y) * ENGP.crossXg, .02, .3);
          const ev = shotEv(carrier, side, D, xg, { head: true });
          const a2 = lg({ k: "shot", s: side, p: carrier.p, x0: ball.x, y0: ball.y, x1: side === "home" ? 1 : 0, y1: .5 + rand(-.06, .06), d: 1.6, ev, head: true });
          if (canMom(carrier.p)) { ev.mom = "shot"; a2.pending = true; momLast = minute(); momN++; return a2; }
          ev.out = resolveShot(ev); a2.out = ev.out; finishShot(ev, carrier, side, D); tick(a2); return a2;
        }
      } else {
        // 가로채기: 길목에 가장 가까운 수비 / 아니면 밖으로
        let best = null, bd = 99; for (const o of P[D]) { const d = segDistM(o, c, q) / Math.pow(DEF_W(o) || .3, up(D, o.x) < ENGP.dwZone ? ENGP.dwIc : ENGP.icAll) / (isMe(o.p) ? 1 + MG.reader * .12 : 1); if (d < bd) { bd = d; best = o; } }
        const [rv, rvd] = up(D, q.x) < ENGP.dwZone ? pickDef(D, q, 10) : near(P[D], q);
        if (best && bd < 1.6 && Math.random() < ENGP.icP) {
          X(best.p, D).ic++; a.ok = false; a.to = best.p; a.x1 = best.x; a.y1 = best.y; give(D, best);
          if (up(D, best.x) < .2 && lenM(best, nearSide(best, side)) < 5 && best.role !== "gk") { X(best.p, D).cl++; a.clear = true; clearBall(D, best); }
        } else if (rv && up(D, q.x) < .33 && Math.random() < ENGP.clrP) {
          X(rv.p, D).cl++; a.ok = false; a.to = rv.p; a.clear = true; ball = { x: q.x, y: q.y };
          if (up(side, q.x) > .8 && Math.random() < ENGP.cnC) { restart = "corner"; restartAt = side; } else clearBall(D, rv, null);
        } else if (rv && rvd < 3 && Math.random() < .3) {
          X(rv.p, D).ta++; X(rv.p, D).tc++; a.ok = false; a.to = rv.p; a.duel = true; give(D, rv, { x: q.x, y: q.y });
        } else if (rv && Math.random() < .72) { a.ok = false; a.to = rv.p; a.loose = true; give(D, rv, { x: q.x, y: q.y });
        } else { a.ok = false; a.out = "out"; restart = Math.abs(q.y - .5) > .4 ? "throw" : up(side, q.x) > .9 ? "goalkick" : "throw"; restartAt = D; ball = { x: q.x, y: clamp(q.y, .01, .99) }; }
        lastPass = null;
      }
      a.ok = ok; tick(a); return a;
    }
    if (ch.k === "drib" || ch.k === "carry") {
      const a = lg({ k: ch.k, s: side, p: c.p, x0, y0, x1: ch.to.x, y1: ch.to.y, d: ch.k === "drib" ? ENG_T.drib : ENG_T.carry, vs: ch.nd ? ch.nd.p : null });
      if (ch.k === "drib") {
        // 골문 쪽으로 파고들면 그 앞을 지키는 수비 라인(센터백 위주)이 막아서요
        if (up(side, ch.to.x) > ENGP.dwLine) { const pk = pickDef(D, ch.to, ENGP.dwReach)[0]; if (pk && pk !== ch.nd) { const dri = ef(c.p, "dri") * .7 + ef(c.p, "spd") * .3; ch.ps = clamp(.5 + (dri - ef(pk.p, "def")) / ENGP.dribS, .12, .88); ch.nd = pk; a.vs = pk.p; } }
        if (isMe(ch.nd.p) && MG.studs) ch.ps = clamp(ch.ps - MG.studs * .03, .1, .88);
        const xd = X(c.p, side), xt = X(ch.nd.p, D); xd.da++; xt.ta++;
        const inBox = up(side, ch.to.x) > .84 && Math.abs(ch.to.y - .5) < .3;
        if (canMomDefDrib(ch.nd.p, bu)) { a.pending = true; a.ps = ch.ps; a.ev = { mom: "tackle", min: minute(), side, sh: c.p, df: ch.nd.p, gk: (P[D].find((o) => o.role === "gk") || P[D][0]).p, xg: xgAt(up(side, ch.to.x), ch.to.y), dd: 1 }; momLast = minute(); momN++; return a; }
        if (Math.random() < ch.ps) { xd.dc++; a.ok = true; ball = { ...ch.to }; c.x = ball.x; c.y = ball.y; if (inBox && Math.random() < ENGP.penW) { a.foul = true; tick(a, true); return penalty(c, side, D); } }
        else {
          a.ok = false; xt.tc++; a.to = ch.nd.p;
          if (Math.random() < .09) { a.foul = true; if (inBox && Math.random() < ENGP.penF) { tick(a, true); return penalty(c, side, D); } restart = "fk"; restartAt = side; }
          else give(D, ch.nd);
        }
      } else { ball = { ...ch.to }; a.ok = true; }
      tick(a); return a;
    }
    if (ch.k === "clear") {
      X(c.p, side).cl++;
      const a = lg({ k: "clear", s: side, p: c.p, x0, y0, x1: 0, y1: 0, d: 3 });
      clearBall(side, c, a); tick(a); return a;
    }
  }
  function nearSide(q, oppSide) { const [o] = near(P[oppSide], q); return o || q; }
  function clearBall(side, c, a) {
    const dir = side === "home" ? 1 : -1, to = { x: clamp(ball.x + dir * rand(.3, .5), .05, .95), y: clamp(ball.y + rand(-.25, .25), .05, .95) };
    if (a) { a.x1 = to.x; a.y1 = to.y; }
    ball = to; layout(ball, side);
    // 떨어지는 공 다툼: 가까운 두 선수
    const [m1, d1] = near(P[side], to), [o1, d2] = near(P[side2(side)], to);
    const win = Math.random() < clamp(.45 + (d2 - d1) * .05, .2, .75);
    if (win && m1) give(side, m1, to); else if (o1) give(side2(side), o1, to);
    lastPass = null;
  }
  function penalty(c, side, D) {
    layout(ball, side);
    const taker = P[side].filter((q) => q.role !== "gk").sort((a, b) => eff(b.p, "sho") - eff(a.p, "sho"))[0];
    const ev = shotEv(taker, side, D, .78, { pen: true }); ev.as = null; ev.dd = 99;
    const a = lg({ k: "shot", s: side, p: taker.p, x0: side === "home" ? .895 : .105, y0: .5, x1: side === "home" ? 1 : 0, y1: .5 + rand(-.07, .07), d: 40, ev, pen: true });
    if (canMom(taker.p)) { ev.mom = "pk"; a.pending = true; momLast = minute(); momN++; return a; }
    ev.out = resolveShot(ev); a.out = ev.out; finishShot(ev, taker, side, D); tick(a); return a;
  }
  const canMomDef = (ev) => opt.moments && ev.df && ev.df.id === "me" && ev.dd < 3 && minute() - momLast >= 6 && momN < 5;
  const canMomDefDrib = (p, bu) => opt.moments && p && p.id === "me" && bu > .7 && minute() - momLast >= 6 && momN < 5;
  function doRestart(r) {
    const side = restartAt || poss;
    if (r === "kickoff") { t += acts.length ? 40 * ENGP.dead : 0; return kickoff(side === "home" || side === "away" ? side : "home"); }
    layout(ball, side);
    if (r === "goalkick") {
      const gk = P[side].find((q) => q.role === "gk") || P[side][0]; t += 22 * ENGP.dead;
      give(side, gk, { x: side === "home" ? .05 : .95, y: .5 }); lg({ k: "goalkick", s: side, p: gk.p, x0: ball.x, y0: ball.y, x1: ball.x, y1: ball.y, d: 3 });
    } else if (r === "throw") {
      t += 12 * ENGP.dead; const [q] = near(P[side], ball); give(side, q, { x: ball.x, y: ball.y < .5 ? .01 : .99 }); lg({ k: "throw", s: side, p: q.p, x0: ball.x, y0: ball.y, x1: ball.x, y1: ball.y, d: 2 });
    } else if (r === "fk") {
      t += 20 * ENGP.dead; const [q] = near(P[side], ball); give(side, q, ball); lg({ k: "fk", s: side, p: q.p, x0: ball.x, y0: ball.y, x1: ball.x, y1: ball.y, d: 3 });
    } else if (r === "corner") {
      t += 25 * ENGP.dead;
      const cy = Math.random() < .5 ? .01 : .99, cx = side === "home" ? .99 : .01;
      const taker = P[side].filter((q) => q.role !== "gk").sort((a, b) => eff(b.p, "pas") - eff(a.p, "pas"))[0];
      ball = { x: cx, y: cy };
      lg({ k: "corner", s: side, p: taker.p, x0: cx, y0: cy, x1: cx, y1: cy, d: 2 });
      X(taker.p, side).pa++;
      // 박스 안 헤더 경합: 키 큰(수비·공격수) 선수
      const tgt = weighted(P[side].filter((q) => q.role !== "gk"), (q) => (q.p.id === "me" && typeof G === "function" ? 1 + G("jump") * .3 : 1) * (q.role === "df" ? (q.p.sr === "fb" || q.p.sr === "wb" ? .5 : ENGP.cbHead) : q.role === "fw" ? 1.6 : q.p.sr === "dm" ? .9 : .5) * (q.role === "fw" ? eff(q.p, "sho") * .6 + eff(q.p, "def") * .2 + eff(q.p, "sta") * .2 : eff(q.p, "sho") * .4 + eff(q.p, "def") * .4 + eff(q.p, "sta") * .2) / 70);
      const dfn = weighted(P[side2(side)].filter((q) => q.role !== "gk"), (q) => (q.role === "df" ? 2 : .7) * eff(q.p, "def") / 70 * (isMe(q.p) ? 1 + MG.aerial * .4 : 1));
      const box = { x: side === "home" ? .93 : .07, y: .5 + rand(-.12, .12) };
      if (Math.random() < clamp(.32 + (eff(taker.p, "pas") - eff(dfn.p, "def")) / 300, .18, .45) - (isMe(dfn.p) ? MG.aerial * .04 : 0)) {
        X(taker.p, side).pc++; lastPass = { p: taker.p, side, t, n: acts.length };
        give(side, { ...tgt, x: box.x, y: box.y }, box); carrier = tgt; tgt.x = box.x; tgt.y = box.y;
        const a1 = lg({ k: "cross", s: side, p: taker.p, q: tgt.p, x0: cx, y0: cy, x1: box.x, y1: box.y, d: 2, ok: true });
        tick(a1, true);
        const ev = shotEv(tgt, side, side2(side), clamp(.06 + rand(0, .07), .03, .2), { head: true });
        const a2 = lg({ k: "shot", s: side, p: tgt.p, x0: box.x, y0: box.y, x1: side === "home" ? 1 : 0, y1: .5 + rand(-.06, .06), d: 1.6, ev, head: true });
        if (canMom(tgt.p)) { ev.mom = "shot"; a2.pending = true; momLast = minute(); momN++; return a2; }
        ev.out = resolveShot(ev); a2.out = ev.out; finishShot(ev, tgt, side, side2(side)); tick(a2); return a2;
      }
      X(dfn.p, side2(side)).cl++;
      const a1 = lg({ k: "cross", s: side, p: taker.p, q: dfn.p, x0: cx, y0: cy, x1: box.x, y1: box.y, d: 2, ok: false, clear: true });
      ball = box; clearBall(side2(side), dfn, null); tick(a1); return a1;
    }
  }
  /* cont: 바로 슈팅으로 이어지는 플레이(크로스, 코너킥, 페널티킥 반칙). 시간만 더하고 하프타임과 종료는 그 슈팅이 끝난 뒤에 불러요 */
  function tick(a, cont) {
    if (opt.rec) { a.nb = [ball.x, ball.y]; a.nr = restart; a.nh = restart || !carrier ? null : [poss, carrier.p]; }   // 끝난 뒤 공 위치, 이어질 세트피스, 공 가진 선수
    t += a.d; possT[a.s] += a.d;
    if (cont) return;
    if (half === 1 && t >= END1) { half = 2; t = 45 * 60; restart = "kickoff"; restartAt = side2(acts[0] ? acts[0].s : "home"); lg({ k: "half", s: "home", d: 0 }); }
    else if (t >= END2) { done = true; lg({ k: "end", s: "home", d: 0 }); }
  }
  /* 승부처: 밖(미니게임/자동)에서 결과를 정해 주면 이어가요 */
  function resolve(a, res) {
    const ev = a.ev; a.pending = false;
    const side = a.s, D = side2(side);
    if (ev.mom === "tackle" && a.k !== "shot") {   // 드리블 막기
      const ok = res ? res.ok : Math.random() >= (a.ps ?? .5);
      ev.res = res || { ok, out: ok ? "block" : "goal" };
      const xd = X(ev.sh, side), xt = X(ev.df, D);
      if (ev.res.ok) { xt.tc++; a.ok = false; const q = P[D].find((o) => o.p === ev.df); give(D, q); }
      else { xd.dc++; a.ok = true; ball = { x: a.x1, y: a.y1 }; }
      tick(a); return a;
    }
    if (!res) { ev.out = resolveShot(ev); }
    else { ev.res = res; ev.out = res.out; }
    a.out = ev.out;
    const c = P[side].find((q) => q.p === ev.sh) || carrier;
    finishShot(ev, c, side, D); tick(a); return a;
  }
  function stats() {
    const team = {};
    const tot = possT.home + possT.away || 1;
    for (const side of ["home", "away"]) {
      const xs = [...all.values()].filter((x) => x.side === side);
      const s = (k) => xs.reduce((n, x) => n + x[k], 0);
      team[side] = { pos: Math.round(possT[side] / tot * 100), sh: s("sh"), sot: s("sot"), xg: Math.round(s("xg") * 10) / 10, pa: s("pa"), pc: s("pc"), ta: s("ta") };
    }
    return team;
  }
  kickoff(poss);
  return {
    H, A, inc, uH, uA, acts, evs, goals, all,
    get done() { return done; }, get hg() { return hg; }, get ag() { return ag; }, get t() { return t; }, minute, layout: () => P, ball: () => ball,
    step, resolve, stats, posH: () => (possT.home / ((possT.home + possT.away) || 1)),
  };
}
/* 끝까지 돌리기 (AI 경기·결과만 보기): 승부처는 자동 판정 */
function runSim(H, A, opt = {}) {
  const sm = newSim(H, A, opt);
  let guard = 0;
  while (!sm.done && guard++ < 6000) {
    const a = sm.step();
    if (a && a.pending) sm.resolve(a, opt.auto ? opt.auto(a.ev) : null);
  }
  return simToMatch(sm);
}
function simToMatch(sm) {
  return { H: sm.H, A: sm.A, evs: sm.evs, inc: sm.inc, posH: sm.posH(), uH: sm.uH, uA: sm.uA, sim: sm, acts: sm.acts };
}
