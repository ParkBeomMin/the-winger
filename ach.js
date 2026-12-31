/* 더 윙어 2 - 🎯 시즌 목표(감독 미션) · 🏅 업적 · 📅 출석 보상
 * share.js 뒤에 읽혀서 T(한국어, 영어)로 두 언어를 같이 써요 (영어판 빌드가 이 파일은 번역하지 않아요).
 * 업적과 출석은 기기 전체 기록이라 선수를 새로 만들어도 남아요. 보상은 지금 진행 중인 선수에게 들어가요. */
"use strict";
const ACH_PFX = window.W2_LANG === "en" ? "w2en-" : "w2-";
const ACH_KEY = ACH_PFX + "ach", DAILY_KEY = ACH_PFX + "daily";
const achRd = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
const achWr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const kstDay = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);

/* ---------- 🎯 시즌 목표 ---------- */
const GOAL_DEF = {
  g: { e: "⚽", n: () => T("리그 골", "League goals"), v: () => S.pro.s.g },
  ga: { e: "🔥", n: () => T("공격 포인트 (골+도움)", "Goals + assists"), v: () => S.pro.s.g + S.pro.s.a },
  a: { e: "🅰️", n: () => T("리그 도움", "League assists"), v: () => S.pro.s.a },
  cs: { e: "🧱", n: () => T("무실점 경기", "Clean sheets"), v: () => (W && W.p.me.s.cs) || 0 },
  tc: { e: "🛡️", n: () => T("태클 성공", "Tackles won"), v: () => (W && W.p.me.s.tc) || 0 },
  kp: { e: "🎩", n: () => T("키패스 (도움 포함)", "Key passes (incl. assists)"), v: () => (W && W.p.me.s.kp) || 0 },
  pp: { e: "🧭", n: () => T("패스 성공률 (9경기 이상)", "Pass accuracy (9+ apps)"), v: () => W && S.pro.s.apps >= 9 ? passPct(W.p.me.s) : 0, f: (x) => x ? x + "%" : "-" },
  df: { e: "🛡️", n: () => T("수비 기여 (태클+가로채기+차단)", "Defensive actions"), v: () => (W && defAct(W.p.me.s)) || 0 },
  ic: { e: "✋", n: () => T("가로채기", "Interceptions"), v: () => (W && W.p.me.s.ic) || 0 },
  dc: { e: "💨", n: () => T("드리블 성공", "Dribbles won"), v: () => (W && W.p.me.s.dc) || 0 },
  cl: { e: "🧹", n: () => T("걷어내기", "Clearances"), v: () => (W && W.p.me.s.cl) || 0 },
  rt: { e: "⭐", n: () => T("평균 평점 (9경기 이상)", "Avg rating (9+ apps)"), v: () => S.pro.s.ratings.length >= 9 ? Math.round(avg(S.pro.s.ratings) * 100) / 100 : 0, f: (x) => x ? x.toFixed(2) : "-" },
  rk: { e: "🏆", n: () => T("팀 순위", "Team finish"), v: () => S.pro.round ? myRank() : 0, low: true, f: (x) => x ? T(`${x}위`, `#${x}`) : "-" },
};
function goalsInit() {
  if (S.phase !== "pro" || !W) return;
  // 팀보다 내가 너무 강해도 동료가 받쳐줘야 기록이 나와요 → 목표 계산에 쓰는 차이는 12까지만
  const P = S.pro, club = P.club, rel = Math.min(12, OVR() - clubStr(P.league, club));
  const order = LEAGUES[P.league].clubs.map((c) => [c[0], clubStr(P.league, c[0])]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const exp = order.indexOf(club) + 1;
  const cl = (v, a, b) => Math.round(clamp(v, a, b));
  // 강팀일수록 수비할 일이 적어요 → 수비 목표는 예상 순위로 보정 (1위 0.6배 ~ 10위 1.4배)
  const dF = clamp(.6 + (exp - 1) * .09, .6, 1.4);
  // 포지션(미드필더는 세부 역할)마다 후보 목표가 여러 개 → 매 시즌 하나를 골라요 (지난 시즌과 다른 걸로)
  bestXI(clubPlayers(club), false, formOf(club));   // 감독 포메이션에서 내 세부 역할(공미·중미·수미)을 정해요
  const sr = subOk(W.p.me) ? W.p.me.sr : { mf: "cm", fw: "tg", wg: "if", df: "cb" }[S.pos] || S.pos;
  P.sr = sr;
  const POOL = {
    tg: [["g", cl(8 + rel * .6, 3, 25)], ["ga", cl(10 + rel * .6, 4, 28)]],
    ss: [["ga", cl(8 + rel * .5, 4, 20)], ["kp", cl(6 + rel * .4, 3, 15)], ["dc", cl(35 + rel, 15, 60)]],
    if: [["g", cl(6 + rel * .5, 3, 18)], ["ga", cl(8 + rel * .6, 4, 22)], ["dc", cl(35 + rel, 18, 60)]],
    tw: [["ga", cl(9 + rel * .5, 4, 22)], ["kp", cl(14 + rel * .5, 6, 28)], ["dc", cl(35 + rel, 18, 60)]],
    am: [["ga", cl(5 + rel * .35, 3, 14)], ["kp", cl(18 + rel * .5, 10, 32)], ["a", cl(3 + rel * .25, 2, 9)]],
    cm: [["kp", cl(15 + rel * .5, 8, 28)], ["pp", cl(92 + rel * .3, 88, 96)], ["ga", cl(4 + rel * .3, 2, 10)], ["df", cl(34 * dF + rel * .8, 12, 55)]],
    dm: [["df", cl(70 * dF + rel * 1.2, 30, 110)], ["ic", cl(36 * dF + rel * .6, 15, 55)], ["pp", cl(92 + rel * .3, 88, 96)], ["tc", cl(28 * dF + rel * .6, 12, 45)]],
    cb: [["tc", cl(25 * dF + rel * .6, 10, 45)], ["df", cl(42 * dF + rel, 15, 75)], ["ic", cl(12 * dF + rel * .4, 5, 25)], ["cl", cl(36 * dF + rel * .8, 15, 65)]],
    fb: [["df", cl(20 * dF + rel * .6, 10, 40)], ["kp", cl(10 + rel * .5, 5, 22)], ["dc", cl(10 + rel * .5, 5, 25)]],
    wb: [["df", cl(20 * dF + rel * .6, 10, 40)], ["kp", cl(11 + rel * .5, 5, 24)], ["dc", cl(12 + rel * .5, 6, 28)]],
    gk: [["cs", cl(4 + rel * .2, 2, 9)]],
  }[sr] || [["ga", 8]];
  const lastK = P.prevGoal && P.prevGoal.k;
  const cand = POOL.length > 1 ? POOL.filter((x) => x[0] !== lastK) : POOL;
  const stat = cand[Math.floor(Math.random() * cand.length)].slice();
  // 지난 시즌에 해낸 만큼은 기대해요 (같은 팀이면 85%, 팀을 옮겼으면 70%) — 비율 목표(패스 성공률)는 빼고
  const pvV = P.prevVals && P.prevVals[stat[0]];
  if (pvV && stat[0] !== "pp") stat[1] = Math.max(stat[1], Math.round(pvV * (P.prevVals.club === club ? .85 : .7)));
  const goals = [{ k: stat[0], t: stat[1] }, { k: "rt", t: Math.round(clamp(6.7 + rel * .015, 6.4, 7.4) * 10) / 10 }, { k: "rk", t: exp <= 1 ? 1 : Math.min(LEAGUES[P.league].clubs.length, exp - (Math.random() < .5 ? 1 : 0)) }];
  if (S.pos === "df" && sr !== "fb" && sr !== "wb") goals.splice(1, 0, { k: "cs", t: cl(4 + (10 - exp) * .5, 2, 9) });
  P.goals = goals.slice(0, 3);
  P.goals.forEach((g) => { g.hit = false; });
}
/* 감독 목표 보상: 항목별 칸 (단어 중간에서 줄이 안 끊기게) */
function goalRewardChips(ok, fail, all, money, fame) {
  const it = [];
  if (ok) it.push(`💰 +${fmtMoney(money)}`, T(`⭐ 명성 +${fame}`, `⭐ Fame +${fame}`), T(`👔 감독 신뢰 +${4 * ok}`, `👔 Trust +${4 * ok}`));
  if (fail) it.push(T(`❌ 못 채운 목표 ${fail}개`, `❌ ${fail} missed`), T(`👔 감독 신뢰 -${3 * fail}`, `👔 Trust -${3 * fail}`));
  if (all) it.push(T("🎉 전부 달성 보너스!", "🎉 All-clear bonus!"));
  return it.length ? `<div class="rd-chips gl-rw">${it.map((x) => `<span>${x}</span>`).join("")}</div>` : "";
}
function goalMet(g) { const v = GOAL_DEF[g.k].v(); return GOAL_DEF[g.k].low ? v > 0 && v <= g.t : v >= g.t; }
function goalsCard() {
  const P = S.pro;
  if (S.phase !== "pro" || !P || !P.goals) return "";
  const rows = P.goals.map((g) => {
    const D = GOAL_DEF[g.k], v = D.v(), f = D.f || ((x) => x);
    const pct = D.low ? (P.round ? clamp((LEAGUES[P.league].clubs.length - v + 1) / (LEAGUES[P.league].clubs.length - g.t + 1) * 100, 0, 100) : 0) : clamp(v / g.t * 100, 0, 100);
    const ok = goalMet(g);
    return `<div class="gl-row ${ok ? "ok" : ""}"><span>${D.e} ${D.n()}</span><div class="gl-bar"><i style="width:${ok ? 100 : pct}%"></i></div><b>${D.low ? T(`${f(v)} / ${g.t}위 안`, `${f(v)} / top ${g.t}`) : `${f(v)} / ${D.f ? D.f(g.t) : g.t}`}</b>${ok ? "<em>✅</em>" : ""}</div>`;
  }).join("");
  return `<div class="goals-card"><div class="gl-h">🎯 ${T("이번 시즌 감독 목표", "Coach's goals this season")} <small>${T("시즌 끝에 달성한 만큼 보상", "Rewards at season end")}</small></div>${rows}</div>`;
}
/* 경기 뒤: 시즌 중에 새로 채운 목표(골·도움 같은 누적 목표만) 알림 */
function goalsAfterMatch() {
  const P = S.pro, out = [];
  if (S.phase !== "pro" || !P || !P.goals) return out;
  for (const g of P.goals) if (!g.hit && g.k !== "rk" && g.k !== "rt" && goalMet(g)) { g.hit = true; out.push(`🎯 ${T("감독 목표 달성", "Goal reached")}: ${GOAL_DEF[g.k].n()} ${g.t}!`); }
  return out;
}
/* 시즌 결산: 목표 판정과 보상 */
function goalsSettle() {
  const P = S.pro;
  if (!P || !P.goals || P.goalsDone === P.season) return P && P.goalsHTML || "";
  const pay = salaryOf(P.league);
  let ok = 0;
  const rows = P.goals.map((g) => {
    const D = GOAL_DEF[g.k], v = D.v(), f = D.f || ((x) => x), met = goalMet(g);
    if (met) ok++;
    return `<div class="gl-row ${met ? "ok" : "no"}"><span>${D.e} ${D.n()}</span><b>${D.low ? T(`${f(v)} (목표 ${g.t}위 안)`, `${f(v)} (goal top ${g.t})`) : `${f(v)} / ${D.f ? D.f(g.t) : g.t}`}</b><em>${met ? "✅" : "❌"}</em></div>`;
  }).join("");
  const money = pay * 2 * ok, fame = 4 * ok, fail = P.goals.length - ok;
  S.money += money; S.fame += fame;
  if (typeof addTrust === "function") { if (ok) addTrust(4 * ok); if (fail) addTrust(-3 * fail); }
  const all = ok === P.goals.length;
  if (all) { S.career.goalsAll = (S.career.goalsAll || 0) + 1; S.money += pay * 3; }
  addLog(`🎯 ${T("감독 목표", "Coach goals")} ${ok}/${P.goals.length}`);
  P.goalsDone = P.season;
  P.prevGoal = { k: P.goals[0].k, v: GOAL_DEF[P.goals[0].k].v(), club: P.club };
  P.prevVals = { club: P.club }; for (const k of ["g", "ga", "a", "kp", "dc", "df", "ic", "tc", "cl"]) P.prevVals[k] = GOAL_DEF[k].v();
  P.goalsHTML = `<div class="ss-card goals-card"><h4>🎯 ${T("감독 목표", "Coach's goals")} ${ok}/${P.goals.length}</h4>${rows}
    ${goalRewardChips(ok, fail, all, money + (all ? pay * 3 : 0), fame)}</div>`;
  return P.goalsHTML;
}

/* ---------- 🏅 업적 ---------- */
const cG = () => S.career.g + (S.phase === "pro" && S.pro ? S.pro.s.g + S.pro.cup.g : 0) + (S.youth ? S.youth.g : 0);
const cA = () => S.career.a + (S.phase === "pro" && S.pro ? S.pro.s.a + S.pro.cup.a : 0) + (S.youth ? S.youth.a : 0);
const cApps = () => S.career.apps + (S.phase === "pro" && S.pro ? S.pro.s.apps + S.pro.cup.ap : 0);
const cMom = () => S.career.mom + (S.phase === "pro" && S.pro ? S.pro.s.mom : 0);
const hasAw = (re) => (S.career.awards || []).some((a) => re.test(a));
const ACH = [
  ["goal1", "⚽", ["첫 골", "First goal"], ["공식 경기에서 첫 골", "Score your first goal"], 1, (c) => cG() >= 1],
  ["hat", "🎩", ["해트트릭", "Hat-trick"], ["한 경기 3골", "3 goals in one match"], 2, (c) => c.r && c.r.goals >= 3],
  ["poker", "🃏", ["포트트릭", "Haul of four"], ["한 경기 4골 이상", "4+ goals in one match"], 3, (c) => c.r && c.r.goals >= 4],
  ["ten", "💯", ["평점 10.0", "Perfect 10"], ["한 경기 평점 10.0", "A 10.0 match rating"], 2, (c) => c.r && c.r.rating >= 9.95],
  ["mom10", "⭐", ["MOM 10회", "10 MOM awards"], ["프로 MOM 10번", "10 pro Man of the Match"], 2, () => cMom() >= 10],
  ["mom50", "🌠", ["MOM 50회", "50 MOM awards"], ["프로 MOM 50번", "50 pro Man of the Match"], 3, () => cMom() >= 50],
  ["g50", "🥅", ["통산 50골", "50 goals"], ["유스 포함 통산 50골", "50 career goals"], 2, () => cG() >= 50],
  ["g100", "💥", ["통산 100골", "100 goals"], ["유스 포함 통산 100골", "100 career goals"], 3, () => cG() >= 100],
  ["g200", "🚀", ["통산 200골", "200 goals"], ["유스 포함 통산 200골", "200 career goals"], 3, () => cG() >= 200],
  ["g300", "☄️", ["통산 300골", "300 goals"], ["유스 포함 통산 300골", "300 career goals"], 3, () => cG() >= 300],
  ["a50", "🎯", ["통산 50도움", "50 assists"], ["유스 포함 통산 50도움", "50 career assists"], 2, () => cA() >= 50],
  ["a100", "🎁", ["통산 100도움", "100 assists"], ["유스 포함 통산 100도움", "100 career assists"], 3, () => cA() >= 100],
  ["apps100", "👟", ["100경기", "100 games"], ["프로 100경기 출전", "100 pro appearances"], 1, () => cApps() >= 100],
  ["apps300", "🦿", ["300경기", "300 games"], ["프로 300경기 출전", "300 pro appearances"], 3, () => cApps() >= 300],
  ["apps500", "🏟️", ["500경기", "500 games"], ["프로 500경기 출전", "500 pro appearances"], 3, () => cApps() >= 500],
  ["ycup", "🏆", ["유스 챔피언", "Youth champion"], ["유스 대회 우승", "Win a youth tournament"], 1, () => S.youth && S.youth.trophies >= 1],
  ["debut", "✍️", ["프로 데뷔", "Pro debut"], ["첫 프로 계약", "Sign your first pro contract"], 1, () => S.phase === "pro" || S.career.seasons.length > 0],
  ["big", "🌍", ["빅리그 입성", "Big league"], ["스페인, 잉글랜드, 독일, 이탈리아 1부에서 뛰기", "Play in the top tier of Spain, England, Germany or Italy"], 2, () => S.phase === "pro" && LEAGUES[S.pro.league].tier >= 3],
  ["title", "🏆", ["리그 우승", "League champion"], ["리그 우승", "Win a league title"], 2, () => (S.career.trophies || []).some((t) => !/컵|Cup/i.test(t))],
  ["winde", "🇩🇪", ["독일 정상", "Kings of Germany"], ["독일 1부 우승", "Win Germany's top tier"], 3, () => lgWon(12)],
  ["winit", "🇮🇹", ["이탈리아 정상", "Kings of Italy"], ["이탈리아 1부 우승", "Win Italy's top tier"], 3, () => lgWon(13)],
  ["winfr", "🇫🇷", ["프랑스 정상", "Kings of France"], ["프랑스 1부 우승", "Win France's top tier"], 3, () => lgWon(14)],
  ["wingulf", "🌴", ["걸프 정상", "Kings of the Gulf"], ["걸프 스타 리그 우승", "Win the Gulf Star League"], 2, () => lgWon(18)],
  ["cup", "🏅", ["대륙 정복", "Continental glory"], ["대륙컵 우승", "Win a continental cup"], 3, () => (S.career.trophies || []).some((t) => /컵|Cup/i.test(t))],
  ["boot", "👟", ["득점왕", "Golden Boot"], ["리그 득점왕", "League top scorer"], 2, () => hasAw(/👟/)],
  ["mvp", "👑", ["리그 MVP", "League MVP"], ["리그 MVP 수상", "League MVP award"], 3, () => hasAw(/👑/)],
  ["top3", "🥉", ["발롱도르 후보", "Ballon d'Or podium"], ["발롱도르 3위 안", "Top 3 in the Ballon d'Or"], 3, () => (S.career.ballonTop3 || 0) + (S.career.ballon || 0) >= 1],
  ["ballon", "🏅", ["발롱도르", "Ballon d'Or"], ["발롱도르 수상", "Win the Ballon d'Or"], 3, () => (S.career.ballon || 0) >= 1],
  ["ballon3", "💎", ["발롱도르 3회", "3 Ballon d'Ors"], ["발롱도르 3번 수상", "Win the Ballon d'Or 3 times"], 3, () => (S.career.ballon || 0) >= 3],
  ["promo", "⬆️", ["승격의 기쁨", "Promoted"], ["우리 팀 1부 승격", "Get promoted with your club"], 2, () => S.flags && S.flags.achPro],
  ["relg", "⬇️", ["쓴맛", "Bitter taste"], ["우리 팀 2부 강등", "Get relegated with your club"], 1, () => S.flags && S.flags.achRel],
  ["rv5", "⚔️", ["라이벌 킬러", "Rival slayer"], ["라이벌 상대 5승", "Beat your rival 5 times"], 2, () => S.h2h && S.h2h.w >= 5],
  ["rv15", "🗡️", ["영원한 승자", "Eternal winner"], ["라이벌 상대 15승", "Beat your rival 15 times"], 3, () => S.h2h && S.h2h.w >= 15],
  ["star5", "🌟", ["재능 ★5", "Talent ★5"], ["능력치 하나를 재능 ★5로", "Raise a stat to ★5 talent"], 1, () => Object.values(S.talent || {}).some((t) => t >= 5)],
  ["trans", "🌌", ["초월", "Transcend"], ["능력치 하나 초월 Ⅰ 도달", "Reach Transcend I on a stat"], 2, () => Object.values(S.trans || {}).some((t) => t >= 1)],
  ["trans3", "♾️", ["초월 Ⅲ", "Transcend III"], ["능력치 하나 초월 Ⅲ 도달", "Reach Transcend III on a stat"], 3, () => Object.values(S.trans || {}).some((t) => t >= 3)],
  ["caps20", "🎽", ["국가대표", "International"], ["A매치 20경기", "20 international caps"], 2, () => (S.career.caps || 0) >= 20],
  ["wc", "🌐", ["월드컵 무대", "World Cup stage"], ["월드컵 출전", "Play at a World Cup"], 2, () => (S.career.wc || []).length > 0],
  ["wcwin", "🏆", ["월드컵 우승", "World champion"], ["월드컵 우승", "Win the World Cup"], 3, () => (S.career.wc || []).some((x) => /🏆/.test(x))],
  ["goals3", "🎯", ["완벽한 시즌", "Perfect season"], ["감독 목표 전부 달성", "Clear all coach goals in a season"], 2, () => (S.career.goalsAll || 0) >= 1],
  ["cs10", "🧱", ["철벽", "The wall"], ["한 시즌 무실점 10경기", "10 clean sheets in a season"], 2, () => S.phase === "pro" && W && (W.p.me.s.cs || 0) >= 10],
  ["rich", "💰", ["10억 자산", "Big money"], ["돈 10억 모으기", "Save ₩1B"], 2, () => S.money >= 100000],
  ["icon", "👑", ["축구 아이콘", "Football icon"], ["명성 3800 달성", "Reach 3,800 fame"], 3, () => S.fame >= 3800],
  ["legend", "🏛️", ["전설의 은퇴", "Legendary farewell"], ["커리어 점수 1000점 이상으로 은퇴", "Retire with 1000+ career score"], 3, (c) => c.retire && typeof careerScore === "function" && careerScore() >= 1000],
];
const ACH_W = { 1: [2, 2], 2: [5, 5], 3: [12, 12] };   // [수당 배수, 명성]
function achAll() { return achRd(ACH_KEY, {}); }
function achCheck(ctx = {}) {
  if (!S || !S.career) return [];
  const got = achAll(), out = [];
  for (const [id, e, nm, , tier, fn] of ACH) {
    if (got[id]) continue;
    let ok = false; try { ok = !!fn(ctx); } catch { ok = false; }
    if (!ok) continue;
    got[id] = kstDay();
    const base = S.phase === "pro" && S.pro ? salaryOf(S.pro.league) : 15, [mx, fm] = ACH_W[tier];
    S.money += base * mx; S.fame += fm;
    out.push(`🏅 ${T("업적", "Achievement")}: ${e} ${T(nm[0], nm[1])} (💰 +${fmtMoney(base * mx)} · ⭐ +${fm})`);
    if (typeof track === "function") track("achievement", { id });
  }
  if (out.length) { achWr(ACH_KEY, got); if (Sfx.levelup) Sfx.levelup(); }
  if (typeof titleCheck === "function") out.push(...titleCheck({ html: !!ctx.r }));
  return out;
}
function achToast(ctx) { const o = achCheck(ctx); o.forEach((m, i) => setTimeout(() => toast(m, 3200), i * 1800)); o.forEach((m) => addLog(m)); return o; }
function achAfterMatch(r) { if (r && r.goals >= 3 && S.career) S.career.hat = (S.career.hat || 0) + 1; return [...goalsAfterMatch(), ...achCheck({ r })]; }
/* 못 딴 업적의 진행도 [지금, 목표] */
const ACH_PROG = {
  mom10: () => [cMom(), 10], mom50: () => [cMom(), 50], g50: () => [cG(), 50], g100: () => [cG(), 100], g200: () => [cG(), 200], g300: () => [cG(), 300],
  a50: () => [cA(), 50], a100: () => [cA(), 100], apps100: () => [cApps(), 100], apps300: () => [cApps(), 300], apps500: () => [cApps(), 500],
  ballon3: () => [S.career.ballon || 0, 3], caps20: () => [S.career.caps || 0, 20], rv5: () => [(S.h2h && S.h2h.w) || 0, 5], rv15: () => [(S.h2h && S.h2h.w) || 0, 15],
};
function progBar(f) {
  if (!f || !S || !S.career) return "";
  let v; try { v = f(); } catch { return ""; }
  const [c, t] = v; return `<span class="ttl-pg"><i style="width:${Math.min(100, Math.round(c / t * 100))}%"></i></span><small class="ttl-pn">${Math.min(c, t)} / ${t}</small>`;
}
function openAch() {
  const got = achAll(), n = ACH.filter((a) => got[a[0]]).length;
  const rows = ACH.map(([id, e, nm, ds, tier]) => `<div class="ach ${got[id] ? "on" : ""}"><i>${got[id] ? e : "🔒"}</i><div><b>${T(nm[0], nm[1])}</b><small>${T(ds[0], ds[1])}</small>${got[id] ? "" : progBar(ACH_PROG[id])}</div><em>${got[id] ? got[id].slice(5).replace("-", "/") : "★".repeat(tier)}</em></div>`).join("");
  modal({ title: `🏅 ${T("업적", "Achievements")} ${n}/${ACH.length}`, wide: true,
    html: `<p class="small">${T("기기 기록이라 새 선수로 해도 남아요. 처음 달성할 때 지금 선수에게 보상이 들어가요.", "Saved on this device across careers. Rewards go to your current player the first time.")}</p><div class="ach-list">${rows}</div>`,
    buttons: [{ label: T("닫기", "Close"), value: 1, cls: "btn-primary" }] });
}

/* ---------- 📅 출석 보상 ---------- */
async function dailyCheck() {
  if (!S || !(S.phase === "pro" || S.phase === "youth") || S.pending) return;
  const d = achRd(DAILY_KEY, {}), today = kstDay();
  if (d.last === today) return;
  const yest = kstDay(Date.now() - 86400e3);
  const streak = d.last === yest ? Math.min((d.streak || 0) + 1, 7) : 1;
  achWr(DAILY_KEY, { last: today, streak });
  const base = S.phase === "pro" && S.pro ? salaryOf(S.pro.league) : 15;
  const money = Math.round(base * (1 + streak * .5)), cond = 10 + streak * 2;
  S.money += money; S.cond = clamp(S.cond + cond, 0, 100);
  if (streak === 7) addMast(mainStatOf(S.pos), 3);
  addLog(`📅 ${T(`출석 ${streak}일째`, `Day ${streak} check-in`)} 💰 +${fmtMoney(money)}`);
  save(); renderMain();
  const days = [1, 2, 3, 4, 5, 6, 7].map((i) => `<span class="${i < streak ? "on" : i === streak ? "now" : ""}">${i === 7 ? "🎁" : i}</span>`).join("");
  await modal({ emoji: "📅", title: T(`출석 ${streak}일째!`, `Day ${streak} check-in!`),
    html: `<div class="daily">${days}</div><p>💰 +${fmtMoney(money)} · 🩹 ${T("컨디션", "Condition")} +${cond}${streak === 7 ? T(" · 🎁 주력 능력치 숙련 +3", " · 🎁 Main stat mastery +3") : ""}</p><p class="small">${T("매일 들어오면 7일까지 보상이 커져요. 하루 빠지면 1일째부터 다시 시작해요.", "Rewards grow for 7 days in a row. Miss a day and it restarts.")}</p>`,
    buttons: [{ label: T("받기", "Claim"), value: 1, cls: "btn-primary" }] });
  achToast();
}

/* ---------- 🎖️ 칭호 ----------
 * 커리어 기록으로 열리고(기기 기록), 선수마다 하나를 골라 달아요. 메인 화면 이름 옆 · 명예의 전당에 보여요 */
const TITLE_KEY = ACH_PFX + "titles";
const ssn = () => (S.career && S.career.seasons) || [];
const curS = () => (S.phase === "pro" && S.pro && S.pro.s) || null;
const meS = () => (S.phase === "pro" && typeof W !== "undefined" && W && W.p && W.p.me && W.p.me.s) || {};
const anySeason = (f) => ssn().some(f);
/* 리그 우승과 뛴 나라는 시즌 기록(리그 번호, 순위)으로 세요 → 언어와 상관없고 예전 저장의 우승도 그대로 인정돼요 */
const lgWon = (id) => anySeason((s) => s.league === id && s.rank === 1);
const euWon = () => [4, 5, 12, 13, 14].filter(lgWon).length;
const lgNats = () => { const l = ssn().filter((s) => s.apps > 0).map((s) => s.league); if (curS() && curS().apps > 0) l.push(S.pro.league); return new Set(l.filter((i) => LEAGUES[i]).map((i) => LEAGUES[i].nat)).size; };
/* 나라별 대표 칭호: 조건과 효과는 태극전사(taeguk)와 같고, id는 nt_나라예요 */
const NAT_TITLES = [
  ["jp", "푸른 사무라이", "Blue Samurai"], ["br", "삼바의 심장", "Heart of Samba"], ["ar", "탱고의 지휘자", "Tango Maestro"], ["es", "붉은 투우사", "Red Matador"],
  ["pt", "대항해의 선장", "Master Navigator"], ["en", "삼사자의 기사", "Three Lions Knight"], ["fr", "푸른 수탉", "Blue Rooster"], ["de", "강철 전차", "Steel Machine"],
  ["nl", "오렌지 폭풍", "Orange Storm"], ["it", "푸른 방패", "Azure Shield"], ["us", "별들의 대장", "Star-Spangled Captain"], ["mx", "아즈텍의 독수리", "Aztec Eagle"],
  ["sa", "초록 매", "Green Falcon"], ["ma", "아틀라스의 사자", "Atlas Lion"], ["ng", "슈퍼 이글", "Super Eagle"], ["cn", "황금 용", "Golden Dragon"],
];
const titleNat = (id) => id === "taeguk" ? "kr" : id.startsWith("nt_") ? id.slice(3) : null;
/* ---------- 전설 칭호 판정 (v2.14.0): 화면 문구가 아니라 시즌 번호와 기록으로 봐요 ---------- */
const topWin = (s) => s.rank === 1 && !!LEAGUES[s.league] && LEAGUES[s.league].div === 1;
/* 무패 우승: l(패배 수)과 gp(리그 경기 수)가 남은 시즌만 봐요. 절반 이상 출전해야 해요 */
const unbeaten = (s) => topWin(s) && s.l === 0 && s.gp > 0 && s.apps * 2 >= s.gp;
const UNB_N = 5, unbeatenN = () => ssn().filter(unbeaten).length;   // 한 선수 기록에서 세고, 연속이 아니어도 돼요
/* 대륙컵: cw(우승한 컵)가 있으면 그걸로, v2.14.0 전 시즌은 그 시즌 수상 목록의 컵 이름으로 봐요 */
const cupWonIn = (s) => Array.isArray(s.cw) ? s.cw.length > 0 : (s.awards || []).some((a) => Object.values(CUPS).some((c) => String(a).includes(c.name)));
/* 월드컵: wcW(우승한 시즌 번호). 예전 기록은 "4시즌 🏆 우승"처럼 시즌 번호와 🏆가 남아 있어요 */
const wcWonIn = (n) => (S.career.wcW || []).includes(n) || (S.career.wc || []).some((x) => /🏆/.test(x) && +(/\d+/.exec(x) || [])[0] === n);
const perfN = (s) => [topWin(s), cupWonIn(s), s.ballon === 1, wcWonIn(s.season)].filter(Boolean).length;
/* 세계 제패: 이 기기에서 키운 모든 선수가 우승한 1부 리그 번호를 모아요. 은퇴하거나 새 선수를 시작해도 남아요 */
const WK_KEY = ACH_PFX + "lgwon", WK_LG = [0, 1, 2, 3, 4, 5, 12, 13, 14, 18];
function wkWon() {
  const o = achRd(WK_KEY, null), ok = !!o && Array.isArray(o.w), had = ok ? o.w.filter((i) => WK_LG.includes(i)) : [], set = new Set(had);
  const add = (lg, rank) => { if (rank === 1 && WK_LG.includes(lg)) set.add(lg); };
  const addSeasons = (l) => { if (Array.isArray(l)) for (const s of l) if (s) add(s.league, s.rank); };
  if (!ok) {   // 처음 한 번: 이 기기의 명예의 전당(은퇴 선수)과 저장된 선수로 되살려요. 깨진 기록은 건너뛰어요
    let hof = []; try { hof = JSON.parse(localStorage.getItem(HOF_KEY)); } catch {}
    for (const e of Array.isArray(hof) ? hof : []) try { const d = typeof e.d === "string" ? JSON.parse(e.d) : e.d; for (const s of d.s) if (Array.isArray(s)) add(s[2], s[3]); } catch {}
    try { addSeasons(load().career.seasons); } catch {}
  }
  if (S && S.career) addSeasons(S.career.seasons);
  if (!ok || set.size !== had.length) achWr(WK_KEY, { w: [...set] });
  return set;
}
try { if (!achRd(WK_KEY, null)) wkWon(); } catch {}   // 업데이트 뒤 첫 실행: 새 선수를 시작해 저장이 덮이기 전에 되살려요
/* 주간 챔피언: 지난주 세계 랭킹 1위가 확정되면 online.js가 weekChamp()를 불러요. 주간 보상처럼 언어판이 같이 쓰는 기기 기록이에요 */
const WKCH_KEY = "w2-wkchamp";
function weekChamp(wk) {
  if (!achRd(WKCH_KEY, null)) achWr(WKCH_KEY, { wk });
  const got = achRd(TITLE_KEY, {}); if (got.weekchamp) return false;
  got.weekchamp = kstDay(); achWr(TITLE_KEY, got); localStorage.setItem(TITLE_NEW, "1");   // 선수가 없어도 열려요
  if (typeof track === "function") track("title", { id: "weekchamp" });
  return true;
}
/* 세계 랭킹 1위(worldno1, no1.js)는 영구 목록에 넣지 않고 볼 때마다 물어요 */
const no1Own = () => typeof no1Mine === "function" && no1Mine();
const ttlGot = () => { const g = achRd(TITLE_KEY, {}); delete g.worldno1; if (no1Own()) g.worldno1 = 1; return g; };
const ttlOn = () => (S && S.title && (S.title !== "worldno1" || no1Own()) ? S.title : "");   // 지금 화면에 보일 칭호
const TITLES = [
  ["sniper", "⚽", ["골잡이", "Goal Hunter"], ["리그 한 시즌 20골", "20 league goals in a season"], () => (curS() && curS().g >= 20) || anySeason((s) => s.g >= 20)],
  ["hatmac", "🎩", ["해트트릭 머신", "Hat-trick Machine"], ["해트트릭 5번", "5 hat-tricks"], () => (S.career.hat || 0) >= 5],
  ["machine", "💥", ["득점 기계", "Goal Machine"], ["통산 200골", "200 career goals"], () => cG() >= 200],
  ["wizard", "🪄", ["마법사", "The Wizard"], ["리그 한 시즌 10도움", "10 league assists in a season"], () => (curS() && curS().a >= 10) || anySeason((s) => s.a >= 10)],
  ["maker", "🎯", ["플레이메이커", "Playmaker"], ["통산 70도움", "70 career assists"], () => cA() >= 70],
  ["wall", "🧱", ["통곡의 벽", "The Great Wall"], ["한 시즌 무실점 12경기", "12 clean sheets in a season"], () => (meS().cs || 0) >= 12],
  ["tackle", "✂️", ["태클 장인", "Tackle Master"], ["한 시즌 태클 성공 35번", "35 tackles won in a season"], () => (meS().tc || 0) >= 35 || anySeason((s) => (s.tc || 0) >= 35)],
  ["dribble", "🏃", ["질주 본능", "Born to Run"], ["한 시즌 드리블 성공 45번", "45 dribbles in a season"], () => (meS().dc || 0) >= 45],
  ["biggame", "🌟", ["빅게임 플레이어", "Big Game Player"], ["대륙컵 통산 10골", "10 continental cup goals"], () => ssn().reduce((x, s) => x + ((s.cup && s.cup.g) || 0), 0) + ((S.pro && S.pro.cup && S.pro.cup.g) || 0) >= 10],
  ["ucl", "🏆", ["챔스의 사나이", "Mr. Champions"], ["챔피언스 컵 2번 우승", "Win the Champions Cup twice"], () => (S.career.trophies || []).filter((t) => t.endsWith(" " + CUPS.eu.name) && !t.includes(CUPS.as.name)).length >= 2],
  ["treble", "🥇", ["더블 크라운", "Double Crown"], ["한 시즌 리그와 대륙컵 동시 우승", "League and continental cup in one season"], () => { const t = S.career.trophies || []; const by = {}; for (const x of t) { const k = x.split(" ")[0]; (by[k] = by[k] || []).push(x); } return Object.values(by).some((a) => a.some((x) => /컵|Cup/.test(x)) && a.some((x) => !/컵|Cup/.test(x))); }],
  ["wchero", "🌍", ["월드컵 영웅", "World Cup Hero"], ["월드컵 우승", "Win the World Cup"], () => (S.career.wc || []).some((x) => /🏆/.test(x))],
  ["taeguk", "🇰🇷", ["태극전사", "Taegeuk Warrior"], ["한국 대표로 A매치 50경기", "50 caps for South Korea"], () => myNat() === "kr" && (S.career.caps || 0) >= 50],
  ...NAT_TITLES.map(([n, nm, en]) => ["nt_" + n, NATIONS[n].flag, [nm, en], [`${NATIONS[n].name} 대표로 A매치 50경기`, `50 caps for ${n === "us" || n === "nl" ? "the " : ""}${NATIONS[n].name}`], () => myNat() === n && (S.career.caps || 0) >= 50]),
  ["underdog", "🐺", ["언더독의 기적", "Underdog Miracle"], ["미국, 멕시코, 사우디, 모로코, 나이지리아, 중국 대표로 월드컵 우승", "Win the World Cup with the USA, Mexico, Saudi Arabia, Morocco, Nigeria or China"], () => ["us", "mx", "sa", "ma", "ng", "cn"].includes(myNat()) && (S.career.wc || []).some((x) => /🏆/.test(x))],
  ["conqueror", "🏰", ["유럽 정복자", "Conqueror of Europe"], ["스페인, 잉글랜드, 독일, 이탈리아, 프랑스 1부 중 3개국에서 우승", "Win the top tier in 3 of Spain, England, Germany, Italy and France"], () => euWon() >= 3],
  ["globe", "🗺️", ["세계 일주", "Around the World"], ["5개국 리그에서 뛰기 (1부와 2부는 같은 나라)", "Play in the leagues of 5 countries (both tiers count as one)"], () => lgNats() >= 5],
  ["desert", "🏜️", ["사막의 왕", "King of the Desert"], ["걸프 스타 리그 우승", "Win the Gulf Star League"], () => lgWon(18)],
  ["natural", "🛂", ["귀화 선수", "Naturalized"], ["유스와 다른 나라 대표로 월드컵 출전", "Play at a World Cup for a nation other than your youth country"], () => !!ORIGINS[S.origin] && ORIGINS[S.origin].nat !== myNat() && (S.career.wc || []).length > 0],
  ["oneclub", "💙", ["원클럽맨", "One-Club Man"], ["한 팀에서 10시즌", "10 seasons at one club"], () => { const s = ssn(); if (s.length < 10) return false; const c = {}; s.forEach((x) => (c[x.club] = (c[x.club] || 0) + 1)); return Math.max(...Object.values(c)) >= 10; }],
  ["journey", "✈️", ["저니맨", "Journeyman"], ["6개 팀 이상에서 뛰기", "Play for 6+ clubs"], () => new Set(S.career.clubs || []).size >= 6],
  ["bottom", "🪜", ["밑바닥부터", "From the Bottom"], ["2부에서 시작해 빅리그 우승", "Start in a second tier, win a big-league title"], () => { const s = ssn(); return s.length && LEAGUES[s[0].league] && LEAGUES[s[0].league].div === 2 && s.some((x) => x.rank === 1 && LEAGUES[x.league] && LEAGUES[x.league].tier >= 3); }],
  ["rvkill", "⚔️", ["라이벌 킬러", "Rival Killer"], ["라이벌전 20승", "Beat your rival 20 times"], () => S.h2h && S.h2h.w >= 20],
  ["rival", "🤝", ["영원한 맞수", "Eternal Rivals"], ["라이벌과 함께 발롱도르 3위 안 3번", "You and your rival both top 3 in the Ballon d'Or, 3 times"], () => ssn().filter((s) => s.ballon && s.ballon <= 3 && s.rv && s.rv.b && s.rv.b <= 3).length >= 3],
  ["king", "👑", ["왕 중의 왕", "King of Kings"], ["발롱도르 3번", "3 Ballon d'Or wins"], () => (S.career.ballon || 0) >= 3],
  ["late", "🐢", ["대기만성", "Late Bloomer"], ["27세 이후 첫 발롱도르", "First Ballon d'Or at 27+"], () => { const f = ssn().find((s) => s.ballon === 1); return !!f && f.age >= 27; }],
  ["prodigy", "⚡", ["신성", "Wonderkid"], ["21세 이하 발롱도르", "Ballon d'Or at 21 or younger"], () => ssn().some((s) => s.ballon === 1 && s.age <= 21)],
  ["iron", "🎖️", ["철인", "Iron Man"], ["통산 400경기", "400 career games"], () => cApps() >= 400],
  ["perfect", "🎯", ["완벽주의자", "Perfectionist"], ["감독 목표 전부 달성 5시즌", "Clear all coach goals in 5 seasons"], () => (S.career.goalsAll || 0) >= 5],
  ["beyond", "🌌", ["초월자", "Transcendent"], ["초월 Ⅲ 능력치 2개", "Two stats at Transcend III"], () => Object.values(S.trans || {}).filter((t) => t >= 3).length >= 2],
  ["bad", "😈", ["악동", "Bad Boy"], ["한 시즌 퇴장 3번", "3 red cards in a season"], () => (meS().rc || 0) >= 3],
  ["holiday", "🎄", ["연말의 주인공", "Holiday Star"], ["연말 이벤트(12/20~1/3) 시즌 결산에서 연말 특별상", "Win the Holiday Special Award (Dec 20 - Jan 3)"], () => S.flags && S.flags.holiday],
  ["dynasty", "👨‍👦", ["축구 명가", "Football Dynasty"], ["은퇴한 선수의 2세로 커리어 시작", "Start a career as a retired player’s child"], () => (S.gen || 1) >= 2],
  ["lny", "🧧", ["복 많이 받는 선수", "Lucky New Year"], ["설날 이벤트에서 복주머니 3일 받기", "Collect the lucky bag on 3 days of the Lunar New Year event"], () => S.flags && S.flags.lny && S.flags.lny.n >= 3],
  ["santa", "🎅", ["산타의 선물", "Santa’s Gift"], ["크리스마스 이벤트에서 선물 상자 5일 받기", "Open the Christmas gift box on 5 days"], () => S.flags && S.flags.xmas && S.flags.xmas.n >= 5],
  ["fever", "🔥", ["피버 레전드", "Fever Legend"], ["피버 중에 발롱도르", "Win the Ballon d'Or during a Fever"], () => S.flags && S.flags.feverBallon],
  ["h5partner", "🤝", ["후원 파트너", "Sponsorship Partner"], ["한 커리어에서 선택형 광고 보상 100회 수령", "Claim 100 optional ad rewards in one career"], () => W2Reward.sponsorCount() >= 100],
  ["weekchamp", "👑", ["주간 챔피언", "Weekly Champion"], ["세계 주간 랭킹(모든 나라 합산)에서 최종 1위", "Finish #1 in a weekly world ranking (all countries combined)"], () => !!achRd(WKCH_KEY, null)],
  ["invincible", "🛡️", ["무패의 전설", "The Invincible"], ["한 선수로 1부 리그 무패 우승 5번 (시즌마다 절반 이상 출전)", "Win 5 unbeaten top-tier league titles with one player (playing at least half the games each season)"], () => unbeatenN() >= UNB_N],
  ["euslam", "🏰", ["유럽 그랜드슬램", "European Grand Slam"], ["한 선수로 스페인, 잉글랜드, 독일, 이탈리아, 프랑스 1부 모두 우승", "Win the top tier in Spain, England, Germany, Italy and France with one player"], () => euWon() >= 5],
  ["perfyear", "🌠", ["완벽한 한 해", "The Perfect Year"], ["한 시즌에 1부 리그, 대륙컵, 발롱도르, 월드컵 모두 차지", "Win a top-tier league, a continental cup, the Ballon d'Or and the World Cup in one season"], () => anySeason((s) => perfN(s) === 4)],
  ["worldking", "🌐", ["세계 제패", "World Conqueror"], ["10개국 1부 리그 모두 우승 (이 기기에서 키운 선수들의 우승을 합쳐요)", "Win the top tier in all 10 countries (titles from every player on this device count)"], () => wkWon().size >= WK_LG.length],
];
/* 칭호 효과: 달고 있는 칭호 하나만 적용돼요 (주간 보상보다 작게) */
const allTr = (v) => Object.fromEntries(STAT_KEYS.map((k) => [k, v]));   // 모든 훈련
const TITLE_FX = {
  // 1단계 일반
  sniper: { tr: { sho: .08 } }, wizard: { tr: { pas: .08 } }, dribble: { tr: { dri: .08 } }, tackle: { tr: { def: .08 } }, wall: { tr: { def: .08 }, inj: -.1 },
  hatmac: { goalFame: 1 }, maker: { tr: { pas: .04 }, money: .1 }, journey: { offer: 1 }, globe: { fame: .05, offer: 1 }, natural: { trust: -.5 }, bad: { fame: .15, trust: .5 },
  dynasty: { fame: .1, mast: .03 }, holiday: { fame: .03, money: .1 }, lny: { money: .1, mast: .03 }, santa: { mast: .1 }, h5partner: { money: .1 }, taeguk: { fame: .1 },
  // 2단계 어려움
  machine: { tr: { sho: .08 }, money: .12 }, iron: { tr: { sta: .08 }, inj: -.3 }, biggame: { fame: .12, goalFame: 1 }, treble: { fame: .12, money: .12 }, ucl: { fame: .15, money: .08 },
  rvkill: { rvRt: .3 }, rival: { fame: .12, rvRt: .2 }, oneclub: { mast: .1, trust: -.5 }, perfect: { tr: allTr(.04), trust: -.5 }, bottom: { money: .12, offer: 1 },
  desert: { money: .2 }, late: { mast: .15 }, fever: { fame: .1, fever: .2 },
  // 3단계 매우 어려움
  wchero: { fame: .2, goalFame: 1 }, king: { fame: .2, money: .12 }, prodigy: { tr: { spd: .12, dri: .12 } }, beyond: { tr: allTr(.04), mast: .2 }, underdog: { fame: .2, trust: -.5 }, conqueror: { money: .2, offer: 1 }, weekchamp: { fame: .15, mast: .15 },
  // 4단계 전설
  invincible: { tr: allTr(.08), inj: -.4, trust: -.5 }, euslam: { tr: allTr(.08), money: .3, offer: 2 }, perfyear: { tr: allTr(.1), mast: .25, goalFame: 2 }, worldking: { tr: allTr(.1), fame: .3, money: .3 },
};
/* 칭호 단계: 여기 없으면 1단계 일반이에요 */
const TITLE_TIER = { machine: 2, iron: 2, biggame: 2, treble: 2, ucl: 2, rvkill: 2, rival: 2, oneclub: 2, perfect: 2, bottom: 2, desert: 2, late: 2, fever: 2,
  wchero: 3, king: 3, prodigy: 3, beyond: 3, underdog: 3, conqueror: 3, weekchamp: 3, invincible: 4, euslam: 4, perfyear: 4, worldking: 4 };
const titleTier = (id) => (Object.prototype.hasOwnProperty.call(TITLE_TIER, id) && TITLE_TIER[id]) || 1;
const ttlLg = (id) => titleTier(id) === 4 ? " ttl-lg" : "";   // 전설 칭호 금색 꾸밈
for (const [n] of NAT_TITLES) TITLE_FX["nt_" + n] = { fame: .1 };
let _tfxC = { id: null, t: 0, v: {} };
function titleFx() { if (typeof S === "undefined" || !S || !S.title) return {}; const now = Date.now(); if (_tfxC.id === S.title && now - _tfxC.t < 2000) return _tfxC.v; const got = ttlGot(); _tfxC = { id: S.title, t: now, v: got[S.title] ? (TITLE_FX[S.title] || {}) : {} }; return _tfxC.v; }
const tfx = (k) => titleFx()[k] || 0;
function titleFxText(id) {
  const x = TITLE_FX[id] || {}, o = [];
  const tv = x.tr ? Object.values(x.tr) : [];
  if (tv.length === STAT_KEYS.length && tv.every((v) => v === tv[0])) o.push(T(`모든 훈련 +${Math.round(tv[0] * 100)}%`, `All training +${Math.round(tv[0] * 100)}%`));
  else if (x.tr) for (const [k, v] of Object.entries(x.tr)) o.push(T(`${STAT_NAME[k]} 훈련 +${Math.round(v * 100)}%`, `${STAT_NAME[k]} training +${Math.round(v * 100)}%`));
  if (x.fame) o.push(T(`명성 +${Math.round(x.fame * 100)}%`, `Fame +${Math.round(x.fame * 100)}%`));
  if (x.money) o.push(T(`수당 +${Math.round(x.money * 100)}%`, `Match fees +${Math.round(x.money * 100)}%`));
  if (x.inj) o.push(T(`부상 위험 ${Math.round(x.inj * 100)}%`, `Injury risk ${Math.round(x.inj * 100)}%`));
  if (x.trust < 0) o.push(T("감독 신뢰 하락 절반", "Coach trust losses halved"));
  if (x.trust > 0) o.push(T(`감독 신뢰 하락 +${Math.round(x.trust * 100)}%`, `Coach trust losses +${Math.round(x.trust * 100)}%`));
  if (x.offer) o.push(T(`이적 제안 +${x.offer}`, `Transfer offers +${x.offer}`));
  if (x.rvRt) o.push(T(`라이벌전 평점 +${x.rvRt}`, `Rating +${x.rvRt} vs your rival`));
  if (x.mast) o.push(T(`숙련 +${Math.round(x.mast * 100)}%`, `Mastery +${Math.round(x.mast * 100)}%`));
  if (x.fever) o.push(T(`피버 효과 +${Math.round(x.fever * 100)}%`, `Fever bonuses +${Math.round(x.fever * 100)}%`));
  if (x.note) o.push(x.note);
  if (x.goalFame) o.push(T(`골 넣은 경기 명성 +${x.goalFame}`, `+${x.goalFame} fame when you score`));
  return o.join({ zh: "，", ja: "、" }[window.W2_LANG] || ", ");
}
/* 못 딴 칭호의 진행도 [지금, 목표] */
const maxSeason = (k, cur) => Math.max(cur || 0, ...ssn().map((s) => s[k] || 0));
const TITLE_PROG = {
  sniper: () => [maxSeason("g", curS() && curS().g), 20], hatmac: () => [S.career.hat || 0, 5], machine: () => [cG(), 200],
  wizard: () => [maxSeason("a", curS() && curS().a), 10], maker: () => [cA(), 70], wall: () => [meS().cs || 0, 12],
  tackle: () => [maxSeason("tc", meS().tc), 35], dribble: () => [meS().dc || 0, 45],
  biggame: () => [ssn().reduce((x, s) => x + ((s.cup && s.cup.g) || 0), 0) + ((S.pro && S.pro.cup && S.pro.cup.g) || 0), 10],
  ucl: () => [(S.career.trophies || []).filter((t) => t.endsWith(" " + CUPS.eu.name) && !t.includes(CUPS.as.name)).length, 2],
  taeguk: () => [myNat() === "kr" ? S.career.caps || 0 : 0, 50],
  invincible: () => [unbeatenN(), UNB_N], euslam: () => [euWon(), 5], perfyear: () => [Math.max(0, ...ssn().map(perfN)), 4], worldking: () => [wkWon().size, WK_LG.length],
  conqueror: () => [euWon(), 3], globe: () => [lgNats(), 5], journey: () => [new Set(S.career.clubs || []).size, 6], rvkill: () => [(S.h2h && S.h2h.w) || 0, 20],
  oneclub: () => { const c = {}; ssn().forEach((x) => (c[x.club] = (c[x.club] || 0) + 1)); return [Math.max(0, ...Object.values(c)), 10]; },
  rival: () => [ssn().filter((s) => s.ballon && s.ballon <= 3 && s.rv && s.rv.b && s.rv.b <= 3).length, 3], king: () => [S.career.ballon || 0, 3],
  iron: () => [cApps(), 400], perfect: () => [S.career.goalsAll || 0, 5], beyond: () => [Object.values(S.trans || {}).filter((t) => t >= 3).length, 2], bad: () => [meS().rc || 0, 3],
  h5partner: () => [W2Reward.sponsorCount(), 100],
  lny: () => [(S.flags && S.flags.lny && S.flags.lny.n) || 0, 3],
  santa: () => [(S.flags && S.flags.xmas && S.flags.xmas.n) || 0, 5],
};
for (const [n] of NAT_TITLES) TITLE_PROG["nt_" + n] = () => [myNat() === n ? S.career.caps || 0 : 0, 50];
/* 못 딴 전설 칭호: 아직 우승 못 한 나라 */
function titleLeft(id) {
  const l = id === "worldking" ? WK_LG.filter((i) => !wkWon().has(i)) : id === "euslam" ? [4, 5, 12, 13, 14].filter((i) => !lgWon(i)) : [];
  return l.length ? `<small class="ttl-left">${T("남은 나라", "Remaining")}: ${l.map((i) => `<span>${natTag(LEAGUES[i].nat)}</span>`).join(" ")}</small>` : "";
}
const TITLE_NEW = ACH_PFX + "titles-new";
/* 나라 칭호는 지금 선수의 나라와 이미 딴 것만 보여요 */
const shownTitles = got => TITLES.filter(([id]) => { const n = titleNat(id); return !n || got[id] || n === myNat(); }).filter(([id]) => id !== "h5partner" || got[id] || (typeof W2Reward !== "undefined" && W2Reward.sponsorVisible()));
function titleName(id) { const t = TITLES.find((x) => x[0] === id); return t ? `${t[1]} ${T(t[2][0], t[2][1])}` : ""; }
function titleTag() {
  if (!S) return "";
  const dot = localStorage.getItem(TITLE_NEW) ? `<i class="ttl-dot"></i>` : "";
  if (ttlOn()) return `<span class="ttl ttl-btn${ttlLg(S.title)}" data-ttl-open="1" role="button">${titleName(S.title)}${dot}</span>`;
  const got = ttlGot(), list = shownTitles(got), n = list.filter((t) => got[t[0]]).length;
  return `<span class="ttl ttl-btn ttl-none" data-ttl-open="1" role="button">🎖️ ${T("칭호", "Titles")} ${n}/${list.length}${dot}</span>`;
}
/* 메인 칭호 칸 · 결과 화면 "달기" 버튼 */
document.addEventListener("click", (ev) => {
  const op = ev.target.closest && ev.target.closest("[data-ttl-open]");
  if (op) { ev.stopPropagation(); openTitles(); return; }
  const eq = ev.target.closest && ev.target.closest("[data-ttl-eq]");
  if (eq && S) { S.title = eq.dataset.ttlEq; save(); eq.outerHTML = `<span class="ttl-eqd">${T("✅ 장착 중", "✅ Equipped")}</span>`; }
});
function titleCheck(opt = {}) {
  if (!S || !S.career) return [];
  const got = achRd(TITLE_KEY, {}), out = [];
  for (const [id, e, nm, , fn] of TITLES) {
    if (got[id] || id === "worldno1" || (opt.only && opt.only !== id)) continue;
    let ok = false; try { ok = !!fn(); } catch { ok = false; }
    if (!ok) continue;
    got[id] = kstDay();
    if (!S.title) S.title = id;
    localStorage.setItem(TITLE_NEW, "1");
    out.push(`🎖️ ${T("칭호 획득", "New title")}: ${e} ${T(nm[0], nm[1])}${opt.html ? ` <small class="ttl-fx">${titleFxText(id)}</small> ${S.title === id ? `<span class="ttl-eqd">${T("✅ 장착 중", "✅ Equipped")}</span>` : `<button class="ttl-eq" data-ttl-eq="${id}">${T("달기", "Equip")}</button>`}` : ""}`);
    if (typeof track === "function") track("title", { id });
  }
  if (out.length) achWr(TITLE_KEY, got);
  return out;
}
function openTitles() {
  if (typeof no1Check === "function") no1Check().then((ch) => { const m = document.getElementById("modal"); if (ch && m && !m.hidden && m.querySelector(".ttl-row")) openTitles(); });
  if (typeof W2Reward !== "undefined" && W2Reward.sponsorCount() >= 100 && titleCheck({ only: "h5partner" }).length) save();
  localStorage.removeItem(TITLE_NEW);
  const got = ttlGot(), list = shownTitles(got), n = list.filter((t) => got[t[0]]).length;
  const prog = (id) => progBar(TITLE_PROG[id]) + (S && S.career ? titleLeft(id) : "");
  const row = ([id, e, nm, ds]) => `<button class="ach ttl-row${ttlLg(id)} ${got[id] ? "on" : ""} ${ttlOn() === id ? "eq" : ""}" data-ttl="${got[id] ? id : ""}"><i>${got[id] ? e : "🔒"}</i><div><b>${T(nm[0], nm[1])}</b><small>${T(ds[0], ds[1])}</small><small class="ttl-fx">✨ ${titleFxText(id)}</small>${got[id] ? "" : prog(id)}</div><em>${ttlOn() === id ? T("장착 중", "Equipped") : got[id] ? T("달기", "Equip") : ""}</em></button>`;
  const TIER_NM = [T("일반", "Common"), T("어려움", "Hard"), T("매우 어려움", "Very hard"), T("전설", "Legend")];
  const rows = [4, 3, 2, 1].map((t) => { const g = list.filter((x) => titleTier(x[0]) === t); return g.length ? `<p class="ttl-tier t${t}"><b>${TIER_NM[t - 1]}</b> ${g.filter((x) => got[x[0]]).length}/${g.length}</p>${g.map(row).join("")}` : ""; }).join("");
  modal({ title: `🎖️ ${T("칭호", "Titles")} ${n}/${list.length}`, wide: true,
    html: `<p class="small">${T("열린 칭호를 눌러 내 선수에게 달아요. 달고 있는 칭호 하나의 효과(✨)가 적용돼요. 메인 화면과 명예의 전당에 보이고, 칭호는 기기에 남아서 새 선수도 쓸 수 있어요.", "Tap an unlocked title to equip it. Only the equipped title's effect (✨) applies. It shows on the main screen and in the Hall of Fame, and titles stay on this device for future players.")}</p><div class="ach-list">${rows}</div>`,
    buttons: [{ label: T("칭호 떼기", "Remove title"), value: "off" }, { label: T("닫기", "Close"), value: 1, cls: "btn-primary" }] }).then((v) => { if (v === "off" && S) { S.title = null; save(); renderMain(); } });
  setTimeout(() => document.querySelectorAll("#modal [data-ttl]").forEach((b) => b.onclick = () => { if (!b.dataset.ttl || !S) return; S.title = b.dataset.ttl; save(); if (typeof renderMain === "function" && document.getElementById("scr-main").classList.contains("active")) renderMain(); openTitles(); }), 0);
}
/* 켤 때: 다른 언어판에서 이미 딴 주간 챔피언과, 아직 안 쓴 1위 보상을 인정해요 */
try { const c = achRd(WKCH_KEY, null), L = achRd("w2-legacy", []), u = Array.isArray(L) && L.find((x) => x && x.rank === 1); if (c || u) weekChamp((c || u).wk); } catch {}
