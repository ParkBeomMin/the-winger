/* 더 윙어 2 : 라이벌 - 게임 본체 */
"use strict";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "w2en-save-v1", HOF_KEY = "w2en-hof-v1", TIP_KEY = "w2en-tips";
const SET = JSON.parse(localStorage.getItem("w2-set") || "{}");
const saveSet = () => { try { localStorage.setItem("w2-set", JSON.stringify(SET)); } catch {} };
let S = null, busy = false;

const YOUTH_OPP = [["Cheonghae Youth", "#2b7bd6", "#fff"], ["Bukhang Youth", "#222", "#ffd23f"], ["Donglim Academy", "#7a2b4a", "#fff"],
                   ["Seogang Youth", "#e4572e", "#fff"], ["Libera Youth", "#0b5b3a", "#fff"], ["Port Valley Academy", "#5a2a82", "#ffd23f"]];
const DIFF = {
  easy: { name: "Easy", train: 1.15, inj: .6, rival: .92, offer: 3, shot: 1.2, mult: .8 },
  normal: { name: "Normal", train: 1, inj: 1, rival: 1, offer: 0, shot: 1, mult: 1 },
  hard: { name: "Hard", train: .88, inj: 1.3, rival: 1.08, offer: -2, shot: .88, mult: 1.2 },
};
const DF = () => DIFF[(S && S.diff) || "normal"];

/* ---------- 기본 계산 ---------- */
function ovrOf(stats, pos) { const w = POS[pos].w; let s = 0; for (const k in w) s += stats[k] * w[k]; return s; }
const OVR = () => Math.round(ovrOf(S.stats, S.pos));
const ROVR = () => Math.round(ovrOf(S.rival.stats, S.rival.pos));
const talentMul = (stars) => .7 + stars * .15;
const starStr = (n) => "★".repeat(n) + "☆".repeat(5 - n);
function randomName(origin) {
  return origin === "kr" ? pick(KR_GIVEN) + " " + pick(KR_SUR) : origin === "cn" ? cnName() : NAME_POOL[origin] ? pick(NAME_POOL[origin][0]) + " " + pick(NAME_POOL[origin][1]) : pick(EU_FIRST) + " " + pick(EU_LAST);
}
/* 내 선수 이름 추천: 고른 국적의 이름. 랭킹에 12자까지만 올라가서 그 안에서 골라요 */
function myName(nat) { let b = randomName(nat); for (let i = 0; i < 60 && b.length > 12; i++) { const n = randomName(nat); if (n.length < b.length) b = n; } return b; }
/* 국적을 바꿔요. 이름을 직접 정하지 않았으면 이름도 그 나라에 맞춰요 */
function setNat(n) { C.nat = n; if (!C.nameSet) C.name = myName(n); }
function rollStats(pos) {
  const st = {}, tal = {};
  for (const k of STAT_KEYS) { st[k] = randi(26, 36); tal[k] = rollTalent(); }
  const top = Object.entries(POS[pos].w).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
  top.forEach((k) => { st[k] += randi(6, 10); });
  if (!STAT_KEYS.some((k) => tal[k] >= 4)) tal[pick(top)] = 4;
  return { stats: st, talent: tal };
}
function relLabel(rel) {
  return rel <= -40 ? "😡 Nemesis" : rel <= -10 ? "😒 Wary rival" : rel < 10 ? "⚔️ Rival" : rel < 40 ? "🤝 Friendly Rival" : "🫂 Brothers on the Pitch";
}
function fmtMoney(m) { return m >= 100 ? "₩" + (m / 100).toFixed(m >= 1000 ? 0 : 1) + "M" : "₩" + Math.round(m * 10) + "K"; }
function formStr(f) { return f >= 2 ? "🔥 Peak" : f === 1 ? "😊 Good" : f === 0 ? "😐 Neutral" : f === -1 ? "😓 Poor" : "🥶 Awful"; }
function myKit() { return S.phase === "pro" ? S.pro.kit : ORIGINS[S.origin].kit; }
function rivalKit() {
  if (S.rival.club) { const c = clubData(S.rival.league, S.rival.club); if (c) return [c[2], c[3]]; }
  return ORIGINS[S.rival.origin].kit;
}
function clubData(lg, name) { return LEAGUES[lg].clubs.find((c) => c[0] === name); }

/* ---------- 저장 ---------- */
/* 저장은 같은 순간에 여러 번 불려도 한 번만 써요(1MB 가까운 세이브라 폰에서 무거워요). 화면을 떠날 때는 바로 써요 */
let saveTimer = 0;
function save() { if (!S) return; S._ts = Date.now(); if (!saveTimer) saveTimer = setTimeout(flushSave, 0); }
function flushSave() { clearTimeout(saveTimer); saveTimer = 0; if (!S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); saveOk(); } catch (e) { saveFail(e); } if (typeof cloudAuto === "function") cloudAuto(); }
/* 저장이 안 되면 조용히 넘기지 않고 알려요. 계속 실패해도 10분에 한 번만, 다시 저장되면 바로 사라져요 (v2.13.0) */
let saveWarnAt = 0;
function saveOk() { const b = saveWarnAt && document.getElementById("save-warn"); if (b) b.hidden = true; }
function saveFail(e) {
  const now = Date.now(); if (saveWarnAt && now - saveWarnAt < 6e5) return; saveWarnAt = now;
  const full = e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22);
  let b = document.getElementById("save-warn");
  if (!b) { b = document.createElement("div"); b.id = "save-warn"; b.setAttribute("role", "alert"); document.body.appendChild(b); }
  b.innerHTML = `<b>⚠️ ${T("저장하지 못했어요", "Could not save")}</b><p>${full ? T("브라우저 저장 공간이 꽉 찼어요. 창을 닫으면 마지막 저장 뒤의 진행은 사라져요. 다른 언어판에서 안 쓰는 커리어를 새로 시작하면 공간이 생겨요.", "Your browser storage is full. If you close the page, progress since the last save is lost. Starting over an unused career in another language version frees up space.") : T("브라우저가 저장을 막았어요. 창을 닫으면 마지막 저장 뒤의 진행은 사라져요. 시크릿 창이라면 일반 창에서 해 주세요.", "Your browser blocked saving. If you close the page, progress since the last save is lost. If this is a private window, use a normal one.")}</p><button class="btn btn-primary sm" type="button">${T("알겠어요", "Got it")}</button>`;
  b.querySelector("button").onclick = () => { b.hidden = true; };
  b.hidden = false;
}
addEventListener("pagehide", () => { if (saveTimer) flushSave(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && saveTimer) flushSave(); });
const oldClub = (s) => typeof clubFix === "function" ? clubFix(s) : s;   // 옛 구단 이름 (avatar.js)
function load() { try { return JSON.parse(oldClub(localStorage.getItem(SAVE_KEY))); } catch { return null; } }

/* ---------- 화면 / 모달 / 토스트 ---------- */
/* 로딩: 화면을 어둡게 하고 가운데에 엠블럼이 흘러가고 내 선수가 공을 몰고 달려요.
 * 무거운 계산 중에도 멈추지 않게 transform 애니메이션(CSS)만 써요. 다음 창(modal)이나 이적 화면이 뜨면 자동으로 꺼져요 */
function loadingOn(text) {
  let el = document.getElementById("loading");
  if (!el) { el = document.createElement("div"); el.id = "loading"; document.body.appendChild(el); }
  const pool = Object.keys(CREST_ID).filter((n) => CREST_READY.has(CREST_ID[n])).sort(() => Math.random() - .5).slice(0, 9);
  const strip = pool.map((n) => `<span>${crestHTML(n, 40)}</span>`).join("");
  el.innerHTML = `<div class="ld-box"><div class="ld-crests"><div class="ld-strip">${strip}${strip}</div></div>
    <div class="ld-run"><div class="ld-runner"><i class="ld-av"></i><b class="ld-ball">⚽</b></div></div>
    <p class="ld-txt">${text}<em>.</em><em>.</em><em>.</em></p></div>`;
  const av = el.querySelector && el.querySelector(".ld-av");
  if (av) { try { if (S && S.look) av.appendChild(avatarCanvas(S.look, myKit(), 40)); } catch { av.textContent = "🏃"; } }
  el.hidden = false;
  // 화면에 한 번 그려질 때까지 기다려요. 백그라운드 탭처럼 그리기가 멈춰도 0.15초 뒤엔 넘어가요
  return new Promise((r) => { let done = false; const fin = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(fin, 30))); setTimeout(fin, 150); });
}
function loadingOff() { const el = document.getElementById("loading"); if (el) el.hidden = true; }
function show(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === id));
  window.scrollTo(0, 0);
  if (typeof Bgm !== "undefined") Bgm.set(id === "scr-match" ? "match" : "menu");
  if (typeof feverTick === "function") feverTick();
  if (typeof adBanner === "function") adBanner(id);
}
/* ---------- 저절로 뜨는 창의 순서 (v2.20.0) ----------
 * 1. 창은 한 번에 하나. 저절로 뜨는 창은 열려 있는 창을 덮지 않고 줄을 서요
 * 2. 누른 창과 게임 진행 창(modal을 바로 부름)이 먼저예요. 떠 있던 자동 창을 덮으면 그 창은 나중에 다시 떠요
 * 3. 자동 창 순서는 POP_ORDER: 선수 옮기기 > 받은 보상 > 출석 > 피버
 * 4. 자동 창은 시작 화면과 메인 화면이 비었을 때만 떠요. 경기, 결산, 이적 화면에서는 기다려요
 * 5. 설치 권유는 맨 뒤: 기다리는 창이 있거나 1분 안에 자동 창이 떴으면 이번 시즌은 건너뛰고 횟수도 안 써요 (popCalm)
 * 새 자동 창은 modal을 바로 부르지 말고 popup(종류, () => modal({...}))로 띄워요 */
const POP_ORDER = ["bring", "heir", "week", "gift", "daily", "fever"], POP_MAIN = ["heir", "gift", "daily"], POP_CALM = 60000;
let popQ = [], popCur = null, popBox = null, popBack = null, popSync = false, popIdle = 0, popAt = 0;
const popRank = (k) => (POP_ORDER.indexOf(k) + 1) || 99;
function popup(k, run) {
  if ((popCur && popCur.k === k) || popQ.some((x) => x.k === k)) return;
  popQ.push({ k, run }); popQ.sort((a, b) => popRank(a.k) - popRank(b.k));
}
/* 지금 자동 창을 띄워도 되는 화면: "title" | "main" | "" */
function popPlace() {
  if (document.hidden || busy || !$("modal").hidden) return "";
  const at = ["title", "main"].find((x) => $("scr-" + x).classList.contains("active")); if (!at) return "";
  if (at === "main" && (!S || ["season", "cups", "offers"].includes(S.pending))) return "";
  const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);   // 이벤트 화면이나 로딩에 가려졌으면 기다려요
  return top && $("scr-" + at).contains(top) ? at : "";
}
const popOpen = (run) => { popSync = true; try { return run(); } finally { popSync = false; } };
async function popTick() {
  if (!popBack && (popCur || !popQ.length)) { popIdle = 0; return; }
  const at = popPlace(), i = popBack ? 0 : popQ.findIndex((x) => at === "main" || !POP_MAIN.includes(x.k));
  popIdle = at && i >= 0 ? popIdle + 1 : 0; if (popIdle < 2) return;   // 두 번 연속 비어 있을 때만
  popIdle = 0;
  if (popBack) { const b = popBack; popBack = null; popOpen(() => modal(b.o)).then(b.resolve); return; }
  popCur = popQ.splice(i, 1)[0];
  try { await popOpen(popCur.run); } catch (e) { console.warn("popup", e); } finally { popCur = null; }
}
const popCalm = () => !popCur && !popQ.length && $("modal").hidden && Date.now() - popAt >= POP_CALM;
setInterval(popTick, 300);
function modal({ emoji = "", title = "", html = "", buttons = [{ label: "OK", value: true, cls: "btn-primary" }], wide = false, img = "", grid = false }) {
  const o = arguments[0];
  return new Promise((resolve) => {
    const m = $("modal"), auto = popSync;
    if (popBox) { if (!m.hidden && m.firstElementChild === popBox.box) popBack = popBox; popBox = null; }   // 자동 창을 덮으면 나중에 다시 띄워요
    loadingOff();
    // 이미 떠 있는 창을 다시 그리면(탭 전환 등) 깜빡이지 않게: 애니메이션 없이, 스크롤 위치 유지
    const keep = !m.hidden && m.querySelector(".mbox");
    const prevTop = keep ? m.querySelector(".mbox").scrollTop : 0, prevLeft = keep ? [...m.querySelectorAll(".seg")].map((s) => s.scrollLeft) : [];
    m.innerHTML = `<div class="mbox ${wide ? "wide" : ""}">${img ? `<img class="m-img" src="${img}" alt="" />` : emoji ? `<div class="m-emoji">${emoji}</div>` : ""}${title ? `<h3>${title}</h3>` : ""}<div class="m-html">${html}</div>
      <div class="m-btns${grid ? " grid" : ""}">${buttons.map((b, i) => `<button class="btn ${b.cls || "btn-ghost"}" data-i="${i}">${b.label}${b.hint ? `<small>${b.hint}</small>` : ""}</button>`).join("")}</div></div>`;
    m.hidden = false;
    if (auto) { popBox = { box: m.firstElementChild, o, resolve }; popAt = Date.now(); }
    if (keep) { const bx = m.querySelector(".mbox"); bx.classList.add("still"); bx.scrollTop = prevTop; m.querySelectorAll(".seg").forEach((s, i) => { if (prevLeft[i]) s.scrollLeft = prevLeft[i]; }); }
    m.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { Sfx.tap(); m.hidden = true; m.innerHTML = ""; resolve(buttons[+b.dataset.i].value); });
  });
}
let toastTimer = null;
function toast(msg, ms = 2600) {
  const t = $("toast"); t.innerHTML = msg; t.hidden = false; t.onclick = () => (t.hidden = true);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.hidden = true), ms);
}
/* 처음 한 번만 뜨는 코치 한마디 — 시스템을 한꺼번에 설명하지 않고 필요할 때 하나씩 */
function tip(id, text) {
  const seen = JSON.parse(localStorage.getItem(TIP_KEY) || "{}");
  if (seen[id]) return Promise.resolve();
  seen[id] = 1; try { localStorage.setItem(TIP_KEY, JSON.stringify(seen)); } catch {}
  // 줄(<br/>)과 문장 끝마다 한 칸씩 나눠 카드 목록으로 보여줘요 (가운데 정렬 긴 문단은 폰에서 읽기 힘듦)
  const items = text.split(/<br\s*\/?>/).map(s => s.trim()).filter(Boolean)
    .flatMap(s => s.split(/(?<=[.!?。])\s+(?=\S)/)).map(s => s.trim()).filter(Boolean);
  return modal({ emoji: "🧑‍🏫", title: "Coach's Tip", html: `<ul class="tip-list">${items.map(s => `<li>${s}</li>`).join("")}</ul>`, buttons: [{ label: "Got it", value: 1, cls: "btn-primary" }] });
}
function addLog(msg) {
  const when = S.phase === "youth" ? `Year ${S.year} · Month ${S.month}` : `Season ${S.pro.season} R${Math.min(S.pro.round + 1, ROUNDS)}`;
  S.log.unshift(`<span>${when}</span> ${msg}`); if (S.log.length > 40) S.log.length = 40;
}

/* ---------- 타이틀 ---------- */
function initTitle() {
  if (saveTimer) flushSave();
  const sv = load();
  $("btn-continue").hidden = !sv || sv.phase === "retired";
  if (sv && sv.phase !== "retired") {
    $("btn-continue").innerHTML = `Continue <small>${esc(sv.name)} · ${sv.phase === "youth" ? `Youth Year ${sv.year}` : `${sv.pro.club} Season ${sv.pro.season}`}</small>`;
  }
  // 이어할 진행이 있으면 이어하기가 주 버튼, 새로 만들기는 아래로
  const hasSave = !$("btn-continue").hidden, bn = $("btn-new"), bc = $("btn-continue");
  bc.className = `btn ${hasSave ? "btn-primary" : "btn-ghost"}`; bn.className = `btn ${hasSave ? "btn-ghost" : "btn-primary"}`;
  if (hasSave && bn.nextElementSibling === bc) bn.parentNode.insertBefore(bc, bn);
  if (!hasSave && bc.nextElementSibling === bn) bc.parentNode.insertBefore(bn, bc);
  // ⚡ 빠른 시작: 이름·외모·유스를 자동으로 정해 바로 라이벌 소개로 (처음 온 사람이 3단계 만들기에서 나가지 않게, v2.10.0)
  let bq = $("btn-quick");
  if (!bq) { bq = document.createElement("button"); bq.id = "btn-quick"; bn.parentNode.insertBefore(bq, bn); bq.onclick = quickStart; }
  bq.hidden = hasSave; bq.className = "btn btn-primary";
  let bh = $("btn-heir"); const hr = !hasSave && heirRd();
  if (!bh) { bh = document.createElement("button"); bh.id = "btn-heir"; bq.parentNode.insertBefore(bh, bq); bh.onclick = startHeir; }
  bh.hidden = !hr; bh.className = "btn btn-primary";
  if (hr) { bh.innerHTML = T(`👶 2세로 시작 <small>${esc(hr.name)}의 재능과 재산을 물려받아요</small><small>재산은 세금 10%를 떼요. 2세까지만 이어져요</small>`, `👶 Start as the next generation <small>Inherit ${esc(hr.name)}’s talent and money</small><small>10% tax on money, second generation only</small>`); bq.className = "btn btn-ghost"; }
  bq.innerHTML = T("⚡ 빠른 시작 <small>윙어 · 이름·외모·유스는 자동으로</small>", "⚡ Quick start <small>Winger · name, look and academy picked for you</small>");
  if (!hasSave) bn.className = "btn btn-ghost";
  $("ver").textContent = VERSION;
  snowFx();
  show("scr-title");
}
function drawTitleArt() {
  const c = $("title-art"), ctx = c.getContext("2d");
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = 300 * dpr; c.height = 150 * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, 300, 150);
  drawAvatar(ctx, 85, 8, 136, { skin: 1, hair: 1, hairColor: 0, number: 7 }, ["#2a62c9", "#fff"], { mood: "joy" });
  drawAvatar(ctx, 215, 8, 136, { skin: 2, hair: 4, hairColor: 4, number: 9 }, ["#c62f3a", "#111"], { mood: "smug" });
  ctx.font = "bold 30px Jua, sans-serif"; ctx.fillStyle = "#ffe45a"; ctx.textAlign = "center";
  ctx.strokeStyle = "#0b1e14"; ctx.lineWidth = 5; ctx.strokeText("VS", 150, 92); ctx.fillText("VS", 150, 92);
}

/* ---------- 👶 2세 모드 (v2.10.0) ----------
 * 은퇴하면 부모 기록(HEIR_KEY)을 남겨요. 새 선수를 2세로 시작하면 성(가문), 등번호, 피부색을 잇고
 * 부모가 가장 잘했던 능력치 재능 별 +1, 명성(부모 점수의 5%, 최대 150), 부모 재산의 90%(세금 10%, 상한 없음)를 받아요.
 * 2세까지만 이어져요: 2세가 은퇴하면 기록을 남기지 않고, 예전 버전이 남긴 2세 이상의 기록으로도 시작할 수 없어요 (v2.18.0) */
const HEIR_KEY = SAVE_KEY.replace("save-v1", "heir-v1");
const heirRd = () => { try { const h = JSON.parse(localStorage.getItem(HEIR_KEY)); return h && (h.gen || 1) < 2 ? h : null; } catch { return null; } };
function heirName(pn, nat = "kr") {
  if (nat !== "kr" && NAME_POOL[nat]) {   // 다른 나라: 그 나라 이름 + 부모의 성
    const t = String(pn || "").trim().split(/\s+/), jp = nat === "jp" && window.W2_LANG === "ja";
    if (t.length > 1) {   // 12자 안에 드는 이름부터 고르고, 성이 길어 없으면 가장 짧은 이름으로
      const all = NAME_POOL[nat][0].map((g) => jp ? t[0] + " " + g : g + " " + t.slice(1).join(" ")), ok = all.filter((n) => n.length <= 12);
      return ok.length ? pick(ok) : all.sort((a, b) => a.length - b.length)[0].slice(0, 12).trim();
    }
    if (nat === "cn") { const f = NAME_POOL.cn[1].find((x) => t[0].startsWith(x)); if (f) return cnJoin(pick(NAME_POOL.cn[0]), f); }   // 붙여 쓴 중국 이름: 맨 앞 성을 이어요
    return myName(nat);
  }
  const toks = String(pn || "").trim().split(/\s+/);
  if (toks.length === 1 && KR_SUR.includes(pn.slice(0, 1))) return pn.slice(0, 1) + pick(KR_GIVEN);
  if (toks.length > 1 && KR_SUR.includes(toks[toks.length - 1])) return pick(KR_GIVEN) + " " + toks[toks.length - 1];
  if (toks.length > 1 && KR_SUR.includes(toks[0])) return toks[0] + " " + pick(KR_GIVEN);
  if (toks.length > 1) return pick(EU_FIRST) + " " + toks[toks.length - 1];
  return randomName("kr");
}
function heirGift(h) {
  return { fame: Math.min(150, Math.round((h.score || 0) * .05)), money: Math.max(0, Math.round((h.money || 0) * .9)), star: h.top };
}
function heirBanner(h) {
  const gf = heirGift(h), st = STATS.find((s) => s.key === gf.star);
  return `<div class="heir-box">👨‍👦 ${T(`<b>${esc(h.name)}</b>의 2세`, `Child of <b>${esc(h.name)}</b>`)} <small>(${esc(h.grade || "")})</small><br/><small>${T("물려받는 것", "Inherited")}: ${st ? `${st.emoji} ${st.name} ${T("재능", "talent")} ★+1 · ` : ""}⭐ ${T("명성", "Fame")} +${gf.fame} · 💰 ${fmtMoney(gf.money)}</small><br/><small>${T("재산은 세금 10%를 뺀 금액이에요. 2세까지만 이어져요", "Money shown after 10% tax. The family line ends with the second generation.")}</small></div>`;
}
/* 상속 규칙이 바뀌기 전(v2.18.0 전)에 시작해 아직 키우는 2세 이상에게 3억을 한 번만 줘요. 새 규칙으로 시작한 2세는 heirV가 처음부터 있어요 */
const HEIR_BONUS = 30000;
function heirBonus() {
  if (!S || (S.gen || 1) < 2 || S.heirV || S.phase === "retired") return false;
  S.heirV = 1; S.money = (S.money || 0) + HEIR_BONUS; S.shopOpen = true;
  addLog(T(`👨‍👦 2세 지원금 💰 +${fmtMoney(HEIR_BONUS)}`, `👨‍👦 Family grant 💰 +${fmtMoney(HEIR_BONUS)}`));
  flushSave(); return true;
}
function heirBonusTell() {
  const why = T("2세가 물려받는 재산이 늘었어요. 지금 키우는 선수에게도 한 번만 드리는 지원금이에요.", "Children now inherit more money. Players you are already raising get this one-time grant too.");
  popup("heir", () => modal({ emoji: "👨‍👦", title: T("2세 지원금이 도착했어요", "Your family grant has arrived"), html: `<p class="fv-big">💰 +${fmtMoney(HEIR_BONUS)}</p><p>${why}</p>`, buttons: [{ label: T("좋아요!", "Great!"), value: 1, cls: "btn-primary" }] }));
}
function startHeir() {
  const h = heirRd(); if (!h) return startCreate();
  startCreate();
  C.heir = h; C.nat = isNat(h.nat) ? h.nat : "kr"; C.natSet = C.nameSet = true; C.name = heirName(h.name, C.nat); C.pos = h.pos || "wg"; C.roll = rollStats(C.pos);
  C.look = { ...C.look, skin: h.look ? h.look.skin : C.look.skin, number: h.look ? h.look.number : 11 };
  if (typeof track === "function") track("heir_start", { gen: (h.gen || 1) + 1 });
  renderCreate();
}

/* ---------- 선수 만들기 ---------- */
const C = { step: 1, diff: "normal", name: "", pos: "wg", foot: "R", look: { skin: 1, hair: 0, hairColor: 0, number: 11 }, origin: null, roll: null, nat: "kr", natSet: false, nameSet: false };
function startCreate() {
  C.heir = null; C.step = 1; C.natSet = C.nameSet = false; setNat("kr"); C.pos = "wg"; C.foot = "R";
  C.look = { skin: randi(0, 3), hair: randi(0, 4), hairColor: randi(0, 2), number: 11, face: pick(FACE_IDS.slice(0, 6)) };
  C.origin = null; C.roll = rollStats(C.pos);
  renderCreate(); show("scr-create");
}
function renderCreate() {
  const el = $("create-body");
  $("create-step").textContent = `${C.step} / 3`;
  if (C.step === 1) {
    el.innerHTML = `
      <h2>✏️ Player Registration</h2>
      ${C.heir ? heirBanner(C.heir) : ""}
      <div class="name-row"><input id="in-name" maxlength="12" value="${esc(C.name)}" placeholder="Name"/><button class="btn btn-ghost sm" id="b-rname">🎲</button></div>
      <p class="label">Position</p>
      <div class="pos-grid">${Object.entries(POS).map(([k, p]) => `<button class="card ${C.pos === k ? "on" : ""}" data-pos="${k}"><b>${p.emoji} ${p.name}</b><small>${p.desc}</small></button>`).join("")}</div>
      <p class="label">Strong foot</p>
      <div class="seg">${[["L", "Left"], ["R", "Right"]].map(([k, n]) => `<button class="${C.foot === k ? "on" : ""}" data-foot="${k}">${n}</button>`).join("")}</div>
      <p class="label">Difficulty</p>
      <div class="seg">${Object.entries(DIFF).map(([k, d]) => `<button class="${C.diff === k ? "on" : ""}" data-diff="${k}">${d.name}</button>`).join("")}</div>
      <p class="small">${C.diff === "easy" ? "Faster growth and fewer injuries. Recommended for first-timers" : C.diff === "hard" ? "Slower growth and a tougher rival. Reaching the world's top is really hard" : "Like real football, you grow as much as your effort and choices"}</p>
      <p class="label">Natural Talent <small>(More stars = that stat grows faster)</small></p>
      <div class="roll">${STATS.map((s) => `<div><span>${s.emoji} ${s.name}</span><b>${C.roll.stats[s.key]}</b><i class="${C.roll.talent[s.key] === 5 ? "t5" : ""}">${starStr(C.roll.talent[s.key])}</i></div>`).join("")}</div>
      <button class="btn btn-ghost" id="b-reroll">🎲 Reroll Talent</button>
      <button class="btn btn-primary" id="b-next">Next: Customize Look →</button>`;
    $("in-name").oninput = (e) => { C.name = e.target.value.trim(); C.nameSet = true; };
    $("b-rname").onclick = () => { C.name = myName(C.nat); C.nameSet = true; renderCreate(); };
    el.querySelectorAll("[data-pos]").forEach((b) => b.onclick = () => { C.pos = b.dataset.pos; C.roll = rollStats(C.pos); renderCreate(); });
    el.querySelectorAll("[data-foot]").forEach((b) => b.onclick = () => { C.foot = b.dataset.foot; renderCreate(); });
    el.querySelectorAll("[data-diff]").forEach((b) => b.onclick = () => { C.diff = b.dataset.diff; renderCreate(); });
    $("b-reroll").onclick = () => { C.roll = rollStats(C.pos); Sfx.tap(); renderCreate(); };
    $("b-next").onclick = () => { if (!C.name) { toast("Please enter a name"); return; } C.step = 2; renderCreate(); };
  } else if (C.step === 2) {
    el.innerHTML = `
      <h2>🎨 My Player's Face</h2>
      <div class="av-preview" id="av-prev"></div>
      <p class="label">Choose a face <small>(Kit changes to your club's colors)</small></p>
      <div class="face-grid">${FACE_IDS.map((id) => `<button class="face-pick ${C.look.face === id ? "on" : ""}" data-face="${id}"></button>`).join("")}</div>
      <p class="label">Shirt number</p><div class="num-row"><button class="btn btn-ghost sm" id="n-m">－</button><b id="n-v">${C.look.number}</b><button class="btn btn-ghost sm" id="n-p">＋</button></div>
      <button class="btn btn-primary" id="b-next">Next: Pick a Youth Club →</button>
      <button class="btn btn-ghost" id="b-back">← Back</button>`;
    $("av-prev").appendChild(avatarCanvas(C.look, ["#2a62c9", "#fff"], 150, { mood: "joy" }));
    el.querySelectorAll("[data-face]").forEach((b) => b.appendChild(avatarCanvas({ ...C.look, face: b.dataset.face }, ["#2a62c9", "#fff"], 64)));
    el.querySelectorAll("[data-face]").forEach((b) => b.onclick = () => { C.look.face = b.dataset.face; Sfx.tap(); renderCreate(); });
    $("n-m").onclick = () => { C.look.number = C.look.number <= 1 ? 99 : C.look.number - 1; renderCreate(); };
    $("n-p").onclick = () => { C.look.number = C.look.number >= 99 ? 1 : C.look.number + 1; renderCreate(); };
    $("b-next").onclick = () => { C.step = 3; renderCreate(); };
    $("b-back").onclick = () => { C.step = 1; renderCreate(); };
  } else {
    el.innerHTML = `
      <h2>🏟️ Where will you start?</h2>
      <p class="hint">Each youth academy grows different stats.</p>
      <div class="org-grid">${Object.entries(ORIGINS).map(([k, o]) => {
        const best = Object.entries(o.mul).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => STAT_NAME[s]).join("·");
        return `<button class="card org ${C.origin === k ? "on" : ""}" data-org="${k}"><span class="flag">${o.flag}</span><b>${o.name}</b><em>${o.tag}</em><small>${o.desc}</small><i>Grows fast: ${best}</i></button>`;
      }).join("")}</div>
      <p class="label">${T("국적", "Nationality")} <small>(${T("A매치와 월드컵에 이 나라로 나가요", "You play internationals and World Cups for this country")})</small></p>
      <div class="nat-grid">${Object.entries(NATIONS).map(([k, n]) => `<button class="nat ${C.nat === k && (C.origin || C.natSet) ? "on" : ""}" data-nat="${k}"><span>${n.flag}</span>${n.name}</button>`).join("")}</div>
      <p class="label">${T("선수 이름", "Player name")} <b>${esc(C.name)}</b></p>
      <button class="btn btn-primary" id="b-next" ${C.origin ? "" : "disabled"}>Join ⚽</button>
      <button class="btn btn-ghost" id="b-back">← Back</button>`;
    el.querySelectorAll("[data-org]").forEach((b) => b.onclick = () => { C.origin = b.dataset.org; if (!C.natSet) setNat(ORIGINS[C.origin].nat); renderCreate(); });
    el.querySelectorAll("[data-nat]").forEach((b) => b.onclick = () => { C.natSet = true; setNat(b.dataset.nat); Sfx.tap(); renderCreate(); });
    // 유스를 안 고르고 누르면 이유를 알려주고 카드를 강조해요 (예전엔 흐린 버튼이라 아무 반응이 없었어요)
    const bn = $("b-next");
    if (!C.origin) { bn.disabled = false; bn.classList.add("soft"); }
    bn.onclick = () => {
      if (!C.name) { toast("Please enter a name"); return; }
      if (C.origin) return newGame();
      const grid = el.querySelector(".org-grid");
      let hint = el.querySelector(".need-org");
      if (!hint) { bn.insertAdjacentHTML("beforebegin", `<p class="need-org" role="status">${T("👆 위에서 시작할 유스를 먼저 골라 주세요", "👆 Pick a youth academy above first")}</p>`); hint = el.querySelector(".need-org"); }
      if (grid) { grid.classList.remove("need"); void grid.offsetWidth; grid.classList.add("need"); grid.scrollIntoView({ behavior: "smooth", block: "center" }); }
    };
    $("b-back").onclick = () => { C.step = 2; renderCreate(); };
  }
}

function makeRival() {
  const origin = pick(Object.keys(ORIGINS).filter((k) => k !== C.origin));
  const pos = Math.random() < .6 ? C.pos : pick(Object.keys(POS).filter((k) => k !== C.pos));
  const r = rollStats(pos);
  // 시작 실력은 나보다 살짝 위 — 첫 목표가 생겨요
  const myO = ovrOf(C.roll.stats, C.pos);
  for (let i = 0; i < 40 && ovrOf(r.stats, pos) < myO + 2; i++) r.stats[mainStatOf(pos)] += 1;
  const type = pick(RIVAL_TYPES);
  return {
    name: randomName(origin), origin, pos, type: type.id, stats: r.stats, talent: r.talent,
    look: { skin: randi(0, 4), hair: randi(0, 5), hairColor: randi(0, 6), number: pick([7, 9, 10, 17, 19, 23]), face: pick(FACE_IDS.filter((f) => f !== C.look.face && (["kr", "jp", "cn"].includes(origin) ? true : !["p01", "p02", "p14", "p18"].includes(f)))) },
    rel: 0, age: 16, league: null, club: null, season: { g: 0, a: 0, r: [], apps: 0 },
    career: { g: 0, a: 0, trophies: 0, ballon: 0, awards: [] }, hurt: 0,
  };
}

/* ⚡ 빠른 시작: 윙어 · 보통 난이도 · 유스는 무작위, 이름·얼굴 자동 */
function quickStart() {
  C.step = 3; C.diff = "normal"; C.pos = "wg"; C.foot = Math.random() < .3 ? "L" : "R";
  C.look = { skin: randi(0, 3), hair: randi(0, 4), hairColor: randi(0, 2), number: 11, face: pick(FACE_IDS.slice(0, 6)) };
  C.origin = pick(Object.keys(ORIGINS)); C.natSet = C.nameSet = false; setNat(ORIGINS[C.origin].nat); C.roll = rollStats(C.pos); C.quick = true;
  if (typeof track === "function") track("quick_start", { origin: C.origin });
  newGame();
}
function newGame() {
  applyMem(null);
  S = {
    v: 4, diff: C.diff, name: C.name, pos: C.pos, foot: C.foot, look: { ...C.look }, origin: C.origin, nat: C.nat,
    stats: { ...C.roll.stats }, talent: { ...C.roll.talent },
    cond: 85, form: 0, fame: 0, money: 0, age: 16, phase: "youth", year: 1, month: 1, turn: 0,
    buff: 1, injured: 0, gear: Object.fromEntries(SHOP2.map((x) => [x.id, 0])), shopOpen: false, trust: 50,
    log: [], ev: {}, flags: {}, pending: null,
    youth: { trophies: 0, apps: 0, g: 0, a: 0, ratings: [] },
    rival: makeRival(), h2h: { w: 0, d: 0, l: 0 },
    pro: null, clubStr: null,
    career: { apps: 0, g: 0, a: 0, mom: 0, trophies: [], awards: [], seasons: [], peakOvr: 0, peakTier: 0, ballon: 0, ballonTop3: 0, caps: 0 },
    stars: WORLD_STARS.map(([n, o, a]) => ({ name: n, ovr: o, age: a })),
  };
  if (C.quick) { S.flags.quick = 1; C.quick = false; }
  if (C.heir) {
    const h = C.heir, gf = heirGift(h); C.heir = null;
    S.gen = (h.gen || 1) + 1; S.heirV = 1; S.parent = { name: h.name, score: h.score, grade: h.grade, pos: h.pos, ballon: h.ballon || 0, gen: h.gen || 1 };
    if (gf.star && S.talent[gf.star] < 5) S.talent[gf.star]++;
    S.fame += gf.fame; S.money += gf.money; if (S.money >= 150) S.shopOpen = true;
    localStorage.removeItem(HEIR_KEY);
    if (typeof track === "function") track("heir_new", { gen: S.gen });
  }
  W = null;
  addLog(`⚽ Joined ${ORIGINS[S.origin].name}! ${S.name}'s football journey begins.`);
  if (S.parent) addLog(T(`👨‍👦 ${esc(S.parent.name)} 가문의 ${S.gen}세대 선수예요. 부모의 재능을 물려받았어요`, `👨‍👦 Generation ${S.gen} of the ${esc(S.parent.name)} family. You inherited your parent’s talent`));
  if (typeof track === "function") track("game_start", { pos: S.pos, origin: S.origin, nat: S.nat, diff: S.diff });
  const lg0 = typeof applyLegacy === "function" ? applyLegacy() : null;   // 🎁 주간 랭킹 보상
  save();
  if (lg0) toast(`🎁 ${lg0.nm} ${T("보상 적용", "reward applied")}: ${lg0.txt}`, 5000);
  showRivalIntro();
}

/* ---------- 라이벌 등장 ---------- */
function showRivalIntro() {
  const rv = S.rival, t = RIVAL_TYPES.find((x) => x.id === rv.type);
  const el = $("rival-body");
  el.innerHTML = `
    <p class="kicker">First day at the club, in a practice match you meet…</p>
    <h2 class="rv-h">⚔️ Destined Rival</h2>
    <div class="vs-row"><div id="rv-me"></div><b class="vs">VS</b><div id="rv-them"></div></div>
    <div class="rv-card">
      <b>${t.mood} ${esc(rv.name)}</b>
      <span>${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].name} · ${POS[rv.pos].name} · ${t.name}</span>
      <q>${t.quote}</q>
      <div class="cmp"><span>Me ${OVR()}</span><span>OVR</span><span>${ROVR()} ${esc(rv.name)}</span></div>
    </div>
    <p class="hint">This player will grow alongside you until retirement.<br/>You'll keep meeting in tournaments, in the league, and at the Ballon d'Or.</p>
    <button class="btn btn-primary" id="b-accept">🔥 Bring it on</button>`;
  $("rv-me").appendChild(avatarCanvas(S.look, myKit(), 110, { mood: "angry" }));
  $("rv-them").appendChild(avatarCanvas(rv.look, ORIGINS[rv.origin].kit, 110, { mood: "smug" }));
  $("b-accept").onclick = async () => {
    show("scr-main"); renderMain();
    await tip("t-start", "Pick one training each month. Training raises stats and <b>lowers Condition</b>.<br/>Low Condition reduces training efficiency, and <b>below 30 you risk injury</b>.<br/>Check the 📅 schedule at the top for months left until the next tournament." + (S.flags.quick ? T("<br/>⏩ 반짝이는 <b>자동 진행</b>을 누르면 첫 대회까지 한 번에 가요.", "<br/>⏩ Tap the glowing <b>Auto</b> button to jump to your first tournament.") : ""));
  };
  show("scr-rival");
}

/* ---------- 메인 화면 ---------- */
function nextScheduleText() {
  if (S.phase === "youth") {
    const left = S.month <= 6 ? 6 - S.month : 12 - S.month;
    const name = S.month <= 6 ? "Spring Youth League" : (S.year === 3 ? "Youth Championship (Pro scouts gather)" : "Youth Championship");
    return { left, name, text: left === 0 ? `🏆 Right after this month's training: <b>${name}</b>` : `📅 ${left} month(s) until <b>${name}</b>` };
  }
  const opp = S.pro.schedule[S.pro.round];
  if (!opp) return { left: 0, name: "", over: true, text: "📋 All matches this season are done" };   // 시즌이 끝난 저장을 이어 할 때
  const rivalMatch = S.rival.club === opp;
  return { left: 0, name: opp, text: `📅 R${S.pro.round + 1}/${ROUNDS} Next: <b>${esc(opp)}</b> (Str ${Math.round(clubStr(S.pro.league, opp))})${rivalMatch ? ` <em class="rv">⚔️ Rival Match</em>` : ""}` };
}
function trainPreview(k) {
  if (atCapOf(k) && S.talent[k] < 5) return T(`🧬 숙련 ×2 → ★${S.talent[k] + 1}`, `🧬 Mastery x2 → ★${S.talent[k] + 1}`);
  if (atCapOf(k)) return trOf(k) < 3 ? (S.bold ? T(`🔥 ${boldCh(transChance(k))}% · 실패 −1`, `🔥 ${boldCh(transChance(k))}% · fail −1`) : T(`🌌 성공 ${transChance(k)}%`, `🌌 ${transChance(k)}% chance`)) : T("다음 경기 +5", "+5 next match");
  const g = trainGain(k, true);
  return `+${g[0].toFixed(1)}~${g[1].toFixed(1)}`;
}
function injuryRisk() {
  if (S.phase === "youth" && S.turn < 6) return 0;
  const c = S.cond - trainCost();
  return c >= 30 ? 0 : Math.round(clamp((30 - c) * 1.6 * ORIGINS[S.origin].injury * DF().inj, 0, 60));
}
function trainCost() { return Math.round(14 - S.stats.sta / 25 - S.gear.recovery * 2); }
function ageMul() {
  if (S.phase === "youth") return 1;
  return S.age <= 22 ? .9 : S.age <= 25 ? .7 : S.age <= 28 ? .45 : S.age <= 30 ? .3 : .15;
}
function trainGain(k, range = false) {
  const base = talentMul(S.talent[k]) * (S.phase === "youth" ? ORIGINS[S.origin].mul[k] : 1 + (ORIGINS[S.origin].mul[k] - 1) * .5)
    * ageMul() * (1 + S.gear.trainer * .1 + G("gps") * .06) * (S.cond >= 50 ? 1 : S.cond >= 25 ? .8 : .6) * (S.buff || 1)
    * DF().train * (S.phase === "pro" ? .65 : 1) * (1 + (typeof F === "function" ? F("train") : 0)) * (1 + ((typeof titleFx === "function" && titleFx().tr && titleFx().tr[k]) || 0));
  const v = S.stats[k], dim = v >= 95 ? .25 : v >= 88 ? .4 : v >= 80 ? .6 : v >= 72 ? .85 : 1;
  // 한 능력치만 너무 앞서 나가면 잘 안 늘어요 (기초가 받쳐줘야 해요)
  const rel = v - ovrOf(S.stats, S.pos), relDim = rel > 25 ? .3 : rel > 15 ? .6 : 1;
  if (range) return [2.2 * base * dim * relDim, 3.8 * base * dim * relDim];
  return rand(2.2, 3.8) * base * dim * relDim;
}

/* 종합에 가장 많이 보탬이 되는 훈련 — 자동 진행·빠른 시즌이 써요 */
/* 훈련 버튼 이름: 최대치면 🌌 초월 도전, 초월 III까지 끝났으면 🎯 감각 훈련 */
function trainName(s) { return atCapOf(s.key) ? (S.talent[s.key] < 5 ? T(`${s.name} 각성 훈련`, `${s.name} Awakening`) : trOf(s.key) < 3 ? T(`${s.name} 초월 도전`, `${s.name} Breakthrough`) : T(`${s.name} 감각 훈련`, `${s.name} Sharpness`)) : T(`${s.name} 훈련`, `${s.name} Training`); }
/* ⚖️ 포지션 균형: 포지션에 중요한 능력치(비중 10% 이상)를 비중만큼 돌아가며 훈련해요 (v2.9.3, issue-hub #15)
 * 예) 미드필더 19턴 주기: 패스 7 · 체력 4 · 드리블 3 · 수비 3 · 슛 2. 예전엔 기대 상승치가 가장 큰 하나만 계속 골랐어요.
 * 저장 형식은 그대로: 이미 있는 턴 수(S.turn)로 주기 안의 자리를 정해요. 최대치에 닿은 능력치는 건너뛰어요 */
function balanceCycle(pos) {
  const ks = Object.entries(POS[pos].w).filter(([, w]) => w >= .1).map(([k, w]) => [k, Math.max(1, Math.round(w * 20))]);
  const tot = ks.reduce((s, [, n]) => s + n, 0), cur = ks.map(() => 0), out = [];
  for (let t = 0; t < tot; t++) { let bi = 0; ks.forEach(([, n], i) => { cur[i] += n; if (cur[i] > cur[bi]) bi = i; }); cur[bi] -= tot; out.push(ks[bi][0]); }   // 고르게 섞인 가중 순번
  return out;
}
/* 훈련할 게 남은 능력치: 최대치 전이거나, 최대치여도 각성(★5 전)·초월(III 전)이 남았으면 true.
 * 자동 진행이 최대치에 닿은 능력치를 건너뛰면 각성·초월이 다른 능력치가 다 찰 때까지 밀려요 */
function canGrow(k) { return S.stats[k] < statCap(k) || trOf(k) < 3; }
function bestTrainKey() {
  const cyc = balanceCycle(S.pos), ready = cyc.every((k) => S.stats[k] >= 90);   // 핵심 능력치가 모두 90이 되기 전엔 덜 찬 것부터 (초월만 파면 종합이 낮아져요)
  for (let j = 0; j < cyc.length; j++) { const k = cyc[((S.turn || 0) + j) % cyc.length]; if (S.stats[k] < statCap(k) || (ready && canGrow(k))) return k; }
  let best = null, bv = -1;
  for (const [k, w] of Object.entries(POS[S.pos].w)) {
    if (w <= 0 || S.stats[k] >= statCap(k)) continue;
    const g = trainGain(k, true), v = w * (g[0] + g[1]) / 2;
    if (v > bv) { bv = v; best = k; }
  }
  if (best) return best;
  const tk = Object.entries(POS[S.pos].w).filter(([k, w]) => w > 0 && trOf(k) < 3).sort((a, b) => b[1] - a[1])[0];
  return tk ? tk[0] : mainStatOf(S.pos);
}

function renderMain() {
  lnyBag(); xmasGift(); snowFx();
  const pro = S.phase === "pro";
  const hud = $("hud");
  hud.innerHTML = `
    <div class="hud-av" id="hud-av"></div>
    <div class="hud-id"><b>${esc(S.name)} ${typeof titleTag === "function" ? titleTag() : ""}<small>${POS[S.pos].short}${S.phase === "pro" && W && W.p.me && subOk(W.p.me) ? "·" + SUB_SHORT[W.p.me.sr] : ""} · age ${S.age}</small></b>
      <span>${pro ? `${crestHTML(S.pro.club, 15)} ${esc(S.pro.club)}` : `${ORIGINS[S.origin].flag} ${ORIGINS[S.origin].team}`} · OVR <em>${OVR()}</em></span></div>
    <div class="hud-r"><b>${pro ? `Season ${S.pro.season}` : `Year ${S.year} · Month ${S.month}`}</b><span>💰 ${fmtMoney(S.money)}</span></div>`;
  $("hud-av").appendChild(avatarCanvas(S.look, myKit(), 48));
  const ns = nextScheduleText();
  const warn = (S.phase === "youth" && ns.left <= 1 && S.cond < 55) || (pro && !ns.over && S.cond < 45);
  $("sched").innerHTML = ns.text + (warn ? `<div class="warn">⚠️ Condition is low before the match (${Math.round(S.cond)}). We recommend <b>Rest</b> this turn.</div>` : "");
  $("sched").classList.toggle("warn-on", warn);

  $("gauges").innerHTML = `
    <div class="g"><span>🩹 Condition</span><div class="bar"><i class="${S.cond < 30 ? "low" : S.cond < 55 ? "mid" : ""}" style="width:${S.cond}%"></i></div><b>${Math.round(S.cond)}</b></div>
    <div class="g2"><span>Form ${formStr(S.form)}</span><span title="Fame ${Math.round(S.fame)}">${fameGrade(S.fame).name}${fameGrade(S.fame).next ? ` <small>${Math.round(fameGrade(S.fame).pct * 100)}%</small>` : ""}</span>${pro && S.trust != null ? `<span>👔 ${trustLabel()}</span>` : ""}${S.buff > 1 ? `<span class="buff">🔥 Next training ×${S.buff}</span>` : ""}${S.injured ? `<span class="inj">🤕 Injury ${S.injured} turns</span>` : ""}</div>${pro && contractLine() ? `<div class="g3">${contractLine()}</div>` : ""}`;
  checkFameUp();

  // 라이벌 카드
  const rv = S.rival, my = OVR(), ro = ROVR(), diff = my - ro;
  const rvLine = pro && rv.club
    ? `${LEAGUES[rv.league].flag} ${esc(rv.club)}</span><span>Season ⚽${rvS().g} 🅰️${rvS().a} <small>(Me ⚽${S.pro.s.g} 🅰️${S.pro.s.a}${W && W.p.me && ["mf", "df", "gk"].includes(S.pos) ? ` ${CONTRIB[contribKeys(W.p.me)[0]].e}${CONTRIB[contribKeys(W.p.me)[0]].v(W.p.me.s)}` : ""})</small>`
    : `${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].team} · ${POS[rv.pos].name}`;
  $("rival-card").innerHTML = `
    <div class="rc-av" id="rc-av"></div>
    <div class="rc-mid"><b>${esc(rv.name)} <small>${relLabel(rv.rel)}</small></b><span>${rvLine}</span>
      <div class="rc-bar"><i class="me" style="width:${clamp(50 + diff * 3, 8, 92)}%"></i></div>
      <span class="rc-cmp">Me <b>${my}</b> : <b>${ro}</b> Rival ${diff > 0 ? `<em class="up">+${diff} ahead</em>` : diff < 0 ? `<em class="dn">${diff} behind</em>` : "<em>Tied</em>"}</span></div>
    <span class="rc-more">›</span>`;
  $("rc-av").appendChild(avatarCanvas(rv.look, rivalKit(), 46, { mood: diff > 0 ? "angry" : "smug" }));
  const gEl = $("goals"); if (gEl) { const gh = pro && typeof goalsCard === "function" ? goalsCard() : ""; gEl.innerHTML = gh; gEl.hidden = !gh; }
  $("rival-card").onclick = openRival;

  // 능력치
  $("stats").innerHTML = STATS.map((s) => {
    const v = S.stats[s.key], w = POS[S.pos].w[s.key];
    const need = mastNeed(s.key), tgMode = !need && trOf(s.key) < 3;   // ★5부터 초월 게이지
    const mp = tgMode ? Math.round(tgOf(s.key)) : need ? Math.round(((S.mast && S.mast[s.key]) || 0) / need * 100) : 100;
    const ttl = tgMode ? T(`초월 게이지 ${mp}% · 성공 ${transChance(s.key)}%`, `Breakthrough gauge ${mp}% · ${transChance(s.key)}% chance`) : need ? T(`숙련 ${(S.mast && S.mast[s.key]) || 0}/${need} (다음: ★${S.talent[s.key] + 1})`, `Mastery ${(S.mast && S.mast[s.key]) || 0}/${need} (next: ★${S.talent[s.key] + 1})`) : T("초월 III 완성", "Transcendence III");
    return `<div class="st ${w >= .2 ? "key" : ""}${tgMode ? " tgm" : ""}" title="${ttl} · ${T("최대치", "max")} ${statCap(s.key)}"><span>${s.emoji} ${s.name}</span><div class="bar"><i style="width:${Math.min(100, v)}%"></i><u style="width:${mp}%"></u></div><b class="${v > 99 ? "over" : ""}">${Math.round(v)}</b><em class="${S.talent[s.key] === 5 ? "t5" : ""}">${talentStr(s.key)}</em></div>`;
  }).join("");
  $("stats").querySelectorAll(".st").forEach((el, i) => el.onclick = () => openMast(STATS[i].key));

  // 행동
  const risk = injuryRisk(), inj = S.injured > 0;
  let html = STATS.map((s) => `<button class="act" data-train="${s.key}" ${inj ? "disabled" : ""}><span>${s.emoji}</span><b>${trainName(s)}</b><small>${trainPreview(s.key)}</small>${risk ? `<i class="risk">Injury ${risk}%</i>` : ""}</button>`).join("");
  html += `<button class="act rest" data-rest="1"><span>${inj ? "🏥" : "🛌"}</span><b>${inj ? "Rehab" : "Rest"}</b><small>Condition +${32 + S.gear.recovery * 8}</small></button>`;
  if (S.phase === "youth") html += `<button class="act auto${S.flags.quick && S.turn === 0 ? " first" : ""}" data-auto="1" ${inj ? "disabled" : ""}><span>⏩</span><b>Auto-play</b><small>Until next tournament</small></button>`;
  else html += `<button class="act auto" data-auto="1"><span>⏩</span><b>Auto-play</b><small>Until the match</small></button>`;
  const canTr = !inj && STATS.some((s) => atCapOf(s.key) && S.talent[s.key] >= 5 && trOf(s.key) < 3);
  if (canTr) html = `<div class="bold-tg"><span>${T("초월 도전 방식", "Breakthrough mode")}</span><button data-bold="0" class="${S.bold ? "" : "on"}">🌌 ${T("안전", "Safe")}<small>${T("실패해도 손해 없음", "no loss on fail")}</small></button><button data-bold="1" class="${S.bold ? "on bold" : ""}">🔥 ${T("모험", "Bold")}<small>${T("확률 2배 · 실패 시 −1", "2x odds · −1 on fail")}</small></button></div>` + html;
  const ready = pro && S.pending === "match";
  if (ready) {
    const opp = S.pro.schedule[S.pro.round], home = S.pro.home[S.pro.round];
    html = `<div class="ready"><div class="ready-done">✅ Ready for this round${readyChips(S.lastAct && S.lastAct.txt, S.cond)}</div>
      <button class="btn btn-primary" id="b-kick">⚽ To the stadium<small>R${S.pro.round + 1} vs ${esc(opp)} · ${home ? "Home" : "Away"}</small></button>${W2Reward.trainingButton()}</div>`;
  }
  $("actions").innerHTML = html;
  if (ready) $("b-kick").onclick = (e) => { if (busy) return; e.currentTarget.disabled = true; proRound(); };
  if (ready && $("b-h5-extra-training")) $("b-h5-extra-training").onclick = () => W2Reward.openTraining();
  const yReady = !pro && S.pending === "tournament";
  if (yReady) {
    $("actions").innerHTML = `<div class="ready"><div class="ready-done">${T("✅ 이번 달 준비 끝", "✅ Ready for this month")}${readyChips(S.lastAct && S.lastAct.txt, S.cond)}</div>
      <button class="btn btn-primary" id="b-tour">${T("🏆 대회장으로", "🏆 To the tournament")}<small>${esc(tourName())}</small></button></div>`;
    $("b-tour").onclick = (e) => { if (busy) return; e.currentTarget.disabled = true; runTournament(); };
    if (S.lastAct && S.lastAct.key) { const i = STATS.findIndex((s) => s.key === S.lastAct.key); const row = $("stats").querySelectorAll(".st")[i]; if (row) row.classList.add("up"); }
  }
  if (ready && S.lastAct && S.lastAct.key) { const i = STATS.findIndex((s) => s.key === S.lastAct.key); const row = $("stats").querySelectorAll(".st")[i]; if (row) row.classList.add("up"); }
  $("actions").querySelectorAll("[data-train]").forEach((b) => b.onclick = () => turn({ kind: "train", key: b.dataset.train }, b));
  $("actions").querySelectorAll("[data-bold]").forEach((b) => b.onclick = () => { S.bold = b.dataset.bold === "1"; if (typeof Sfx !== "undefined") Sfx.tap(); renderMain(); });
  const rs = $("actions").querySelector("[data-rest]"); if (rs) rs.onclick = (e) => turn({ kind: "rest" }, e.currentTarget);
  const au = $("actions").querySelector("[data-auto]"); if (au) au.onclick = openAuto;
  { const xb = typeof W2Reward !== "undefined" && W2Reward.extraButtons ? W2Reward.extraButtons() : "";   // 📺 선택형 광고 보상 (꺼져 있으면 빈 문자열)
    if (xb) { $("actions").insertAdjacentHTML("beforeend", `<div class="h5-extra">${xb}</div>`); const bp = $("b-h5-pay"), br = $("b-h5-rehab"); if (bp) bp.onclick = () => W2Reward.openPay(); if (br) br.onclick = () => W2Reward.openRehab(); } }
  const qk = $("actions").querySelector("[data-quick]"); if (qk) qk.onclick = quickSeason;
  $("actions-title").textContent = ready || yReady ? `Ready for kickoff` : pro ? `Prepare for this round (once before the match)` : `What will you do this month?`;

  const hb = [...(pro ? [["league", "🏆", "World"], ["squad", "👥", "Squad"], ["news", "📰", "News"]] : []), ["career", "📊", "Career"], ["rival", "🆚", "Rival"], ...(S.shopOpen ? [["shop", "🛍️", "Shop"]] : []), ["notice", "📢", "Notices"], ["menu", "⚙️", "Menu"]];
  $("hud-btns").style.setProperty("--n", hb.length);
  $("hud-btns").innerHTML = hb.map(([k, ic, nm]) => `<button data-h="${k}" class="${k === "notice" && typeof noticeUnread === "function" && noticeUnread() ? "has-dot" : ""}"><i>${ic}</i><span>${nm}</span></button>`).join("");
  const nb = $("newsbox");
  if (nb) { nb.hidden = !pro || !(S.news && S.news.length); nb.innerHTML = pro && S.news ? `<b>📰 Football News</b>${S.news.slice(0, 3).map((n) => `<div>${esc(n.m)}</div>`).join("")}` : ""; nb.onclick = openNews; }
  $("hud-btns").querySelectorAll("[data-h]").forEach((b) => b.onclick = () => hudBtn(b.dataset.h));
  $("log").innerHTML = S.log.slice(0, 14).map((l) => `<div>${l}</div>`).join("");
}
function hudBtn(h) {
  if (h === "league") openLeague();
  else if (h === "news") openNews();
  else if (h === "menu") modal({ title: "⚙️ Menu", html: `<p class="small">Difficulty: ${DF().name} · ${VERSION}</p>`, grid: true, buttons: [{ label: "❓ Help", value: "help" }, { label: Sfx.muted ? "🔇 Sound On" : "🔊 Sound Off", value: "snd" }, { label: typeof Bgm !== "undefined" && Bgm.on ? "🎵 Music Off" : "🎵 Music On", value: "bgm" }, { label: "📢 Notices", value: "notice" }, { label: "🏅 Achievements", value: "ach" }, { label: T("🎖️ 칭호", "🎖️ Titles"), value: "titles" }, { label: T("🔗 친구에게 공유", "🔗 Share with friends"), value: "share" }, { label: T("🔒 개인정보처리방침", "🔒 Privacy Policy"), value: "privacy" }, { label: "☁️ Save · Device Transfer", value: "cloud" }, ...W2Reward.button(), { label: "🏠 To Title", value: "home" }, { label: "Close", value: null, cls: "btn-primary" }] }).then((v) => v && hudBtn(v));
  else if (h === "reward-portrait") W2Reward.open();
  else if (h === "reward-cash") W2Reward.openCash();
  else if (h === "ach") openAch();
  else if (h === "titles") openTitles();
  else if (h === "cloud") openCloud();
  else if (h === "squad") openSquad();
  else if (h === "career") openCareer();
  else if (h === "rival") openRival();
  else if (h === "shop") openShop();
  else if (h === "help") openHelp();
  else if (h === "snd") { Sfx.toggle(); if (typeof Bgm !== "undefined") Bgm.refresh(); renderMain(); }
  else if (h === "bgm") { Bgm.toggle(); toast(Bgm.on ? "🎵 Music on" : "🎵 Music off"); }
  else if (h === "notice") openNotices();
  else if (h === "share") shareGame();
  else if (h === "privacy") window.open(window.W2_LANG === "en" ? "privacy.html#en" : "privacy.html", "_blank");
  else if (h === "home") { save(); initTitle(); }
}
function floatFx(btn, text, bad) {
  if (!btn) return;
  const r = btn.getBoundingClientRect(), d = document.createElement("div");
  d.className = "float" + (bad ? " bad" : ""); d.textContent = text;
  d.style.left = r.left + r.width / 2 + "px"; d.style.top = r.top + window.scrollY + "px";
  document.body.appendChild(d); setTimeout(() => d.remove(), 1100);
}

/* ---------- 한 턴 ---------- */
function applyAction(a, btn) {
  if (a.kind === "rest") {
    const v = 32 + S.gear.recovery * 8;
    S.cond = clamp(S.cond + v, 0, 100);
    addLog(S.injured ? `🏥 Rehab treatment. Condition +${v}` : `🛌 Had a good rest. Condition +${v}`);
    S.lastAct = { key: null, txt: S.injured ? `🏥 Rehab · Condition +${v}` : `🛌 Rest · Condition +${v}` };
    floatFx(btn, `Condition +${v}`);
    return;
  }
  const k = a.key, risk = injuryRisk();
  const used = S.buff > 1 ? ` (🔥×${S.buff})` : "", em = STATS.find((s) => s.key === k).emoji;
  if (atCapOf(k) && S.talent[k] >= 5 && trOf(k) < 3) {
    // 🌌 초월 도전: 실패하면 게이지가 차서 다음 확률이 올라가요 (🔥버프는 게이지 2배, 피버 숙련 보너스도 게이지에)
    const bold = !!S.bold, r = transAttempt(k, S, (S.buff > 1 ? 2 : 1) * (1 + (typeof F === "function" ? F("mast") : 0)), bold);
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const txt = r.ok ? T(`🌌 ${STAT_NAME[k]} 초월 성공! (${r.ch}%) ${TRANS_NAME[trOf(k)]} · 최대치 ${statCap(k)}`, `🌌 ${STAT_NAME[k]} breakthrough! (${r.ch}%) ${TRANS_NAME[trOf(k)]} · max ${statCap(k)}`)
      : bold ? T(`🔥 ${STAT_NAME[k]} 모험 실패 (${r.ch}%) · ${STAT_NAME[k]} −1 → ${Math.round(S.stats[k])} · 게이지 ${Math.round(tgOf(k))}%`, `🔥 ${STAT_NAME[k]} bold try failed (${r.ch}%) · ${STAT_NAME[k]} −1 → ${Math.round(S.stats[k])} · gauge ${Math.round(tgOf(k))}%`)
      : T(`${em} ${STAT_NAME[k]} 초월 도전 실패 (${r.ch}%) · 다음 ${r.next}% · 게이지 ${Math.round(tgOf(k))}%`, `${em} ${STAT_NAME[k]} breakthrough failed (${r.ch}%) · next ${r.next}% · gauge ${Math.round(tgOf(k))}%`);
    if (!r.ok) addLog(txt + used);
    S.lastAct = { key: k, txt: txt + used };
    floatFx(btn, r.ok ? T("🌌 초월 성공!", "🌌 Breakthrough!") : bold ? T(`🔥 실패! ${STAT_NAME[k]} −1`, `🔥 Failed! ${STAT_NAME[k]} −1`) : T(`아깝다! 다음 ${r.next}%`, `So close! Next ${r.next}%`));
    if (r.ok && typeof Sfx !== "undefined" && Sfx.goal) Sfx.goal();
  } else if (atCapOf(k) && S.talent[k] < 5) {
    // 🧬 각성 훈련: ★5 전에 최대치에 닿은 능력치는 숙련이 2배로 쌓여 별부터 채워요 (피로 절반)
    const m0 = (S.mast && S.mast[k]) || 0, t0 = S.talent[k];
    addMast(k, (S.buff > 1 ? 2 : 1) * 2);
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const need = mastNeed(k), up = S.talent[k] > t0;
    const txt = up ? T(`🧬 ${STAT_NAME[k]} 재능 각성! ★${S.talent[k]}`, `🧬 ${STAT_NAME[k]} talent awakened! ★${S.talent[k]}`)
      : T(`🧬 ${STAT_NAME[k]} 각성 훈련 · 숙련 ${(S.mast[k] || 0)}/${need} (+${(S.mast[k] || 0) - m0})`, `🧬 ${STAT_NAME[k]} awakening · mastery ${(S.mast[k] || 0)}/${need} (+${(S.mast[k] || 0) - m0})`);
    if (!up) addLog(txt + used);
    S.lastAct = { key: k, txt: txt + used };
    floatFx(btn, up ? T("🧬 각성!", "🧬 Awakened!") : T(`숙련 +${(S.mast[k] || 0) - m0}`, `Mastery +${(S.mast[k] || 0) - m0}`));
  } else if (atCapOf(k)) {
    // 🎯 감각 훈련: 초월 III까지 끝난 능력치는 다음 경기에서만 +5
    S.sharp = S.sharp || {}; S.sharp[k] = 5;
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const txt = T(`🎯 ${STAT_NAME[k]} 감각 훈련 · 다음 경기 ${STAT_NAME[k]} +5`, `🎯 ${STAT_NAME[k]} sharpness · +5 ${STAT_NAME[k]} next match`);
    addLog(txt); S.lastAct = { key: k, txt };
    floatFx(btn, T("🎯 다음 경기 +5", "🎯 +5 next match"));
  } else {
    const g = trainGain(k);
    const before = S.stats[k];
    S.stats[k] = clamp(S.stats[k] + g, 1, statCap(k));
    addMast(k, S.buff > 1 ? 2 : 1);
    S.cond = clamp(S.cond - trainCost(), 0, 100);
    S.buff = 1;
    addLog(`${em} ${STAT_NAME[k]} Training +${(S.stats[k] - before).toFixed(1)} → ${Math.round(S.stats[k])}${used}`);
    S.lastAct = { key: k, txt: `${em} ${STAT_NAME[k]} +${(S.stats[k] - before).toFixed(1)} → ${Math.round(S.stats[k])}${used}` };
    floatFx(btn, `${STAT_NAME[k]} +${(S.stats[k] - before).toFixed(1)}`);
  }
  if (risk && Math.random() * 100 < risk * (1 - G("shin") * .2) * (1 + (typeof tfx === "function" ? tfx("inj") : 0))) {
    S.injured = randi(1, 2);
    S.cond = clamp(S.cond - 10, 0, 100);
    addLog(`🤕 Injured from overtraining! You can only rehab for ${S.injured} turns.`);
    if (S.lastAct) S.lastAct.txt += " · 🤕 Injured";
  }
}
function rivalGrow(scale = 1) {
  const rv = S.rival;
  if (rv.hurt > 0) { if (S.phase !== "pro") rv.hurt--; return; }   // 프로: 부상 결장은 경기 수로 줄어요(tickAvailability)
  const my = OVR(), ro = ROVR();
  const rubber = clamp(1 + (my - ro) / 12, .6, 1.5) * DF().rival * (S.phase === "pro" ? .55 : 1);
  const age = S.phase === "youth" ? 1 : rv.age <= 23 ? .85 : rv.age <= 27 ? .6 : rv.age <= 30 ? .4 : .2;
  const keys = Object.entries(POS[rv.pos].w).filter(([, w]) => w > 0).map(([k]) => k);
  for (let i = 0; i < 2; i++) {
    const k = Math.random() < .7 ? pickWeighted(rv.pos) : pick(keys);
    if (atCapOf(k, rv)) { if (rv.talent[k] < 5) { if (Math.random() < .5 * scale) addMast(k, 2, rv); } else if (trOf(k, rv) < 3 && Math.random() < .5 * scale) transAttempt(k, rv); continue; }   // 나와 같은 규칙: ★5 전엔 각성, ★5면 초월 도전
    const v = rv.stats[k], dim = v >= 92 ? .3 : v >= 85 ? .5 : v >= 75 ? .7 : 1;
    rv.stats[k] = clamp(v + rand(1.6, 3) * talentMul(rv.talent[k]) * rubber * age * dim * scale * .8, 1, statCap(k, rv));
    if (Math.random() < .5 * scale) addMast(k, 1, rv);   // 라이벌도 훈련한 만큼 숙련이 쌓여요
  }
}
function pickWeighted(pos) {
  const ent = Object.entries(POS[pos].w).filter(([, w]) => w > 0);
  let r = Math.random() * ent.reduce((a, [, w]) => a + w, 0);
  for (const [k, w] of ent) { if ((r -= w) <= 0) return k; }
  return ent[0][0];
}

async function maybeEvent() {
  if (S.turn < 1) return false;
  derbyEve();
  const sig = takeSig();
  let ev, d = {};
  if (sig) { ev = { id: sig.k, ...SIG_EVENTS[sig.k] }; d = sig.d || {}; S.ev["sig_" + sig.k] = S.turn; }
  else {
    if (Math.random() > (S.phase === "youth" ? .22 : .17)) return false;
    ev = pickEvent(S);
    if (!ev) return false;
    S.ev[ev.id] = S.turn;
  }
  const choices = typeof ev.choices === "function" ? ev.choices(S) : ev.choices, id = sig ? sig.k : ev.id;
  const choice = await modal({
    emoji: ev.emoji, img: evImg(id), title: `${ev.emoji} ${ev.title}`, html: `${sig ? `<p class="sig-tag">📡 Just happened</p>` : ""}<p class="ev-text">${esc(evText({ ...ev, id }, S, d)).replace(/\n/g, "<br/>")}</p>`,
    buttons: choices.map((c, i) => ({ label: c.label, hint: c.hint, value: i, cls: "btn-choice" })),
  });
  S._d = d;
  const out = choices[choice].fx(S);
  delete S._d;
  noteEvent(id, choice);
  addLog(`${ev.emoji} ${ev.title}: ${choices[choice].label.replace(/^\S+\s/, "")} → ${out}`);
  await modal({ emoji: ev.emoji, title: "Result", html: `<p class="ev-out">${out.split(" · ").join("<br/>")}</p>`, buttons: [{ label: "Continue", value: 1, cls: "btn-primary" }] });
  if (id === "betray" || id === "dyback") { derbyEve(); if (S.sig[0] && S.sig[0].k === "dyhome") await maybeEvent(); }   // 개막전 상대가 바로 친정팀이면 전야까지 이어서
  return true;
}

/* 행동 하나 → 결과 → (이벤트) → 다음 단계. 반환: "ok" | "stop" (자동 진행이 멈출 이유) */
async function turn(a, btn, fromAuto = false) {
  if (busy) return "stop";
  busy = true;
  try {
    if (S.injured > 0 && a.kind === "train") a = { kind: "rest" };
    const wasInjured = S.injured;
    applyAction(a, btn);
    S.turn++;
    if (!fromAuto) await showAwake(); else if (S.awake && S.awake.length) toast(S.awake.splice(0).map((x) => x.msg).join("<br/>"), 3500);   // 자동 진행은 멈추지 않고 짧게만 알려요
    rivalGrow();
    if (G("nutrition")) S.cond = clamp(S.cond + G("nutrition") * 2, 0, 100);
    if (S.money >= 150 && !S.shopOpen) { S.shopOpen = true; addLog("🛍️ The Shop is open!"); }
    renderMain();
    if (!fromAuto) await sleepMs(250);
    let hadEvent = false;
    try { hadEvent = await maybeEvent(); } catch (e) { console.warn("event", e); }   // 이벤트에 문제가 있어도 진행은 막히지 않게
    const newInjury = !wasInjured && S.injured > 0;
    if (S.phase === "youth") {
      const left = S.month <= 6 ? 6 - S.month : 12 - S.month;
      if (left === 0) {
        // 대회 달: 바로 대회로 넘어가지 않고 메인에 "대회장으로" 버튼 (프로의 "경기장으로"와 같은 흐름)
        S.pending = "tournament"; save(); busy = false;
        renderMain(); window.scrollTo({ top: Math.max(0, $("actions").getBoundingClientRect().top + window.scrollY - 220), behavior: "smooth" });
        return "stop";
      }
      nextMonth();
    } else {
      S.pending = "match"; save(); busy = false;
      if (fromAuto) { await proRound(); return "stop"; }
      renderMain(); window.scrollTo({ top: Math.max(0, $("actions").getBoundingClientRect().top + window.scrollY - 220), behavior: "smooth" });
      return "stop";
    }
    save(); renderMain();
    if (S.shopOpen && !S.flags.shopTip) { S.flags.shopTip = 1; await tip("t-shop", "You can spend your savings at the 🛍️ <b>Shop</b>. Gear has permanent effects."); }
    return hadEvent || newInjury ? "stop" : "ok";
  } finally { busy = false; }
}
function nextMonth() {
  S.month++;
  if (S.month > 12) {
    S.month = 1; S.year++; S.age++; S.rival.age++;
    // 계측: 유스 1·2년차가 끝나 다음 해로 넘어가는 순간 (월이 12를 넘는 건 한 해에 한 번)
    if (S.phase === "youth" && (S.year === 2 || S.year === 3) && typeof track === "function") track(S.year === 2 ? "youth_y2" : "youth_y3", { ovr: OVR(), diff: S.diff });
  }
  S.cond = clamp(S.cond + 4, 0, 100);
  S.money += 5;
  if (S.injured > 0) S.injured--;
}

/* ---------- 자동 진행 (유스) ---------- */
async function openAuto() {
  const keys = Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1]).filter(([, w]) => w > 0).map(([k]) => k);
  const v = await modal({
    emoji: "⏩", title: "Auto-play",
    html: S.phase === "pro" ? `<p>Picks this round's training for you and goes straight to the match.<br/>Rests instead if your condition is low or you are injured.</p>` : `<p>Trains and rests on its own until right before the next tournament.<br/>Rests when Condition is low, and stops when an event occurs.</p>`,
    buttons: [{ label: "⚖️ Position Balance", value: "bal", cls: "btn-primary" }, ...keys.slice(0, 4).map((k) => ({ label: `${STATS.find((s) => s.key === k).emoji} ${STAT_NAME[k]} Focus`, value: k })), ...(S.phase === "pro" ? [{ label: `⚡ Fast-forward ${ROUNDS - S.pro.round} rounds (results only)`, value: "quick" }] : []), { label: "Cancel", value: null }],
  });
  if (!v) return;
  if (v === "quick") return quickSeason(true);
  if (S.phase === "pro") {
    let a;
    if (S.injured > 0 || S.cond < 45) a = { kind: "rest" };
    else { let k = v; if (v === "bal" || !canGrow(v)) k = bestTrainKey(); a = { kind: "train", key: k }; }
    const btn = $("actions").querySelector(a.kind === "rest" ? "[data-rest]" : `[data-train="${a.key}"]`);
    return turn(a, btn, true);
  }
  for (let guard = 0; guard < 13; guard++) {
    if (S.phase !== "youth" || !$("scr-main").classList.contains("active")) break;
    const left = S.month <= 6 ? 6 - S.month : 12 - S.month;
    let a;
    if (S.injured > 0 || S.cond < 42 || (left <= 1 && S.cond < 62)) a = { kind: "rest" };
    else {
      let k = v;
      if (v === "bal" || !canGrow(v)) k = bestTrainKey();
      a = { kind: "train", key: k };
    }
    const btn = $("actions").querySelector(a.kind === "rest" ? "[data-rest]" : `[data-train="${a.key}"]`);
    const r = await turn(a, btn, true);
    if (r !== "ok") break;
    await sleepMs(320);
  }
}

/* ---------- 경기 공통 ---------- */
/* ---------- 경기 공통 (모든 경기가 world.js 엔진으로) ---------- */
/* 원정 유니폼: 주색·보조색·흰색·검정 중 우리 팀 색과 잔디색에서 가장 먼 걸로 */
function awayKit(home, away) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const d = (a, b) => { const [x, y] = [h(a), h(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  if (d(home[0], away[0]) >= 150) return away;
  const cands = [[away[1], away[0]], ["#f2f2f2", away[0]], ["#111111", away[0]], ["#f6d23a", "#111111"]];
  return cands.map((k) => [k, Math.min(d(k[0], home[0]), d(k[0], "#2a7f44") * 1.2)]).sort((x, y) => y[1] - x[1])[0][0];
}
function kitClash(a, b) {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [h(a), h(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 110;
}
function teamBadge(T, kit) {
  if (crestId(T.name)) return `<div class="crest-big">${crestHTML(T.name, 66)}</div>`;
  if (T.nat) return `<div class="crest nat">${NATIONS[T.nat].flag}</div>`;
  return `<div class="crest" style="background:${kit[0]};border-color:${kit[1]}">${esc(T.name.slice(0, 1))}</div>`;
}
const tStr = (T) => T.xi.reduce((s, p) => s + pOvr(p), 0) / Math.max(1, T.xi.length);
/* o = { title, sub, mine:팀, opp:팀, mySide:"home"|"away", forceQuick } → { r(내 기준 요약), res(엔진 결과), m } */
/* 계측: 유스 첫 경기 시작 (경기 보기 / 결과만 보기를 누른 순간 한 번, mode: watch·quick). 새로고침 중복은 저장 밖 키 하나로 막아요 */
function trackYouthStart(mode) {
  if (!S || S.phase !== "youth" || S.year !== 1 || S.youth.apps !== 0 || typeof track !== "function") return;
  const k = SAVE_KEY.replace("save-v1", "yms"), sig = [S.name, S.pos, S.rival && S.rival.name, S.look && S.look.number].join("|");
  try { if (localStorage.getItem(k) === sig) return; localStorage.setItem(k, sig); } catch {}
  track("youth_match_start", { mode });
}
async function matchFlow(o) {
  show("scr-match");
  $("mt-title").innerHTML = o.title; $("mt-sub").innerHTML = o.sub || "";
  const meP = o.mine.xi.find((p) => p.id === "me") || o.mine.bench.find((p) => p.id === "me");
  const starter = o.mine.xi.some((p) => p.id === "me");
  const absent = !meP;
  const rvOpp = [...o.opp.xi, ...(o.opp.bench || [])].some((p) => p.id === "rv");
  const rvMate = o.mine.xi.some((p) => p.id === "rv");
  const oppKit = awayKit(o.mine.kit, o.opp.kit);
  const body = $("mt-body");
  const race = o.race;
  body.innerHTML = `
    <div class="pre">
      <div class="pre-vs">
        <div class="pre-team"><div id="pre-me"></div><b>${esc(o.mine.name)}</b><small>${o.mine.form ? `${o.mine.form} · ${STYLES[o.mine.style || "bal"].name} · ` : ""}Str ${Math.round(tStr(o.mine))}</small></div>
        <div class="pre-mid"><b>VS</b></div>
        <div class="pre-team"><div id="pre-opp"></div><b>${esc(o.opp.name)}</b><small>${o.opp.form ? `${o.opp.form} · ${STYLES[o.opp.style || "bal"].name} · ` : ""}Str ${Math.round(tStr(o.opp))}</small></div>
      </div>
      ${derbyBanner(o.mine.name, o.opp.name)}
      ${rvOpp ? `<div class="pre-rv">⚔️ Rival <b>${esc(S.rival.name)}</b> ${o.opp.xi.some((p) => p.id === "rv") ? "is starting" : "is on the bench"}! H2H ${S.h2h.w}W ${S.h2h.d}D ${S.h2h.l}L</div>` : rvMate ? `<div class="pre-rv">🤝 Rival <b>${esc(S.rival.name)}</b> is on your team</div>` : ""}
      ${race && !absent ? `<div class="pre-race">${race.slots ? `Battle for ${race.slots} ${ROLE_KO[S.pos]} starting spot(s) in ${race.form}` : `⚠️ No ${ROLE_KO[S.pos]} spot in the coach's ${race.form} · competing for another role`} (Start chance ${Math.round(race.p * 100)}%)<b>${race.rivals.slice(0, 3).map((p) => `${esc(p.n)} ${Math.round(pOvr(p))}`).join(" · ")}</b></div>` : ""}
      <div class="pre-info"><div>${absent ? (S.ban > 0 && S.injured <= 0 ? "⛔ Out due to suspension" : "🤕 You'll miss this match") : starter ? "✅ Starting" : "🪑 On the bench · waiting for a sub chance"}</div><div>🩹 Condition ${Math.round(S.cond)} · Form ${formStr(S.form)}</div></div>
      <div class="pre-xi">${o.mine.xi.map((p) => `<span class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}">${ROLE_KO[p.r]} ${esc(p.n)}</span>`).join("")}</div>
      ${S.cond < 45 && !absent ? `<div class="warn">⚠️ Low Condition: you'll play with reduced stats</div>` : ""}
      ${absent ? "" : `<div class="mode-pick"><span>Key moment</span><button data-mode="0" class="${SET.auto ? "" : "on"}">🎮 Manual</button><button data-mode="1" class="${SET.auto ? "on" : ""}">🤖 Auto</button></div>`}
      <button class="btn btn-primary" id="b-watch">${absent ? "📺 See Result" : "▶️ Watch match"}</button>
      ${absent ? "" : `<button class="btn btn-ghost" id="b-quick">⚡ Results only</button>`}
    </div>`;
  // 양쪽 모두 팀 엠블럼 (대표팀은 국기, 유스팀은 유니폼 색). 나·라이벌 얼굴은 엠블럼 옆 작은 배지로
  $("pre-me").innerHTML = teamBadge(o.mine, o.mine.kit);
  $("pre-opp").innerHTML = teamBadge(o.opp, oppKit);
  const meB = document.createElement("div"); meB.className = "pre-face"; meB.appendChild(avatarCanvas(S.look, o.mine.kit, 30, { mood: "angry" })); $("pre-me").appendChild(meB);
  if (rvOpp) { const rB = document.createElement("div"); rB.className = "pre-face rv"; rB.appendChild(avatarCanvas(S.rival.look, oppKit, 30, { mood: "smug" })); $("pre-opp").appendChild(rB); }
  body.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { SET.auto = b.dataset.mode === "1"; saveSet(); Sfx.tap(); body.querySelectorAll("[data-mode]").forEach((x) => x.classList.toggle("on", x === b)); });
  const choice = o.forceQuick ? "quick" : await new Promise((res) => {
    $("b-watch").onclick = () => res(absent ? "quick" : "watch");
    const q = $("b-quick"); if (q) q.onclick = () => res("quick");
  });
  if (!o.forceQuick) trackYouthStart(choice);
  const H = o.mySide === "home" ? o.mine : o.opp, A = o.mySide === "home" ? o.opp : o.mine;
  // v5 엔진: 모든 경기를 실제로 시뮬레이션해요. 결과만 보기는 내 승부처를 자동(같은 확률)으로 풀어요
  const v5 = typeof ENG5 !== "undefined" && ENG5.on;
  let m = v5 ? null : genMatch(H, A);
  if (v5) { H.subs = H.subs || planSubs(H.xi, H.bench || [], H.meBench); A.subs = A.subs || planSubs(A.xi, A.bench || [], A.meBench); }   // 경기 보기 화면이 교체 계획을 먼저 써요
  if (v5 && choice !== "watch") m = runSim(H, A, { moments: true, auto: autoMoment });
  let pmR = null;
  if (choice === "watch") {
    body.innerHTML = `<div id="match-root"></div>`;
    if (!SET.seenMini) { SET.seenMini = 1; saveSet(); await tip("t-mini", "When a <b>🔥 Key moment</b> comes during a match, the camera zooms in on your player.<br/><br/>⚽ Shot: aim away from the keeper → power in the green<br/>🏃 Dribble: go the opposite way the defense leans<br/>🎯 Pass: to an open teammate, before offside<br/>🛡️ Tackle: the moment the ball runs too far<br/><br/>Too much hassle? Turn on <b>🤖 Auto key moments</b>."); }
    const mySubs = o.mine.subs.find((s) => s.in.id === "me");
    const rvSide = rvOpp ? "away" : rvMate ? "home" : null;
    try { pmR = await playMatch($("match-root"), {
      home: { name: o.mine.name, kit: o.mine.kit, str: tStr(o.mine) }, away: { name: o.opp.name, kit: oppKit, str: tStr(o.opp) },
      m, live: v5 ? { H, A } : null, mySide: o.mySide, auto: !!SET.auto, diffShot: DIFF[S.diff || "normal"].shot,
      me: { name: S.name, look: S.look, pos: S.pos, stats: S.sharp ? Object.fromEntries(Object.entries(S.stats).map(([k, v]) => [k, v + (S.sharp[k] || 0)])) : S.stats, starter, subMin: mySubs ? mySubs.min : null },
      rival: rvSide ? { name: S.rival.name, pos: S.rival.pos, side: rvSide, number: S.rival.look.number } : null,
      onAutoChange: (v) => { SET.auto = v; saveSet(); },
    });
    } catch (err) {
      console.error(err); const b = errBrief(err);
      if (typeof track === "function") track("js_error", { msg: "watch: " + b, ver: VERSION });
      toast("⚠️ The match view hit a problem, so we played it as result-only<br/><small>" + esc(b) + "</small>", 6000);
      if (v5) pmR = runSim(H, A, { moments: true, auto: autoMoment }); else resolveAuto(m);
    }
  } else if (!v5) resolveAuto(m);
  if (v5 && choice === "watch") m = pmR;
  const res = finishMatch(m);
  if (S.sharp && [...res.all.values()].some((x) => x.p.id === "me")) S.sharp = null;   // 🎯 감각 버프는 뛴 경기 한 번만
  if (S.video && [...res.all.values()].some((x) => x.p.id === "me")) S.video = 0;   // 🎬 분석 영상도 뛴 경기 한 번만
  const r = summarize(res, m, o.mySide, rvOpp);
  // 내 경고·퇴장·부상 — 프로에서는 징계가 다음 경기로 이어져요
  for (const i of res.cards.filter((x) => x.p.id === "me")) {
    if (i.kind === "inj") { const n = randi(1, 3); S.injured = Math.max(S.injured, n); r.cards.push(`🚑 Injured in the match, out for ${n} games`); addLog(`🚑 Injured during the match, out for ${n} games`); }
    else if (S.phase === "pro") {
      if (i.kind === "yc") { S.ycount = (S.ycount || 0) + 1; r.cards.push(`🟨 Yellow card (${S.ycount} this season)`); if (S.ycount % 5 === 0) { S.ban = Math.max(S.ban || 0, 1); r.cards.push("⛔ 5 yellow cards, suspended for the next match"); } }
      else { S.ban = i.kind === "rc" ? 2 : 1; r.sentOff = true; r.cards.push(`🟥 Sent off! Suspended for the next ${S.ban} games`); addLog(`🟥 Sent off, ${S.ban}-game suspension`); }
    } else r.cards.push(i.kind === "yc" ? "🟨 Yellow card" : "🟥 Sent off");
  }
  return { res, m, r };
}
function summarize(res, m, mySide, rvOpp) {
  const meX = [...res.all.values()].find((x) => x.p.id === "me");
  const gf = mySide === "home" ? res.hg : res.ag, ga = mySide === "home" ? res.ag : res.hg;
  return {
    gf, ga, res: gf > ga ? "W" : gf < ga ? "L" : "D",
    rating: meX ? res.ratings.get(meX.p) : 0, mom: !!meX && res.mom === meX.p, played: !!meX, mins: meX ? meX.mins : 0,
    goals: meX ? meX.g : 0, assists: meX ? meX.a : 0, saves: meX ? meX.blk : 0,
    moments: m.evs.filter((e) => e.mom && e.res).map((e) => ({ type: e.mom, ok: e.res.ok })),
    rivalGoal: rvOpp && res.goals.some((g) => g.sh.id === "rv"), rvX: [...res.all.values()].find((x) => x.p.id === "rv"),
    goalsList: res.goals, mySide, cards: [],
    my: meX ? { pa: meX.pa, pc: meX.pc, sh: meX.sh, sot: meX.sot, xg: meX.xg, kp: meX.kp + meX.a, da: meX.da, dc: meX.dc, ta: meX.ta, tc: meX.tc, ic: meX.ic, cl: meX.cl, bk: meX.blk, sv: meX.sv, r: meX.p.r, sr: typeof subOk === "function" && subOk(meX.p) ? meX.p.sr : null, cs: ga === 0, g: meX.g, a: meX.a } : null,
    tm: res.team ? (mySide === "home" ? [res.team.home, res.team.away] : [res.team.away, res.team.home]) : null,
  };
}
/* 경기 리포트 표 — 우리 / 상대 */
function teamStatsHTML(tm) {
  if (!tm) return "";
  const [a, b] = tm, pct = (t) => t.pa ? Math.round(t.pc / t.pa * 100) : 0;
  const row = (l, x, y, hi) => `<div class="ts-row"><b class="${hi === 1 ? "hi" : ""}">${x}</b><span>${l}</span><b class="${hi === -1 ? "hi" : ""}">${y}</b></div>`;
  const cmp = (x, y) => x > y ? 1 : x < y ? -1 : 0;
  return `<div class="tstats">${row("Possession", a.pos + "%", b.pos + "%", cmp(a.pos, b.pos))}${row("Shots (on target)", `${a.sh} (${a.sot})`, `${b.sh} (${b.sot})`, cmp(a.sh, b.sh))}${row("Expected goals xG", a.xg.toFixed(1), b.xg.toFixed(1), cmp(a.xg, b.xg))}${row("Passes (accuracy)", `${a.pa} (${pct(a)}%)`, `${b.pa} (${pct(b)}%)`, cmp(pct(a), pct(b)))}${row("Tackles", a.ta, b.ta, cmp(a.ta, b.ta))}</div>`;
}
/* 경기 기록 칸 순서: 세부 역할마다 중요한 것부터 */
const MATCH_LAY = {
  tg: ["shot", "xg", "kp", "dri", "pass", "tack"], ss: ["kp", "shot", "dri", "pass", "xg", "tack"], fw: ["shot", "xg", "kp", "dri", "pass", "tack"],
  if: ["shot", "dri", "kp", "xg", "pass", "tack"], tw: ["kp", "dri", "pass", "shot", "tack", "xg"], wg: ["dri", "kp", "shot", "pass", "xg", "tack"],
  am: ["kp", "shot", "dri", "pass", "xg", "tack"], cm: ["pass", "kp", "tack", "ic", "dri", "shot"], dm: ["tack", "ic", "pass", "cl", "bk", "kp"], mf: ["pass", "kp", "tack", "ic", "shot", "dri"],
  cb: ["tack", "ic", "cl", "bk", "pass", "cs"], fb: ["tack", "ic", "kp", "dri", "pass", "cs"], wb: ["kp", "dri", "tack", "ic", "pass", "cs"], df: ["tack", "ic", "cl", "bk", "pass", "cs"],
  gk: ["sv", "cs", "cl", "pass", "ic", "kp"],
};
/* 경기 결과 한 줄: 포지션(세부 역할)에 맞는 핵심 기록 3개 + 골·도움 */
const MATCH_KEY = { tg: ["g", "sh", "a"], ss: ["g", "a", "kp"], fw: ["g", "sh", "a"], if: ["g", "a", "dc"], tw: ["a", "kp", "dc"], wg: ["g", "a", "dc"], am: ["g", "a", "kp"], cm: ["kp", "pp", "tc"], dm: ["tc", "ic", "pp"], mf: ["kp", "pp", "tc"], cb: ["tc", "cl", "ic"], fb: ["tc", "kp", "dc"], wb: ["kp", "dc", "tc"], df: ["tc", "cl", "ic"], gk: ["sv", "cs"] };
function matchKeyLine(s) {
  if (!s) return "";
  const pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
  const F = {
    g: () => `⚽ ${s.g || 0}${T("골", "G")}`, a: () => `🅰️ ${s.a || 0}${T("도움", "A")}`, kp: () => `🎩 ${T("키패스", "KP")} ${s.kp || 0}`,
    sh: () => `🎯 ${T("슈팅", "Shots")} ${s.sh || 0}(${s.sot || 0})`, dc: () => `💨 ${T("드리블", "Dribbles")} ${s.dc || 0}/${s.da || 0}`,
    tc: () => `🦵 ${T("태클", "Tackles")} ${s.tc || 0}/${s.ta || 0}`, ic: () => `✋ ${T("가로채기", "Int")} ${s.ic || 0}`, cl: () => `🧹 ${T("걷어내기", "Clr")} ${s.cl || 0}`,
    pp: () => `🧭 ${T("패스", "Pass")} ${pp}%`, sv: () => `🧤 ${T("선방", "Saves")} ${s.sv || 0}`, cs: () => s.cs ? T("🧱 무실점", "🧱 Clean sheet") : "",
  };
  const keys = [...(MATCH_KEY[s.sr] || MATCH_KEY[s.r] || MATCH_KEY.fw)];
  if ((s.g || 0) > 0 && !keys.includes("g")) keys.push("g");
  if ((s.a || 0) > 0 && !keys.includes("a")) keys.push("a");
  return keys.map((k) => F[k]()).filter(Boolean).join(" · ");
}
function myStatsHTML(s) {
  if (!s) return "";
  const c = (v, l) => `<span><b>${v}</b><small>${l}</small></span>`, pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
  const cells = {
    pass: c(`${s.pc}/${s.pa}`, `Pass ${pp}%`), shot: c(`${s.sh} (${s.sot})`, "Shots (on target)"), xg: c(s.xg.toFixed(2), "xG"), kp: c(s.kp, "Key passes"),
    dri: c(`${s.dc}/${s.da}`, "Dribbling"), tack: c(`${s.tc}/${s.ta}`, "Tackles"), ic: c(s.ic || 0, "Interceptions"), cl: c(s.cl || 0, "Clearances"), bk: c(s.bk || 0, "Blocks"),
    sv: c(s.sv || 0, "Saves"), cs: c(s.cs ? "✅" : "-", "Clean sheet"),
  };
  const lay = MATCH_LAY[s.sr] || MATCH_LAY[s.r] || MATCH_LAY.fw;
  return `<div class="mystats">${lay.map((k) => cells[k]).join("")}</div>`;
}

/* 시즌 상세 스탯 한 줄 */
function seasonStatHTML(s, role = S.pos) {
  if (!s || !s.ap) return "";
  if (role === "df" || role === "gk") {
    const pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
    return `<div class="mystats"><span><b>${s.tc || 0}/${s.ta || 0}</b><small>Tackles</small></span><span><b>${s.ic || 0}</b><small>Interceptions</small></span><span><b>${s.cl || 0}</b><small>Clearances</small></span><span><b>${s.bk || 0}</b><small>Blocks</small></span><span><b>${s.cs || 0}</b><small>Clean sheets</small></span><span><b>${pp}%</b><small>Pass acc. (${s.pa || 0})</small></span>${s.sv ? `<span><b>${s.sv}</b><small>Saves</small></span>` : ""}</div>`;
  }
  const pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
  return `<div class="mystats"><span><b>${pp}%</b><small>Pass acc. (${s.pa})</small></span><span><b>${s.kp || 0}</b><small>Key passes</small></span><span><b>${s.sh || 0} (${s.sot || 0})</b><small>Shots (on target)</small></span><span><b>${((s.xg || 0) / 100).toFixed(1)}</b><small>xG</small></span><span><b>${s.dc || 0}/${s.da || 0}</b><small>Dribbles</small></span><span><b>${s.tc || 0}/${s.ta || 0}</b><small>Tackles</small></span>${s.sv ? `<span><b>${s.sv}</b><small>Saves</small></span>` : ""}</div>`;
}
async function showResult(r, lines, btnLabel = "Continue") {
  const box = document.createElement("div");
  box.className = "result";
  const cls = r.rating >= 8 ? "s" : r.rating >= 7 ? "a" : r.rating >= 6 ? "b" : "c";
  box.innerHTML = `
    <div class="r-score">${r.gf} : ${r.ga} <span>${r.res === "W" ? "Win 🎉" : r.res === "D" ? "Draw 🤝" : "Loss 💧"}</span></div>
    ${r.played ? `<div class="r-rating ${cls}">Rating <b>${r.rating.toFixed(1)}</b>${r.mom ? ` <em>⭐ MOTM</em>` : ""}</div>
    <div class="r-stats">${r.mins}${T("분", "min")}${r.my ? ` · <b>${esc(typeof roleName === "function" ? roleName({ r: r.my.r, sr: r.my.sr, p: null }) : ROLE_KO[r.my.r])}</b>` : ""} · ${T("승부처", "Moments")} ${r.moments.filter((m) => m.ok).length}/${r.moments.length}</div>${r.my ? `<div class="r-key">${matchKeyLine(r.my)}</div>` : ""}` : `<div class="r-stats">You didn't get to play</div>`}
    ${myStatsHTML(r.my)}
    ${teamStatsHTML(r.tm)}
    ${r.goalsList.length ? `<div class="r-goals">${r.goalsList.map((g) => { const us = !r.mySide || g.side === r.mySide; return `<div class="gl ${us ? "us" : "them"}"><em>${g.min}'</em><span><i>⚽ ${g.sh.id === "me" ? "<b>" + esc(g.sh.n) + "</b>" : esc(g.sh.n)}</i>${g.as ? `<small>Assist ${g.as.id === "me" ? "<b>" + esc(g.as.n) + "</b>" : esc(g.as.n)}</small>` : ""}</span></div>`; }).join("")}</div>` : ""}
    <div class="r-lines">${lines.map((l) => `<div>${l}</div>`).join("")}</div>
    ${S.rewardPay && S.rewardPay.fresh && typeof W2Reward !== "undefined" && W2Reward.payResultButton ? W2Reward.payResultButton() : ""}
    <button class="btn btn-primary" id="b-res">${btnLabel}</button>`;
  const body = $("mt-body");
  const old = body.querySelector(".result"); if (old) old.remove();
  body.appendChild(box);
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  if (r.mom) Sfx.good();
  const bp = box.querySelector("#b-h5-pay");   // 📺 광고 보고 이번 경기 수당 2배
  if (bp) bp.onclick = async () => { bp.disabled = true; await W2Reward.openPay(); if (S.rewardPay && S.rewardPay.used) { bp.innerHTML = T(`✅ 수당 2배 받음 <small>+${fmtMoney(S.rewardPay.pay)}</small>`, `✅ Match pay doubled <small>+${fmtMoney(S.rewardPay.pay)}</small>`); bp.classList.add("done"); } else bp.disabled = false; };
  await new Promise((res) => ($("b-res").onclick = res));
  if (S.rewardPay) S.rewardPay.fresh = false;
}
/* ⭐ 경기 명성: 지금 명성 등급에 걸맞은 활약을 해야 올라요.
 * 기대 평점 = 6.3 + 등급×0.07 (+ 리그 수준보다 높은 등급이면 등급마다 0.4씩 더 엄격하게)
 * 그보다 못하면 명성이 깎이고, 팀이 지면 조금 더 깎여요. 유명할수록 비판도 커요. */
const FAME_RES = { W: 1, D: 0, L: -1.5 };
function fameCapG(prestige) { return Math.round(3 + prestige * 2.7); }   // K리그1 6(국가대표급) · 네덜란드·포르투갈 8(월드스타) · 스페인·프리미어 11
/* 최고 리그(명성 2.4 이상)와 대륙컵·월드컵에서는 상한을 넘은 등급도 잘하면 계속 올라요 (v2.17.0). 못하면 전처럼 깎여요 */
const FAME_TOP = 2.4;
function fameDelta(r, prestige) {
  const g = fameGrade(S.fame).i, cap = fameCapG(prestige), top = prestige >= FAME_TOP, gi = Math.min(g, 13), ov = top ? Math.min(1, Math.max(0, g - cap)) : Math.max(0, g - cap);
  const bar = 6.3 + gi * .07 + ov * .4;
  let d = (r.rating - bar) * 3 + r.goals * 2 + r.assists * 1.5 + (r.mom ? 3 : 0) + (S.phase === "pro" ? FAME_RES[r.res] || 0 : 0);
  if (d < 0) d *= 1 + gi * .06;                        // 유명할수록 부진에 대한 비판이 커요
  else { const up = Math.pow(.5, Math.max(0, g - cap + 1)); d *= top ? Math.max(.5, up) : up; }   // 리그 수준에 닿으면 더 오르기 어려워요
  return top && d > 0 ? d : d - ov * 3;                 // 리그 수준보다 높은 명성은 서서히 내려와요
}
/* 🌍 월드컵에서 이긴 경기는 명성이 깎이지 않아요: 최소 +3, 평점 7 이상이면 최소 +8 (승부차기 승리 포함) */
const wcFameMin = (f, r, won) => won ? Math.max(f, r.rating >= 7 ? 8 : 3) : f;
function applyMatch(r, opts = {}) {
  const lines = [];
  if (opts.rival) {
    if (r.res === "W") S.h2h.w++; else if (r.res === "D") S.h2h.d++; else S.h2h.l++;
    lines.push(`⚔️ Rival head-to-head ${S.h2h.w}W ${S.h2h.d}D ${S.h2h.l}L${r.rvX ? ` · ${esc(S.rival.name)} rating ${opts.rvRating ?? "-"}` : ""}`);
    if (r.rivalGoal) lines.push(`😤 ${esc(S.rival.name)} scored against you`);
  }
  lines.push(...(r.cards || []));
  const prestige = opts.prestige || 1;
  if (!r.played) {
    /* 유명한 선수가 계속 못 뛰면 조금씩 잊혀요 (리그의 얼굴 이상) */
    const gi = fameGrade(S.fame).i;
    if (S.phase === "pro" && gi >= 7 && !opts.big) { const d = Math.round(Math.min(gi, 13) * .4); S.fame = Math.max(0, S.fame - d); lines.push(`⭐ Fame -${d} (didn't play)`); }
    return lines;
  }
  let f = Math.round(fameDelta(r, prestige) * ORIGINS[S.origin].fame * (S.phase === "youth" ? .6 : .6 + prestige * .2) * (opts.big || 1));
  if (opts.wc) f = wcFameMin(f, r, opts.won);
  const fb = typeof F === "function" ? F("fame") : 0;
  const tf = (typeof tfx === "function" ? tfx("fame") : 0), gF = r.goals > 0 ? (typeof tfx === "function" ? tfx("goalFame") : 0) : 0;
  const f2 = (f > 0 && (fb || tf) ? Math.round(f * (1 + fb + tf)) : f) + gF;
  S.fame = Math.max(0, S.fame + f2);
  lines.push(`⭐ Fame ${f2 >= 0 ? "+" : ""}${f2}${f2 !== f ? " 🎉" : ""}`);
  if (r.mom && S.phase === "pro") addMast(mainStatOf(S.pos), 2);
  const pf = S.form;
  if (r.rating >= 7.6) S.form = clamp(S.form + 1, -3, 3); else if (r.rating <= 5.7) S.form = clamp(S.form - 1, -3, 3);
  if (S.form < pf && G("mental") && Math.random() < G("mental") * .25) { S.form = pf; lines.push("🧘 Form held thanks to your mental coach"); }
  if (S.form !== pf) lines.push(`Form ${S.form > pf ? "▲" : "▼"} ${formStr(S.form)}`);
  S.cond = clamp(S.cond - (r.mins >= 60 ? 10 : 4), 0, 100);
  if (typeof achAfterMatch === "function") lines.push(...achAfterMatch(r));
  return lines;
}

/* ---------- 🥅 승부차기 — 내가 키커 명단에 들면 직접 차요 ---------- */
const onAt90 = (T) => onPitchAt(T.xi, T.subs || [], 90, T.off || []);
async function shootoutUI(myOn, oppOn, myName, oppName) {
  const A = pkTakers(myOn), B = pkTakers(oppOn);
  const gA = myOn.find((p) => p.r === "gk") || myOn[0], gB = oppOn.find((p) => p.r === "gk") || oppOn[0];
  const m = $("modal"); m.hidden = false;
  let a = 0, b = 0, drawn = 0; const ra = [], rb = [];
  const dots = (arr) => arr.map((x) => x ? "⚽" : "❌").join(" ") || "·";
  const draw = (msg) => {
    m.innerHTML = `<div class="mbox wide${drawn++ ? " still" : ""}"><h3>🥅 Penalty shoot-out</h3>
      <div class="so"><div class="so-row"><b>${esc(myName)}</b><em>${a}</em><span>${dots(ra)}</span></div>
      <div class="so-row"><b>${esc(oppName)}</b><em>${b}</em><span>${dots(rb)}</span></div></div>
      <p class="so-msg">${msg}</p><div id="so-mg"></div></div>`;
  };
  const decided = (i) => i < 4 ? (a > b + (4 - i) || b > a + (4 - i)) : a !== b;
  for (let i = 0; i < 30; i++) {
    const sh = A[i % A.length];
    draw(`Kicker ${i + 1} · <b>${esc(sh.n)}</b>${sh.id === "me" ? " (Me!)" : ""}`);
    await sleepMs(sh.id === "me" ? 200 : 700);
    let ok;
    if (sh.id === "me") { const x = await MG.shot($("so-mg"), { sho: S.stats.sho, gk: eff(gB, "def"), smart: clamp(.36 / DF().shot, .22, .5), pk: true }); ok = x.ok; }
    else ok = Math.random() < pkP(sh, gB);
    ra.push(ok); if (ok) a++; (ok ? Sfx.good : Sfx.bad)();
    const sb = B[i % B.length], okb = Math.random() < pkP(sb, gA);
    draw(`${esc(sh.n)} ${ok ? "scores ⚽" : "misses ❌"}<br/>${esc(sb.n)} steps up…`);
    await sleepMs(800);
    rb.push(okb); if (okb) b++;
    draw(`${esc(sb.n)} ${okb ? "scores ⚽" : "misses ❌"}`);
    await sleepMs(600);
    if (decided(i)) break;
  }
  draw(a > b ? "🎉 Won the shoot-out!" : "💧 Lost the shoot-out…");
  await new Promise((res) => { const bt = document.createElement("button"); bt.className = "btn btn-primary"; bt.textContent = "Continue"; bt.onclick = res; m.querySelector(".mbox").appendChild(bt); });
  m.hidden = true; m.innerHTML = "";
  return { aWin: a > b, a, b };
}

/* ---------- 유스 대회 (유스 팀도 실제 선수들로) ---------- */
function youthSquad(name, kit, nat, base, extra = []) {
  const used = new Set(), ps = [];
  ROLE_SQUAD.forEach((role, i) => {
    if (extra.some((e) => e.r === role) && i < 11 && ps.filter((p) => p.r === role).length + extra.filter((e) => e.r === role).length >= SLOTS[role]) return;
    const o = base + (i < 11 ? rand(-4, 4) : rand(-9, -3));
    const p = { id: "y" + name + i, n: natName(nat, used), nat, r: role, st: genStats(role, o), a: randi(16, 18), fm: 0, inj: 0 };
    refreshO(p); ps.push(p);
  });
  const all = [...extra, ...ps];
  const xi = bestXI(all), bench = benchOf(all, xi);
  return { name, kit, xi, bench, form: "4-3-3", style: "bal", adv: 0, meBench: bench.some((p) => p.id === "me") };
}
/* 유스 대회: 8팀, 2개 조 풀리그(3경기) → 조 1·2위 4강 → 결승.
 * 조 추첨도, 다른 팀 경기도 전부 같은 엔진으로 돌려요. 라이벌 팀과는 조별리그·4강·결승 어디서든 만날 수 있고, 못 만날 수도 있어요. */
/* 🔭 스카우트 관심도 — 유스 졸업 때 프로 제안을 정하는 점수와 같은 식이에요 (지금 실력 기준) */
function scoutScore() { return OVR() + Math.min(S.fame, 120) / 24 + S.youth.trophies * 1.5 + (S.youth.deep || 0) * .8 + DIFF[S.diff || "normal"].offer; }
function scoutInfo() {
  const sc = scoutScore();
  const all = LEAGUES.flatMap((l) => l.clubs.map((c) => ({ lg: l, club: c[0], str: clubStr(l.id, c[0]) })));
  const watch = all.filter((x) => x.str <= sc + 3 && x.str >= sc - 12).sort((a, b) => b.str - a.str).slice(0, 3);
  const next = all.filter((x) => x.str > sc + 3).sort((a, b) => a.str - b.str)[0];
  return { sc, pct: Math.round(clamp((sc - 40) / 50 * 100, 0, 100)), watch, next, need: next ? Math.max(1, Math.ceil(next.str - 3 - sc)) : 0 };
}
function scoutHTML() {
  const s = scoutInfo(), prev = S.youth.scoutPrev, d = prev == null ? null : s.pct - prev;
  S.youth.scoutPrev = s.pct;
  return `<div class="scout"><div class="sc-h">🔭 Scout interest <b>${s.pct}</b>${d == null ? "" : d > 0 ? `<em class="up">▲ ${d}</em>` : d < 0 ? `<em class="dn">▼ ${-d}</em>` : `<em>-</em>`}</div>
    <div class="sc-bar"><i style="width:${s.pct}%"></i></div>
    <div class="sc-w">${s.watch.length ? "Watching: " + s.watch.map((x) => `${x.lg.flag} ${esc(x.club)}`).join(" · ") : "No clubs watching yet"}</div>
    ${s.next ? `<div class="sc-n">About +${s.need} overall and ${s.next.lg.flag} <b>${esc(s.next.club)}</b> (${s.next.lg.name}) will take notice too</div>` : ""}
    <div class="sc-t">${S.year === 3 && S.month === 12 ? "Pro offers will come soon based on this" : "Rises with your rating, fame and tournament results. Pro offers at youth graduation are decided by it"}</div></div>`;
}
function tourName() { return S.month === 12 ? (S.year === 3 ? "Youth Championship · Pro scouts are watching" : "Youth Championship") : "Spring Youth League"; }
async function runTournament() {
  const final = S.month === 12;
  const name = tourName();
  const base = 38 + S.year * 6;
  const me = { id: "me", n: S.name, r: S.pos }, rv = { id: "rv", n: S.rival.name, r: S.rival.pos };
  const myName = ORIGINS[S.origin].team;
  let rvName = ORIGINS[S.rival.origin].team;
  if (rvName === myName) rvName += " B";
  const info = { [myName]: { kit: ORIGINS[S.origin].kit, nat: ORIGINS[S.origin].nat, o: base + 1, ex: [me] },
    [rvName]: { kit: ORIGINS[S.rival.origin].kit, nat: ORIGINS[S.rival.origin].nat, o: base + 1, ex: [rv] } };
  for (const o of YOUTH_OPP) info[o[0]] = { kit: [o[1], o[2]], nat: pick(["kr", "kr", "jp", "br", "es"]), o: base + rand(-3, 3), ex: [] };
  const pool = {};
  const team = (n) => {
    if (!pool[n]) { const t = youthSquad(n, info[n].kit, info[n].nat, info[n].o, info[n].ex); pool[n] = [...t.xi, ...t.bench]; }
    const xi = bestXI(pool[n]), bench = benchOf(pool[n], xi);
    return { name: n, kit: info[n].kit, xi, bench, form: "4-3-3", style: "bal", adv: 0, meBench: bench.some((p) => p.id === "me") };
  };
  const names = Object.keys(info).sort(() => Math.random() - .5);
  const groups = [names.slice(0, 4), names.slice(4, 8)];
  const myG = groups.findIndex((gp) => gp.includes(myName));
  const tbl = Object.fromEntries(names.map((n) => [n, { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }]));
  const rec = (h, a, hg, ag) => {
    for (const [x, f, c] of [[h, hg, ag], [a, ag, hg]]) { const t = tbl[x]; t.p++; t.gf += f; t.ga += c; if (f > c) { t.w++; t.pts += 3; } else if (f === c) { t.d++; t.pts++; } else t.l++; }
  };
  const results = [], log = [];
  let metRival = 0;
  /* 한 경기 — 내 경기면 직접, 아니면 시뮬. ko면 비겼을 때 승부차기 */
  const play = async (h, a, label, ko, last) => {
    const mineH = h === myName, mineA = a === myName;
    if (!mineH && !mineA) {
      const H = team(h), A = team(a), res = playAI(H, A);
      let win = res.hg > res.ag ? h : res.ag > res.hg ? a : null, pk = "";
      if (!win && ko) { const so = shootoutAuto(onAt90(res.m.H), onAt90(res.m.A)); win = so.aWin ? h : a; pk = ` (PK ${so.a}:${so.b})`; }
      log.push(`${label} ${h} ${res.hg}:${res.ag} ${a}${pk}`);
      return { hg: res.hg, ag: res.ag, win, pk };
    }
    const opp = mineH ? a : h, rival = opp === rvName;
    if (rival) metRival++;
    const mine = team(myName), oppT = team(opp);
    const { r, res, m } = await matchFlow({ title: `🏆 Year ${S.year} ${name}`, sub: `${label}${rival ? " · ⚔️ Rival team" : ""}`, mine, opp: oppT, mySide: "home" });
    let pk = "", win = r.res === "W" ? myName : r.res === "L" ? opp : null;
    if (!win && ko) {
      const so = await shootoutUI(onAt90(m.H), onAt90(m.A), mine.name, oppT.name);
      win = so.aWin ? myName : opp; r.res = so.aWin ? "W" : "L"; pk = ` (pens ${so.a}:${so.b} ${so.aWin ? "W" : "L"})`;
    }
    const rvRating = rival ? [...res.ratings].find(([p]) => p.id === "rv")?.[1] : null;
    const lines = applyMatch(r, { rival, rvRating });
    if (r.played) { S.youth.apps++; S.youth.g += r.goals; S.youth.a += r.assists; S.youth.ratings.push(r.rating); }
    if (r.played && S.youth.apps === 1 && typeof track === "function") track("youth_first_match", { ovr: OVR(), diff: S.diff });   // 계측: 유스 첫 경기 (0 → 1 한 번)
    if (r.mom) { S.money += 20; lines.push("💰 MOTM bonus +₩200K"); }
    results.push({ label, opp, gf: r.gf, ga: r.ga, res: r.res, pk, rating: r.rating, rival });
    log.push(`${label} ${myName} ${r.gf}:${r.ga} ${opp}${pk}`);
    // 조별리그: 내 경기 결과까지 넣은 조 순위 표 (1·2위가 4강)
    if (!ko) {
      rec(h, a, mineH ? r.gf : r.ga, mineH ? r.ga : r.gf);
      const rows = grpRank(groups[myG]).map((n, i) => { const t = tbl[n]; return `<tr class="${n === myName ? "me" : ""}${i < 2 ? " up" : ""}"><td>${i + 1}</td><td class="gt-n">${esc(n)}</td><td>${t.p}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf - t.ga > 0 ? "+" : ""}${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`; }).join("");
      lines.push(`<div class="gt"><div class="gt-h">📋 ${T(`${label} 후 조 순위`, `Group table after ${label}`)} <small>${T("1·2위 4강", "Top 2 to semis")}</small></div><table class="tbl gt-t"><tr><th>#</th><th>${T("팀", "Team")}</th><th>${T("경기", "P")}</th><th>${T("승-무-패", "W-D-L")}</th><th>${T("득실", "GD")}</th><th>${T("승점", "Pts")}</th></tr>${rows}</table></div>`);
    }
    await showResult(r, lines, last ? "Tournament results →" : "Next match →");
    return { hg: mineH ? r.gf : r.ga, ag: mineH ? r.ga : r.gf, win, recd: !ko, pk };
  };
  const grpRank = (gp) => [...gp].sort((x, y) => tbl[y].pts - tbl[x].pts || (tbl[y].gf - tbl[y].ga) - (tbl[x].gf - tbl[x].ga) || tbl[y].gf - tbl[x].gf);
  // 조별리그 3라운드 (같은 라운드의 다른 조 경기도 같이)
  const RR = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
  for (let md = 0; md < 3; md++) {
    for (const gp of groups) {
      const [i, j, k, l] = RR[md];
      for (const [h, a] of [[gp[i], gp[j]], [gp[k], gp[l]]]) {
        const x = await play(h, a, `Group ${"AB"[groups.indexOf(gp)]} · Match ${md + 1}`, false, false);
        if (!x.recd) rec(h, a, x.hg, x.ag);   // 내 경기는 결과 화면에서 이미 반영
      }
    }
  }
  const A = grpRank(groups[0]), B = grpRank(groups[1]);
  const imIn = [A[0], A[1], B[0], B[1]].includes(myName);
  // 4강 → 결승 (내가 떨어져도 끝까지 시뮬)
  const sf = [[A[0], B[1]], [B[0], A[1]]], fin = [];
  const koRes = [];
  for (const [h, a] of sf) { const x = await play(h, a, "Semi-final", true, false); koRes.push({ k: "sf", h, a, ...x }); fin.push(x.win); }
  const fx = await play(fin[0], fin[1], "🏆 Final", true, true);
  koRes.push({ k: "f", h: fin[0], a: fin[1], ...fx });
  const champ = fx.win, runner = champ === fin[0] ? fin[1] : fin[0];
  // 내가 떨어져 결과 화면이 아직 안 나왔으면
  let title, prize, fame;
  if (champ === myName) { title = "🏆 Champions!"; prize = 100; fame = 8; S.youth.trophies++; if (Sfx.fanfare) Sfx.fanfare(); }
  else if (runner === myName) { title = "🥈 Runner-up"; prize = 40; fame = 3; }
  else if (imIn) { title = "🥉 Semi-final"; prize = 25; fame = 2; }
  else { title = `😢 Out in the group stage (#${grpRank(groups[myG]).indexOf(myName) + 1})`; prize = 10; fame = 1; }
  S.money += prize; S.fame += fame;
  if (typeof achToast === "function") achToast();
  S.youth.deep = (S.youth.deep || 0) + (runner === myName ? 1 : imIn && champ !== myName ? .5 : 0);
  const rvRes = champ === rvName ? "Champions" : runner === rvName ? "Runner-up" : fin.includes(rvName) || sf.flat().includes(rvName) ? "Semi-final" : "Group stage exit";
  addLog(`${name} ${title} (💰+${fmtMoney(prize)}, Fame +${fame}) · Rival team ${rvRes}${metRival ? ` · Faced them ${metRival}x` : " · Never faced them"}`);
  const gtab = (gp, k) => `<div class="gt"><div class="gt-h"><b>${T(`${k}조`, `Group ${k}`)}</b></div><table class="tbl gt-t"><tr><th>#</th><th>${T("팀", "Team")}</th><th>${T("승-무-패", "W-D-L")}</th><th>${T("득실", "GD")}</th><th>${T("승점", "Pts")}</th></tr>${grpRank(gp).map((n, i) => { const t = tbl[n]; return `<tr class="${n === myName ? "me" : ""}${i < 2 ? " up" : ""}"><td>${i + 1}</td><td class="gt-n">${esc(n)}${n === rvName ? " ⚔️" : ""}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf - t.ga > 0 ? "+" : ""}${t.gf - t.ga} <small>(${t.gf}:${t.ga})</small></td><td><b>${t.pts}</b></td></tr>`; }).join("")}</table></div>`;
  const koRow = (x) => `<div class="ko-row${x.h === myName || x.a === myName ? " me" : ""}"><span class="${x.win === x.h ? "w" : ""}">${esc(x.h)}${x.h === rvName ? " ⚔️" : ""}</span><b>${x.hg}:${x.ag}${x.pk ? `<small>${esc(x.pk.trim())}</small>` : ""}</b><span class="${x.win === x.a ? "w" : ""}">${esc(x.a)}${x.a === rvName ? " ⚔️" : ""}</span></div>`;
  await modal({
    emoji: title.split(" ")[0], title: `${name} ${title.replace(/^\S+\s/, "")}`, wide: true,
    html: `<div class="tour-sum">${results.map((x) => `<div><span>${x.label}${x.rival ? " ⚔️" : ""}</span><b>${esc(x.opp)}</b><em class="${x.res}">${x.gf}:${x.ga}${x.pk}</em><i>${x.rating ? x.rating.toFixed(1) : "-"}</i></div>`).join("")}</div>
      ${gtab(groups[0], "A")}${gtab(groups[1], "B")}
      <div class="gt"><div class="gt-h"><b>${T("4강", "Semi-finals")}</b></div>${koRes.filter((x) => x.k === "sf").map(koRow).join("")}<div class="gt-h" style="margin-top:8px"><b>${T("🏆 결승", "🏆 Final")}</b></div>${koRes.filter((x) => x.k === "f").map(koRow).join("")}<p class="ko-champ">🏆 ${esc(champ)}${champ === rvName ? " ⚔️" : ""} <small>· ${T("준우승", "Runner-up")} ${esc(runner)}</small></p></div>
      <p class="small">⚔️ Rival team (${esc(rvName)}) ${rvRes}${metRival ? ` · Faced them ${metRival}x this tournament` : " · Didn't meet them this time"}</p>
      <p>💰 +${fmtMoney(prize)} · ⭐ Fame +${fame}</p>
      ${scoutHTML()}`,
  });
  S.pending = null;
  if (S.month === 12) await loadingOn(S.year === 3 ? "Waiting for pro offers" : "Preparing next season");
  if (S.year === 3 && S.month === 12) { save(); return youthEnd(); }
  nextMonth(); save();
  loadingOff();
  show("scr-main"); renderMain();
}

/* ---------- 프로 계약 · 이적 ---------- */
function offerList(score, opts = {}) {
  const out = [];
  const TOPSTR = Math.max(...LEAGUES.flatMap((l) => l.clubs.map((c) => clubStr(l.id, c[0]))));   // 세계 최강 팀 전력
  // 보통은 내 점수 -12 ~ +3 팀이 제안해요. 내가 세계 최강 팀보다 훨씬 잘하면 그 범위에 팀이 없으니 최상위 팀들이 제안해요
  let LO = score - 12, HI = score + 3;
  if (LO > TOPSTR - 6) { LO = TOPSTR - 6; HI = Infinity; }
  for (const lg of LEAGUES) for (const c of lg.clubs) {
    if (lg.gulf) continue;   // 걸프 스타 리그는 아래에서 조건이 맞을 때만 따로 제안해요
    const str = clubStr(lg.id, c[0]);
    if (opts.exclude && c[0] === opts.exclude) continue;
    if (str <= HI && str >= LO) out.push({ league: lg.id, club: c[0], str, kit: [c[2], c[3]] });
  }
  out.sort((a, b) => b.str - a.str);
  const n = (opts.agent ? 4 : 3) + (opts.transfer ? (typeof tfx === "function" ? tfx("offer") : 0) : 0);
  const list = out.slice(0, n - 1);
  const rest = out.slice(n - 1);
  if (rest.length) list.push(pick(rest));
  if (!list.length && !opts.transfer) {
    const all = LEAGUES.filter((l) => l.tier === 1).flatMap((l) => l.clubs.map((c) => ({ league: l.id, club: c[0], str: clubStr(l.id, c[0]), kit: [c[2], c[3]] })));
    list.push(all.sort((a, b) => a.str - b.str)[0]);
  }
  // 걸프 스타 리그(v2.13.0): 29세 이상, OVR 75 이상일 때 이적 시장에서 한 팀이 큰 연봉으로 제안해요
  const GULF = LEAGUES.find((l) => l.gulf);
  if (GULF && opts.transfer && S.age >= 29 && OVR() >= 75 && !(S.pro && S.pro.league === GULF.id)) {
    const c = pick(GULF.clubs.slice(0, 5));
    if (c[0] !== opts.exclude) list.push({ league: GULF.id, club: c[0], str: clubStr(GULF.id, c[0]), kit: [c[2], c[3]], gulf: true });
  }
  return list;
}
/* 💰 거액 제안(v2.15.0): 발롱도르 수상자나 종합 90 이상이면, 우리 팀보다 약한 1부 구단 1~2곳이 큰돈으로 불러요
 *  · 기준 수당은 min(지금 수당, 지금 구단의 기본 계산 수당). 해마다 옮겨도 배수가 겹쳐 쌓이지 않아요
 *  · 이적료를 낼 자금이 있는 구단이 먼저, 없으면 새 투자자가 붙은 구단. 투자금은 이적이 성사될 때 모자란 만큼만 넣어요 */
const BIG = { ovr: 90, gap: 3, wide: 18, fee: 1.3, lo: 1.3, hi: 2, full: 15, min: 1.1, rel: .35, two: .5 };
const bigFee = () => Math.round(marketValue(W.p.me) * BIG.fee);
function bigOffers(offers, free) {
  const P = S.pro;
  if (!P || (!S.career.ballon && OVR() < BIG.ovr)) return [];
  const here = clubStr(P.league, P.club), plain = plainSalary(P.league, here), c = S.contract;
  const now = c && c.club === P.club && c.sal ? c.sal : plain, ref = Math.min(now, plain), fee = free ? 0 : bigFee(), all = [];
  for (const lg of LEAGUES) if (lg.div === 1 && !lg.gulf) for (const x of lg.clubs) {
    const str = clubStr(lg.id, x[0]), gap = here - str;
    if (x[0] === P.club || gap < BIG.gap || offers.some((o) => o.club === x[0])) continue;
    const floor = Math.round(ref * (BIG.lo + (BIG.hi - BIG.lo) * clamp((gap - BIG.gap) / (BIG.full - BIG.gap), 0, 1)));
    const sal = Math.max(floor, plainSalary(lg.id, str));
    if (sal < now * BIG.min) continue;
    all.push({ league: lg.id, club: x[0], str, kit: [x[2], x[3]], floor, big: { mul: sal / now, inv: !canAfford(x[0], fee) }, gap });
  }
  const near = all.filter((o) => o.gap <= BIG.wide), pool = near.length ? near : all, out = [];
  while (pool.length && out.length < 2 && (!out.length || Math.random() < BIG.two)) {
    const rich = pool.filter((o) => !o.big.inv), o = pick(rich.length ? rich : pool);
    pool.splice(pool.indexOf(o), 1); out.push(o);
  }
  return out;
}
/* 새 투자자: 이적료에서 구단 자금으로 모자란 만큼만 채워요 */
function investorTopUp(o, fee) {
  if (!o.big || !o.big.inv || !fee) return 0;
  const add = Math.max(0, fee - Math.max(0, clubFund(o.club)));
  W.c[o.club].fund += add;
  return add;
}
function starterProb(club) {
  if (!W || !W.c[club]) return .5;
  const inj = S.injured, ban = S.ban; S.injured = 0; S.ban = 0;   // 오프시즌·다음 시즌 기준으로 계산
  try { return startChance(club, "me", 30); } finally { S.injured = inj; S.ban = ban; }
}
/* 감독 한 줄 + 포메이션 그림 */
function coachLine(club) { const co = coachOf(club); return `👔 ${esc(co.n)} ${NATIONS[co.nat] ? NATIONS[co.nat].flag : ""} · <b>${co.f}</b> · ${STYLES[co.s].name}`; }
function formationHTML(club, xi) {
  const F = FORMS[formOf(club)];
  return `<div class="fpitch">${xi.map((p, i) => { const [x, y] = F.pos[xi.slots ? xi.slots[i] : i] || [.5, .5];
    return `<span class="fdot ${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}" style="left:${8 + x * 84 / .72}%;top:${y * 100}%"><i>${p.id === "me" ? S.look.number : p.id === "rv" ? S.rival.look.number : p.no || ""}</i><em>${esc(p.n.includes(" ") ? p.n.split(" ").slice(-1)[0] : p.n)}</em></span>`; }).join("")}</div>`;
}
function salaryOf(lg) { const c = S.contract; return c && S.pro && c.club === S.pro.club ? c.sal : Math.round(LEAGUES[lg].pay * Math.pow(OVR() / 65, 2)); }
function rivalPickClub() {
  const rv = S.rival, o = ROVR() + Math.min(3, rv.career.trophies), rvFrom = rv.club;
  let best = null;
  for (const lg of LEAGUES) for (const c of lg.clubs) {
    if (S.pro && c[0] === S.pro.club && Math.random() < .5) continue;
    const str = clubStr(lg.id, c[0]);
    if (str > o + 2) continue;
    if (!best || str > best.str || (str === best.str && Math.random() < .5)) best = { league: lg.id, club: c[0], str };
  }
  if (!best) { const l = LEAGUES[pick([0, 1])]; const w = [...l.clubs].sort((a, b) => a[1] - b[1])[0]; best = { league: l.id, club: w[0] }; }
  rv.league = best.league; rv.club = best.club;
  moveToClub("rv", best.club);
  if (rvFrom && rvFrom !== best.club && W.p.rv) payFee(best.club, rvFrom, marketValue(W.p.rv));
}
function ensureWorld() {
  if (S.world && S.world.p && S.world.p.me && S.world.p.me.cs) { W = S.world; if (ensureDiv2()) save(); ensureCoaches(); return; }
  // 옛 세이브(v0.3 이하): 새 세계를 깔고 이번 시즌을 처음부터
  const keepClub = S.pro && S.pro.club;
  initWorld(); initLeagues(); initCups(null);
  if (S.phase === "pro") {
    const lgId = LEAGUES.findIndex((l) => l.clubs.some((c) => c[0] === keepClub));
    const club = lgId >= 0 ? keepClub : LEAGUES[0].clubs[0][0];
    joinClub({ league: lgId >= 0 ? lgId : 0, club });
    rivalPickClub();
    Object.assign(S.pro, { round: 0, s: { apps: 0, starts: 0, g: 0, a: 0, ratings: [], mom: 0 } });
    setSchedule();
    S.pending = null;
  }
}

async function youthEnd() {
  // 계측: 입단 제안 화면 진입. 새로고침으로 다시 들어온 경우(pending이 이미 offers)는 안 찍어요
  if (S.pending !== "offers" && typeof track === "function") track("youth_end", { ovr: OVR(), diff: S.diff });
  S.pending = "offers";
  if (!S.world || !S.world.p || !S.world.p.me || !S.world.p.me.cs) { initWorld(); initLeagues(); initCups(null); }
  W = S.world;
  ensureDiv2(); ensureCoaches();   // 제안 화면에서 멈춘 옛 저장: 뒤에 추가된 리그의 구단을 채워요 (없는 구단에 입단하면 오류)
  if (!W.p.rv.c) rivalPickClub();
  save();
  const score = scoutScore();
  const offers = offerList(score, { agent: G("agent") > 0 });
  if (!offers.find((o) => o.club === S.rival.club) && Math.abs(clubStr(S.rival.league, S.rival.club) - score) < 10) {
    const c = clubData(S.rival.league, S.rival.club); offers.push({ league: S.rival.league, club: c[0], str: clubStr(S.rival.league, c[0]), kit: [c[2], c[3]] });
  }
  const pick1 = await offerScreen({
    title: "✍️ Pro contract offers",
    hint: `3 youth years done! OVR ${OVR()} · ${fameGrade(S.fame).name} · ${S.youth.trophies} titles<br/>Rival <b>${esc(josa(S.rival.name, "은/는"))}</b> looks set to join <b>${LEAGUES[S.rival.league].flag} ${esc(S.rival.club)}</b>.`,
    offers, stay: null,
  });
  S.phase = "pro"; S.age = 19; S.rival.age = 19;
  S.pro = S.pro || {};
  joinClub(pick1);
  S.pro.season = 1; S.pro.round = 0;
  await negotiate(pick1, `✍️ First pro contract with ${esc(pick1.club)}`);
  S.pro.season = 1; initSeason(true);
  addLog(`✍️ Joined ${LEAGUES[pick1.league].flag} ${pick1.club}! Your pro debut season begins.`);
  if (typeof track === "function") track("pro_debut", { tier: LEAGUES[pick1.league].tier, ovr: OVR(), trophies: S.youth.trophies });
  addLog(`📰 Rival ${josa(S.rival.name, "은/는")} joins ${S.rival.club}.`);
  news(`✍️ Rookie ${S.name} joins ${pick1.club} · Rival ${S.rival.name} heads to ${S.rival.club}`);
  S.pending = null; save();
  show("scr-main"); renderMain();
  await tip("t-pro", `As a pro, each round is <b>1 training + 1 match</b>, with ${ROUNDS} rounds a season (home & away).<br/>3,040 players at 190 clubs in 19 leagues across 10 countries play real matches on the same engine every round. Follow the world in 📰 News, 🏆 League and 👥 Squad.<br/>Finish near the top and you play the <b>continental cup</b> next season. The <b>World Cup</b> comes every 4 seasons.`);
}
function joinClub(o) {
  const c = clubData(o.league, o.club);
  S.pro = S.pro || {};
  Object.assign(S.pro, { league: o.league, club: o.club, kit: [c[2], c[3]] });
  moveToClub("me", o.club);
  for (const p of clubPlayers(o.club)) if (p.id !== "me" && p.id !== "rv" && p.no === S.look.number) p.no = pickNo(o.club, p.r);   // 내 등번호는 내가 달아요
  S.career.peakTier = Math.max(S.career.peakTier, LEAGUES[o.league].tier);
  if (!S.career.clubs) S.career.clubs = [];
  if (S.career.clubs[S.career.clubs.length - 1] !== o.club) S.career.clubs.push(o.club);
}
/* 지난 시즌 순위: 승강으로 리그가 바뀐 팀도 찾을 수 있게 모든 리그 표에서 찾아요 */
function prevRankOf(club, lgNow) {
  for (const [id, L] of Object.entries(S.lgs || {})) {
    const t = L && L.table && L.table[club];
    if (!t || !t.p) continue;
    const r = sortedTable(+id).findIndex((x) => x[0] === club) + 1;
    if (r > 0) return +id === lgNow ? `#${r}` : `#${r} (${LEAGUES[id].flag} ${LEAGUES[id].name})`;
  }
  return "-";
}
function offerScreen({ title, hint, offers, stay }) {
  return new Promise((resolve) => {
    show("scr-offers");
    setTimeout(loadingOff, 0);
    $("of-title").textContent = title;
    $("of-hint").innerHTML = hint;
    const list = $("of-list");
    list.innerHTML = "";   // 지난번 목록이 남지 않게
    list.innerHTML = offers.map((o, i) => { try {
      const rv = o.club === S.rival.club;
      const p = Math.round(starterProb(o.club) * 100);
      const others = clubPlayers(o.club).filter((x) => x.id !== "me" && x.r === S.pos).sort((a, b) => pOvr(b) - pOvr(a));
      const prevRank = prevRankOf(o.club, o.league);
      const cup = Object.entries(S.cups || {}).find(([, c]) => c.teams.includes(o.club));
      return `<button class="offer" data-i="${i}"><div class="crest-big">${crestHTML(o.club, 54)}</div>
        <div class="of-mid"><b>${esc(o.club)}</b><span>${LEAGUES[o.league].flag} ${LEAGUES[o.league].name} · Strength ${Math.round(o.str)} · Rank ${prevRank}</span>
        <span>Starter chance <em class="${p >= 60 ? "up" : p < 35 ? "dn" : ""}">${p}%</em> · Match fee ~${fmtMoney(Math.max(baseSalary(o.league, o.str), o.floor || 0))} · <span class="nw">💰 Club funds ${fmtFund(clubFund(o.club))}</span></span>
        ${S.contract && S.pro && S.phase === "pro" && S.contract.club === S.pro.club && S.contract.years > 0 && o.club !== S.pro.club ? `<span>✍️ ${esc(S.pro.club)} release odds <em class="${releaseChance(o) >= .6 ? "up" : releaseChance(o) < .35 ? "dn" : ""}">${Math.round(releaseChance(o) * 100)}%</em></span>` : ""}
        <span class="coach">${coachLine(o.club)}${FORMS[formOf(o.club)].roles.includes(S.pos) ? "" : ` · ⚠️ No ${ROLE_KO[S.pos]} slot`}</span>
        <span class="race">${ROLE_KO[S.pos]} rivals: ${others.slice(0, 3).map((x) => `${esc(x.n)}${x.id === "rv" ? "⚔️" : ""} ${Math.round(pOvr(x))}`).join(" · ")}</span>
        ${o.big ? `<span class="gulf"><b>💰 ${T("거액 제안", "Big-money offer")}</b>: ${T(`지금 수당의 ${o.big.mul.toFixed(1)}배`, `${o.big.mul.toFixed(1)}x your current match fee`)}${o.big.inv ? `, ${T("새 투자자가 이적료를 대요", "a new investor covers the fee")}` : ""}</span>` : ""}
        ${LEAGUES[o.league].gulf ? `<span class="gulf">💰 ${T("지금 수당의 2배 이상, 대신 발롱도르 점수는 불리", "2x+ your current match fee, but a weaker Ballon d'Or score")}</span>` : ""}
        ${derbyCard(o)}
        ${rv ? `<span class="rv">⚔️ Rival ${esc(S.rival.name)}'s team${S.rival.pos === S.pos ? " (same position, battle for a start!)" : " (you'd be teammates)"}</span>` : ""}</div></button>`;
      } catch (e) { console.warn(e); return `<button class="offer" data-i="${i}"><div class="of-mid"><b>${esc(o.club)}</b><span>${LEAGUES[o.league] ? LEAGUES[o.league].flag + " " + LEAGUES[o.league].name : ""} · Strength ${Math.round(o.str)}</span></div></button>`; }
    }).join("") || `<p class="hint">No offers this time.</p>`;
    list.querySelectorAll("[data-i]").forEach((b) => b.onclick = () => { Sfx.good(); resolve(offers[+b.dataset.i]); });
    const st = $("of-stay");
    st.hidden = !stay;
    if (stay) { st.textContent = stay; st.onclick = () => resolve(null); }
  });
}

/* ---------- 프로 시즌 ---------- */
function setSchedule() {
  const L = S.lgs[S.pro.league];
  const mine = L.rounds.map((pairs) => pairs.find((x) => x.includes(S.pro.club)));
  S.pro.schedule = mine.map((p) => p[0] === S.pro.club ? p[1] : p[0]);
  S.pro.home = mine.map((p) => p[0] === S.pro.club);
}
function initSeason(first) {
  const prev = first ? null : Object.fromEntries(LEAGUES.map((l) => [l.id, sortedTable(l.id).map((x) => x[0])]));
  initLeagues();
  initCups(prev);
  S.ycount = 0;
  Object.assign(S.pro, { round: 0, lastBench: false, s: { apps: 0, starts: 0, g: 0, a: 0, ratings: [], mom: 0 }, cup: { ap: 0, g: 0, a: 0 } });
  setSchedule();
  if (typeof goalsInit === "function") goalsInit();
  S.cond = Math.max(S.cond, 80);
  S.pro.streak = 0; S.pro.benchRun = 0; S.flags.trSeason = 0;
  if (syncTrust()) pushSig("newcoach", { n: coachOf(S.pro.club).n, f: coachOf(S.pro.club).f, s: coachOf(S.pro.club).s });
  if (S.trustPenalty) { addTrust(-S.trustPenalty); S.trustPenalty = 0; }
  if (!first && S.rival.club === S.pro.club) pushSig("rivalmate");
  if (S.contract && S.contract.club === S.pro.club && S.contract.years === 1) pushSig("contractlast");
  const sf = payStaff();
  if (sf) { addLog(`👥 Staff upkeep -${fmtMoney(sf.fee)}`); if (sf.lapsed.length) addLog(`⚠️ Not enough money, contract ended: ${sf.lapsed.join(", ")}`); }
  for (const [k, c] of Object.entries(S.cups)) if (c.teams.includes(S.pro.club)) news(`${CUPS[k].emoji} ${S.pro.club} plays in the ${CUPS[k].name} this season!`);
}
function rvS() { const p = W && W.p.rv; return p ? { g: p.s.g, a: p.s.a, ap: p.s.ap, avg: pAvg(p) } : { g: 0, a: 0, ap: 0, avg: 0 }; }
/* 칭호 효과: 라이벌을 만난 경기 내 평점 + */
function titleRvBoost(r, res) {
  const b = (typeof tfx === "function" ? tfx("rvRt") : 0); if (!b || !r || !r.played || r.rating == null) return;
  r.rating = Math.min(10, Math.round((r.rating + b) * 10) / 10);
  if (res && res.ratings) for (const [p] of res.ratings) if (p.id === "me") res.ratings.set(p, r.rating);
}
function recordMine(r, kind, lgPay) {
  const P = S.pro;
  if (!r.played) return null;
  if (kind === "league") { P.s.apps++; if (r.mins === 90 || r.starter) P.s.starts++; P.s.g += r.goals; P.s.a += r.assists; P.s.ratings.push(r.rating); if (r.mom) P.s.mom++; }
  else { P.cup.ap++; P.cup.g += r.goals; P.cup.a += r.assists; }
  const pay = Math.round((salaryOf(P.league) * ((r.mins >= 60 ? 1 : .7) + (r.goals + r.assists) * .15) + (r.mom ? lgPay * .5 : 0)) * (1 + (typeof F === "function" ? F("money") : 0) + (typeof tfx === "function" ? tfx("money") : 0)));
  S.money += pay;
  return pay;
}

/* 한 라운드: 내 경기 + 6개 리그 나머지 경기 전부 + (있으면) 대륙컵. quick이면 연출 없이 */
async function proRound(quick = false) {
  const P = S.pro, lg = LEAGUES[P.league], round = P.round;
  if (P.ticked !== round) { tickAvailability(); P.ticked = round; }   // 이 라운드 결장 카운트 (이어하기로 다시 들어와도 한 번만)
  const opp = P.schedule[round], isHome = P.home[round];
  const wasBanned = (S.ban || 0) > 0;
  const mine = teamFor(P.club, { home: isHome }), oppT = teamFor(opp, { home: !isHome });
  S.flags.forceStart = false;
  const starter = mine.xi.some((p) => p.id === "me");
  const rvOpp = [...oppT.xi, ...oppT.bench].some((p) => p.id === "rv");
  const { r, res } = await matchFlow({
    title: `${lg.flag} ${lg.name} R${round + 1}`, sub: `Season ${P.season} · ${esc(P.club)} ${isHome ? "Home" : "Away"}`,
    mine, opp: oppT, mySide: isHome ? "home" : "away", race: spotRace(P.club), forceQuick: quick,
  });
  r.starter = starter;
  if (rvOpp) titleRvBoost(r, res);
  const [h, a] = isHome ? [P.club, opp] : [opp, P.club];
  credit(res, "league", P.league, h, a);
  simRoundRest(round, P.club);
  const rvR = rvOpp ? [...res.ratings].find(([p]) => p.id === "rv")?.[1] : null;
  const lines = applyMatch(r, { rival: rvOpp, rvRating: rvR, prestige: lg.prestige });
  const pay = recordMine(r, "league", lg.pay);
  S.rewardPay = pay > 0 ? { k: `${P.season}-${round}`, pay, used: false, fresh: true } : null;   // 📺 광고 보고 이번 경기 수당 2배 (rewarded.js)
  if (pay != null) lines.push(`💰 Match fee +${fmtMoney(pay)}${r.mom ? " (incl. ⭐ MOTM bonus)" : r.goals + r.assists ? " (incl. goal/assist bonus)" : ""}`);
  if (syncTrust()) pushSig("newcoach", { n: coachOf(P.club).n, f: coachOf(P.club).f, s: coachOf(P.club).s });
  const tl = r.played ? addTrust(r.rating >= 8 ? 5 : r.rating >= 7.3 ? 3 : r.rating >= 6.6 ? 1 : r.rating <= 5.6 ? -5 : r.rating <= 6.1 ? -2 : 0, `Rating ${r.rating}`) : null;
  if (tl) lines.push(tl);
  lines.push(...derbyAfter(r, opp));
  P.streak = r.res === "W" ? Math.max(0, P.streak || 0) + 1 : r.res === "L" ? Math.min(0, P.streak || 0) - 1 : 0;
  if (P.streak === -3) pushSig("losing3"); if (P.streak === 4) pushSig("winning4");
  if (r.played && r.goals >= 3) pushSig("hattrick", { opp });
  else if (r.played && r.rating >= 8.6) pushSig("superb", { r: r.rating });
  else if (r.played && r.rating <= 5.3) pushSig("awful", { r: r.rating });
  if (r.played) {
    P.dry = r.goals ? 0 : (P.dry || 0) + 1;
    if (r.goals && r.gf - r.ga === 1 && r.goals < 3) pushSig("winnergoal", { opp });
    if ((S.pos === "fw" || S.pos === "wg") && P.dry === 5) pushSig("drought", { n: P.dry });
  }
  if (r.sentOff) pushSig("redcard");
  if (r.cards.some((c) => c.startsWith("🚑"))) pushSig("matchinjury");
  P.benchRun = !starter && !wasBanned && S.injured === 0 ? (P.benchRun || 0) + 1 : 0;
  if (P.benchRun === 3) pushSig("benched3");
  if (round >= 11 && !S.flags.trSeason) { const t = sortedTable(), mr = myRank(), gap = t[0][1].pts - t[mr - 1][1].pts; if (mr <= 3 && (mr > 1 ? gap <= 3 : t[0][1].pts - t[1][1].pts <= 3)) { S.flags.trSeason = 1; pushSig("titlerace", { rank: mr, gap: mr > 1 ? gap : t[0][1].pts - t[1][1].pts }); } }
  if ((round === 5 || round === 12) && !(S.pro.season % 4 === 0 && round === 12)) callUp();
  if (wasBanned) { S.ban--; lines.push("⛔ Missed the match through suspension"); }
  else if (S.injured > 0 && !r.cards.some((c) => c.startsWith("🚑"))) { S.injured--; if (!r.played) lines.push("🤕 Missed the match through injury"); }
  P.lastBench = !starter && S.injured === 0;
  const rvp = W.p.rv;
  if (!rvOpp && rvp.c) {
    const last = S.lgs[rvp.l].res.slice().reverse().find((x) => x.h === rvp.c || x.a === rvp.c);
    if (last) {
      // 라이벌 소식 카드: 라이벌 팀 기준 승패, 스코어, 이번 경기 골·도움, 시즌 기록
      const home = last.h === rvp.c, gf = home ? last.hg : last.ag, ga = home ? last.ag : last.hg;
      const res = gf > ga ? ["W", "W"] : gf < ga ? ["L", "L"] : ["D", "D"];
      const gl = (last.g || []).filter((x) => x[2] === rvp.n).length, as = (last.g || []).filter((x) => x[3] === rvp.n).length;
      const mom = last.mom && last.mom[0] === rvp.n;
      const today = [gl ? `<span class="sc1">⚽ ${gl}${T("골", gl > 1 ? " goals" : " goal")}</span>` : "", as ? `<span class="sc1">🅰️ ${as}${T("도움", as > 1 ? " assists" : " assist")}</span>` : "", mom ? `<span class="sc1">⭐ MOM</span>` : ""].filter(Boolean).join("") || `<span class="sc1 dim">${T("공격 포인트 없음", "no goals or assists")}</span>`;
      const resTxt = res[0] === "W" ? T("라이벌 팀 승리", "Rival\u2019s team won") : res[0] === "L" ? T("라이벌 팀 패배", "Rival\u2019s team lost") : T("라이벌 팀 무승부", "Rival\u2019s team drew");
      const tm = (n, isRv) => `<span class="${isRv ? "rv" : ""}">${isRv ? "⚔️ " : ""}${esc(n)}</span>`;
      lines.push(`<div class="rvn"><div class="rvn-h">⚔️ ${T("라이벌 소식", "Rival news")} <b>${esc(rvp.n)}</b><span class="rvn-club">${crestHTML(rvp.c, 16)} ${esc(rvp.c)}</span></div>
        <div class="rvn-m">${tm(last.h, home)}<b>${last.hg} : ${last.ag}</b>${tm(last.a, !home)}</div>
        <div class="rvn-r"><i class="rvn-${res[0]}">${resTxt}</i></div>
        <div class="rvn-sec"><em>${T("이번 경기", "This match")}</em><div class="sc-row">${today}</div></div>
        <div class="rvn-sec"><em>${T("시즌", "Season")}</em>${statCells(rvp, { rating: true })}</div></div>`);
    }
  }
  const gRank = P.s.g ? topBy(P.league, "g", 60).findIndex((p) => p.id === "me") + 1 : 0;
  lines.push(`<div class="mysn"><div class="mysn-h">📊 ${T("내 시즌", "My season")}<span>${T("팀", "Team")} <b>${rankOrd(myRank())}</b></span>${gRank ? `<span>${T("득점", "Goals")} <b>${rankOrd(gRank)}</b></span>` : ""}</div>${W && W.p.me ? statCells(W.p.me) : `<div class="sc-row"><span class="sc1">⚽ ${P.s.g}</span><span class="sc1">🅰️ ${P.s.a}</span></div>`}</div>`);
  const others = S.lgs[P.league].res.slice(-5).filter((x) => x.h !== P.club && x.a !== P.club);
  lines.push(`<details class="rr"><summary>📋 R${round + 1} other matches</summary>${others.map((x) => `<div>${esc(x.h)} <b>${x.hg}:${x.ag}</b> ${esc(x.a)} <small>${x.g.map((g) => `${g[0]}' ${esc(g[2])}`).join(", ")}</small></div>`).join("")}</details>`);
  addLog(`${r.res === "W" ? "✅" : r.res === "D" ? "➖" : "❌"} R${round + 1} vs ${opp} ${r.gf}:${r.ga}${r.played ? ` · Rating ${r.rating}` : " · Didn't play"}${starter || !r.played ? "" : " (sub)"}${r.goals ? ` · ⚽${r.goals}` : ""}${r.assists ? ` · 🅰️${r.assists}` : ""}${rvOpp ? " ⚔️" : ""}`);
  // 경기 결과를 바로 저장해요 — 결과 화면에서 나가도 이 경기는 다시 치르지 않아요
  P.round++;
  S.cond = clamp(S.cond + 6, 0, 100);
  S.pending = "cups"; if (!quick) save();
  if (!quick) await showResult(r, lines, round + 1 >= ROUNDS ? "Season review →" : "Continue");
  return roundTail(quick);
}
async function roundTail(quick = false) {
  const P = S.pro;
  await runCups(P.round, quick);
  if (quick) { S.pending = null; if (P.round % 3 === 0 || P.round >= ROUNDS) save(); return; }
  if (P.round >= ROUNDS) { S.pending = "season"; save(); return seasonEnd(); }
  S.pending = null; save();
  show("scr-main"); renderMain();
}

/* 대륙컵 한 단계 — 우리 클럽이 살아있으면 직접 뛰어요 */
async function runCups(roundDone, quick) {
  for (const key of cupsAt(roundDone)) {
    const cup = CUPS[key], C = S.cups[key];
    if (!C || C.alive.length < 2) continue;
    const stageName = CUP_STAGE[C.stage] || `Round of ${C.stage}`;
    const winners = [];
    let myLine = null;
    for (const [h, a] of cupPairs(key)) {
      if (h === S.pro.club || a === S.pro.club) {
        const isHome = h === S.pro.club, opp = isHome ? a : h;
        const mine = teamFor(S.pro.club, { home: isHome }), oppT = teamFor(opp, { home: !isHome });
        const { r, res, m } = await matchFlow({ title: `${cup.emoji} ${cup.name} ${stageName}`, sub: `${esc(S.pro.club)} vs ${esc(opp)} · ${LEAGUES[W.c[opp].l].flag} ${LEAGUES[W.c[opp].l].name}`,
          mine, opp: oppT, mySide: isHome ? "home" : "away", forceQuick: quick });
        let so = null;
        if (res.hg === res.ag) {
          const myOn = onAt90(mine), opOn = onAt90(oppT);
          const s = quick ? shootoutAuto(myOn, opOn) : await shootoutUI(myOn, opOn, S.pro.club, opp);
          so = isHome ? s : { aWin: !s.aWin, a: s.b, b: s.a };
          if (!quick) show("scr-match");
        }
        const { win, pk } = cupResolve(key, h, a, res, so);
        winners.push(win);
        const rvOpp = [...oppT.xi].some((p) => p.id === "rv");
        if (rvOpp) titleRvBoost(r, res);
        const lines = applyMatch(r, { rival: rvOpp, prestige: 3, big: 1.5 });
        recordMine(r, "cup", LEAGUES[S.pro.league].pay);
        lines.push(...derbyAfter(r, opp));
        const iWon = win === S.pro.club;
        const stagePrize = cup.prize[cup.at.indexOf(roundDone)] || 0;
        if (iWon) { S.money += stagePrize; lines.push(`${cup.emoji} ${C.stage === 2 ? "Champions!!" : "Through to the next round!"}${pk ? pk : ""} 💰 +${fmtMoney(stagePrize)}`); }
        else lines.push(`💧 ${cup.name}: out in the ${stageName}${pk}`);
        myLine = `${iWon ? "✅" : "❌"} ${stageName} vs ${opp} ${r.gf}:${r.ga}${pk}`;
        addLog(`${cup.emoji} ${cup.name} ${myLine}`);
        if (!quick) await showResult(r, lines, "Continue");
      } else {
        const res = playAI(teamFor(h, { home: true }), teamFor(a));
        winners.push(cupResolve(key, h, a, res).win);
      }
    }
    cupAdvance(key, winners);
    if (C.alive.length === 2 && C.alive.includes(S.pro.club)) pushSig("cupfinal", { cup: cup.name });
    if (C.winner === S.pro.club) { S.career.trophies.push(`Season ${S.pro.season} ${cup.name}`); S.career.awards.push(`Season ${S.pro.season} ${cup.emoji} ${cup.name} winner`); S.career.awardScore = (S.career.awardScore || 0) + 12 * cup.weight; S.fame += 20; }
    if (!quick && !myLine) {
      const rs = (C.res || []).slice(-winners.length);
      toast(`<div class="cupt"><b>${cup.emoji} ${cup.name} ${stageName}</b>${rs.map((x) => `<div class="cupt-r"><span class="${x.win === x.h ? "w" : ""}">${crestHTML(x.h, 16)} ${esc(x.h)}</span><em>${x.hg}:${x.ag}</em><span class="${x.win === x.a ? "w" : ""}">${esc(x.a)} ${crestHTML(x.a, 16)}</span>${x.so ? `<small>Penalties ${x.so} · ${esc(x.win)} win</small>` : ""}</div>`).join("")}</div>`, 5000);
    }
  }
}

/* 남은 라운드 빠르게 — 훈련은 자동, 경기는 결과만 */
async function quickSeason(skipAsk) {
  if (!skipAsk) {
    const ok = await modal({ emoji: "⚡", title: "Fast-forward the rest", html: `<p>The remaining ${ROUNDS - S.pro.round} rounds will run with auto training + results only.<br/>You'll still be asked about events.</p>`, buttons: [{ label: "Go", value: true, cls: "btn-primary" }, { label: "Cancel", value: false }] });
    if (!ok) return;
  }
  busy = true;
  try {
    while (S.phase === "pro" && S.pro.round < ROUNDS) {
      const a = S.injured > 0 || S.cond < 45 ? { kind: "rest" } : { kind: "train", key: bestTrainKey() };
      applyAction(a, null); S.turn++; rivalGrow();
      if (S.money >= 150) S.shopOpen = true;
      await maybeEvent();
      await proRound(true);
      renderMain(); await sleepMs(60);
    }
  } finally { busy = false; }
  await showAwake();   // 빠르게 넘긴 동안 생긴 각성·초월을 한 번에 알려요
  S.pending = "season"; save();
  seasonEnd();
}

/* ---------- 시즌 결산 ---------- */
const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const POS_F = { fw: .8, wg: .9, mf: 1.3, df: 2.6, gk: 2.6 };   // 은퇴 점수(명예의 전당)용: 기존 기록과 비교가 맞게 그대로
/* 발롱도르·활약 점수·리그 MVP용 포지션 배율 (v2.8.7: 현실 엔진 기준으로 공격수·윙어 1.0, 미드 1.1) */
const POS_FB = { fw: 1, wg: 1, mf: 1.1, df: 2.6, gk: 2.6 };
/* 발롱도르 점수 (v1.9.8): 기록과 우승 비중을 키우고 능력치 비중은 줄였어요 */
/* 실제 발롱도르 기준(① 개인 활약 ② 팀 우승 ③ 페어플레이)에 맞춰: 큰 대회 우승·큰 경기 골 비중↑, 퇴장 감점, 능력치 비중↓ (v2.0) */
const BALLON_W = { ovr: .3, tier: 5, rate: 8, ga: .75, big: .5, champ: 8, top3: 3, low: -4, boot: 6, ast: 4, mvp: 5, red: 3 };
/* 리그 순위 점수: 우승 +8 · 2~3위 +3 · 중위권 0 · 하위 4팀 -4 */
const ballonRank = (r, n) => r === 1 ? BALLON_W.champ : r <= 3 ? BALLON_W.top3 : r > n - 4 ? BALLON_W.low : 0;
const ballonDef = (o) => o.pos === "df" ? (o.dfa || 0) * .15 + (o.cs || 0) * 1 : o.pos === "gk" ? (o.cs || 0) * 1.5 : o.pos === "mf" ? (o.dfa || 0) * .05 + (o.kp || 0) * .05 : 0;
const BALLON_SPLIT = [1, .6, .4, .3, .25];   // 같은 팀 n번째 후보가 받는 팀 성적 보너스 비율
/* 발롱도르 계산식 보기: 항목별 점수 (1위와 나) */
function ballonParts(o) {
  const B = BALLON_W, pf = POS_FB[o.pos] || 1;
  return [
    [T("종합 능력치", "Overall"), `${Math.round(o.ovr)} × ${B.ovr}`, o.ovr * B.ovr],
    [T("리그 수준", "League level"), `${o.tier} × ${B.tier}`, o.tier * B.tier],
    [T("평균 평점", "Avg rating"), `(${o.avg.toFixed(2)} − 6.5) × ${B.rate}`, (o.avg - 6.5) * B.rate],
    [T("골·도움 (큰 경기 골 1.5배)", "Goals·assists (big-game goals x1.5)"), `(${o.g}${o.bg ? ` + ${o.bg}×0.5` : ""} + ${o.a}×0.8) × ${pf} × ${B.ga}`, (o.g + (o.bg || 0) * B.big + o.a * .8) * pf * B.ga],
    [T("자리 기여 (수비 기여·무실점·키패스)", "Role work (def. actions·clean sheets·key passes)"), o.pos === "df" ? `${o.dfa || 0}×0.15 + ${o.cs || 0}` : o.pos === "gk" ? `${o.cs || 0}×1.5` : o.pos === "mf" ? `(${o.dfa || 0} + ${o.kp || 0})×0.05` : "-", ballonDef(o)],
    [T("리그 순위", "League finish"), `#${o.rank}`, o.rp],
    [T("득점왕 · 도움왕 · MVP", "Golden Boot · Assists · MVP"), [o.boot && "👟", o.ast && "🎯", o.mvp && "👑"].filter(Boolean).join(" ") || "-", (o.boot ? B.boot : 0) + (o.ast ? B.ast : 0) + (o.mvp ? B.mvp : 0)],
    [T("대륙컵 · 월드컵", "Cups · World Cup"), (o.cup || 0) + (o.wc || 0) ? "+" + ((o.cup || 0) + (o.wc || 0)).toFixed(1) : "-", (o.cup || 0) + (o.wc || 0)],
    [T("페어플레이 (퇴장)", "Fair play (red cards)"), o.rc ? `${o.rc} × −${B.red}` : "-", -(o.rc || 0) * B.red],
    [T("같은 팀 표 나눔", "Same-team vote split"), o.split ? T("팀 내 순위만큼 팀 보너스 감소", "team bonus shared") : "-", -(o.split || 0)],
  ];
}
function openBallonInfo() {
  const I = window.__ballon; if (!I || !I.top) return;
  const cols = [I.top, I.me && I.me !== I.top ? I.me : null].filter(Boolean);
  const nm = (c) => `${NATIONS[c.nat] ? NATIONS[c.nat].flag : ""} ${esc(c.name)}`;
  const parts = cols.map(ballonParts);
  const rows = parts[0].map((r, i) => `<tr><td>${r[0].replace(/\s*[(（](.+)[)）]$/, "<small>$1</small>")}</td>${parts.map((p) => `<td><small>${p[i][1]}</small><b>${p[i][2] ? (p[i][2] > 0 ? "+" : "") + p[i][2].toFixed(1) : "0"}</b></td>`).join("")}</tr>`).join("");
  modal({ title: T("🏅 발롱도르 계산식", "🏅 Ballon d'Or formula"), wide: true,
    html: `<p class="small">${T("리그 9경기 이상 뛴 모든 선수를 아래 점수 합으로 줄 세워요. 포지션 배율: 공격수 1.0 · 윙어 1.0 · 미드 1.1 · 수비 2.6", "Every player with 9+ league games is ranked by this total. Position factor: FW 1.0 · WG 1.0 · MF 1.1 · DF 2.6")}</p>
      <div class="hd-scroll"><table class="tbl bf"><tr><th></th>${cols.map((c, i) => `<th>${i === 0 ? "1. " : I.myRank + ". "}${nm(c)}</th>`).join("")}</tr>${rows}
      <tr class="me"><td><b>${T("합계", "Total")}</b></td>${cols.map((c) => `<td><b>${c.sc.toFixed(1)}</b></td>`).join("")}</tr></table></div>`,
    buttons: [{ label: T("닫기", "Close"), value: 1, cls: "btn-primary" }] });
}
function ballonScore(o) { const B = BALLON_W; return o.ovr * B.ovr + o.tier * B.tier + (o.avg - 6.5) * B.rate + (o.g + (o.bg || 0) * B.big + o.a * .8) * (POS_FB[o.pos] || 1) * B.ga + (o.rp || 0) + (o.boot ? B.boot : 0) + (o.ast ? B.ast : 0) + (o.mvp ? B.mvp : 0) + (o.cup || 0) + (o.wc || 0) + ballonDef(o) - (o.rc || 0) * B.red; }
/* ---------- 🎖️ 포지션별 기여 ----------
 * 포지션마다 "잘한 것"이 달라요: 공격수는 골, 윙어는 공격 포인트·드리블, 미드는 키패스·패스·수비 가담, 수비는 수비 기여, 골키퍼는 선방·무실점.
 * 리그 순위와 함께 보여줘서 골·도움이 적어도 내 기여가 보이게 해요. */
const defAct = (s) => (s.tc || 0) + (s.ic || 0) + (s.bk || 0);
const CONTRIB = {
  g: { e: "⚽", n: "Goals", v: (s) => s.g },
  ga: { e: "🔥", n: "Goals + assists", v: (s) => s.g + s.a },
  sot: { e: "🎯", n: "Shots on target", v: (s) => s.sot || 0 },
  xg: { e: "📈", n: "xG", v: (s) => (s.xg || 0) / 100, f: (x) => x.toFixed(1) },
  dc: { e: "💨", n: "Dribbles won", v: (s) => s.dc || 0 },
  kp: { e: "🎩", n: "Key passes", v: (s) => s.kp || 0 },
  pp: { e: "🧭", n: "Pass accuracy", v: (s) => (s.pa || 0) >= s.ap * 20 ? passPct(s) : 0, f: (x) => x + "%" },
  df: { e: "🛡️", n: "Defensive actions", v: defAct },
  ic: { e: "✋", n: "Interceptions", v: (s) => s.ic || 0 },
  cl: { e: "🧹", n: "Clearances", v: (s) => s.cl || 0 },
  cs: { e: "🧱", n: "Clean sheet", v: (s) => s.cs || 0, only: ["df", "gk"] },
  sv: { e: "🧤", n: "Saves", v: (s) => s.sv || 0, only: ["gk"] },
};
const POS_CONTRIB = { fw: ["g", "sot", "xg"], wg: ["ga", "dc", "kp"], mf: ["kp", "pp", "df"], df: ["df", "ic", "cs"], gk: ["sv", "cs", "pp"], am: ["ga", "kp", "dc"], cm: ["kp", "pp", "df"], dm: ["df", "ic", "pp"],
  tg: ["g", "sot", "xg"], ss: ["ga", "kp", "dc"], if: ["g", "ga", "dc"], tw: ["ga", "kp", "dc"], cb: ["df", "cl", "cs"], fb: ["df", "kp", "dc"], wb: ["df", "kp", "dc"] };
/* 미드필더 세부 역할 이름 (포메이션 자리 + 능력치로 정해져요) */
const SUB_NAME = { am: "Attacking midfielder", cm: "Central midfielder", dm: "Defensive midfielder", tg: "Target striker", ss: "Second striker", if: "Inside forward", tw: "Traditional winger", cb: "CB", fb: "FB", wb: "WB" },
  SUB_SHORT = { am: "AM", cm: "CM", dm: "DM", tg: "Target", ss: "SS", if: "Inside", tw: "Winger", cb: "CB", fb: "FB", wb: "WB" };
const roleName = (p) => subOk(p) ? SUB_NAME[p.sr] : ROLE_KO[p.r];
const contribKeys = (p) => (subOk(p) ? POS_CONTRIB[p.sr] : POS_CONTRIB[p.r]) || POS_CONTRIB.mf;
function contribRank(p, k) {
  const C = CONTRIB[k], minAp = Math.max(1, Math.min(9, Math.floor(p.s.ap * .6)));
  const ps = leaguePlayers(p.l).filter((q) => q.s.ap >= minAp && (!C.only || C.only.includes(q.r)));
  const v = C.v(p.s);
  return { v, rank: v > 0 ? 1 + ps.filter((q) => C.v(q.s) > v).length : 0 };
}
const rankTxt = (n) => T(` · 리그 ${n}위`, ` · #${n} in league`);
const ordEn = (n) => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th"));
const rankOrd = (n) => T(`${n}위`, ordEn(n));
/* 경기 결과 화면용 기록 칸: 항목 하나(아이콘·이름·값·순위)가 한 칸이라 중간에서 줄이 안 끊겨요 */
function statCells(p, opt = {}) {
  if (!p || !p.s || !p.s.ap || p.l == null) return `<div class="sc-none">${T("시즌 기록 없음", "no season stats")}</div>`;
  const keys = contribKeys(p), cells = keys.map((k) => { const C = CONTRIB[k], r = contribRank(p, k); return { e: C.e, n: C.n, v: C.f ? C.f(r.v) : r.v, rk: r.rank && r.rank <= 10 ? r.rank : 0 }; });
  if (p.s.g > 0 && !keys.includes("g") && !keys.includes("ga")) cells.push({ e: "⚽", n: T("골", "Goals"), v: p.s.g });
  if (p.s.a > 0 && !keys.includes("ga")) cells.push({ e: "🅰️", n: T("도움", "Assists"), v: p.s.a });
  if (opt.rating && p.s.ap) cells.push({ e: "⭐", n: T("평점", "Rating"), v: pAvg(p).toFixed(2) });
  return `<div class="sc-grid">${cells.map((c) => `<span class="sc"><small>${c.e} ${c.n}</small><b>${c.v}${c.rk ? `<em class="rk${c.rk <= 3 ? " top" : ""}">${rankOrd(c.rk)}</em>` : ""}</b></span>`).join("")}</div>`;
}
/* 시즌 기록 한 줄: 세부 역할의 핵심 기여 3개 (리그 순위 함께) + 골·도움 */
/* 🎄 연말 이벤트 기간: 12/20 ~ 1/3 (한국 시각) */
/* 🧧 시즌 이벤트 (v2.10.0): 기간은 한국 시각 날짜. 로컬 테스트는 ?evdate=YYYY-MM-DD (localhost에서만) */
const SEV = [{ id: "xmas", from: "2026-12-20", to: "2026-12-31" }, { id: "lny", from: "2027-02-05", to: "2027-02-14" }, { id: "xmas", from: "2027-12-20", to: "2027-12-31" }, { id: "lny", from: "2028-01-24", to: "2028-02-02" }];
function evNow() { try { const q = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get("evdate"); if (q && /^\d{4}-\d\d-\d\d$/.test(q)) return Date.parse(q + "T12:00:00+09:00"); } catch {} return Date.now(); }
const kstYmd = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
function sevOn(id, t = evNow()) { const d = kstYmd(t); return SEV.some((e) => e.id === id && d >= e.from && d <= e.to); }
/* 🧧 설날 복주머니: 이벤트 기간에 하루 한 번 메인 화면에 오면 세뱃돈 (리그 수당의 2배쯤) + 명성 +3. 3일 모으면 칭호 */
function lnyBag() {
  if (!S || !sevOn("lny") || S.phase === "retired") return;
  const d = kstYmd(evNow()); S.flags.lny = S.flags.lny || { n: 0, last: "" };
  if (S.flags.lny.last === d) return;
  const m = Math.round(Math.max(60, payRef() * 2));
  S.flags.lny.last = d; S.flags.lny.n++; S.money += m; S.fame += 3; if (S.money >= 150) S.shopOpen = true;
  addLog(T(`🧧 설날 복주머니 · 세뱃돈 💰 +${fmtMoney(m)} · ⭐ +3 (${S.flags.lny.n}일째)`, `🧧 Lunar New Year lucky bag · 💰 +${fmtMoney(m)} · ⭐ +3 (day ${S.flags.lny.n})`));
  if (typeof track === "function") track("event_lny_bag", { n: S.flags.lny.n });
  save();
  setTimeout(() => toast(T(`🧧 새해 복 많이 받으세요! 세뱃돈 💰 +${fmtMoney(m)} · ⭐ +3<br/><small>설날 이벤트 ${S.flags.lny.n}일째 · 3일 모으면 칭호</small>`, `🧧 Happy Lunar New Year! 💰 +${fmtMoney(m)} · ⭐ +3<br/><small>Day ${S.flags.lny.n} · collect 3 days for a title</small>`), 4500), 400);
}
/* 🎅 크리스마스 선물 상자 (12/20~12/31): 하루 한 번 메인 화면에 오면 무작위 선물 하나. 5일 모으면 칭호 🎅 산타의 선물 */
function xmasGift() {
  if (!S || !sevOn("xmas") || S.phase === "retired") return;
  const d = kstYmd(evNow()); S.flags.xmas = S.flags.xmas || { n: 0, last: "" };
  if (S.flags.xmas.last === d) return;
  const mk = Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1])[0][0];
  const opts = [
    () => { const m = Math.round(Math.max(60, payRef() * 2)); S.money += m; if (S.money >= 150) S.shopOpen = true; return T(`💰 용돈 +${fmtMoney(m)}`, `💰 +${fmtMoney(m)}`); },
    () => { const o = addMast(mk, 4); return T(`🧬 ${STAT_NAME[mk]} 숙련 +4`, `🧬 ${STAT_NAME[mk]} mastery +4`) + (o.length ? " · " + o.map((x) => x.msg).join(" · ") : ""); },
    () => { S.cond = clamp(S.cond + 20, 0, 100); return T("🩹 컨디션 +20", "🩹 Condition +20"); },
    () => { S.fame += 6; return T("⭐ 명성 +6", "⭐ Fame +6"); },
  ];
  const got = pick(opts)();
  S.flags.xmas.last = d; S.flags.xmas.n++;
  addLog(T(`🎁 크리스마스 선물 상자 · ${got} (${S.flags.xmas.n}일째)`, `🎁 Christmas gift box · ${got} (day ${S.flags.xmas.n})`));
  if (typeof track === "function") track("event_xmas_gift", { n: S.flags.xmas.n });
  save();
  setTimeout(() => toast(T(`🎅 메리 크리스마스! 선물 상자: ${got}<br/><small>크리스마스 이벤트 ${S.flags.xmas.n}일째 · 5일 모으면 칭호</small>`, `🎅 Merry Christmas! Gift box: ${got}<br/><small>Day ${S.flags.xmas.n} · collect 5 days for a title</small>`), 4500), 400);
}
/* ❄️ 크리스마스 기간엔 화면에 눈이 내려요 (움직임 줄이기 설정이면 안 내려요) */
function snowFx() {
  const on = sevOn("xmas") && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  let el = document.getElementById("snow");
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement("div"); el.id = "snow"; el.setAttribute("aria-hidden", "true");
  el.innerHTML = Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${-(i * 1.3) % 9}s;animation-duration:${7 + (i % 5) * 1.6}s;font-size:${8 + (i % 4) * 3}px">❄</i>`).join("");
  document.body.appendChild(el);
}
function holidayOn(t = Date.now()) { const md = new Date(t + 9 * 3600e3).toISOString().slice(5, 10); return md >= "12-20" || md <= "01-03"; }
function seasonLine(p) {
  if (!p || !p.s || !p.s.ap || p.l == null) return T("시즌 기록 없음", "no season stats");
  const keys = contribKeys(p), out = keys.map((k) => { const C = CONTRIB[k], r = contribRank(p, k); return `${C.e} ${C.n} ${C.f ? C.f(r.v) : r.v}${r.rank && r.rank <= 10 ? ` <small>(${rankOrd(r.rank)})</small>` : ""}`; });
  if (p.s.g > 0 && !keys.includes("g") && !keys.includes("ga")) out.push(`⚽ ${p.s.g}`);
  if (p.s.a > 0 && !keys.includes("ga")) out.push(`🅰️ ${p.s.a}`);
  return out.join(" · ");
}
function contribHTML(p) {
  if (!p || !p.s || !p.s.ap || p.l == null) return "";
  return `<div class="mystats contrib">${contribKeys(p).map((k) => { const C = CONTRIB[k], r = contribRank(p, k); return `<span class="${r.rank && r.rank <= 3 ? "top" : ""}"><b>${C.e} ${C.f ? C.f(r.v) : r.v}</b><small>${C.n}${r.rank && r.rank <= 20 ? rankTxt(r.rank) : ""}</small></span>`; }).join("")}</div>`;
}
/* 시즌 활약 점수: 평점 + 포지션 배율을 곱한 공격 포인트 + 도움이 안 된 키패스·수비 기여·무실점 (경기당) */
function seasonImpact(p) {
  const s = p.s, ap = Math.max(1, s.ap);
  const pf = subOk(p) && (p.sr === "fb" || p.sr === "wb") ? 1.6 : (POS_FB[p.r] || 1);   // 풀백·윙백은 도움이 원래 많은 자리라 배율을 낮춰요
  return pAvg(p) + (s.g + s.a * .7) * pf / ap * .45 + (Math.max(0, (s.kp || 0) - s.a) * .12 + defAct(s) * .02 + (p.r === "gk" ? (s.cs || 0) * .3 : 0)) / ap;
}
function topByF(lgId, fn, n, only) {
  return leaguePlayers(lgId).filter((p) => p.s.ap >= Math.max(3, Math.floor((S.pro.round || ROUNDS) * .55)) && (!only || only.includes(p.r))).sort((a, b) => fn(b.s) - fn(a.s) || pAvg(b) - pAvg(a)).slice(0, n);
}

/* 리그 MVP 점수: 평균 평점 + 공격 포인트(경기당) + 팀 성적. 꼴찌 팀에서 평점만 높은 선수가 받기 어렵게 (실제 MVP처럼 우승 경쟁 팀 · 결과 중심) */
function mvpScore(p, lgId) {
  const n = Object.keys(S.lgs[lgId].table).length, r = rankOf(p.c), ap = Math.max(1, p.s.ap);
  const teamAdj = r === 1 ? .35 : r <= 3 ? .2 : r <= n / 2 ? .05 : r > n - 2 ? -.3 : -.1;
  return seasonImpact(p) + teamAdj;   // 포지션 배율: 수비·미드의 공격 포인트는 더 크게 + 키패스·수비 기여
}
function leagueAwards(lgId) {
  const ps = leaguePlayers(lgId).filter((p) => p.s.ap >= 9);
  const best = (f) => ps.slice().sort(f)[0];
  // 득점왕·도움왕은 기록이 같으면 모두 공동 수상 (boot·ast는 대표 1명, boots·asts는 공동 수상자 전원)
  const tied = (k) => { const m = Math.max(0, ...ps.map((p) => p.s[k])); return ps.filter((p) => m > 0 && p.s[k] === m).sort((a, b) => (k === "g" ? b.s.a - a.s.a : b.s.g - a.s.g) || pAvg(b) - pAvg(a)); };
  return {
    boots: tied("g"), asts: tied("a"),
    boot: best((a, b) => b.s.g - a.s.g || b.s.a - a.s.a || pAvg(b) - pAvg(a)),
    ast: best((a, b) => b.s.a - a.s.a || b.s.g - a.s.g || pAvg(b) - pAvg(a)),
    mvp: best((a, b) => mvpScore(b, lgId) - mvpScore(a, lgId)),
    young: ps.filter((p) => ageOf(p) <= 22).sort((a, b) => pAvg(b) - pAvg(a))[0],
    pm: best((a, b) => (b.s.kp || 0) - (a.s.kp || 0) || b.s.a - a.s.a),
    wall: ps.filter((p) => p.r === "df" || p.r === "mf").sort((a, b) => defAct(b.s) - defAct(a.s))[0],
    glove: ps.filter((p) => p.r === "gk").sort((a, b) => (b.s.cs || 0) - (a.s.cs || 0) || (b.s.sv || 0) - (a.s.sv || 0))[0],
    champ: sortedTable(lgId)[0][0],
  };
}

/* 시즌 결산은 한 번만: 결산 화면·월드컵·이적 시장 도중에 앱을 껐다 켜도 기록·상·보상이 두 번 쌓이지 않게 */
const wcDoneFor = (season) => !!(S.wcWinner && S.wcWinner.season === season + 1);
async function seasonResume() {
  const P = S.pro, wcNext = P.season % 4 === 0 && !wcDoneFor(P.season), canRetire = S.age >= 31 && S.osDone !== P.season, mustRetire = S.age >= 36 && S.osDone !== P.season;
  const v = mustRetire ? "retire" : await modal({ emoji: "📋", title: `Season ${P.season} review is already done`, html: `<p>Heading on to the ${wcNext ? "🌍 World Cup" : "💼 transfer market"}.</p>`,
    buttons: [{ label: wcNext ? "🌍 To the World Cup →" : "💼 Transfer market →", value: "next", cls: "btn-primary" }, ...(canRetire ? [{ label: "🎓 Retire here", value: "retire" }] : [])] });
  if (v === "retire") return retire();
  if (wcNext) { await loadingOn("Opening the World Cup"); await worldCup(); }
  await loadingOn("Opening the transfer window");
  await offseason();
  loadingOff();
}
async function seasonEnd() {
  if (S.ssDone === S.pro.season) return seasonResume();
  const P = S.pro, lg = LEAGUES[P.league], rank = myRank(), tbl = sortedTable();
  const myAvg = avg(P.s.ratings), rv = S.rival, rvp = W.p.rv, rs = rvS();
  const AW = Object.fromEntries(LEAGUES.map((l) => [l.id, leagueAwards(l.id)]));
  const mineAw = AW[P.league];
  const awards = [];
  if (mineAw.boots.some((p) => p.id === "me") && P.s.g >= 5) awards.push({ k: "boot", name: "👟 Golden Boot", w: 8 * lg.prestige });
  if (mineAw.asts.some((p) => p.id === "me") && P.s.a >= 4) awards.push({ k: "ast", name: "🎯 Assist King", w: 6 * lg.prestige });
  if (mineAw.mvp && mineAw.mvp.id === "me") awards.push({ k: "mvp", name: "👑 League MVP", w: 10 * lg.prestige });
  if (mineAw.young && mineAw.young.id === "me") awards.push({ k: "young", name: "🌟 Young Player Award", w: 6 });
  const posAw = (A, id) => [A.pm && A.pm.id === id && (A.pm.s.kp || 0) >= 15 ? "🎩 Playmaker of the Season" : "", A.wall && A.wall.id === id && defAct(A.wall.s) >= 40 ? "🛡️ Defender of the Season" : "", A.glove && A.glove.id === id && (A.glove.s.cs || 0) >= 5 ? "🧤 Golden Glove" : ""].filter(Boolean);
  for (const n of posAw(mineAw, "me")) awards.push({ k: "pos", name: n, w: 5 * lg.prestige });
  if (rank === 1) { awards.push({ k: "title", name: `🏆 ${lg.name} champions`, w: 8 * lg.prestige }); S.career.trophies.push(`Season ${P.season} ${lg.name}`); }
  // 🎄 연말 시상식 (12/20~1/3, 한국 시각): 평점 7.0 이상으로 시즌을 마치면 연말 특별상 + 리그 수당 3배 보너스 + 칭호
  if (holidayOn() && P.s.apps >= 9 && myAvg >= 7) { awards.push({ k: "holiday", name: T("🎄 연말 특별상", "🎄 Holiday Special Award"), w: 6 }); S.flags.holiday = 1; S.money += lg.pay * 3; addLog(T(`🎄 연말 특별상 · 💰 +${fmtMoney(lg.pay * 3)}`, `🎄 Holiday Special Award · 💰 +${fmtMoney(lg.pay * 3)}`)); }
  // 🧧 설날 특별상: 설날 이벤트 기간에 평점 6.8 이상으로 시즌을 마치면 리그 수당 2배 보너스
  if (sevOn("lny") && P.s.apps >= 9 && myAvg >= 6.8) { awards.push({ k: "lny", name: T("🧧 설날 특별상", "🧧 Lunar New Year Award"), w: 5 }); S.money += lg.pay * 2; addLog(T(`🧧 설날 특별상 · 💰 +${fmtMoney(lg.pay * 2)}`, `🧧 Lunar New Year Award · 💰 +${fmtMoney(lg.pay * 2)}`)); }
  for (const [k, c] of Object.entries(S.cups || {})) if (c.winner && c.winner === P.club) awards.push({ k: "cup", name: `${CUPS[k].emoji} ${CUPS[k].name} winner`, w: 0 });
  const rvAwards = [];
  const RA = rvp.l != null ? AW[rvp.l] : null;
  if (RA) {
    if (RA.boots.some((p) => p.id === "rv")) rvAwards.push("👟 Golden Boot");
    if (RA.asts.some((p) => p.id === "rv")) rvAwards.push("🎯 Assist King");
    if (RA.mvp && RA.mvp.id === "rv") rvAwards.push("👑 League MVP");
    rvAwards.push(...posAw(RA, "rv"));
    if (RA.champ === rvp.c) { rvAwards.push("🏆 League title"); rv.career.trophies++; }
  }
  for (const [k, c] of Object.entries(S.cups)) if (c.winner === rvp.c) rvAwards.push(`${CUPS[k].emoji} ${CUPS[k].name} winner`);
  // 발롱도르 — 6개 리그 전 선수 (리그 9경기 이상)
  const cupBonus = (club) => Object.entries(S.cups).reduce((s, [k, c]) => s + (c.winner === club ? CUPS[k].weight * 5 : c.winner && (c.log[c.log.length - 1] || "").includes(club) ? CUPS[k].weight * 2 : 0), 0);
  const WCW = S.wcWinner && S.wcWinner.season === P.season ? S.wcWinner : null;
  const RP = {};
  for (const l of LEAGUES) sortedTable(l.id).forEach(([c], i, t) => { RP[c] = [i + 1, ballonRank(i + 1, t.length)]; });
  const cands = Object.values(W.p).filter((p) => p.c && p.s.ap >= 9).map((p) => {
    const l = W.c[p.c].l, [rank, rp] = RP[p.c];
    return { id: p.id, name: p.n, nat: p.nat, rank, rp, club: p.c, pos: p.r, ovr: pOvr(p), tier: LEAGUES[l].tier, avg: pAvg(p), g: p.s.g + p.cs.g + ((WCW && WCW.goals && WCW.goals[p.id]) || 0), bg: p.cs.g + ((WCW && WCW.goals && WCW.goals[p.id]) || 0), rc: p.s.rc || 0, dfa: defAct(p.s), cs: p.s.cs || 0, kp: p.s.kp || 0, a: p.s.a + p.cs.a, boot: AW[l].boots.includes(p), ast: AW[l].asts.includes(p), mvp: !!AW[l].mvp && AW[l].mvp.id === p.id, cup: cupBonus(p.c), wc: WCW ? (WCW.nat === p.nat ? 15 : WCW.runner === p.nat ? 6 : 0) : 0 };
  }).map((c) => ({ ...c, sc: ballonScore(c) })).sort((a, b) => b.sc - a.sc);
  // 같은 팀 표 나눔: 팀 성적 보너스(리그 순위 + 대륙컵)는 팀 1등 후보만 100%, 2등 60% · 3등 40% · 4등 30% · 그 아래 25% (실제 투표처럼 같은 팀 표가 갈려요)
  { const seen = {}; for (const c of cands) { const n = seen[c.club] = (seen[c.club] || 0) + 1; const tp = Math.max(0, c.rp) + (c.cup || 0); c.split = tp * (1 - (BALLON_SPLIT[n - 1] ?? BALLON_SPLIT[BALLON_SPLIT.length - 1])); c.sc -= c.split; } cands.sort((a, b) => b.sc - a.sc); }
  const myB = cands.findIndex((c) => c.id === "me") + 1, rvB = cands.findIndex((c) => c.id === "rv") + 1;
  window.__ballon = { top: cands[0], me: myB ? cands[myB - 1] : null, myRank: myB };
  if (myB === 1) { awards.push({ k: "ballon", name: "🏅 Ballon d'Or", w: 0 }); S.career.ballon++; if (typeof F === "function" && F("train") > 0) S.flags.feverBallon = 1; }
  else if (myB && myB <= 3) S.career.ballonTop3++;
  if (rvB === 1) { rvAwards.push("🏅 Ballon d'Or"); rv.career.ballon++; }
  if (cands[0] && cands[0].id !== "me") news(`🏅 Season ${P.season} Ballon d'Or: ${cands[0].name} (${NATIONS[cands[0].nat].flag} ${cands[0].club})`);
  rv.career.g += rs.g + rvp.cs.g; rv.career.a += rs.a + rvp.cs.a; rv.career.awards.push(...rvAwards);

  S.career.apps += P.s.apps + P.cup.ap; S.career.g += P.s.g + P.cup.g; S.career.a += P.s.a + P.cup.a; S.career.mom += P.s.mom;
  S.career.awards.push(...awards.filter((a) => a.k !== "cup").map((a) => `Season ${P.season} ${a.name}`));
  S.career.awardScore = (S.career.awardScore || 0) + awards.reduce((x, a) => x + a.w, 0);
  S.career.peakOvr = Math.max(S.career.peakOvr, OVR());
  S.career.seasons.push({ season: P.season, age: S.age, club: P.club, league: P.league, rank, l: S.lgs[P.league].table[P.club].l, gp: S.lgs[P.league].table[P.club].p, cw: Object.keys(S.cups || {}).filter((k) => S.cups[k].winner && S.cups[k].winner === P.club), apps: P.s.apps, starts: P.s.starts, g: P.s.g, a: P.s.a, cup: { ...P.cup }, avg: Math.round(myAvg * 100) / 100, awards: awards.map((a) => a.name), ovr: OVR(), gpm: Math.round(Object.values(S.lgs[P.league].table).reduce((s, t) => s + t.gf, 0) / Math.max(1, Object.values(S.lgs[P.league].table).reduce((s, t) => s + t.p, 0)) * 200) / 100, lgTop: LEAGUES.map((l) => { const t = topBy(l.id, "g", 1)[0]; return t ? t.s.g : 0; }), rv: { club: rvp.c, g: rs.g, a: rs.a, avg: Math.round(rs.avg * 100) / 100, b: rvB }, ballon: myB, pp: passPct(W.p.me.s), kp: W.p.me.s.kp || 0, tc: W.p.me.s.tc || 0, ic: W.p.me.s.ic || 0, cl: W.p.me.s.cl || 0, bk: W.p.me.s.bk || 0, cs: W.p.me.s.cs || 0, sv: W.p.me.s.sv || 0, xg: Math.round((W.p.me.s.xg || 0) / 10) / 10 });
  const fameGain = Math.round((awards.reduce((x, a) => x + Math.round(a.w / 2), 0) + (rank <= 3 ? 6 : 0)) * (1 + (typeof tfx === "function" ? tfx("fame") : 0)));
  if (typeof track === "function") track("season_end", { season: P.season, age: S.age, tier: lg.tier, rank, goals: P.s.g, assists: P.s.a, ballon: myB || 0, ovr: OVR() });
  S.fame += fameGain;
  const prize = rank === 1 ? lg.pay * 6 : 0;
  S.money += prize;
  const goalsHTML = typeof goalsSettle === "function" ? goalsSettle() : "";
  const achNew = typeof achCheck === "function" ? achCheck({}) : [];
  achNew.forEach((m) => addLog(m));
  for (const l of LEAGUES) news(`🏆 ${l.flag} ${l.name} Season ${P.season} champions: ${AW[l.id].champ}${AW[l.id].boot ? ` · Golden Boot ${AW[l.id].boots.map((p) => p.n).join(", ")} ${AW[l.id].boot.s.g} goals` : ""}`);

  const myI = seasonImpact(W.p.me), rvI = rvp.s && rvp.s.ap ? seasonImpact(rvp) : 0, dI = myI - rvI;
  const impVerdict = `${!rvI || dI > .05 ? "🔥 You won this season!" : dI < -.05 ? "😤 Your rival edged it this season" : "🤝 Neck and neck"} <small>(impact ${myI.toFixed(2)} : ${rvI ? rvI.toFixed(2) : "-"})</small>`;
  show("scr-season");
  $("ss-title").textContent = `📋 Season ${P.season} review · Age ${S.age}`;
  const myRow = (n) => n === P.club ? "me" : n === rvp.c ? "rv" : "";
  const pl = (p) => `<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>`;
  const plRow = (p, v) => `<div class="bl ${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><b>${pl(p)}${p.id === "rv" ? " ⚔️" : ""}</b><small>${esc(shortName(p.c))}</small><em>${v}</em></div>`;
  const awLine = (l) => { const A = AW[l.id]; return `<div class="aw-row"><b>${l.flag} ${l.name}</b> 🏆 ${esc(A.champ)} · 👟 ${A.boot ? `${A.boots.map(pl).join(", ")} ${A.boot.s.g} goals` : "-"} · 👑 ${A.mvp ? pl(A.mvp) : "-"}</div>`; };
  const cupLine = Object.entries(S.cups).map(([k, c]) => `<div class="aw-row"><b>${CUPS[k].emoji} ${CUPS[k].name}</b> Winner ${esc(c.winner || "-")}${c.teams.includes(P.club) ? ` · Us: ${c.winner === P.club ? "🏆 Champions" : "Out"}` : ""}</div>`).join("");
  const wcWon = !!WCW && cands.some((c) => c.id === "me" && c.wc === 15) && (S.career.wcW || []).includes(P.season - 1);   // 지난 시즌 뒤에 열린 월드컵
  const heroAw = awards.find((a) => a.k === "ballon") || awards[0];
  $("ss-body").innerHTML = `${heroAw ? `<div class="ss-hero" style="background-image:url(assets/ceremony.webp)"><div class="ss-aw">${awards.map((a) => `<span class="${a.k === "ballon" ? "gold" : ""}">${a.name}</span>`).join("")}</div></div>` : ""}
    <div class="ss-card"><h4>${lg.flag} ${lg.name} final table</h4>
      <table class="tbl"><tr><th>#</th><th>Club</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>
      ${tbl.map(([n, t], i) => `<tr class="${myRow(n)} ${zoneCls(P.league, i)}"><td>${i + 1}</td><td>${crestHTML(n, 14)} ${esc(n)}${n === rvp.c ? " ⚔️" : ""}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`).join("")}</table></div>
    <div class="ss-card"><h4>My season</h4>
      <p class="label">🎖️ Key ${roleName(W.p.me)} contribution</p>${contribHTML(W.p.me)}
      ${seasonStatHTML(W.p.me.s)}
      <div class="ss-me"><div id="ss-av"></div><div>League ${P.s.apps} apps (${P.s.starts} starts)<br/>⚽ ${P.s.g} goals · 🅰️ ${P.s.a} assists · MOTM ${P.s.mom}<br/>Avg rating <b>${myAvg ? myAvg.toFixed(2) : "-"}</b>${P.cup.ap ? `<br/>Continental cup ${P.cup.ap} apps ⚽ ${P.cup.g} 🅰️ ${P.cup.a}` : ""}<br/>
      ${awards.length ? awards.map((a) => `<span class="aw">${a.name}</span>`).join(" ") : "<small>No awards this season</small>"}
      ${prize ? `<br/>💰 Prize money +${fmtMoney(prize)}` : ""}<br/>⭐ Fame +${fameGain}</div></div></div>
    ${wcWon ? `<div class="ss-card"><h4>${T("🌍 지난 월드컵 우승", "🌍 Reigning World Cup winner")}</h4><div class="small">${T("이번 발롱도르 점수에 +15가 들어갔어요", "+15 counted in this season's Ballon d'Or score")}</div></div>` : ""}${goalsHTML}${achNew.length ? `<div class="ss-card"><h4>🏅</h4>${achNew.map((m) => `<div class="small">${m}</div>`).join("")}</div>` : ""}
    <div class="ss-card two"><div><h4>👟 Top scorers</h4>${topBy(P.league, "g", 5).map((p) => plRow(p, p.s.g + " goals")).join("")}</div>
      <div><h4>🎯 Top assists</h4>${topBy(P.league, "a", 5).map((p) => plRow(p, p.s.a + " assists")).join("")}</div></div>
    <div class="ss-card two"><div><h4>🎩 Top key passes</h4>${topBy(P.league, "kp", 5).map((p) => plRow(p, (p.s.kp || 0) + " KP")).join("")}</div>
      ${S.pos === "gk" ? `<div><h4>🧱 Top clean sheets</h4>${topByF(P.league, (s) => s.cs || 0, 5, ["gk"]).map((p) => plRow(p, (p.s.cs || 0) + " CS")).join("")}</div>` : `<div><h4>🛡️ Top defensive actions</h4>${topByF(P.league, defAct, 5).map((p) => plRow(p, String(defAct(p.s)))).join("")}</div>`}</div>
    <div class="ss-card rvc"><h4>⚔️ Rival ${esc(rv.name)}</h4>
      <div>${LEAGUES[rvp.l].flag} ${esc(rvp.c)} (#${rankOf(rvp.c)}) · ${rs.ap} apps · ⚽ ${rs.g} · 🅰️ ${rs.a} · Avg ${rs.avg ? rs.avg.toFixed(2) : "-"}<br/>
      ${rvAwards.length ? rvAwards.map((a) => `<span class="aw rv">${a}</span>`).join(" ") : "<small>No awards</small>"}</div>
      ${contribHTML(rvp)}
      <div class="ss-vs">${impVerdict}</div><p class="small">Impact score = avg rating + position-weighted goals/assists, key passes and defensive work (per game)</p></div>
    <div class="ss-card"><h4>🌍 World football</h4>${TOP_LEAGUES.filter((l) => l.id !== P.league).map(awLine).join("")}${cupLine}</div>
    <div class="ss-card"><h4>🔁 Promotion · Relegation</h4>${promoPreview().map((x) => `<div class="small">${LEAGUES[x.lg].flag} ⬆️ ${x.up.map((n) => `<b class="${n === P.club ? "me-t" : ""}">${esc(n)}</b>`).join(", ")} · ⬇️ ${x.down.map((n) => `<b class="${n === P.club ? "me-t" : ""}">${esc(n)}</b>`).join(", ")}</div>`).join("")}</div>
    <div class="ss-card"><h4>🏅 Ballon d'Or ranking</h4>
      ${cands.slice(0, 5).map((c, i) => `<div class="bl ${c.id === "me" ? "me" : c.id === "rv" ? "rv" : ""}"><span>${i + 1}</span><b>${NATIONS[c.nat].flag} <a class="pl" data-pid="${c.id}">${esc(c.name)}</a>${c.id === "rv" ? " ⚔️" : ""}</b><small>${esc(shortName(c.club))} ⚽${c.g} 🅰️${c.a}</small><em>${c.sc.toFixed(1)}</em></div>`).join("")}
      ${myB > 5 ? `<div class="bl me"><span>${myB}</span><b>${esc(S.name)}</b><small></small><em>${cands[myB - 1].sc.toFixed(1)}</em></div>` : ""}
      ${rvB > 5 ? `<div class="bl rv"><span>${rvB}</span><b>${esc(rv.name)} ⚔️</b><small></small><em>${cands[rvB - 1].sc.toFixed(1)}</em></div>` : ""}<button class="btn btn-ghost bf-btn" id="bf-open">${T("📐 계산식 보기 (1위 vs 나)", "📐 See the formula (1st vs me)")}</button></div>`;
  $("ss-av").appendChild(avatarCanvas(S.look, P.kit, 56, { mood: awards.length ? "joy" : undefined }));
  const bfB = $("bf-open"); if (bfB) bfB.onclick = openBallonInfo;
  bindPlayerLinks($("ss-body"));
  if (awards.some((a) => a.k === "ballon")) { Sfx.goal(); if (Sfx.fanfare) Sfx.fanfare(); }
  addLog(`📋 Season ${P.season} · #${rank} · ⚽${P.s.g} 🅰️${P.s.a}${awards.length ? " · " + awards.map((a) => a.name).join(", ") : ""}`);
  archiveSeason(P.season);
  S.ssDone = P.season; save();

  const canRetire = S.age >= 31, mustRetire = S.age >= 36;
  const wcNext = P.season % 4 === 0;
  $("ss-acts").innerHTML = mustRetire ? `<button class="btn btn-primary" id="ss-retire">🎓 Retirement ceremony</button>`
    : `<button class="btn btn-primary" id="ss-next">${wcNext ? "🌍 To the World Cup →" : "💼 Transfer window →"}</button>${canRetire ? `<button class="btn btn-ghost" id="ss-retire">🎓 Retire here</button>` : ""}`;
  if (typeof shareSeason === "function") { const sb = document.createElement("button"); sb.className = "btn btn-ghost"; sb.textContent = T("📣 이번 시즌 자랑하기", "📣 Share this season"); sb.onclick = shareSeason; $("ss-acts").appendChild(sb); }
  const choice = await new Promise((res) => {
    const n = $("ss-next"); if (n) n.onclick = () => res("next");
    const r = $("ss-retire"); if (r) r.onclick = () => res("retire");
  });
  if (choice !== "retire" && !seasonAd(P.season) && typeof instOffer === "function") await instOffer();   // 📲 설치 권유 (광고가 나오는 시즌에는 안 띄워요)
  if (choice !== "retire") await loadingOn(wcNext ? "Opening the World Cup" : "Opening the transfer window");
  if (typeof adNext === "function" && seasonAd(P.season)) await adNext("season_end");
  if (choice === "retire") return retire();
  if (wcNext) { await loadingOn("Opening the World Cup"); await worldCup(); }
  await loadingOn("Opening the transfer window");
  await offseason();
  loadingOff();
}

/* ---------- 🌍 월드컵 ---------- */
/* 월드컵 선수별 기록 (run.st). 이어하기에도 남게 S.wcRun 안에 모아요 */
function wcAddStat(st, res, a, b) {
  for (const [p, r] of res.ratings) {
    const x = res.all.get(p); if (!x || !(x.mins > 0)) continue;
    const home = x.side === "home", e = st[p.id] = st[p.id] || { n: p.n, nat: home ? a : b, r: p.r, ag: ageOf(p), m: 0, g: 0, a: 0, rt: 0, cs: 0 };
    e.m++; e.g += x.g; e.a += x.a; e.rt = Math.round((e.rt + r) * 10) / 10;
    if (p.r === "gk" && x.mins >= 60 && (home ? res.ag : res.hg) === 0) e.cs++;
  }
}
/* 대회 개인상. MVP·골키퍼는 8강 이상(4경기~), 영플레이어는 21세 이하.
 * 저장 문구(rec)에는 👟·👑를 넣지 않아요: 리그 득점왕·리그 MVP 업적이 그 글자를 찾아요 */
function wcAwards(st, champ, runner) {
  const all = Object.entries(st).map(([id, e]) => ({ id, ...e, avg: e.rt / e.m }));
  const sc = (e) => e.rt - 6.3 * e.m + e.g * .4 + e.a * .3 + (e.nat === champ ? 1.5 : e.nat === runner ? .7 : 0);
  const top = (xs, ...fs) => xs.sort((x, y) => { for (const f of fs) if (f(y) !== f(x)) return f(y) - f(x); return 0; })[0];
  const G = (e) => `${e.g}${T("골", e.g === 1 ? " goal" : " goals")}`, A = (e) => `${e.a}${T("도움", e.a === 1 ? " assist" : " assists")}`, R = (e) => `${T("평점", "Rating")} ${e.avg.toFixed(1)}`;
  const line = (e) => [R(e), e.g ? G(e) : "", e.a ? A(e) : ""].filter(Boolean).join(" · ");
  const out = [], add = (k, em, name, rec, w, e, txt) => { if (e) out.push({ k, em, name, rec, w, id: e.id, n: e.n, nat: e.nat, txt: txt(e) }); };
  add("mvp", "🏅", T("대회 MVP", "Tournament MVP"), T("월드컵 대회 MVP", "WC MVP"), 25, top(all.filter((e) => e.m >= 4), sc), line);
  add("boot", "👟", T("득점왕", "Golden Boot"), T("월드컵 득점왕", "WC Golden Boot"), 20, top(all.filter((e) => e.g), (e) => e.g, (e) => e.a, (e) => e.avg), G);
  add("ast", "🎯", T("도움왕", "Top Assists"), T("월드컵 도움왕", "WC Top Assists"), 15, top(all.filter((e) => e.a), (e) => e.a, (e) => e.g, (e) => e.avg), A);
  add("gk", "🧤", T("최우수 골키퍼", "Golden Glove"), T("월드컵 최우수 골키퍼", "WC Golden Glove"), 15, top(all.filter((e) => e.r === "gk" && e.m >= 4), (e) => sc(e) + e.cs), (e) => `${R(e)} · ${e.cs}${T("무실점", e.cs === 1 ? " clean sheet" : " clean sheets")}`);
  add("yp", "🌱", T("영플레이어", "Young Player"), T("월드컵 영플레이어", "WC Young Player"), 10, top(all.filter((e) => e.ag <= 21 && e.m >= 3), sc), (e) => `${T("", "Age ")}${e.ag}${T("세", "")} · ${line(e)}`);
  return out;
}
async function worldCup() {
  const { sq, field } = wcField();
  if (field.length < WC_N) return;
  const year = S.pro.season;
  /* 치른 경기는 S.wcRun에 남겨요: 도중에 앱을 껐다 켜면 그 다음 경기부터 이어져요 (출전, 골, 명성이 두 번 쌓이지 않게) */
  let run = S.wcRun && S.wcRun.season === year && S.wcRun.groups.flat().every((n) => sq[n]) ? S.wcRun : null;
  const resumed = !!run;
  if (!run) S.cond = Math.max(S.cond, 85);
  const MN = myNat(), MF = NATIONS[MN].flag, MT = natTag(MN), kr = sq[MN];   // 내 국적: 출전, 강조, 결과가 모두 이 나라를 따라요
  const meIn = run ? run.meIn : !!(kr && [...kr.xi, ...kr.bench].some((p) => p.id === "me"));
  if (!resumed && kr && !meIn && OVR() >= 66) pushSig("wcdropped");
  if (!run) { run = S.wcRun = { season: year, meIn, groups: wcDraw(sq, field), g: [], sc: {}, sn: {}, st: {} }; save(); }
  const groups = run.groups, ABC = "ABCD";
  if (!run.g.length) await modal({ emoji: "🌍", title: `Season ${year} World Cup kicks off`, wide: true, html: `<p>16 nations in 4 groups battle for the trophy. The top 2 of each group reach the quarter-finals.</p>
    ${groups.map((g, i) => `<div class="aw-row"><b>Group ${ABC[i]}</b> ${g.map((n) => `${NATIONS[n].flag} ${NATIONS[n].name} <small>(${Math.round(sq[n].str)})</small>`).join(" · ")}</div>`).join("")}
    <p class="small">${meIn ? `${MF} <b>${esc(S.name)}</b> called up for ${NATIONS[MN].name}! You're playing.` : kr ? `${MF} You didn't make the ${NATIONS[MN].name} squad. Just watch the results.` : `${NATIONS[MN].name} didn't qualify.`}</p>`,
    buttons: [{ label: "Kick-off", value: 1, cls: "btn-primary" }] });
  const tableOf = (g) => Object.fromEntries(g.map((n) => [n, { pts: 0, gd: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0, p: 0 }]));
  const grpSort = (t) => Object.entries(t).sort((x, y) => y[1].pts - x[1].pts || y[1].gd - x[1].gd || y[1].gf - x[1].gf);
  const wcTable = (gi, done) => `<div class="wc-tb"><b>${ABC[gi]}${T("조", " Group")}</b><table class="tbl"><tr><th>#</th><th></th><th>${T("경기", "P")}</th><th>${T("승", "W")}</th><th>${T("무", "D")}</th><th>${T("패", "L")}</th><th>${T("득실", "GD")}</th><th>${T("승점", "Pts")}</th></tr>${grpSort(TB[gi]).map(([n, x], i) => `<tr class="${n === MN ? "me" : ""} ${done && i < 2 ? "z-pro" : ""}"><td>${i + 1}</td><td>${NATIONS[n].flag} ${NATIONS[n].name}</td><td>${x.p}</td><td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td>${x.gd > 0 ? "+" : ""}${x.gd}</td><td><b>${x.pts}</b></td></tr>`).join("")}</table></div>`;
  const recG = (gi, m) => { const t = TB[gi], A = t[m.a], B = t[m.b]; A.p++; B.p++; A.gf += m.hg; B.gf += m.ag; A.ga += m.ag; B.ga += m.hg; A.gd += m.hg - m.ag; B.gd += m.ag - m.hg; if (m.hg > m.ag) { A.pts += 3; A.w++; B.l++; } else if (m.hg < m.ag) { B.pts += 3; B.w++; A.l++; } else { A.pts++; B.pts++; A.d++; B.d++; } };
  const TB = groups.map(tableOf);
  const scorer = run.sc;
  let at = 0;
  const rec = (res, m) => { for (const g of res.goals) { scorer[g.sh.id] = (scorer[g.sh.id] || 0) + 1; run.sn[g.sh.id] = g.sh.n; } if (run.st) wcAddStat(run.st, res, m.a, m.b); run.g.push(m); save(); };   // st가 없는 옛 이어하기 저장은 득점왕만
  const play = async (...a) => { const k = at++; return k < run.g.length ? run.g[k] : playOne(...a); };
  const playOne = async (a, b, stage, mustWin, gi) => {
    const A = natTeam(sq, a), B = natTeam(sq, b);
    const mine = (a === MN || b === MN) && meIn;
    let res, r = null, mm = null;
    const krIsA = a === MN;
    if (mine) {
      ({ res, r, m: mm } = await matchFlow({ title: `🌍 World Cup ${stage}`, sub: `${NATIONS[a].flag} ${NATIONS[a].name} vs ${NATIONS[b].flag} ${NATIONS[b].name}`, mine: krIsA ? A : B, opp: krIsA ? B : A, mySide: krIsA ? "home" : "away" }));
    } else { res = playAI(A, B); mm = res.m; }
    let win = res.hg > res.ag ? a : res.ag > res.hg ? b : null, pk = "";
    if (!win && mustWin) {
      const hOn = onAt90(mm.H), aOn = onAt90(mm.A);
      let so;
      if (mine) { const s = await shootoutUI(krIsA ? hOn : aOn, krIsA ? aOn : hOn, NATIONS[MN].name, NATIONS[krIsA ? b : a].name); so = krIsA ? s : { aWin: !s.aWin, a: s.b, b: s.a }; }
      else so = shootoutAuto(hOn, aOn);
      win = so.aWin ? a : b; pk = ` (Penalties ${so.a}:${so.b})`;
    }
    const out = { a, b, hg: res.hg, ag: res.ag, win, pk };
    if (mine) {
      S.career.caps = (S.career.caps || 0) + (r.played ? 1 : 0);
      S.career.wcG = (S.career.wcG || 0) + r.goals;
      const lines = applyMatch(r, { prestige: 3, big: 2, wc: true, won: win === MN });
      lines.push(win === MN ? `${MT} wins!` : win ? "💧 Defeat" : "🤝 Draw");
      rec(res, out);
      if (gi != null) { const was = TB[gi]; TB[gi] = JSON.parse(JSON.stringify(was)); recG(gi, out); lines.push(wcTable(gi)); TB[gi] = was; }
      await showResult(r, lines, "Continue");
    } else rec(res, out);
    return out;
  };
  const gm = [[], [], [], []];
  for (let gi = 0; gi < 4; gi++) {
    const g = groups[gi];
    for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]) {
      const m = await play(g[i], g[j], `Group ${ABC[gi]}`, false, gi);
      recG(gi, m);
      gm[gi].push(m);
    }
  }
  const adv = TB.map((t) => grpSort(t).slice(0, 2).map((x) => x[0]));
  const krQ = adv.flat().includes(MN), koRow = ([a, b], m) => `<div class="aw-row ${a === MN || b === MN ? "wc-me" : ""}">${NATIONS[a].flag} ${NATIONS[a].name} <b>${m ? `${m.hg} : ${m.ag}` : "vs"}</b> ${NATIONS[b].flag} ${NATIONS[b].name}${m && m.pk ? `<small>${m.pk}</small>` : ""}</div>`;
  const krOut = groups.flat().includes(MN) ? (krQ ? T(`${MT} 8강 진출!`, `${MT} reach the quarter-finals!`) : T(`${MT} 조별리그 탈락`, `${MT} out in the group stage`)) : "";
  // 8강 대진: 같은 조 두 나라는 결승에서만 다시 만나요
  const QF = [[adv[0][0], adv[1][1]], [adv[2][0], adv[3][1]], [adv[1][0], adv[0][1]], [adv[3][0], adv[2][1]]];
  const koFrom = groups.length * 6;
  if (run.g.length <= koFrom) {
    await modal({ emoji: "🌍", title: T(`${year}시즌 월드컵 조별리그 결과`, `Season ${year} World Cup group stage`), wide: true, html: `${groups.map((_, i) => wcTable(i, true)).join("")}<p class="small">${T("조 2위까지 8강에 올라가요 (초록 줄)", "Top 2 of each group reach the quarter-finals (green)")}${krOut ? "<br/>" + krOut : ""}</p>`, buttons: [{ label: T("8강 대진 보기", "See the quarter-finals"), value: 1, cls: "btn-primary" }] });
    await modal({ emoji: "🌍", title: T(`${year}시즌 월드컵 8강 대진`, `Season ${year} World Cup quarter-finals`), wide: true, html: `${QF.map((x) => koRow(x)).join("")}${krQ ? `<p class="small">${krOut}</p>` : ""}`, buttons: [{ label: T("8강 시작", "Start the quarter-finals"), value: 1, cls: "btn-primary" }] });
  }
  const qf = [];
  for (const [a, b] of QF) { const m = await play(a, b, "Quarter-final", true); qf.push(m); }
  const SF = [[qf[0].win, qf[1].win], [qf[2].win, qf[3].win]], krS = SF.flat().includes(MN);
  if (run.g.length <= koFrom + 4) await modal({ emoji: "🌍", title: T(`${year}시즌 월드컵 8강 결과`, `Season ${year} World Cup quarter-final results`), wide: true, html: `${qf.map((m) => koRow([m.a, m.b], m)).join("")}<p class="label">${T("4강 대진", "Semi-final fixtures")}</p>${SF.map((x) => koRow(x)).join("")}${krQ ? `<p class="small">${krS ? T(`${MT} 4강 진출!`, `${MT} reach the semi-finals!`) : T(`${MT} 8강 탈락`, `${MT} out in the quarter-finals`)}</p>` : ""}`, buttons: [{ label: T("4강으로", "To the semis"), value: 1, cls: "btn-primary" }] });
  const sf1 = await play(...SF[0], "Semi-final", true), sf2 = await play(...SF[1], "Semi-final", true);
  const fin = await play(sf1.win, sf2.win, "Final", true);
  const champ = fin.win;
  const wcGoals = { ...scorer };
  S.wcWinner = { nat: champ, runner: champ === fin.a ? fin.b : fin.a, season: year + 1, goals: wcGoals };
  delete S.wcRun;
  const topId = Object.keys(scorer).sort((x, y) => scorer[y] - scorer[x])[0];
  const aws = run.st ? wcAwards(run.st, champ, S.wcWinner.runner) : topId ? [{ k: "boot", em: "👟", name: T("득점왕", "Golden Boot"), rec: T("월드컵 득점왕", "WC Golden Boot"), w: 20, id: topId, n: run.sn[topId], nat: "", txt: `${scorer[topId]}${T("골", " goals")}` }] : [];
  const boot = aws.find((x) => x.k === "boot");
  news(`🌍 World Cup winner: ${NATIONS[champ].flag} ${NATIONS[champ].name}! Golden Boot ${boot ? boot.n + " " + scorer[boot.id] + " goals" : "-"}`);
  const krRes = krQ ? (krS ? ([sf1, sf2].some((m) => (m.a === MN || m.b === MN) && m.win === MN) ? (champ === MN ? "🏆 Champions" : "🥈 Runner-up") : "Semi-final") : "Quarter-final") : groups.flat().includes(MN) ? "Group stage exit" : "Did not qualify";
  if (meIn) {
    S.career.wc = (S.career.wc || []).concat([`Season ${year} ${krRes}`]);
    if (champ === MN) S.career.wcW = (S.career.wcW || []).concat([year]);
    if (champ === MN) { S.career.trophies.push(`Season ${year} World Cup`); S.career.awards.push(`Season ${year} 🌍 World Cup winner`); S.career.awardScore = (S.career.awardScore || 0) + 60; S.fame += 60; }
    for (const x of aws) if (x.id === "me") { S.career.awards.push(`Season ${year} 🌍 ${x.rec}`); S.career.awardScore = (S.career.awardScore || 0) + x.w; }
    addLog(`🌍 World Cup ${NATIONS[MN].name}: ${krRes}`);
  }
  const mRow = (m) => `<div class="wc-m ${m.a === MN || m.b === MN ? "me" : ""}"><span class="${m.win === m.a ? "w" : ""}">${NATIONS[m.a].name} ${NATIONS[m.a].flag}</span><b>${m.hg} : ${m.ag}</b><span class="${m.win === m.b ? "w" : ""}">${NATIONS[m.b].flag} ${NATIONS[m.b].name}</span>${m.pk ? `<small>${m.pk.trim()}</small>` : ""}</div>`;
  const wcResult = `<div class="wc-res"><p class="label">${T("대회 수상", "Awards")}</p>${aws.map((x) => `<div class="wc-aw ${x.id === "me" ? "me" : ""}"><span>${x.em} ${x.name}</span><div><b>${x.nat ? NATIONS[x.nat].flag + " " : ""}${esc(x.n)}</b><small>${x.txt}</small></div></div>`).join("")}
    <p class="label">${T("결승", "Final")}</p>${mRow(fin)}<p class="label">${T("4강", "Semi-finals")}</p>${[sf1, sf2].map(mRow).join("")}<p class="label">${T("8강", "Quarter-finals")}</p>${qf.map(mRow).join("")}
    <p class="label">${T("조별리그 (누르면 펼쳐져요)", "Group stage (tap to open)")}</p>${groups.map((g, i) => `<details class="wc-g"><summary>${T(ABC[i] + "조", "Group " + ABC[i])} <span>${adv[i].map((n) => `${NATIONS[n].flag} ${NATIONS[n].name}`).join(" · ")}</span></summary>${wcTable(i, true)}${gm[i].map(mRow).join("")}</details>`).join("")}</div>`;
  await modal({ emoji: "🌍", title: `World Cup winner: ${NATIONS[champ].flag} ${NATIONS[champ].name}`, wide: true, img: "assets/ceremony.webp",
    html: (meIn && champ === MN ? `<p class="wc-fame"><b>${T("⭐ 명성 +60", "⭐ Fame +60")}</b></p>` : "") + `<p class="wc-my">${MT} <b>${krRes}</b></p>` + wcResult,
    buttons: [{ label: "To the transfer window", value: 1, cls: "btn-primary" }] });
  if (meIn && champ === MN && typeof achToast === "function") achToast();   // 월드컵 우승으로 열리는 업적과 칭호를 바로 알려요
}

async function offseason() {
  const P = S.pro;
  const myAvg = avg(P.s.ratings);
  const decl = [];
  if (S.osDone !== P.season) {
  S.age++; S.rival.age++;
  if (S.age >= 31) {
    for (const k of STAT_KEYS) { const d = (k === "spd" || k === "sta") ? rand(1.5, 3.5) : rand(.4, 1.8); S.stats[k] = clamp(S.stats[k] - d * (1 - trOf(k) * .25) * (G("chef") ? .85 : 1), 1, statCap(k)); }
    decl.push("Age is catching up: your Speed and Stamina dropped");
  }
  if (S.rival.age >= 31) for (const k of STAT_KEYS) S.rival.stats[k] = clamp(S.rival.stats[k] - ((k === "spd" || k === "sta") ? rand(1.5, 3.5) : rand(.4, 1.8)) * (1 - trOf(k, S.rival) * .25), 1, statCap(k, S.rival));
  worldOffseason();
  promoRelegate();
  if (W.c[P.club] && W.c[P.club].l !== P.league) {
    const upL = LEAGUES[W.c[P.club].l].div === 1;
    P.league = W.c[P.club].l;
    if (upL) S.fame += 8;
    if (upL) S.flags.achPro = 1; else S.flags.achRel = 1;
    if (typeof achToast === "function") achToast();
    addLog(upL ? `⬆️ ${P.club} promoted to ${LEAGUES[P.league].name}!` : `⬇️ ${P.club} relegated to ${LEAGUES[P.league].name}`);
    save();
    await modal({ emoji: upL ? "⬆️" : "⬇️", title: upL ? "Promoted!" : "Relegated", html: upL
      ? `<p><b>${esc(P.club)}</b> moved up to <b>${LEAGUES[P.league].flag} ${LEAGUES[P.league].name}</b>!<br/>Tougher opponents ahead. Fame +8</p>`
      : `<p><b>${esc(P.club)}</b> dropped to <b>${LEAGUES[P.league].flag} ${LEAGUES[P.league].name}</b>.<br/>Your contract stays the same. You can take offers from other clubs in the transfer window.</p>`,
      buttons: [{ label: "To the transfer window", value: 1, cls: "btn-primary" }] });
    await loadingOn("Opening the transfer window");
  } else save();
  if (S.contract && S.contract.club === P.club) S.contract.years--;
  S.osDone = P.season; save();
  }
  const ct = S.contract;
  const free = !ct || ct.club !== P.club || ct.years <= 0;
  const oldRv = S.rival.club;
  if (ROVR() > clubStr(S.rival.league, S.rival.club) + 3 || spotRace(S.rival.club, "rv").margin < -4) rivalPickClub();
  const rvMoved = oldRv !== S.rival.club;
  if (rvMoved) news(`🔁 Rival ${S.rival.name}, ${oldRv} → ${S.rival.club}`);
  const score = OVR() + (myAvg - 6.7) * 3 + Math.min(S.fame / 150, 4) + DIFF[S.diff || "normal"].offer;
  const offers = offerList(score + (S.flags.wantMove ? 1.5 : 0), { exclude: P.club, agent: G("agent") > 0, transfer: true }).filter((o) => o.gulf || o.str >= clubStr(P.league, P.club) - 2 || P.lastBench);
  if (S.rival.club !== P.club && !offers.find((o) => o.club === S.rival.club) && Math.abs(clubStr(S.rival.league, S.rival.club) - score) < 7 && Math.random() < .6) {
    const c = clubData(S.rival.league, S.rival.club); offers.push({ league: S.rival.league, club: c[0], str: clubStr(S.rival.league, c[0]), kit: [c[2], c[3]] });
  }
  derbyOffer(offers, score);
  const bigs = bigOffers(offers, free); offers.push(...bigs);
  await tip("t-transfer", "When the season ends, <b>transfer offers</b> arrive. Each offer shows the team's rank, your rivals for the spot, and your starting chance.<br/>AI players also really move, retire, and debut every offseason. Check 📰 News to follow it all.");
  const market = {
    title: "💼 Transfer window",
    hint: `${decl.length ? "⏳ " + decl.join(", ") + "<br/>" : ""}${free ? "📝 <b>Contract expired!</b> You can move freely or renew.<br/>" : `✍️ ${ct.years} yr(s) left on contract · Moving needs club approval.<br/>`}Now: ${LEAGUES[P.league].flag} <b>${esc(P.club)}</b> (Strength ${Math.round(clubStr(P.league, P.club))}, starting chance ${Math.round(starterProb(P.club) * 100)}%) · OVR ${OVR()} · Market value ${fmtMV(marketValue(W.p.me))}<br/>${rvMoved ? `📰 Rival ${esc(S.rival.name)} moves to <b>${esc(S.rival.club)}</b>!` : `Rival ${esc(josa(S.rival.name, "은/는"))} stays at ${esc(S.rival.club)}.`}`,
    offers, stay: free ? `✍️ Renewal talks with ${P.club}` : `🤝 Stay at ${P.club} (${ct.years} yr(s) left)`,
  };
  let blocked = false, choice;
  do choice = await offerScreen(market); while (choice && !(await derbyAsk(choice)));
  if (choice && !free && Math.random() >= releaseChance(choice)) {
    addLog(`⛔ ${P.club} blocked your move to ${choice.club}`);
    await modal({ emoji: "⛔", title: "Transfer blocked", html: `<p><b>${esc(P.club)}</b> didn't approve the transfer.<br/>You still have ${ct.years} yr(s) on your contract.</p>`, buttons: [{ label: "OK", value: 1, cls: "btn-primary" }] });
    pushSig("transferblocked", { club: choice.club });
    choice = null; blocked = true;
  }
  if (choice) {
    const from = P.club, fee = choice.big ? bigFee() : marketValue(W.p.me), paid = !free ? ` (Fee ${fmtMV(fee)})` : " (Free transfer)";
    if (choice.gulf) choice.floor = 2 * curSalary();   // 옮기기 전 수당 기준 2배를 계약까지 그대로
    if (!free) { investorTopUp(choice, fee); payFee(choice.club, from, fee); }
    joinClub(choice); addLog(`💼 Moving to ${LEAGUES[choice.league].flag} ${choice.club}!${paid}`); news(`🔁 ${S.name}, ${from} → ${choice.club}${paid}` + (!free ? T(` · 이적료는 ${from} 구단 자금으로`, ` · fee goes to ${from}`) : "")); S.fame += 5;
    const ctN = await negotiate(choice, `✍️ Signing talks with ${esc(choice.club)}`);
    signBonus(fee, free, ctN);
    if (choice.big) S.contract.big = 1;
    const dm = derbyMove(from, choice.club);
    if (choice.big || !dm) pushSig(choice.big ? "bigfirst" : "newclub");
  } else if (free) await negotiate({ league: P.league, club: P.club, str: clubStr(P.league, P.club) }, `✍️ Renewal talks with ${esc(P.club)}`);
  if (bigs.length && !choice && !blocked) pushSig("bigfans", { club: bigs[0].club });
  S.flags.wantMove = false; S.flags.renewWill = false;
  if (rvMoved) addLog(`📰 Rival ${S.rival.name} moves to ${S.rival.club}`);
  P.season++;
  initSeason(false);
  S.pending = null; save();
  show("scr-main"); renderMain();
}

/* ---------- 세계 보기: 리그 · 스쿼드 · 뉴스 · 선수 ---------- */
function bindPlayerLinks(root) {
  root.querySelectorAll("[data-pid]").forEach((a) => a.onclick = (e) => { e.stopPropagation(); openPlayer(a.dataset.pid); });
}
/* 순위표 승강권: 1부 하위 2팀 강등, 2부 상위 2팀 승격 */
function zoneCls(lgId, i) { const l = LEAGUES[lgId], n = l.clubs.length; return l.down != null && i >= n - 2 ? "z-rel" : l.up != null && i < 2 ? "z-pro" : ""; }
function zoneLegend(lgId) { const l = LEAGUES[lgId]; if (l.down == null && l.up == null) return `<p class="small zone-lg">${T("승강 없음 · 연봉은 최고, 발롱도르 점수는 불리", "No promotion or relegation · top pay, low Ballon d'Or score")}</p>`; return `<p class="small zone-lg">${l.down != null ? `<i class="z-rel"></i> Relegation zone (${LEAGUES[l.down].name})` : `<i class="z-pro"></i> Promotion zone (${LEAGUES[l.up].name})`}</p>`; }
function openLeague(lgId = S.pro && S.pro.league, tab = "table") {
  if (!S.lgs || !S.lgs[lgId]) return;   // 프로 데뷔 전(유스) 저장에는 리그 표가 없어요
  const cur = LEAGUES[lgId], top = cur.div === 2 ? LEAGUES[cur.up] : cur;
  const lgBtns = TOP_LEAGUES.map((l) => { const t = cur.div === 2 && l.down != null ? LEAGUES[l.down] : l; return `<button class="${l.id === top.id ? "on" : ""}" data-lg="${t.id}">${t.flag} ${t.name}</button>`; }).join("");
  const divBtns = top.down != null ? `<div class="seg lg-div"><button class="${cur.div === 1 ? "on" : ""}" data-lg="${top.id}">Tier 1</button><button class="${cur.div === 2 ? "on" : ""}" data-lg="${top.down}">Tier 2</button></div>` : "";
  const tabs = [["table", "Rank"], ["res", "Result"], ["g", "Goals"], ["a", "Assists"], ["rt", "Rating"], ["kp", "Key passes"], ["pp", "Pass%"], ["tc", "Tackles"], ["cup", "Continental Cup"]].map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${n}</button>`).join("");
  let body;
  const pl = (p) => `<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>`;
  if (tab === "table") {
    body = `<table class="tbl"><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>${sortedTable(lgId).map(([n, t], i) =>
      `<tr class="${n === S.pro.club ? "me" : n === W.p.rv.c ? "rv" : ""} ${zoneCls(lgId, i)}"><td>${i + 1}</td><td><a class="pl" data-club="${esc(n)}">${crestHTML(n, 14)} ${esc(n)}</a></td><td>${t.p}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`).join("")}</table>`;
    body += zoneLegend(lgId);
  } else if (tab === "res") {
    const rs = S.lgs[lgId].res.slice(-5);
    body = rs.length ? rs.map((x) => `<div class="rep"><div>${crestHTML(x.h, 16)} <b>${esc(x.h)}</b> <em>${x.hg}:${x.ag}</em> <b>${esc(x.a)}</b> ${crestHTML(x.a, 16)}</div><small>${x.g.map((g) => `${g[0]}' ${esc(g[2])}${g[3] ? ` (${esc(g[3])})` : ""}`).join(" · ") || "No goals"}${x.mom ? ` · ⭐ ${esc(x.mom[0])} ${x.mom[1]}` : ""}${(x.rc || []).map((c) => ` · ${c[2] === "inj" ? "🚑" : "🟥"} ${esc(c[1])} ${c[0]}'`).join("")}${x.ts ? `<br/>Poss ${x.ts[0]}:${100 - x.ts[0]} · Shots ${x.ts[1]}(${x.ts[2]}):${x.ts[4]}(${x.ts[5]}) · xG ${x.ts[3]}:${x.ts[6]} · Pass ${x.ts[7]}%:${x.ts[8]}%` : ""}</small></div>`).join("") : "<p>No matches yet.</p>";
  } else if (tab === "cup") {
    body = Object.entries(S.cups).map(([k, c]) => `<div class="ss-card"><h4>${CUPS[k].emoji} ${CUPS[k].name}</h4><div class="small">Teams: ${c.teams.map(esc).join(", ")}</div>${c.log.map((l) => `<div class="small">${esc(l)}</div>`).join("") || `<div class="small">Starts after Round ${CUPS[k].at[0]}</div>`}${c.winner ? `<div>🏆 <b>${esc(c.winner)}</b></div>` : c.alive.length > 1 ? `<div class="small">Still in: ${c.alive.map(esc).join(", ")}</div>` : ""}</div>`).join("");
  } else {
    const list = topBy(lgId, tab, 15);
    const extra = { kp: ["Key passes", (p) => p.s.kp || 0], pp: ["Pass%", (p) => passPct(p.s) + "%"], tc: ["Tackles", (p) => `${p.s.tc || 0}/${p.s.ta || 0}`] }[tab];
    body = list.length ? `<table class="tbl"><tr><th>#</th><th>Player</th><th>Club</th><th>Apps</th><th>⚽</th><th>🅰️</th>${extra ? `<th>${extra[0]}</th>` : ""}<th>Rating</th></tr>${list.map((p, i) =>
      `<tr class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><td>${i + 1}</td><td>${NATIONS[p.nat].flag}${pl(p)}${p.id === "rv" ? "⚔️" : ""}</td><td>${esc(shortName(p.c))}</td><td>${p.s.ap}</td><td>${p.s.g}</td><td>${p.s.a}</td>${extra ? `<td><b>${extra[1](p)}</b></td>` : ""}<td>${pAvg(p).toFixed(2)}</td></tr>`).join("")}</table>` : "<p>No records yet.</p>";
  }
  const p = modal({ title: "🏆 World Football", wide: true, html: `${divBtns}<div class="seg wrap lg-seg">${lgBtns}</div><div class="seg wrap lg-seg">${tabs}</div><div class="lg-body">${body}</div>`, buttons: [{ label: "Close", value: 1, cls: "btn-primary" }] });
  setTimeout(() => {
    document.querySelectorAll("#modal [data-lg]").forEach((b) => b.onclick = () => openLeague(+b.dataset.lg, tab));
    document.querySelectorAll("#modal [data-tab]").forEach((b) => b.onclick = () => openLeague(lgId, b.dataset.tab));
    bindPlayerLinks($("modal"));
    document.querySelectorAll("#modal [data-club]").forEach((a) => a.onclick = () => { $("modal").hidden = true; openSquad(a.dataset.club); });
  }, 0);
  return p;
}
/* 준비 끝 상자: 지난 행동 결과를 항목별 칸으로 (항목 중간에서 줄이 안 끊기게) */
function readyChips(txt, cond) {
  const items = String(txt || "").split(" · ").map((x) => x.trim()).filter(Boolean);
  items.push(`🩹 ${T("컨디션", "Condition")} ${Math.round(cond)}`);
  return `<div class="rd-chips">${items.map((x) => `<span>${x}</span>`).join("")}</div>`;
}
function openSquad(club = S.pro.club) {
  const order = ["gk", "df", "mf", "wg", "fw"];
  const ps = clubPlayers(club).sort((a, b) => order.indexOf(a.r) - order.indexOf(b.r) || pOvr(b) - pOvr(a));
  const xi = bestXI(ps, false, formOf(club));
  const race = club === S.pro.club ? spotRace(club) : null;
  modal({
    title: `${crestHTML(club, 30)} ${esc(club)}`, wide: true,
    html: `<p class="small coach">${coachLine(club)} · <span class="nw">💰 Club funds ${fmtFund(clubFund(club))}</span></p>${derbyLine(club)}${formationHTML(club, xi)}${race ? `<p class="small">${race.slots ? `${race.slots} ${ROLE_KO[S.pos]} slot(s)` : `⚠️ No ${ROLE_KO[S.pos]} slot in ${race.form}`} · Starting chance <b>${Math.round(race.p * 100)}%</b>${race.kth ? ` · Player to beat <b>${esc(race.kth.n)} ${Math.round(pOvr(race.kth))}</b>` : ""}</p>` : `<p class="small">${LEAGUES[W.c[club].l].flag} ${LEAGUES[W.c[club].l].name} #${rankOf(club)}</p>`}
      <div class="tbl-x"><table class="tbl"><tr><th>Pos</th><th>Player</th><th>Age</th><th>OVR</th><th>Apps</th><th>⚽</th><th>🅰️</th><th>Rating</th></tr>${ps.map((p) =>
        `<tr class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><td>${ROLE_KO[p.r]}${xi.includes(p) ? (xi.roles[xi.indexOf(p)] !== p.r ? `→${ROLE_KO[xi.roles[xi.indexOf(p)]]}` : subOk(p) ? `<small>·${SUB_SHORT[p.sr]}</small>` : "") : " <small>Sub</small>"}</td><td><small>${p.id === "me" ? S.look.number : p.id === "rv" ? S.rival.look.number : p.no || ""}</small> ${NATIONS[p.nat].flag}<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>${p.inj > 0 ? " 🚑" : ""}</td><td>${ageOf(p)}</td><td><b>${Math.round(pOvr(p))}</b></td><td>${p.s.ap}</td><td>${p.s.g}</td><td>${p.s.a}</td><td>${p.s.ap ? pAvg(p).toFixed(1) : "-"}</td></tr>`).join("")}</table></div>`,
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }],
  });
  setTimeout(() => bindPlayerLinks($("modal")), 0);
}
function openPlayer(id) {
  const p = W.p[id]; if (!p) return;
  const st = sOf(p);
  const hist = [...(p.h || []).map(hObj), ...((p.s.ap || p.cs.ap) && !(p.h || []).some((x) => x[0] === S.pro.season) ? [{ y: S.pro.season, c: p.c, ap: p.s.ap + p.cs.ap, g: p.s.g + p.cs.g, a: p.s.a + p.cs.a, r: Math.round(pAvg(p) * 100) / 100, now: true }] : [])];
  if (id === "me") return openCareer();
  $("modal").hidden = true;
  modal({
    title: `${NATIONS[p.nat].flag} ${esc(p.n)}${id === "rv" ? " ⚔️" : ""}`, wide: true,
    html: `<p class="small">${ROLE_KO[p.r]} · age ${ageOf(p)} · ${NATIONS[p.nat].name} · ${p.c ? `<a class="pl" data-club="${esc(p.c)}">${crestHTML(p.c, 14)} ${esc(p.c)}</a>` : "Free agent"} · OVR <b>${Math.round(pOvr(p))}</b> · Market value <b>${fmtMV(marketValue(p))}</b>${p.inj > 0 ? ` · 🚑 Injured ${p.inj} games` : ""}</p>
      <div class="roll">${STATS.map((s) => { const t5 = id === "rv" ? S.rival.talent[s.key] === 5 : (aiEnsure(p), aiTal(p, STAT_KEYS.indexOf(s.key)) === 5); return `<div><span>${s.emoji} ${s.name}</span><b class="${st[s.key] > 99 ? "over" : ""}">${Math.round(st[s.key])}</b><i class="${t5 ? "t5" : ""}">${id === "rv" ? talentStr(s.key, S.rival.talent[s.key], trOf(s.key, S.rival)) : aiTalentStr(p, s.key)}</i></div>`; }).join("")}</div>
      ${p.s.ap ? `<p class="label">This season: key ${roleName(p)} contribution</p>${contribHTML(p)}<p class="label">This season in detail</p>${seasonStatHTML(p.s, p.r)}` : ""}
      <table class="tbl"><tr><th>Season</th><th>Club</th><th>Apps</th><th>⚽</th><th>🅰️</th><th>Pass%</th><th>Key passes</th><th>Rating</th></tr>${hist.slice().reverse().map((h) => `<tr><td>${h.y}${h.now ? "*" : ""}</td><td>${esc(shortName(h.c))}</td><td>${h.ap}</td><td>${h.g}</td><td>${h.a}</td><td>${h.now ? passPct(p.s) : h.pp ?? "-"}</td><td>${h.now ? p.s.kp || 0 : h.kp ?? "-"}</td><td>${h.r ? h.r.toFixed(2) : "-"}</td></tr>`).join("")}</table>
      <p class="small">Career ⚽ ${hist.reduce((s, h) => s + h.g, 0)} · 🅰️ ${hist.reduce((s, h) => s + h.a, 0)} (since records began)</p>`,
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }],
  });
  setTimeout(() => document.querySelectorAll("#modal [data-club]").forEach((a) => a.onclick = () => { $("modal").hidden = true; openSquad(a.dataset.club); }), 0);
}
function openNews() {
  modal({ title: "📰 Football News", wide: true, html: `<div class="news-list">${(S.news || []).map((n) => `<div><small>${n.t}</small> ${esc(n.m)}</div>`).join("") || "<p>No news yet.</p>"}</div>`, buttons: [{ label: "Close", value: 1, cls: "btn-primary" }] });
}

/* ---------- 은퇴 / 선수 카드 ---------- */
/* 명예의 전당 점수: 난이도 배율 (쉬움 ×0.8, 보통 ×1, 어려움 ×1.2) */
/* 전설 칭호를 달고 은퇴한 기록은 금색으로 (칭호 id는 상세 d.ti, v2.14.0부터) */
function hofTtlCls(e) { let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } return d && typeof d.ti === "string" && typeof ttlLg === "function" ? ttlLg(d.ti) : ""; }
function hofTtl(e) { if (e && e.ttl) return e.ttl; let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } return (d && d.ttl) || ""; }
/* 2세 표시: 은퇴 기록 상세 d.gen (v2.18.0부터, 예전 기록에는 없어요) */
function hofGen(e) { let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } const g = Math.floor(Number(d && d.gen)); const nm = T(`${g}세`, `Gen ${g}`); return g >= 2 && g < 100 ? '<i class="hgen">👨‍👦 ' + nm + "</i> " : ""; }
/* 기록의 국적: 바깥 nat → 상세 d.nat → 둘 다 없는 예전 기록은 한국 */
function natOf(e) { if (e && isNat(e.nat)) return e.nat; let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } return d && isNat(d.nat) ? d.nat : "kr"; }
function hofAdj(e) {
  let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } }
  const raw = Number(e && e.score) || 0;
  return d && d.adj ? Math.round(raw) : Math.round(raw * ((DIFF[e && e.diff] || DIFF.normal).mult || 1));
}
function careerScore() { return Math.round(careerScoreRaw() * (DF().mult || 1)); }
function careerScoreRaw() {
  const c = S.career, pf = POS_F[S.pos] || 1;
  return Math.round(c.apps * .3 + (c.g + c.a * .8) * pf * .8 + c.mom * .5 + (c.awardScore || 0) + c.ballon * 60 + c.ballonTop3 * 20 + Math.max(0, c.peakOvr - 55) * 4 + c.peakTier * 15 + (c.caps || 0));
}
function gradeOf(sc) { let g = CAREER_GRADES[0][1]; for (const [t, n] of CAREER_GRADES) if (sc >= t) g = n; return g; }
async function retire() {
  const sc = careerScore(), grade = gradeOf(sc);
  if (typeof track === "function") track("retire", { score: sc, seasons: S.career.seasons.length, age: S.age, ballon: S.career.ballon });
  if (typeof achToast === "function") achToast({ retire: true });
  S.phase = "retired"; S.pending = null;
  const entry = { name: S.name, pos: S.pos, look: S.look, kit: S.pro.kit, grade, score: sc, peak: S.career.peakOvr, apps: S.career.apps, g: S.career.g, a: S.career.a,
    ballon: S.career.ballon, trophies: S.career.trophies.length, rival: S.rival.name, h2h: { ...S.h2h }, date: new Date().toISOString().slice(0, 10), diff: S.diff || "normal", ttl: S.title && S.title !== "worldno1" && typeof titleName === "function" ? titleName(S.title) : "", d: hofDetailData() };
  const hof = JSON.parse(oldClub(localStorage.getItem(HOF_KEY)) || "[]"); hof.push(entry); hof.sort((a, b) => b.score - a.score); try { localStorage.setItem(HOF_KEY, JSON.stringify(hof.slice(0, 30))); } catch (e) { saveFail(e); }
  if (typeof hofSubmit === "function") hofSubmit(entry).then((ok) => ok && toast("🌍 Inducted into the World Hall of Fame!", 3000));
  if (Sfx.fanfare) Sfx.fanfare();
  { const top = STAT_KEYS.slice().sort((a, b) => S.stats[b] - S.stats[a])[0];
    try { localStorage.removeItem(HEIR_KEY); if ((S.gen || 1) < 2) localStorage.setItem(HEIR_KEY, JSON.stringify({ name: S.name, nat: myNat(), score: sc, grade, pos: S.pos, look: S.look, top, money: Math.round(S.money || 0), ballon: S.career.ballon, gen: S.gen || 1, date: entry.date })); } catch {} }
  save();
  show("scr-end");
  if (!$("b-heir")) { const b = document.createElement("button"); b.id = "b-heir"; b.className = "btn btn-primary"; $("b-again").parentNode.insertBefore(b, $("b-again")); b.onclick = startHeir; }
  $("b-heir").innerHTML = T(`👶 2세로 이어하기 <small>${esc(S.name)}의 재능과 재산을 물려받아요</small><small>재산은 세금 10%를 떼요. 2세까지만 이어져요</small>`, `👶 Continue as your child <small>Inherit ${esc(S.name)}’s talent and money</small><small>10% tax on money, second generation only</small>`);
  // 버튼은 한 번 만들면 화면에 남아서, 은퇴할 때마다 보일지 다시 정해요 (2세까지만)
  if (!$("heir-end")) { const p = document.createElement("p"); p.id = "heir-end"; p.className = "small"; $("b-again").parentNode.insertBefore(p, $("b-again")); }
  $("b-heir").hidden = !heirRd();
  $("heir-end").hidden = (S.gen || 1) < 2;
  $("heir-end").textContent = T("2세까지만 이어져요. 새 선수를 키워 은퇴하면 다시 2세를 볼 수 있어요.", "The family line ends with the second generation. Retire a new player to pass the torch again.");
  const rv = S.rival;
  const cmp = S.career.g + S.career.a - (rv.career.g + rv.career.a);
  $("end-body").innerHTML = `<div class="end-hero">${S.title && S.title !== "worldno1" && typeof titleName === "function" ? `<p class="ttl-end${ttlLg(S.title)}">${titleName(S.title)}</p>` : ""}<p>${esc(S.name)}, age ${S.age}. After a ${S.career.apps}-game journey, it's time to hang up the boots.</p></div>
    <canvas id="card" width="540" height="820"></canvas>
    <div class="end-rv"><b>⚔️ How the rivalry ended</b><p>${rivalEnding()}</p>
      <div>Career Me ⚽${S.career.g} 🅰️${S.career.a} 🏅${S.career.ballon} · ${esc(rv.name)} ⚽${rv.career.g} 🅰️${rv.career.a} 🏅${rv.career.ballon}</div>
      <div>H2H ${S.h2h.w}W ${S.h2h.d}D ${S.h2h.l}L · ${cmp > 0 ? "You led in goal contributions" : cmp < 0 ? "Your rival led in goal contributions" : "Goal contributions tied"}</div></div>
    <div class="end-list"><b>🏆 Career</b>${S.career.awards.slice(-12).map((t) => `<div>${t}</div>`).join("") || "<div>-</div>"}</div>`;
  drawCard($("card"), entry);
  $("b-share").onclick = shareCard;
}
function rivalEnding() {
  const rel = S.rival.rel, n = esc(S.rival.name);
  if (rel >= 40) return `On retirement day, ${josa(n, "이/가")} showed up with flowers. "I wouldn't have made it this far without you." The two laughed for a long time.`;
  if (rel >= 10) return `${josa(n, "은/는")} posted a short note online: "To my greatest rival. Well played." A rivalry that ended in respect.`;
  if (rel > -10) return `The rivalry with ${josa(n, "과/와")} stayed neck and neck to the end. Reporters remember the two as the twin faces of an era.`;
  if (rel > -40) return `${josa(n, "은/는")} replied to the retirement news: "Finally, some peace." They kept each other in check to the very end.`;
  return `You never made peace with ${josa(n, "과/와")}. But fans remember your clashes as the league's greatest derby.`;
}
function drawCard(cv, e) {
  const ctx = cv.getContext("2d"), W = 540, H = 820;
  const top = e.peak >= 88 ? ["#3a2a00", "#f5c542"] : e.peak >= 78 ? ["#1d2d4a", "#9fc3ff"] : ["#132a1d", "#6ee7a0"];
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, top[0]); g.addColorStop(1, "#0b1210");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = top[1]; ctx.lineWidth = 6; ctx.strokeRect(14, 14, W - 28, H - 28);
  ctx.fillStyle = top[1]; ctx.font = "bold 92px Jua, sans-serif"; ctx.textAlign = "left"; ctx.fillText(String(Math.round(e.peak)), 44, 130);
  ctx.font = "bold 34px Jua, sans-serif"; ctx.fillText(POS[e.pos].short, 50, 175);
  drawAvatar(ctx, W / 2 + 60, 60, 300, e.look, e.kit, { mood: "joy" });
  ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 48px Jua, sans-serif"; ctx.fillText(e.name, W / 2, 420);
  ctx.font = "24px Jua, sans-serif"; ctx.fillStyle = top[1]; ctx.fillText(e.grade, W / 2, 460);
  ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(60, 490); ctx.lineTo(W - 60, 490); ctx.stroke();
  ctx.font = "bold 26px Jua, sans-serif"; ctx.fillStyle = "#fff";
  STATS.forEach((s, i) => {
    const x = i < 3 ? 110 : 330, y = 535 + (i % 3) * 44;
    ctx.textAlign = "left"; ctx.fillStyle = top[1]; ctx.fillText(String(Math.round(S.stats[s.key])), x, y);
    ctx.fillStyle = "#e8efe9"; ctx.fillText(s.name, x + 60, y);
  });
  ctx.textAlign = "center"; ctx.font = "24px Jua, sans-serif"; ctx.fillStyle = "#e8efe9";
  ctx.fillText(`${e.apps} apps · ⚽ ${e.g} · 🅰️ ${e.a} · 🏆 ${e.trophies} · 🏅 ${e.ballon}`, W / 2, 690);
  ctx.fillStyle = "#ff9a9a"; ctx.fillText(`⚔️ vs ${e.rival}  ${e.h2h.w}W ${e.h2h.d}D ${e.h2h.l}L`, W / 2, 730);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "18px Jua, sans-serif"; ctx.fillText("The Winger 2: Rival", W / 2, 785);
}
async function shareCard() {
  const cv = $("card");
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  const file = new File([blob], "the-winger-card.png", { type: "image/png" });
  const text = `⚽ ${S.name}'s career is over! ${gradeOf(careerScore())} · ⚽${S.career.g} 🅰️${S.career.a} 🏅Ballon d'Or x${S.career.ballon}\n#TheWinger2 ${location.href}`;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
  } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "the-winger-card.png"; a.click();
  try { await navigator.clipboard.writeText(text); toast("Card saved and result text copied"); } catch { toast("Card saved"); }
}

/* ---------- 모달들 ---------- */
function openRival() {
  const rv = S.rival, t = RIVAL_TYPES.find((x) => x.id === rv.type);
  const rows = STATS.map((s) => {
    const a = Math.round(S.stats[s.key]), b = Math.round(rv.stats[s.key]);
    return `<div class="cmp-row"><b class="${a > b ? "up" : ""}">${a}</b><span>${s.emoji} ${s.name}</span><b class="${b > a ? "dn" : ""}">${b}</b></div>`;
  }).join("");
  modal({
    title: `⚔️ ${esc(rv.name)}`, wide: true,
    html: `<div class="rv-modal"><div id="rvm-av"></div><div><b>${t.mood} ${t.name}</b><br/>${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].name} · ${POS[rv.pos].name} · age ${rv.age}<br/>${rv.club ? `${LEAGUES[rv.league].flag} ${esc(rv.club)}` : ORIGINS[rv.origin].team}<br/>Relationship ${relLabel(rv.rel)} (${rv.rel})</div></div>
      <div class="cmp-head"><span>Me</span><span>Stats</span><span>Rival</span></div>${rows}
      <div class="cmp-row tot"><b>${OVR()}</b><span>OVR</span><b>${ROVR()}</b></div>
      <p class="small">H2H ${S.h2h.w}W ${S.h2h.d}D ${S.h2h.l}L${rv.career.g || rv.career.a ? ` · Rival career ⚽${rv.career.g} 🅰️${rv.career.a}` : ""}${rv.career.ballon ? ` · 🏅${rv.career.ballon}` : ""}</p>
      <p class="small">💡 Event choices change your relationship. A good relationship brings offers to train together and changes the retirement ending.</p>`,
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }],
  });
  setTimeout(() => { const el = $("rvm-av"); if (el) el.appendChild(avatarCanvas(rv.look, rivalKit(), 80, { mood: "smug" })); }, 0);
}
/* 수비 기록 합계 (시즌 기록에 있는 것만. 옛 시즌은 태클만 있을 수 있어요) */
function defTotals(seasons) {
  const t = { tc: 0, ic: 0, cl: 0, cs: 0, sv: 0, n: 0 };
  for (const s of seasons || []) { if (s.ic != null) t.n++; t.tc += s.tc || 0; t.ic += s.ic || 0; t.cl += s.cl || 0; t.cs += s.cs || 0; t.sv += s.sv || 0; }
  return t;
}
/* 우승과 수상을 시즌별로 묶어요. 시즌은 문구 맨 앞("8시즌 ", "Season 8 ", "第8赛季 ")에서 읽고, 시즌이 없는 문구는 맨 아래에 모아요.
 * list: [문구, 시즌 뒤에 붙일 말, 종류("tr" 우승 · "wc" 월드컵 성적 · 없으면 수상)]. 수상에 이미 있는 우승은 한 번만 보여요 */
function awardsBySeason(list) {
  const by = new Map();
  for (const [raw, pre = "", kind = ""] of list) {
    const t = String(raw), m = /^(\D{0,8}(\d+)[^\s\d]*?(?:季|\s))\s*(.+)$/.exec(t), n = m ? +m[2] : Infinity, text = m ? m[3] : t;
    if (!by.has(n)) by.set(n, { label: m ? m[1].trim() : "", items: [] });
    by.get(n).items.push({ text, pre, kind });
  }
  return `<div class="aw-seasons">${[...by].sort((a, b) => (a[0] === b[0] ? 0 : a[0] - b[0])).map(([, g]) => {
    const aw = g.items.filter((x) => !x.kind).map((x) => x.text);
    const show = g.items.filter((x) => !(x.kind === "tr" && aw.some((a) => a.includes(x.text))) && !(x.kind === "wc" && x.text.includes("🏆") && aw.some((a) => a.includes("🌍"))));
    return `<div class="aw-season"><b>${esc(g.label)}</b><div class="aw-list">${show.map((x) => `<span>${esc(x.pre + x.text)}</span>`).join("")}</div></div>`;
  }).join("")}</div>`;
}
function openCareer() {
  const c = S.career, isDef = S.pos === "df" || S.pos === "gk", DT = defTotals(c.seasons);
  const yRows = S.youth.apps ? `<p class="small">Youth ${S.youth.apps} apps ⚽${S.youth.g} 🅰️${S.youth.a} · ${S.youth.trophies} titles · Avg ${avg(S.youth.ratings).toFixed(2)}</p>` : "";
  const rows = c.seasons.map((s) => `<tr><td>${s.season}</td><td>${esc(shortName(s.club))}</td><td>${s.rank}</td><td>${s.apps}</td><td>${s.g}</td><td>${s.a}</td>${isDef ? `<td>${s.tc ?? "-"}</td><td>${s.ic ?? "-"}</td><td>${S.pos === "gk" ? (s.sv ?? "-") : (s.cs ?? "-")}</td>` : `<td>${s.pp ?? "-"}</td><td>${s.kp ?? "-"}</td>`}<td>${s.avg ? s.avg.toFixed(2) : "-"}</td><td>${s.ballon}</td></tr>`).join("");
  modal({
    title: "📊 Career", wide: true,
    html: `${yRows}${rows ? `<table class="tbl"><tr><th>Season</th><th>Club</th><th>Rank</th><th>Apps</th><th>⚽</th><th>🅰️</th>${isDef ? `<th>${T("태클", "Tkl")}</th><th>${T("가로채기", "Int")}</th><th>${S.pos === "gk" ? T("선방", "Saves") : T("무실점", "CS")}</th>` : `<th>Pass%</th><th>Key passes</th>`}<th>Rating</th><th>Ballon</th></tr>${rows}</table>` : "<p>No pro records yet.</p>"}
      ${S.phase === "pro" && W && W.p.me.s.ap ? `<p class="label">This season in detail (League)</p>${seasonStatHTML(W.p.me.s)}` : ""}
      <p class="label">Career totals (up to last season)</p>
      <div class="mystats"><span><b>${c.apps}</b><small>Apps</small></span><span><b>${c.g}</b><small>⚽ Goals</small></span><span><b>${c.a}</b><small>🅰️ Assists</small></span><span><b>${c.mom}</b><small>⭐ MOM</small></span>${isDef ? `<span><b>${DT.tc}</b><small>${T("🛡️ 태클", "🛡️ Tackles")}</small></span><span><b>${DT.ic}</b><small>${T("✂️ 가로채기", "✂️ Interceptions")}</small></span><span><b>${S.pos === "gk" ? DT.sv : DT.cs}</b><small>${S.pos === "gk" ? T("🧤 선방", "🧤 Saves") : T("🧱 무실점", "🧱 Clean sheets")}</small></span>` : ""}<span><b>${c.caps || 0}</b><small>${NATIONS[myNat()].flag} Caps · ${(c.ig || 0) + (c.wcG || 0)} goals</small></span><span><b class="fm">${fameGrade(S.fame).name}</b><small>Fame</small></span></div>
      ${c.wc && c.wc.length ? `<div class="car-wc">${c.wc.map((w) => `<span>🌍 ${esc(w)}</span>`).join("")}</div>` : ""}
      ${c.awards.length ? `<p class="label">Trophies & awards</p>${awardsBySeason(c.awards.map((a) => [a]))}` : ""}
      ${S.phase === "pro" ? `<div class="car-score"><span>Current career score</span><b>${careerScore()}</b><em>${gradeOf(careerScore())}</em></div>` : ""}`,
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }],
  });
}
/* 능력치 줄을 누르면: 숙련도와 재능 설명 */
function openMast(k) {
  const s = STATS.find((x) => x.key === k), have = (S.mast && S.mast[k]) || 0, need = mastNeed(k), star = S.talent[k], tr = trOf(k);
  const next = star < 5 ? `Talent ★${star + 1}` : TRANS_NAME[tr + 1];
  const tlBtn = S.shopOpen && typeof openTalentLab === "function" && tlOk(k) ? [{ label: T("🧬 재능 개발 프로그램", "🧬 Talent development"), value: "tl", cls: "btn-ghost" }] : [];
  const goTl = (v) => { if (v === "tl") openTalentLab(k); };
  if (star >= 5) return modal({ emoji: s.emoji, title: T(`${s.name} 초월`, `${s.name} breakthrough`),
    html: `<ul class="tip-list"><li>${T("지금 재능", "Talent")} <b>${talentStr(k)}</b>, ${T("능력치", "stat")} <b>${Math.round(S.stats[k])}</b> / ${T("최대", "max")} <b>${statCap(k)}</b></li>
      ${tr < 3 ? `<li>${T(`🌌 초월 게이지 <b>${Math.round(tgOf(k))}%</b> · 다음 도전 성공 확률 <b>${transChance(k)}%</b>`, `🌌 Gauge <b>${Math.round(tgOf(k))}%</b> · next try <b>${transChance(k)}%</b>`)}</li>
      <li>${T(`재능 ★5에서 최대치에 닿으면 훈련이 <b>초월 도전</b>이 돼요. 확률 = 기본 ${TR_BASE[tr]}% + 재능 ★ ${star}% + 게이지 × 0.1. 실패할 때마다 게이지가 차고, 꽉 차면 다음 도전은 <b>확정 성공</b>이에요(최대 ${TR_PITY[tr] + 1}번).`, `With talent ★5 at max, training becomes a <b>breakthrough try</b>. Chance = base ${TR_BASE[tr]}% + talent ★ ${star}% + gauge × 0.1. Each fail fills the gauge; when full the next try <b>always succeeds</b> (at most ${TR_PITY[tr] + 1} tries).`)}</li>
      <li>${T("성공하면 초월 단계 +1, 최대치 +2, 능력치 +1~2. 피로는 보통 훈련의 절반이에요. MOM·해외 연수·재능 개발 프로그램도 게이지를 채워요.", "Success: +1 tier, max +2, stat +1~2. Half the usual fatigue. MOM, training camps and the talent program also fill the gauge.")}</li>
      <li>${T(`🔥 <b>모험 도전</b>을 고르면 성공 확률이 2배(지금 ${boldCh(transChance(k))}%)지만, 실패하면 능력치가 1 떨어져서 훈련으로 다시 최대치를 채워야 해요. 게이지는 똑같이 차요. 도전 방식은 훈련 버튼 위에서 바꿔요.`, `🔥 A <b>bold try</b> doubles the odds (now ${boldCh(transChance(k))}%), but a fail drops the stat by 1, so you must train it back to max first. The gauge still fills. Switch modes above the training buttons.`)}</li>`
      : `<li>${T("🎯 초월 III 완성! 이제 이 능력치 훈련은 <b>감각 훈련</b>이에요. 다음 경기에서만 이 능력치가 +5로 계산돼요(피로 절반).", "🎯 Transcendence III complete! Training this stat is now <b>sharpness</b>: +5 to it for your next match only (half fatigue).")}</li>`}
      <li>${T("초월은 Ⅰ~Ⅲ까지, 단계마다 최대치가 2씩 올라 105까지 가고 나이 들어 떨어지는 폭도 줄어요. 라이벌과 세계의 모든 선수도 같은 확률 규칙이에요.", "Tiers I-III raise the max by 2 each (up to 105) and slow aging decline. Your rival and every player use the same odds.")}</li></ul>`,
    buttons: [...tlBtn, { label: T("닫기", "Close"), value: 1, cls: "btn-primary" }] }).then(goTl);
  modal({ emoji: s.emoji, title: `${s.name} mastery`,
    html: `<ul class="tip-list"><li>Talent <b>${talentStr(k)}</b>, rating <b>${Math.round(S.stats[k])}</b> / max <b>${statCap(k)}</b></li>
      <li>Mastery <b>${need ? `${have} / ${need}` : "Complete"}</b>${need ? ` · when full: <b>${next}</b>` : ""}</li>
      <li>Training this stat builds mastery. With talent ★5 at max (99), training becomes a 🌌 breakthrough try; before ★5 it's awakening training with double mastery. MOM awards, overseas training and the talent program also add to it.</li>
      <li>Higher talent ★ means bigger training gains and better breakthrough odds at max. Transcendence (I to III) raises the max by 2 each, up to 105.</li></ul>`,
    buttons: [...tlBtn, { label: "Close", value: 1, cls: "btn-primary" }] }).then(goTl);
}
function shortName(n) { return n.length > 12 ? n.slice(0, 12) + "…" : n; }
function fixDupSeasons() {
  if (S.dupFix === 1 || S.phase !== "pro" && S.phase !== "retired") return;
  const c = S.career, seen = new Set(), keep = [];
  for (const s of c.seasons || []) {
    if (seen.has(s.season)) { c.apps -= (s.apps || 0) + ((s.cup && s.cup.ap) || 0); c.g -= (s.g || 0) + ((s.cup && s.cup.g) || 0); c.a -= (s.a || 0) + ((s.cup && s.cup.a) || 0); continue; }
    seen.add(s.season); keep.push(s);
  }
  const removed = (c.seasons || []).length - keep.length;
  c.seasons = keep; c.apps = Math.max(0, c.apps); c.g = Math.max(0, c.g); c.a = Math.max(0, c.a);
  if (W && W.p) for (const p of Object.values(W.p)) {
    if (!p.h || !p.h.length) continue;
    const ss = new Set(), hk = [];
    for (const e of p.h) { const o = hObj(e); if (ss.has(o.y)) { if (p.id === "rv") { S.rival.career.g = Math.max(0, S.rival.career.g - (o.g || 0)); S.rival.career.a = Math.max(0, S.rival.career.a - (o.a || 0)); } continue; } ss.add(o.y); hk.push(e); }
    p.h = hk;
  }
  if (removed) addLog(`🧹 Cleaned up ${removed} season record(s) that were saved twice`);
  S.dupFix = 1;
}
/* v2.19.2 전에 공동 득점왕인데 못 받은 상을 채워요. 시즌 기록의 리그 최다 골(lgTop)과 내 골이 같은데 👟가 없으면 지급 */
function fixTiedBoot() {
  const a = { name: "👟 Golden Boot" };
  for (const s of S.career.seasons) {
    const i = LEAGUES.findIndex((l) => l.id === s.league);
    if (!s.lgTop || i < 0 || s.apps < 9 || s.g < 5 || s.g !== s.lgTop[i] || (s.awards || []).some((x) => x.includes("👟"))) continue;
    const w = 8 * LEAGUES[i].prestige, P = s;
    s.awards = [a.name, ...(s.awards || [])];
    S.career.awards.push(`Season ${P.season} ${a.name}`);
    S.career.awardScore = (S.career.awardScore || 0) + w; S.fame += Math.round(w / 2);
    addLog(`👟 Shared Golden Boot for Season ${s.season} awarded late (${s.g} goals)`);
  }
}
function migrateLife() {
  S.gear = S.gear || {};
  for (const it of SHOP2) if (S.gear[it.id] == null) S.gear[it.id] = 0;
  if (S.flags.agent && !S.gear.agent) S.gear.agent = 1;
  if (S.trust == null) S.trust = 50;
  S.mast = S.mast || {}; S.trans = S.trans || {};
  S.rival.mast = S.rival.mast || {}; S.rival.trans = S.rival.trans || {};
  // 결산이 이미 끝난 시즌인데 "결산 대기"로 저장돼 있으면 표시해 둬요 (다시 결산하지 않게)
  if (S.phase === "pro" && S.pro && S.ssDone == null) { const last = S.career.seasons[S.career.seasons.length - 1]; if (S.pending === "season" && last && last.season === S.pro.season) { S.ssDone = S.pro.season; if (S.age > last.age) S.osDone = S.pro.season; } }
  // v2.2: ★5 뒤(또는 최대치에서) 쌓아 둔 숙련은 같은 비율만큼 초월 게이지로 옮겨요
  if (S.trV !== 1) {
    for (const E of [S, S.rival]) for (const k of STAT_KEYS) {
      const m = (E.mast && E.mast[k]) || 0, tr = trOf(k, E);
      if (!m || tr >= 3) continue;
      if (E.talent[k] >= 5) { addTg(k, Math.min(95, m / [30, 40, 50][tr] * 100), E); E.mast[k] = 0; }
      else if (atCapOf(k, E)) { addTg(k, Math.min(95, m / MAST_NEED[E.talent[k]] * 100), E); E.mast[k] = 0; }
    }
    S.trV = 1;
  }
}
function openHelp() {
  modal({
    title: "❓ Help", wide: true,
    html: `<div class="help">
      <p><b>🏋️ Training & Condition</b><br/>Training raises stats and lowers Condition. Below 50 Condition, training gets less effective, and training that drops you under 30 risks injury. Buttons show the risk level.</p>
      <p><b>👔 Coach trust · ✍️ Contract</b><br/>Coach trust goes up and down with your match ratings and choices, and it affects the fight for a starting spot. If the coach changes or you transfer, you build it up again. Pro contracts have a length, match fee and release clause, and a transfer during a contract needs the club's OK. When a contract ends, you can sign a renewal or leave on a free.</p>
      <p><b>📡 Just happened</b><br/>Real things from matches and the world, like hat-tricks, losing streaks, coach changes, reaching a final, a rival's injury or an international call-up, turn into next turn's events.</p>
      <p><b>🛍️ Shop · ⭐ Fame grades</b><br/>Gear is permanent, Staff has a cost each season, and Consumables are used right away. Giving raises Fame. Fame shows as grades from Unknown → Prospect → … → Football Icon. Higher grades come with higher expectations: poor games and defeats cost Fame, and a grade above your league's level is hard to keep.</p>
      <p><b>🎉 Fever Time · 📢 Notices · 🏛️ World Hall of Fame</b><br/>During live events a Fever banner appears at the top, with bonuses to Training, Mastery, Fame and match fees. Read Notices from the title screen and the 📢 button. When you retire, your Career joins the World Hall of Fame ranking.</p>
      <p><b>🏆 Youth tournament</b><br/>8 teams play a round robin in 2 groups, and the top 2 of each group go to the Semi-final, then the Final. You can meet your Rival's team in the Group stage, Semi-final or Final.</p>
      <p><b>☁️ Saving</b><br/>Every match result is saved right away, with automatic cloud backup. In ⚙️ → ☁️ you can continue on another device with an 8-character transfer code, or link a Google account.</p>
      <p><b>⭐ Talent · 🧬 Awakening · 🌌 Transcend</b><br/>Each star gives +15% training growth (★1 x0.85 to ★5 x1.45). The purple line under each stat bar is Mastery. It fills through Training (🔥 buffed training counts double), MOTM, overseas camps and talent programs, and when full you get +1 star. Once a ★5 stat hits its max (99), training becomes a 🌌 breakthrough try: a chance at Transcend I–III (max +2 each, up to 105). Each fail fills the sky-blue gauge and raises the odds; a full gauge guarantees success. After Transcend III it becomes 🎯 sharpness training (+5 for the next match only). Your Rival and every player in the world gain stars and Transcend by the same rules (check player profiles).</p>
      <p><b>⚔️ Rival</b><br/>Your Rival grows every month too. You keep clashing in cup finals, league head-to-heads, the Golden Boot and the Ballon d'Or. Event choices change your relationship and the ending.</p>
      <p><b>🔥 Key moment minigames</b><br/>When a chance involving you comes up in a match, you play it yourself. Each position gets different ones more often.</p>
      <ul>
        <li><b>⚽ Shot</b> (Forward · Winger): Pick a spot away from the keeper out of 9 zones, then stop the power gauge in the green. Too hard and it flies over the bar, too soft and it gets saved.</li>
        <li><b>🏃 1v1 dribble</b> (Winger · Forward): When the defender leans one way (red arrow), burst past on the other side.</li>
        <li><b>🎯 Through ball</b> (Midfielder): Of three teammates making runs, tap the unmarked one before they cross the offside line.</li>
        <li><b>🛡️ Tackle</b> (Defender · Midfielder): Tackle when the opponent knocks the ball too far (green)! Go in too early and it's a foul and a Yellow card.</li>
        <li><b>🥅 Penalty · Penalty shoot-out</b>: If you're the team's best shooter, you take it. Drawn cup games and Finals go to a Penalty shoot-out.</li>
      </ul>
      <p>Higher stats mean wider success zones and slower gauges. Turn on 🤖 Auto and it's calculated with the same odds as AI players.</p>
      <p><b>🌍 Football world</b><br/>3,040 players at 190 clubs in 19 leagues across 10 countries really play every round. At season end the bottom 2 of each top tier swap places with the top 2 of the second tier. Every match uses the same engine: midfield battles create chances, and the real stats of shooters, passers, defenders and keepers decide the outcome. Players age, grow, transfer and retire.</p>
      <p><b>📅 Pro</b><br/>${ROUNDS} rounds a season (home & away). You start only if you beat teammates in your position. Finish high in the league to play next season's continental cup (Champions Cup · Asian Champions Cup), and there's a World Cup every 4 seasons. You can retire from age 31, and the season you turn 36 is your last.</p>
      <p><b>🎚️ Difficulty</b><br/>Easy, Normal and Hard change growth speed, injuries, how tough your Rival is, transfer offers and shooting minigame difficulty.</p></div>`,
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }],
  });
}
/* 명예의 전당 상세 — 은퇴할 때 커리어를 짧게 묶어 둬요 (세계 랭킹에도 같이 올라가요, 6000자 안) */
function hofDetailData() {
  const c = S.career, cut = (x, n) => String(x == null ? "" : x).slice(0, n);
  const d = {
    adj: 1, gen: S.gen || 1, ti: S.title === "worldno1" ? "" : S.title || "", ttl: S.title && S.title !== "worldno1" && typeof titleName === "function" ? titleName(S.title) : "", ag: S.age, org: S.origin, nat: myNat(), mom: c.mom | 0, caps: c.caps | 0, ig: ((c.ig || 0) + (c.wcG || 0)) | 0, fame: cut(fameGrade(S.fame).name, 16),
    y: S.youth ? [S.youth.apps | 0, S.youth.g | 0, S.youth.a | 0, S.youth.trophies | 0] : null,
    s: c.seasons.slice(-25).map((s) => [s.season | 0, cut(s.club, 16), s.league | 0, s.rank | 0, s.apps | 0, s.g | 0, s.a | 0, Math.round((s.avg || 0) * 100), s.ballon | 0, s.tc | 0, s.ic | 0, s.cs | 0, s.sv | 0]),
    tr: c.trophies.slice(-20).map((t) => cut(t, 28)), aw: c.awards.slice(-20).map((t) => cut(t, 28)), wc: (c.wc || []).slice(0, 6).map((t) => cut(t, 20)),
    rv: [S.h2h.w | 0, S.h2h.d | 0, S.h2h.l | 0], df: (() => { const t = defTotals(c.seasons); return [t.tc, t.ic, t.cl, t.cs, t.sv]; })(), rvs: S.rival.career ? [S.rival.career.g | 0, S.rival.career.a | 0, S.rival.career.ballon | 0] : null,
  };
  while (JSON.stringify(d).length > 5800 && (d.aw.length || d.s.length > 5)) { if (d.aw.length > 5) d.aw.shift(); else if (d.s.length > 5) d.s.shift(); else d.aw.shift(); }
  return d;
}
function openHofDetail(e, rank) {
  let d = e.d;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } }
  if (!d || typeof d !== "object") d = null;
  const N = (x) => Number.isFinite(+x) ? Math.round(+x) : 0, A = (x) => Array.isArray(x) ? x : [];
  const h2h = e.h2h ? [e.h2h.w, e.h2h.d, e.h2h.l] : d && A(d.rv).length === 3 ? d.rv : null;
  const org = (d && d.org) || e.origin;
  const head = `<div class="hd-head"><div class="hav" id="hd-av"></div><div><b>${esc(e.name)}</b>${typeof no1Tag === "function" ? no1Tag(e) : ""}${hofTtl(e) ? `<i class="ttl${hofTtlCls(e)}">${esc(hofTtl(e))}</i>` : ""}${hofGen(e)}<small>${POS[e.pos] ? POS[e.pos].name : ""}${d && isNat(d.nat) ? " · " + natTag(d.nat) : ""}${ORIGINS[org] ? " · " + ORIGINS[org].flag + " " + ORIGINS[org].name : ""}${d && d.ag ? ` · retired at ${N(d.ag)}` : ""}</small><span>${esc(gradeOf(hofAdj(e)))}</span></div><em>${rank ? "#" + rank + "<br/>" : ""}${hofAdj(e)} pts</em></div>`;
  const chips = [["Apps", N(e.apps)], ["⚽ Goals", N(e.g)], ["🅰️ Assists", N(e.a)], ["Peak rating", N(e.peak)], ["🏆 Champions", N(e.trophies)], ["🏅 Ballon d'Or", N(e.ballon)]];
  if (d) chips.push(["⭐ MOM", N(d.mom)], [`Caps · ${N(d.ig)} goals`, N(d.caps)]);
  const isDef = e.pos === "df" || e.pos === "gk", dfT = d && A(d.df).length === 5 ? d.df : null;
  if (isDef && dfT) chips.push([T("🛡️ 태클", "🛡️ Tackles"), N(dfT[0])], [T("✂️ 가로채기", "✂️ Interceptions"), N(dfT[1])], e.pos === "gk" ? [T("🧤 선방", "🧤 Saves"), N(dfT[4])] : [T("🧱 무실점", "🧱 Clean sheets"), N(dfT[3])]);
  let html = head + `<div class="hd-chips">${chips.map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join("")}</div>`;
  if (d && A(d.s).length) {
    html += `<p class="label">Seasons</p><div class="hd-scroll"><table class="tbl"><tr><th>Season</th><th>Club</th><th>Pos</th><th>Apps</th>${isDef && dfT ? `<th>${T("태클", "Tkl")}</th><th>${T("가로채기", "Int")}</th><th>${e.pos === "gk" ? T("선방", "Sv") : T("무실점", "CS")}</th>` : "<th>⚽</th><th>🅰️</th>"}<th>Rating</th><th>Ballon</th></tr>${A(d.s).map((s) => { s = A(s); const lg = LEAGUES[N(s[2])]; return `<tr><td>${N(s[0])}</td><td>${lg ? lg.flag + " " : ""}${esc(shortName(String(s[1] || "")))}</td><td>${N(s[3]) || "-"}</td><td>${N(s[4])}</td>${isDef && dfT ? (s.length > 9 ? `<td>${N(s[9])}</td><td>${N(s[10])}</td><td>${N(e.pos === "gk" ? s[12] : s[11])}</td>` : "<td>-</td><td>-</td><td>-</td>") : `<td>${N(s[5])}</td><td>${N(s[6])}</td>`}<td>${s[7] ? (N(s[7]) / 100).toFixed(2) : "-"}</td><td>${N(s[8]) ? "#" + N(s[8]) : "-"}</td></tr>`; }).join("")}</table></div>`;
  } else if (e.club) html += `<p class="small">Last club: ${esc(e.club)}</p>`;
  if (isDef && !dfT) html += `<p class="small">${T("수비 기록(태클 · 가로채기 · 무실점)은 v2.4.2 이후 은퇴한 선수부터 보여요", "Defensive stats (tackles, interceptions, clean sheets) show for players retired after v2.4.2")}</p>`;
  const tr = d ? A(d.tr) : [], aw = d ? A(d.aw) : [], wc = d ? A(d.wc) : [];
  if (tr.length || aw.length || wc.length) html += `<p class="label">Trophies & awards</p>${awardsBySeason([...tr.map((t) => [t, "🏆 ", "tr"]), ...wc.map((t) => [t, "🌍 World Cup ", "wc"]), ...aw.map((t) => [t])])}`;
  if (e.rival) html += `<p class="label">⚔️ Rival ${esc(e.rival)}</p><p class="small">${h2h ? `Head-to-head ${N(h2h[0])}W ${N(h2h[1])}D ${N(h2h[2])}L` : ""}${d && A(d.rvs).length === 3 ? ` · Rival career ⚽${N(d.rvs[0])} 🅰️${N(d.rvs[1])} 🏅${N(d.rvs[2])}` : ""}</p>`;
  if (d && A(d.y).length === 4 && d.y[0]) html += `<p class="small">Youth ${N(d.y[0])} apps ⚽${N(d.y[1])} 🅰️${N(d.y[2])} · ${N(d.y[3])} titles${d.fame ? " · " + esc(d.fame) : ""}</p>`;
  if (e.date) html += `<p class="small">Retired ${esc(e.date)}</p>`;
  modal({ title: "🏛️ Hall of Fame", wide: true, html, buttons: [{ label: "Close", value: 1, cls: "btn-primary" }] });
  setTimeout(() => { const av = document.getElementById("hd-av"); if (av) { try { av.appendChild(e.look ? avatarCanvas(e.look, e.kit, 56) : avatarCanvas({ face: FACE_IDS.includes(e.face) ? e.face : FACE_IDS[0], skin: 0, hair: 0, hairColor: 0, number: 0 }, [/^#[0-9a-f]{3,8}$/i.test(e.kit0) ? e.kit0 : "#3b7fd6", "#ffffff"], 56)); } catch { av.textContent = "⚽"; } } }, 0);
}
function openHof(tab = "world") {
  $("hof-tabs").innerHTML = `<button class="${tab === "world" ? "on" : ""}" data-ht="world">${T("🌍 세계 랭킹", "🌍 World")}</button><button class="${tab === "week" ? "on" : ""}" data-ht="week">${T("📅 주간 랭킹", "📅 Weekly")}</button><button class="${tab === "xi" ? "on" : ""}" data-ht="xi">${T("⭐ 베스트 11", "⭐ Best XI")}</button><button class="${tab === "mine" ? "on" : ""}" data-ht="mine">${T("📱 내 기록", "📱 Mine")}</button>`;
  document.querySelectorAll("[data-ht]").forEach((b) => b.onclick = () => openHof(b.dataset.ht));
  if ((tab === "world" || tab === "week") && typeof openHofWorld === "function") { show("scr-hof"); return openHofWorld(tab === "week" ? "week" : "all"); }
  if (tab === "xi" && typeof openBestXI === "function") { show("scr-hof"); return openBestXI(); }
  const hof = JSON.parse(oldClub(localStorage.getItem(HOF_KEY)) || "[]").map((e) => ({ ...e, sc: hofAdj(e) })).sort((a, b) => b.sc - a.sc);
  $("hof-list").innerHTML = hof.length ? hof.map((e, i) => `<div class="hof-row"><span>${i + 1}</span><div class="hav" data-i="${i}"></div><div><b>${NATIONS[natOf(e)].flag} ${esc(e.name)} ${hofTtl(e) ? `<i class="ttl${hofTtlCls(e)}">${esc(hofTtl(e))}</i> ` : ""}${hofGen(e)}<small>${POS[e.pos].short} · Peak ${Math.round(e.peak)}${DIFF[e.diff] && e.diff !== "normal" ? ` · ${DIFF[e.diff].name}&nbsp;×${DIFF[e.diff].mult}` : ""}</small></b><span>${gradeOf(e.sc)}</span><small>⚽${e.g} 🅰️${e.a} 🏆${e.trophies} 🏅${e.ballon} · vs ${esc(e.rival)} ${e.h2h.w}-${e.h2h.d}-${e.h2h.l}</small></div><em>${e.sc}</em></div>`).join("") : `<p class="hint">No retired players yet.</p>`;
  document.querySelectorAll("#hof-list .hav").forEach((d) => { const e = hof[+d.dataset.i]; d.appendChild(avatarCanvas(e.look, e.kit, 44)); const row = d.closest(".hof-row"); if (row) row.onclick = () => openHofDetail(e, +d.dataset.i + 1); });
  show("scr-hof");
}

/* ---------- 이어하기 ---------- */
async function resume() {
  S = load();
  if (!S) return initTitle();
  applyMem(S.lgMem);
  W = S.world || null;
  if (!S.diff) S.diff = "normal";
  // 옛 세이브는 비슷한 초상화를 골라 입혀요
  if (!S.look.face) S.look.face = FACE_IDS[((S.look.hair || 0) * 3 + (S.look.skin || 0)) % FACE_IDS.length];
  if (!S.rival.look.face) S.rival.look.face = FACE_IDS[((S.rival.look.hair || 0) * 3 + (S.rival.look.skin || 0) + 7) % FACE_IDS.length];
  migrateLife();
  if (S.phase === "pro") ensureWorld();
  if (S.phase === "pro") { try { fixDupSeasons(); } catch (e) { console.warn("dupfix", e); } }
  if (S.phase === "pro") { try { fixTiedBoot(); } catch (e) { console.warn("bootfix", e); } }
  if (S.phase === "pro" && !S.contract && S.pro) S.contract = { club: S.pro.club, years: 2, sal: Math.round(LEAGUES[S.pro.league].pay * Math.pow(OVR() / 65, 2)), rel: Math.max(1, Math.round(marketValue(W.p.me) * 1.6)), since: S.pro.season };
  if (S.phase === "pro") syncTrust();
  const gift = heirBonus();
  show("scr-main"); renderMain();
  if (gift) heirBonusTell();
  if (typeof no1Check === "function") no1Check();   // 세계 랭킹 1위 칭호를 아직 갖고 있는지
  if (!S.pending && typeof dailyCheck === "function") popup("daily", dailyCheck);
  if (S.pending === "tournament") { /* 메인의 '대회장으로' 버튼에서 시작 */ }
  else if (S.pending === "match") { /* 메인의 '경기장으로' 버튼에서 시작 */ }
  else if (S.pending === "cups") await roundTail();
  else if (S.pending === "season") await seasonEnd();
  else if (S.pending === "offers") await youthEnd();
}

/* ---------- 오류가 나도 멈춘 채로 두지 않아요 ---------- */
/* 오류 내용을 짧게 보여주고(캡처로 알려 주실 수 있게), 통계에도 남겨요 */
const errBrief = (x) => { const s = String((x && (x.stack || x.message)) || x || ""); const m = s.split("\n"); const at = (m.find((l) => /\.js/.test(l)) || "").replace(/^.*\/([^/]+\.js)[^:]*:(\d+):(\d+).*$/, "$1:$2"); return (m[0] || "").slice(0, 80) + (at ? " @" + at : ""); };
/* 게임 코드가 아닌 오류는 거르기 (v2.9.0): 브라우저의 ResizeObserver 알림, 게임 파일이 아닌 곳(광고·확장 프로그램·다른 주소)에서 난 오류는
 * 중복 누름 막기(busy)를 풀지 않고, 안내도 띄우지 않고, js_error로도 기록하지 않아요. 출처를 모르는 오류와 게임 파일 오류는 그대로 처리해요. */
const GAME_JS = /\/(?:en\/)?(?:ads|data|avatar|match|sound|minigames|events|life|world|engine|game|cloud|online|nav|share|ach|install|en-patch)\.js$/;
function errSrcKind(url) {   // "game" | "other" | "" (모름)
  if (!url) return "";
  try { const u = new URL(url, location.href); if (u.origin !== location.origin) return "other"; return GAME_JS.test(u.pathname) ? "game" : "other"; } catch { return ""; }
}
function errNoise(x, file) {
  const msg = String((x && x.message) || x || "");
  if (/ResizeObserver loop/i.test(msg)) return true;
  const k = errSrcKind(file);
  if (k) return k === "other";
  // 파일 정보가 없으면 스택 맨 위 자리로 판단 (스택이 없으면 모름 → 기록)
  const st = String((x && x.stack) || "");
  const fr = st.split("\n").map((l) => (l.match(/((?:https?|blob|file|chrome-extension|moz-extension):\/\/[^\s)]+?)(?::\d+){1,2}\)?\s*$/) || [])[1]).filter(Boolean)[0];
  return fr ? errSrcKind(fr.replace(/^blob:/, "")) === "other" || /^blob:|extension:/.test(fr) : false;
}
window.addEventListener("unhandledrejection", (e) => { if (errNoise(e.reason, "")) { console.warn("[ignored external error]", e.reason); return; } busy = false; console.error(e.reason); const b = errBrief(e.reason); if (typeof track === "function") track("js_error", { msg: b, ver: VERSION }); toast("⚠️ Something went wrong. Refresh to continue where you left off.<br/><small>" + esc(b) + "</small>", 6000); });
window.addEventListener("error", (e) => { if (errNoise(e.error || e.message, e.filename)) { console.warn("[ignored external error]", e.message); return; } busy = false; console.error(e.error || e.message); const b = errBrief(e.error || e.message); if (typeof track === "function") track("js_error", { msg: b, ver: VERSION }); });

/* ---------- 시작 ---------- */
preloadFaces();
$("btn-new").onclick = async () => {
  const sv = load();
  if (sv && sv.phase !== "retired") {
    const ok = await modal({ emoji: "⚠️", title: "Start a new game?", html: `<p>Your current progress with <b>${esc(sv.name)}</b> will be lost.</p>`, buttons: [{ label: "New game", value: true, cls: "btn-primary" }, { label: "Cancel", value: false }] });
    if (!ok) return;
  }
  startCreate();
};
$("btn-continue").onclick = resume;
$("btn-xfer").onclick = () => openCloud();
/* 탭을 닫거나 앱을 내릴 때 마지막 저장본을 클라우드에 올려요 */
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && S && S.name) { clearTimeout(cloudTimer); cloudPut(); } });
$("btn-hof").onclick = () => openHof();
$("btn-notice").onclick = () => openNotices();
$("btn-hof-back").onclick = initTitle;
$("btn-create-home").onclick = initTitle;
$("b-again").onclick = () => { localStorage.removeItem(SAVE_KEY); initTitle(); };
initTitle();
