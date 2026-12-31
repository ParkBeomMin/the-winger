/* 더 윙어 2 : 라이벌 - 게임 본체 */
"use strict";

const $ = (id) => document.getElementById(id);
const SAVE_KEY = "w2ja-save-v1", HOF_KEY = "w2ja-hof-v1", TIP_KEY = "w2ja-tips";
const SET = JSON.parse(localStorage.getItem("w2-set") || "{}");
const saveSet = () => { try { localStorage.setItem("w2-set", JSON.stringify(SET)); } catch {} };
let S = null, busy = false;

const YOUTH_OPP = [["清海ユース", "#2b7bd6", "#fff"], ["北港ユース", "#222", "#ffd23f"], ["東林アカデミー", "#7a2b4a", "#fff"],
                   ["西江ユース", "#e4572e", "#fff"], ["リベラ・ユース", "#0b5b3a", "#fff"], ["ポートバレー・アカデミー", "#5a2a82", "#ffd23f"]];
const DIFF = {
  easy: { name: "かんたん", train: 1.15, inj: .6, rival: .92, offer: 3, shot: 1.2, mult: .8 },
  normal: { name: "ふつう", train: 1, inj: 1, rival: 1, offer: 0, shot: 1, mult: 1 },
  hard: { name: "むずかしい", train: .88, inj: 1.3, rival: 1.08, offer: -2, shot: .88, mult: 1.2 },
};
const DF = () => DIFF[(S && S.diff) || "normal"];

/* ---------- 기본 계산 ---------- */
function ovrOf(stats, pos) { const w = POS[pos].w; let s = 0; for (const k in w) s += stats[k] * w[k]; return s; }
const OVR = () => Math.round(ovrOf(S.stats, S.pos));
const ROVR = () => Math.round(ovrOf(S.rival.stats, S.rival.pos));
const talentMul = (stars) => .7 + stars * .15;
const starStr = (n) => "★".repeat(n) + "☆".repeat(5 - n);
function randomName(origin) {
  return origin === "kr" ? pick(KR_SUR) + " " + pick(KR_GIVEN) : origin === "cn" ? cnName() : origin === "jp" ? pick(NAME_POOL.jp[1]) + " " + pick(NAME_POOL.jp[0]) : NAME_POOL[origin] ? pick(NAME_POOL[origin][0]) + " " + pick(NAME_POOL[origin][1]) : pick(EU_FIRST) + " " + pick(EU_LAST);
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
  return rel <= -40 ? "😡 宿敵" : rel <= -10 ? "😒 警戒" : rel < 10 ? "⚔️ ライバル" : rel < 40 ? "🤝 好敵手" : "🫂 ピッチ上の兄弟";
}
function fmtMoney(m) { return m >= 10000 ? (m / 10000).toFixed(1) + "億" : Math.round(m) + "万"; }
function formStr(f) { return f >= 2 ? "🔥 絶好調" : f === 1 ? "😊 好調" : f === 0 ? "😐 普通" : f === -1 ? "😓 不調" : "🥶 絶不調"; }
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
  b.innerHTML = `<b>⚠️ ${T("保存できませんでした", "Could not save")}</b><p>${full ? T("ブラウザの保存容量がいっぱいです。閉じると、最後の保存より後の進行は消えます。ほかの言語版で使っていないキャリアを新しく始めると、空きができます。", "Your browser storage is full. If you close the page, progress since the last save is lost. Starting over an unused career in another language version frees up space.") : T("ブラウザが保存をブロックしました。閉じると、最後の保存より後の進行は消えます。シークレットウィンドウの場合は通常のウィンドウで遊んでください。", "Your browser blocked saving. If you close the page, progress since the last save is lost. If this is a private window, use a normal one.")}</p><button class="btn btn-primary sm" type="button">${T("わかりました", "Got it")}</button>`;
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
  return modal({ emoji: "🧑‍🏫", title: "コーチのひとこと", html: `<ul class="tip-list">${items.map(s => `<li>${s}</li>`).join("")}</ul>`, buttons: [{ label: "わかりました", value: 1, cls: "btn-primary" }] });
}
function addLog(msg) {
  const when = S.phase === "youth" ? `${S.year}年目 ${S.month}月` : `${S.pro.season}シーズン R${Math.min(S.pro.round + 1, ROUNDS)}`;
  S.log.unshift(`<span>${when}</span> ${msg}`); if (S.log.length > 40) S.log.length = 40;
}

/* ---------- 타이틀 ---------- */
function initTitle() {
  if (saveTimer) flushSave();
  const sv = load();
  $("btn-continue").hidden = !sv || sv.phase === "retired";
  if (sv && sv.phase !== "retired") {
    $("btn-continue").innerHTML = `つづきから <small>${esc(sv.name)} · ${sv.phase === "youth" ? `ユース ${sv.year}年目` : `${sv.pro.club} ${sv.pro.season}シーズン`}</small>`;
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
  if (hr) { bh.innerHTML = T(`👶 2世でスタート <small>${esc(hr.name)}の才能と財産を受け継ぎます</small><small>財産は税金10%を引いた額、2世まで</small>`, `👶 Start as the next generation <small>Inherit ${esc(hr.name)}’s talent and money</small><small>10% tax on money, second generation only</small>`); bq.className = "btn btn-ghost"; }
  bq.innerHTML = T("⚡ クイックスタート <small>ウインガー・名前・見た目・ユースは自動</small>", "⚡ Quick start <small>Winger · name, look and academy picked for you</small>");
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
  return `<div class="heir-box">👨‍👦 ${T(`<b>${esc(h.name)}</b>の2世`, `Child of <b>${esc(h.name)}</b>`)} <small>(${esc(h.grade || "")})</small><br/><small>${T("受け継ぐもの", "Inherited")}: ${st ? `${st.emoji} ${st.name} ${T("才能", "talent")} ★+1 · ` : ""}⭐ ${T("名声", "Fame")} +${gf.fame} · 💰 ${fmtMoney(gf.money)}</small><br/><small>${T("財産は税金10%を引いた額です。受け継げるのは2世までです", "Money shown after 10% tax. The family line ends with the second generation.")}</small></div>`;
}
/* 상속 규칙이 바뀌기 전(v2.18.0 전)에 시작해 아직 키우는 2세 이상에게 3억을 한 번만 줘요. 새 규칙으로 시작한 2세는 heirV가 처음부터 있어요 */
const HEIR_BONUS = 30000;
function heirBonus() {
  if (!S || (S.gen || 1) < 2 || S.heirV || S.phase === "retired") return false;
  S.heirV = 1; S.money = (S.money || 0) + HEIR_BONUS; S.shopOpen = true;
  addLog(T(`👨‍👦 2世支援金 💰 +${fmtMoney(HEIR_BONUS)}`, `👨‍👦 Family grant 💰 +${fmtMoney(HEIR_BONUS)}`));
  flushSave(); return true;
}
function heirBonusTell() {
  const why = T("2世が受け継ぐ財産が増えました。いま育てている選手にも一度だけ支援金を贈ります。", "Children now inherit more money. Players you are already raising get this one-time grant too.");
  popup("heir", () => modal({ emoji: "👨‍👦", title: T("2世支援金が届きました", "Your family grant has arrived"), html: `<p class="fv-big">💰 +${fmtMoney(HEIR_BONUS)}</p><p>${why}</p>`, buttons: [{ label: T("いいね！", "Great!"), value: 1, cls: "btn-primary" }] }));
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
      <h2>✏️ 選手登録</h2>
      ${C.heir ? heirBanner(C.heir) : ""}
      <div class="name-row"><input id="in-name" maxlength="12" value="${esc(C.name)}" placeholder="名前"/><button class="btn btn-ghost sm" id="b-rname">🎲</button></div>
      <p class="label">ポジション</p>
      <div class="pos-grid">${Object.entries(POS).map(([k, p]) => `<button class="card ${C.pos === k ? "on" : ""}" data-pos="${k}"><b>${p.emoji} ${p.name}</b><small>${p.desc}</small></button>`).join("")}</div>
      <p class="label">利き足</p>
      <div class="seg">${[["L", "左足"], ["R", "右足"]].map(([k, n]) => `<button class="${C.foot === k ? "on" : ""}" data-foot="${k}">${n}</button>`).join("")}</div>
      <p class="label">難易度</p>
      <div class="seg">${Object.entries(DIFF).map(([k, d]) => `<button class="${C.diff === k ? "on" : ""}" data-diff="${k}">${d.name}</button>`).join("")}</div>
      <p class="small">${C.diff === "easy" ? "成長が早く、ケガが少なめ。はじめての方におすすめ" : C.diff === "hard" ? "成長が遅く、ライバルも手ごわい。世界の頂点は本当に険しいです" : "本物のサッカーのように、努力と選択しだいで成長します"}</p>
      <p class="label">生まれつきの才能 <small>（★が多いほどその能力値が早く伸びます）</small></p>
      <div class="roll">${STATS.map((s) => `<div><span>${s.emoji} ${s.name}</span><b>${C.roll.stats[s.key]}</b><i class="${C.roll.talent[s.key] === 5 ? "t5" : ""}">${starStr(C.roll.talent[s.key])}</i></div>`).join("")}</div>
      <button class="btn btn-ghost" id="b-reroll">🎲 才能を引き直す</button>
      <button class="btn btn-primary" id="b-next">次へ：見た目を決める →</button>`;
    $("in-name").oninput = (e) => { C.name = e.target.value.trim(); C.nameSet = true; };
    $("b-rname").onclick = () => { C.name = myName(C.nat); C.nameSet = true; renderCreate(); };
    el.querySelectorAll("[data-pos]").forEach((b) => b.onclick = () => { C.pos = b.dataset.pos; C.roll = rollStats(C.pos); renderCreate(); });
    el.querySelectorAll("[data-foot]").forEach((b) => b.onclick = () => { C.foot = b.dataset.foot; renderCreate(); });
    el.querySelectorAll("[data-diff]").forEach((b) => b.onclick = () => { C.diff = b.dataset.diff; renderCreate(); });
    $("b-reroll").onclick = () => { C.roll = rollStats(C.pos); Sfx.tap(); renderCreate(); };
    $("b-next").onclick = () => { if (!C.name) { toast("名前を入力してください"); return; } C.step = 2; renderCreate(); };
  } else if (C.step === 2) {
    el.innerHTML = `
      <h2>🎨 選手の顔</h2>
      <div class="av-preview" id="av-prev"></div>
      <p class="label">顔を選ぶ <small>（ユニフォームは所属チームの色になります）</small></p>
      <div class="face-grid">${FACE_IDS.map((id) => `<button class="face-pick ${C.look.face === id ? "on" : ""}" data-face="${id}"></button>`).join("")}</div>
      <p class="label">背番号</p><div class="num-row"><button class="btn btn-ghost sm" id="n-m">－</button><b id="n-v">${C.look.number}</b><button class="btn btn-ghost sm" id="n-p">＋</button></div>
      <button class="btn btn-primary" id="b-next">次へ：ユースを選ぶ →</button>
      <button class="btn btn-ghost" id="b-back">← 戻る</button>`;
    $("av-prev").appendChild(avatarCanvas(C.look, ["#2a62c9", "#fff"], 150, { mood: "joy" }));
    el.querySelectorAll("[data-face]").forEach((b) => b.appendChild(avatarCanvas({ ...C.look, face: b.dataset.face }, ["#2a62c9", "#fff"], 64)));
    el.querySelectorAll("[data-face]").forEach((b) => b.onclick = () => { C.look.face = b.dataset.face; Sfx.tap(); renderCreate(); });
    $("n-m").onclick = () => { C.look.number = C.look.number <= 1 ? 99 : C.look.number - 1; renderCreate(); };
    $("n-p").onclick = () => { C.look.number = C.look.number >= 99 ? 1 : C.look.number + 1; renderCreate(); };
    $("b-next").onclick = () => { C.step = 3; renderCreate(); };
    $("b-back").onclick = () => { C.step = 1; renderCreate(); };
  } else {
    el.innerHTML = `
      <h2>🏟️ どこからスタートしますか？</h2>
      <p class="hint">ユースごとに伸びやすい能力値が違います。</p>
      <div class="org-grid">${Object.entries(ORIGINS).map(([k, o]) => {
        const best = Object.entries(o.mul).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([s]) => STAT_NAME[s]).join("·");
        return `<button class="card org ${C.origin === k ? "on" : ""}" data-org="${k}"><span class="flag">${o.flag}</span><b>${o.name}</b><em>${o.tag}</em><small>${o.desc}</small><i>伸びやすい能力値：${best}</i></button>`;
      }).join("")}</div>
      <p class="label">${T("国籍", "Nationality")} <small>(${T("国際Aマッチとワールドカップにこの国で出場します", "You play internationals and World Cups for this country")})</small></p>
      <div class="nat-grid">${Object.entries(NATIONS).map(([k, n]) => `<button class="nat ${C.nat === k && (C.origin || C.natSet) ? "on" : ""}" data-nat="${k}"><span>${n.flag}</span>${n.name}</button>`).join("")}</div>
      <p class="label">${T("選手名", "Player name")} <b>${esc(C.name)}</b></p>
      <button class="btn btn-primary" id="b-next" ${C.origin ? "" : "disabled"}>入団する ⚽</button>
      <button class="btn btn-ghost" id="b-back">← 戻る</button>`;
    el.querySelectorAll("[data-org]").forEach((b) => b.onclick = () => { C.origin = b.dataset.org; if (!C.natSet) setNat(ORIGINS[C.origin].nat); renderCreate(); });
    el.querySelectorAll("[data-nat]").forEach((b) => b.onclick = () => { C.natSet = true; setNat(b.dataset.nat); Sfx.tap(); renderCreate(); });
    // 유스를 안 고르고 누르면 이유를 알려주고 카드를 강조해요 (예전엔 흐린 버튼이라 아무 반응이 없었어요)
    const bn = $("b-next");
    if (!C.origin) { bn.disabled = false; bn.classList.add("soft"); }
    bn.onclick = () => {
      if (!C.name) { toast("名前を入力してください"); return; }
      if (C.origin) return newGame();
      const grid = el.querySelector(".org-grid");
      let hint = el.querySelector(".need-org");
      if (!hint) { bn.insertAdjacentHTML("beforebegin", `<p class="need-org" role="status">${T("👆 まず上でスタートするユースを選んでください", "👆 Pick a youth academy above first")}</p>`); hint = el.querySelector(".need-org"); }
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
  addLog(`⚽ ${ORIGINS[S.origin].name}に入団！${S.name}のサッカー人生が始まりました。`);
  if (S.parent) addLog(T(`👨‍👦 ${esc(S.parent.name)} 家の${S.gen}世代目の選手です。親の才能を受け継ぎました`, `👨‍👦 Generation ${S.gen} of the ${esc(S.parent.name)} family. You inherited your parent’s talent`));
  if (typeof track === "function") track("game_start", { pos: S.pos, origin: S.origin, nat: S.nat, diff: S.diff });
  const lg0 = typeof applyLegacy === "function" ? applyLegacy() : null;   // 🎁 주간 랭킹 보상
  save();
  if (lg0) toast(`🎁 ${lg0.nm} ${T("報酬適用", "reward applied")}: ${lg0.txt}`, 5000);
  showRivalIntro();
}

/* ---------- 라이벌 등장 ---------- */
function showRivalIntro() {
  const rv = S.rival, t = RIVAL_TYPES.find((x) => x.id === rv.type);
  const el = $("rival-body");
  el.innerHTML = `
    <p class="kicker">入団初日、練習試合で出会ったのは…</p>
    <h2 class="rv-h">⚔️ 運命のライバル</h2>
    <div class="vs-row"><div id="rv-me"></div><b class="vs">VS</b><div id="rv-them"></div></div>
    <div class="rv-card">
      <b>${t.mood} ${esc(rv.name)}</b>
      <span>${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].name} · ${POS[rv.pos].name} · ${t.name}</span>
      <q>${t.quote}</q>
      <div class="cmp"><span>自分 ${OVR()}</span><span>総合</span><span>${ROVR()} ${esc(rv.name)}</span></div>
    </div>
    <p class="hint">この選手は引退するまであなたと一緒に成長します。<br/>大会で、リーグで、バロンドールで何度もぶつかるでしょう。</p>
    <button class="btn btn-primary" id="b-accept">🔥 受けて立つ</button>`;
  $("rv-me").appendChild(avatarCanvas(S.look, myKit(), 110, { mood: "angry" }));
  $("rv-them").appendChild(avatarCanvas(rv.look, ORIGINS[rv.origin].kit, 110, { mood: "smug" }));
  $("b-accept").onclick = async () => {
    show("scr-main"); renderMain();
    await tip("t-start", "毎月ひとつ練習を選びます。練習すると能力値が上がり、<b>コンディションが下がります</b>。<br/>コンディションが低いと練習効率が落ち、<b>30未満からはケガのリスク</b>が出てきます。<br/>上の📅スケジュールで次の大会までの残り月数を確認しましょう。" + (S.flags.quick ? T("<br/>⏩ 光っている<b>オート進行</b>を押すと、最初の大会まで一気に進みます。", "<br/>⏩ Tap the glowing <b>Auto</b> button to jump to your first tournament.") : ""));
  };
  show("scr-rival");
}

/* ---------- 메인 화면 ---------- */
function nextScheduleText() {
  if (S.phase === "youth") {
    const left = S.month <= 6 ? 6 - S.month : 12 - S.month;
    const name = S.month <= 6 ? "前期ユースリーグ" : (S.year === 3 ? "ユース選手権（プロのスカウトが集結）" : "ユース選手権");
    return { left, name, text: left === 0 ? `🏆 今月の練習のあとすぐ<b>${name}</b>` : `📅 <b>${name}</b>まであと${left}か月` };
  }
  const opp = S.pro.schedule[S.pro.round];
  if (!opp) return { left: 0, name: "", over: true, text: "📋 今シーズンの試合はすべて終わりました" };   // 시즌이 끝난 저장을 이어 할 때
  const rivalMatch = S.rival.club === opp;
  return { left: 0, name: opp, text: `📅 R${S.pro.round + 1}/${ROUNDS} 次の相手 <b>${esc(opp)}</b> （戦力 ${Math.round(clubStr(S.pro.league, opp))}）${rivalMatch ? ` <em class="rv">⚔️ ライバル対決</em>` : ""}` };
}
function trainPreview(k) {
  if (atCapOf(k) && S.talent[k] < 5) return T(`🧬 熟練度 ×2 → ★${S.talent[k] + 1}`, `🧬 Mastery x2 → ★${S.talent[k] + 1}`);
  if (atCapOf(k)) return trOf(k) < 3 ? (S.bold ? T(`🔥 ${boldCh(transChance(k))}% · 失敗 −1`, `🔥 ${boldCh(transChance(k))}% · fail −1`) : T(`🌌 成功 ${transChance(k)}%`, `🌌 ${transChance(k)}% chance`)) : T("次の試合 +5", "+5 next match");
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
function trainName(s) { return atCapOf(s.key) ? (S.talent[s.key] < 5 ? T(`${s.name}覚醒練習`, `${s.name} Awakening`) : trOf(s.key) < 3 ? T(`${s.name}超越チャレンジ`, `${s.name} Breakthrough`) : T(`${s.name}感覚練習`, `${s.name} Sharpness`)) : T(`${s.name}練習`, `${s.name} Training`); }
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
    <div class="hud-id"><b>${esc(S.name)} ${typeof titleTag === "function" ? titleTag() : ""}<small>${POS[S.pos].short}${S.phase === "pro" && W && W.p.me && subOk(W.p.me) ? "·" + SUB_SHORT[W.p.me.sr] : ""} · ${S.age}歳</small></b>
      <span>${pro ? `${crestHTML(S.pro.club, 15)} ${esc(S.pro.club)}` : `${ORIGINS[S.origin].flag} ${ORIGINS[S.origin].team}`} · 総合 <em>${OVR()}</em></span></div>
    <div class="hud-r"><b>${pro ? `${S.pro.season}シーズン` : `${S.year}年目 ${S.month}月`}</b><span>💰 ${fmtMoney(S.money)}</span></div>`;
  $("hud-av").appendChild(avatarCanvas(S.look, myKit(), 48));
  const ns = nextScheduleText();
  const warn = (S.phase === "youth" && ns.left <= 1 && S.cond < 55) || (pro && !ns.over && S.cond < 45);
  $("sched").innerHTML = ns.text + (warn ? `<div class="warn">⚠️ 試合前なのにコンディションが低いです（${Math.round(S.cond)}）。このターンは<b>休養</b>がおすすめです。</div>` : "");
  $("sched").classList.toggle("warn-on", warn);

  $("gauges").innerHTML = `
    <div class="g"><span>🩹 コンディション</span><div class="bar"><i class="${S.cond < 30 ? "low" : S.cond < 55 ? "mid" : ""}" style="width:${S.cond}%"></i></div><b>${Math.round(S.cond)}</b></div>
    <div class="g2"><span>調子 ${formStr(S.form)}</span><span title="名声 ${Math.round(S.fame)}">${fameGrade(S.fame).name}${fameGrade(S.fame).next ? ` <small>${Math.round(fameGrade(S.fame).pct * 100)}%</small>` : ""}</span>${pro && S.trust != null ? `<span>👔 ${trustLabel()}</span>` : ""}${S.buff > 1 ? `<span class="buff">🔥 次の練習 ×${S.buff}</span>` : ""}${S.injured ? `<span class="inj">🤕 ケガ ${S.injured}ターン</span>` : ""}</div>${pro && contractLine() ? `<div class="g3">${contractLine()}</div>` : ""}`;
  checkFameUp();

  // 라이벌 카드
  const rv = S.rival, my = OVR(), ro = ROVR(), diff = my - ro;
  const rvLine = pro && rv.club
    ? `${LEAGUES[rv.league].flag} ${esc(rv.club)}</span><span>シーズン ⚽${rvS().g} 🅰️${rvS().a} <small>（自分 ⚽${S.pro.s.g} 🅰️${S.pro.s.a}${W && W.p.me && ["mf", "df", "gk"].includes(S.pos) ? ` ${CONTRIB[contribKeys(W.p.me)[0]].e}${CONTRIB[contribKeys(W.p.me)[0]].v(W.p.me.s)}` : ""}）</small>`
    : `${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].team} · ${POS[rv.pos].name}`;
  $("rival-card").innerHTML = `
    <div class="rc-av" id="rc-av"></div>
    <div class="rc-mid"><b>${esc(rv.name)} <small>${relLabel(rv.rel)}</small></b><span>${rvLine}</span>
      <div class="rc-bar"><i class="me" style="width:${clamp(50 + diff * 3, 8, 92)}%"></i></div>
      <span class="rc-cmp">自分 <b>${my}</b> : <b>${ro}</b> ライバル ${diff > 0 ? `<em class="up">+${diff} リード</em>` : diff < 0 ? `<em class="dn">${diff} ビハインド</em>` : "<em>互角</em>"}</span></div>
    <span class="rc-more">›</span>`;
  $("rc-av").appendChild(avatarCanvas(rv.look, rivalKit(), 46, { mood: diff > 0 ? "angry" : "smug" }));
  const gEl = $("goals"); if (gEl) { const gh = pro && typeof goalsCard === "function" ? goalsCard() : ""; gEl.innerHTML = gh; gEl.hidden = !gh; }
  $("rival-card").onclick = openRival;

  // 능력치
  $("stats").innerHTML = STATS.map((s) => {
    const v = S.stats[s.key], w = POS[S.pos].w[s.key];
    const need = mastNeed(s.key), tgMode = !need && trOf(s.key) < 3;   // ★5부터 초월 게이지
    const mp = tgMode ? Math.round(tgOf(s.key)) : need ? Math.round(((S.mast && S.mast[s.key]) || 0) / need * 100) : 100;
    const ttl = tgMode ? T(`超越ゲージ ${mp}% · 成功 ${transChance(s.key)}%`, `Breakthrough gauge ${mp}% · ${transChance(s.key)}% chance`) : need ? T(`熟練度 ${(S.mast && S.mast[s.key]) || 0}/${need}（次：★${S.talent[s.key] + 1}）`, `Mastery ${(S.mast && S.mast[s.key]) || 0}/${need} (next: ★${S.talent[s.key] + 1})`) : T("超越III 完成", "Transcendence III");
    return `<div class="st ${w >= .2 ? "key" : ""}${tgMode ? " tgm" : ""}" title="${ttl} · ${T("最大値", "max")} ${statCap(s.key)}"><span>${s.emoji} ${s.name}</span><div class="bar"><i style="width:${Math.min(100, v)}%"></i><u style="width:${mp}%"></u></div><b class="${v > 99 ? "over" : ""}">${Math.round(v)}</b><em class="${S.talent[s.key] === 5 ? "t5" : ""}">${talentStr(s.key)}</em></div>`;
  }).join("");
  $("stats").querySelectorAll(".st").forEach((el, i) => el.onclick = () => openMast(STATS[i].key));

  // 행동
  const risk = injuryRisk(), inj = S.injured > 0;
  let html = STATS.map((s) => `<button class="act" data-train="${s.key}" ${inj ? "disabled" : ""}><span>${s.emoji}</span><b>${trainName(s)}</b><small>${trainPreview(s.key)}</small>${risk ? `<i class="risk">ケガ ${risk}%</i>` : ""}</button>`).join("");
  html += `<button class="act rest" data-rest="1"><span>${inj ? "🏥" : "🛌"}</span><b>${inj ? "リハビリ" : "休養"}</b><small>コンディション +${32 + S.gear.recovery * 8}</small></button>`;
  if (S.phase === "youth") html += `<button class="act auto${S.flags.quick && S.turn === 0 ? " first" : ""}" data-auto="1" ${inj ? "disabled" : ""}><span>⏩</span><b>オート進行</b><small>大会の直前まで</small></button>`;
  else html += `<button class="act auto" data-auto="1"><span>⏩</span><b>オート進行</b><small>試合の前まで</small></button>`;
  const canTr = !inj && STATS.some((s) => atCapOf(s.key) && S.talent[s.key] >= 5 && trOf(s.key) < 3);
  if (canTr) html = `<div class="bold-tg"><span>${T("超越チャレンジ方式", "Breakthrough mode")}</span><button data-bold="0" class="${S.bold ? "" : "on"}">🌌 ${T("安全", "Safe")}<small>${T("失敗してもリスクなし", "no loss on fail")}</small></button><button data-bold="1" class="${S.bold ? "on bold" : ""}">🔥 ${T("勝負", "Bold")}<small>${T("確率2倍・失敗で−1", "2x odds · −1 on fail")}</small></button></div>` + html;
  const ready = pro && S.pending === "match";
  if (ready) {
    const opp = S.pro.schedule[S.pro.round], home = S.pro.home[S.pro.round];
    html = `<div class="ready"><div class="ready-done">✅ 今節の準備完了${readyChips(S.lastAct && S.lastAct.txt, S.cond)}</div>
      <button class="btn btn-primary" id="b-kick">⚽ スタジアムへ<small>R${S.pro.round + 1} vs ${esc(opp)} · ${home ? "ホーム" : "アウェー"}</small></button>${W2Reward.trainingButton()}</div>`;
  }
  $("actions").innerHTML = html;
  if (ready) $("b-kick").onclick = (e) => { if (busy) return; e.currentTarget.disabled = true; proRound(); };
  if (ready && $("b-h5-extra-training")) $("b-h5-extra-training").onclick = () => W2Reward.openTraining();
  const yReady = !pro && S.pending === "tournament";
  if (yReady) {
    $("actions").innerHTML = `<div class="ready"><div class="ready-done">${T("✅ 今月の準備完了", "✅ Ready for this month")}${readyChips(S.lastAct && S.lastAct.txt, S.cond)}</div>
      <button class="btn btn-primary" id="b-tour">${T("🏆 大会会場へ", "🏆 To the tournament")}<small>${esc(tourName())}</small></button></div>`;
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
  $("actions-title").textContent = ready || yReady ? `キックオフ準備完了` : pro ? `今節の準備（試合前に1回）` : `今月は何をしますか？`;

  const hb = [...(pro ? [["league", "🏆", "ワールド"], ["squad", "👥", "スカッド"], ["news", "📰", "ニュース"]] : []), ["career", "📊", "キャリア"], ["rival", "🆚", "ライバル"], ...(S.shopOpen ? [["shop", "🛍️", "ショップ"]] : []), ["notice", "📢", "お知らせ"], ["menu", "⚙️", "メニュー"]];
  $("hud-btns").style.setProperty("--n", hb.length);
  $("hud-btns").innerHTML = hb.map(([k, ic, nm]) => `<button data-h="${k}" class="${k === "notice" && typeof noticeUnread === "function" && noticeUnread() ? "has-dot" : ""}"><i>${ic}</i><span>${nm}</span></button>`).join("");
  const nb = $("newsbox");
  if (nb) { nb.hidden = !pro || !(S.news && S.news.length); nb.innerHTML = pro && S.news ? `<b>📰 サッカーニュース</b>${S.news.slice(0, 3).map((n) => `<div>${esc(n.m)}</div>`).join("")}` : ""; nb.onclick = openNews; }
  $("hud-btns").querySelectorAll("[data-h]").forEach((b) => b.onclick = () => hudBtn(b.dataset.h));
  $("log").innerHTML = S.log.slice(0, 14).map((l) => `<div>${l}</div>`).join("");
}
function hudBtn(h) {
  if (h === "league") openLeague();
  else if (h === "news") openNews();
  else if (h === "menu") modal({ title: "⚙️ メニュー", html: `<p class="small">難易度：${DF().name} · ${VERSION}</p>`, grid: true, buttons: [{ label: "❓ ヘルプ", value: "help" }, { label: Sfx.muted ? "🔇 サウンドON" : "🔊 サウンドOFF", value: "snd" }, { label: typeof Bgm !== "undefined" && Bgm.on ? "🎵 BGMをOFF" : "🎵 BGMをON", value: "bgm" }, { label: "📢 お知らせ", value: "notice" }, { label: "🏅 実績", value: "ach" }, { label: T("🎖️ 称号", "🎖️ Titles"), value: "titles" }, { label: T("🔗 友だちにシェア", "🔗 Share with friends"), value: "share" }, { label: T("🔒 プライバシーポリシー", "🔒 Privacy Policy"), value: "privacy" }, { label: "☁️ セーブ・機種変更", value: "cloud" }, ...W2Reward.button(), { label: "🏠 タイトルへ", value: "home" }, { label: "閉じる", value: null, cls: "btn-primary" }] }).then((v) => v && hudBtn(v));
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
  else if (h === "bgm") { Bgm.toggle(); toast(Bgm.on ? "🎵 BGM ON" : "🎵 BGM OFF"); }
  else if (h === "notice") openNotices();
  else if (h === "share") shareGame();
  else if (h === "privacy") window.open("privacy.html#en", "_blank");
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
    addLog(S.injured ? `🏥 リハビリ治療。コンディション +${v}` : `🛌 しっかり休みました。コンディション +${v}`);
    S.lastAct = { key: null, txt: S.injured ? `🏥 リハビリ治療・コンディション +${v}` : `🛌 休養・コンディション +${v}` };
    floatFx(btn, `コンディション +${v}`);
    return;
  }
  const k = a.key, risk = injuryRisk();
  const used = S.buff > 1 ? ` (🔥×${S.buff})` : "", em = STATS.find((s) => s.key === k).emoji;
  if (atCapOf(k) && S.talent[k] >= 5 && trOf(k) < 3) {
    // 🌌 초월 도전: 실패하면 게이지가 차서 다음 확률이 올라가요 (🔥버프는 게이지 2배, 피버 숙련 보너스도 게이지에)
    const bold = !!S.bold, r = transAttempt(k, S, (S.buff > 1 ? 2 : 1) * (1 + (typeof F === "function" ? F("mast") : 0)), bold);
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const txt = r.ok ? T(`🌌 ${STAT_NAME[k]}超越成功！（${r.ch}%）${TRANS_NAME[trOf(k)]} · 最大値 ${statCap(k)}`, `🌌 ${STAT_NAME[k]} breakthrough! (${r.ch}%) ${TRANS_NAME[trOf(k)]} · max ${statCap(k)}`)
      : bold ? T(`🔥 ${STAT_NAME[k]}勝負失敗（${r.ch}%）・${STAT_NAME[k]} −1 → ${Math.round(S.stats[k])} · ゲージ ${Math.round(tgOf(k))}%`, `🔥 ${STAT_NAME[k]} bold try failed (${r.ch}%) · ${STAT_NAME[k]} −1 → ${Math.round(S.stats[k])} · gauge ${Math.round(tgOf(k))}%`)
      : T(`${em} ${STAT_NAME[k]}超越チャレンジ失敗（${r.ch}%）・次回 ${r.next}%・ゲージ ${Math.round(tgOf(k))}%`, `${em} ${STAT_NAME[k]} breakthrough failed (${r.ch}%) · next ${r.next}% · gauge ${Math.round(tgOf(k))}%`);
    if (!r.ok) addLog(txt + used);
    S.lastAct = { key: k, txt: txt + used };
    floatFx(btn, r.ok ? T("🌌 超越成功！", "🌌 Breakthrough!") : bold ? T(`🔥 失敗！${STAT_NAME[k]} −1`, `🔥 Failed! ${STAT_NAME[k]} −1`) : T(`惜しい！次回 ${r.next}%`, `So close! Next ${r.next}%`));
    if (r.ok && typeof Sfx !== "undefined" && Sfx.goal) Sfx.goal();
  } else if (atCapOf(k) && S.talent[k] < 5) {
    // 🧬 각성 훈련: ★5 전에 최대치에 닿은 능력치는 숙련이 2배로 쌓여 별부터 채워요 (피로 절반)
    const m0 = (S.mast && S.mast[k]) || 0, t0 = S.talent[k];
    addMast(k, (S.buff > 1 ? 2 : 1) * 2);
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const need = mastNeed(k), up = S.talent[k] > t0;
    const txt = up ? T(`🧬 ${STAT_NAME[k]}才能覚醒！★${S.talent[k]}`, `🧬 ${STAT_NAME[k]} talent awakened! ★${S.talent[k]}`)
      : T(`🧬 ${STAT_NAME[k]}覚醒練習・熟練度 ${(S.mast[k] || 0)}/${need} (+${(S.mast[k] || 0) - m0})`, `🧬 ${STAT_NAME[k]} awakening · mastery ${(S.mast[k] || 0)}/${need} (+${(S.mast[k] || 0) - m0})`);
    if (!up) addLog(txt + used);
    S.lastAct = { key: k, txt: txt + used };
    floatFx(btn, up ? T("🧬 覚醒！", "🧬 Awakened!") : T(`熟練度 +${(S.mast[k] || 0) - m0}`, `Mastery +${(S.mast[k] || 0) - m0}`));
  } else if (atCapOf(k)) {
    // 🎯 감각 훈련: 초월 III까지 끝난 능력치는 다음 경기에서만 +5
    S.sharp = S.sharp || {}; S.sharp[k] = 5;
    S.cond = clamp(S.cond - trainCost() * .5, 0, 100);
    S.buff = 1;
    const txt = T(`🎯 ${STAT_NAME[k]}感覚練習・次の試合 ${STAT_NAME[k]} +5`, `🎯 ${STAT_NAME[k]} sharpness · +5 ${STAT_NAME[k]} next match`);
    addLog(txt); S.lastAct = { key: k, txt };
    floatFx(btn, T("🎯 次の試合 +5", "🎯 +5 next match"));
  } else {
    const g = trainGain(k);
    const before = S.stats[k];
    S.stats[k] = clamp(S.stats[k] + g, 1, statCap(k));
    addMast(k, S.buff > 1 ? 2 : 1);
    S.cond = clamp(S.cond - trainCost(), 0, 100);
    S.buff = 1;
    addLog(`${em} ${STAT_NAME[k]} 練習 +${(S.stats[k] - before).toFixed(1)} → ${Math.round(S.stats[k])}${used}`);
    S.lastAct = { key: k, txt: `${em} ${STAT_NAME[k]} +${(S.stats[k] - before).toFixed(1)} → ${Math.round(S.stats[k])}${used}` };
    floatFx(btn, `${STAT_NAME[k]} +${(S.stats[k] - before).toFixed(1)}`);
  }
  if (risk && Math.random() * 100 < risk * (1 - G("shin") * .2) * (1 + (typeof tfx === "function" ? tfx("inj") : 0))) {
    S.injured = randi(1, 2);
    S.cond = clamp(S.cond - 10, 0, 100);
    addLog(`🤕 無理な練習でケガ！${S.injured}ターンはリハビリしかできません。`);
    if (S.lastAct) S.lastAct.txt += " · 🤕 ケガ";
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
    emoji: ev.emoji, img: evImg(id), title: `${ev.emoji} ${ev.title}`, html: `${sig ? `<p class="sig-tag">📡 いま起きたこと</p>` : ""}<p class="ev-text">${esc(evText({ ...ev, id }, S, d)).replace(/\n/g, "<br/>")}</p>`,
    buttons: choices.map((c, i) => ({ label: c.label, hint: c.hint, value: i, cls: "btn-choice" })),
  });
  S._d = d;
  const out = choices[choice].fx(S);
  delete S._d;
  noteEvent(id, choice);
  addLog(`${ev.emoji} ${ev.title}: ${choices[choice].label.replace(/^\S+\s/, "")} → ${out}`);
  await modal({ emoji: ev.emoji, title: "結果", html: `<p class="ev-out">${out.split(" · ").join("<br/>")}</p>`, buttons: [{ label: "続ける", value: 1, cls: "btn-primary" }] });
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
    if (S.money >= 150 && !S.shopOpen) { S.shopOpen = true; addLog("🛍️ ショップがオープン！"); }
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
    if (S.shopOpen && !S.flags.shopTip) { S.flags.shopTip = 1; await tip("t-shop", "貯めたお金で🛍️ <b>ショップ</b>が使えます。ギアの効果はずっと続きます。"); }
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
    emoji: "⏩", title: "オート進行",
    html: S.phase === "pro" ? `<p>今節の練習を自動で選んで、すぐ試合へ進みます。<br/>コンディションが低いかケガのときは休みます。</p>` : `<p>大会の直前まで自動で練習と休養をします。<br/>コンディションが低ければ休み、イベントが起きたら止まります。</p>`,
    buttons: [{ label: "⚖️ ポジションバランス", value: "bal", cls: "btn-primary" }, ...keys.slice(0, 4).map((k) => ({ label: `${STATS.find((s) => s.key === k).emoji} ${STAT_NAME[k]} 集中`, value: k })), ...(S.phase === "pro" ? [{ label: `⚡ 残り${ROUNDS - S.pro.round}節を早送り (結果のみ)`, value: "quick" }] : []), { label: "キャンセル", value: null }],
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
        <div class="pre-team"><div id="pre-me"></div><b>${esc(o.mine.name)}</b><small>${o.mine.form ? `${o.mine.form} · ${STYLES[o.mine.style || "bal"].name} · ` : ""}戦力 ${Math.round(tStr(o.mine))}</small></div>
        <div class="pre-mid"><b>VS</b></div>
        <div class="pre-team"><div id="pre-opp"></div><b>${esc(o.opp.name)}</b><small>${o.opp.form ? `${o.opp.form} · ${STYLES[o.opp.style || "bal"].name} · ` : ""}戦力 ${Math.round(tStr(o.opp))}</small></div>
      </div>
      ${derbyBanner(o.mine.name, o.opp.name)}
      ${rvOpp ? `<div class="pre-rv">⚔️ ライバル <b>${esc(S.rival.name)}</b> ${o.opp.xi.some((p) => p.id === "rv") ? "スタメン" : "ベンチ"}！ 対戦成績 ${S.h2h.w}勝${S.h2h.d}分${S.h2h.l}敗</div>` : rvMate ? `<div class="pre-rv">🤝 ライバル <b>${esc(S.rival.name)}</b>と同じチーム</div>` : ""}
      ${race && !absent ? `<div class="pre-race">${race.slots ? `${race.form}の${ROLE_KO[S.pos]}枠${race.slots}つをめぐるレギュラー争い` : `⚠️ 監督の${race.form}には${ROLE_KO[S.pos]}の枠がありません · 別のポジションで争います`} (スタメン確率 ${Math.round(race.p * 100)}%)<b>${race.rivals.slice(0, 3).map((p) => `${esc(p.n)} ${Math.round(pOvr(p))}`).join(" · ")}</b></div>` : ""}
      <div class="pre-info"><div>${absent ? (S.ban > 0 && S.injured <= 0 ? "⛔ 出場停止で出られません" : "🤕 この試合は出られません") : starter ? "✅ スタメン出場" : "🪑 ベンチスタート · 途中出場のチャンスを待ちます"}</div><div>🩹 コンディション ${Math.round(S.cond)} · 調子 ${formStr(S.form)}</div></div>
      <div class="pre-xi">${o.mine.xi.map((p) => `<span class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}">${ROLE_KO[p.r]} ${esc(p.n)}</span>`).join("")}</div>
      ${S.cond < 45 && !absent ? `<div class="warn">⚠️ コンディションが低く、能力が下がった状態でプレーします</div>` : ""}
      ${absent ? "" : `<div class="mode-pick"><span>勝負どころ</span><button data-mode="0" class="${SET.auto ? "" : "on"}">🎮 自分でプレー</button><button data-mode="1" class="${SET.auto ? "on" : ""}">🤖 オート</button></div>`}
      <button class="btn btn-primary" id="b-watch">${absent ? "📺 結果を見る" : "▶️ 試合を観る"}</button>
      ${absent ? "" : `<button class="btn btn-ghost" id="b-quick">⚡ 結果だけ見る</button>`}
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
    if (!SET.seenMini) { SET.seenMini = 1; saveSet(); await tip("t-mini", "試合中に<b>🔥 勝負どころ</b>が来ると、画面が自分の選手にズームします。<br/><br/>⚽ シュート：キーパーの逆を狙って → パワーは緑で<br/>🏃 突破：守備が寄った逆側へ<br/>🎯 パス：オフサイドになる前に、フリーの味方へ<br/>🛡️ タックル：ボールが大きく離れた瞬間に<br/><br/>面倒なら<b>🤖 勝負どころオート</b>をオンにしてください。"); }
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
      toast("⚠️ 試合画面に問題が起きたため、結果だけ見るで進めました<br/><small>" + esc(b) + "</small>", 6000);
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
    if (i.kind === "inj") { const n = randi(1, 3); S.injured = Math.max(S.injured, n); r.cards.push(`🚑 試合中にケガ、${n}試合欠場`); addLog(`🚑 試合中のケガで${n}試合欠場`); }
    else if (S.phase === "pro") {
      if (i.kind === "yc") { S.ycount = (S.ycount || 0) + 1; r.cards.push(`🟨 イエローカード (今季累計${S.ycount}枚)`); if (S.ycount % 5 === 0) { S.ban = Math.max(S.ban || 0, 1); r.cards.push("⛔ イエローカード5枚累積、次の試合は出場停止"); } }
      else { S.ban = i.kind === "rc" ? 2 : 1; r.sentOff = true; r.cards.push(`🟥 退場！次の${S.ban}試合は出場停止`); addLog(`🟥 退場、${S.ban}試合の出場停止`); }
    } else r.cards.push(i.kind === "yc" ? "🟨 イエローカード" : "🟥 退場");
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
  return `<div class="tstats">${row("ポゼッション", a.pos + "%", b.pos + "%", cmp(a.pos, b.pos))}${row("シュート (枠内)", `${a.sh} (${a.sot})`, `${b.sh} (${b.sot})`, cmp(a.sh, b.sh))}${row("ゴール期待値 xG", a.xg.toFixed(1), b.xg.toFixed(1), cmp(a.xg, b.xg))}${row("パス (成功率)", `${a.pa} (${pct(a)}%)`, `${b.pa} (${pct(b)}%)`, cmp(pct(a), pct(b)))}${row("タックル", a.ta, b.ta, cmp(a.ta, b.ta))}</div>`;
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
    g: () => `⚽ ${s.g || 0}${T("ゴール", "G")}`, a: () => `🅰️ ${s.a || 0}${T("アシスト", "A")}`, kp: () => `🎩 ${T("キーパス", "KP")} ${s.kp || 0}`,
    sh: () => `🎯 ${T("シュート", "Shots")} ${s.sh || 0}(${s.sot || 0})`, dc: () => `💨 ${T("ドリブル", "Dribbles")} ${s.dc || 0}/${s.da || 0}`,
    tc: () => `🦵 ${T("タックル", "Tackles")} ${s.tc || 0}/${s.ta || 0}`, ic: () => `✋ ${T("インターセプト", "Int")} ${s.ic || 0}`, cl: () => `🧹 ${T("クリア", "Clr")} ${s.cl || 0}`,
    pp: () => `🧭 ${T("パス", "Pass")} ${pp}%`, sv: () => `🧤 ${T("セーブ", "Saves")} ${s.sv || 0}`, cs: () => s.cs ? T("🧱 無失点", "🧱 Clean sheet") : "",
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
    pass: c(`${s.pc}/${s.pa}`, `パス ${pp}%`), shot: c(`${s.sh} (${s.sot})`, "シュート (枠内)"), xg: c(s.xg.toFixed(2), "xG"), kp: c(s.kp, "キーパス"),
    dri: c(`${s.dc}/${s.da}`, "ドリブル"), tack: c(`${s.tc}/${s.ta}`, "タックル"), ic: c(s.ic || 0, "インターセプト"), cl: c(s.cl || 0, "クリア"), bk: c(s.bk || 0, "シュートブロック"),
    sv: c(s.sv || 0, "セーブ"), cs: c(s.cs ? "✅" : "-", "無失点"),
  };
  const lay = MATCH_LAY[s.sr] || MATCH_LAY[s.r] || MATCH_LAY.fw;
  return `<div class="mystats">${lay.map((k) => cells[k]).join("")}</div>`;
}

/* 시즌 상세 스탯 한 줄 */
function seasonStatHTML(s, role = S.pos) {
  if (!s || !s.ap) return "";
  if (role === "df" || role === "gk") {
    const pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
    return `<div class="mystats"><span><b>${s.tc || 0}/${s.ta || 0}</b><small>タックル</small></span><span><b>${s.ic || 0}</b><small>インターセプト</small></span><span><b>${s.cl || 0}</b><small>クリア</small></span><span><b>${s.bk || 0}</b><small>シュートブロック</small></span><span><b>${s.cs || 0}</b><small>無失点試合</small></span><span><b>${pp}%</b><small>パス成功率 (${s.pa || 0})</small></span>${s.sv ? `<span><b>${s.sv}</b><small>セーブ</small></span>` : ""}</div>`;
  }
  const pp = s.pa ? Math.round(s.pc / s.pa * 100) : 0;
  return `<div class="mystats"><span><b>${pp}%</b><small>パス成功率 (${s.pa})</small></span><span><b>${s.kp || 0}</b><small>キーパス</small></span><span><b>${s.sh || 0} (${s.sot || 0})</b><small>シュート (枠内)</small></span><span><b>${((s.xg || 0) / 100).toFixed(1)}</b><small>xG</small></span><span><b>${s.dc || 0}/${s.da || 0}</b><small>ドリブル</small></span><span><b>${s.tc || 0}/${s.ta || 0}</b><small>タックル</small></span>${s.sv ? `<span><b>${s.sv}</b><small>セーブ</small></span>` : ""}</div>`;
}
async function showResult(r, lines, btnLabel = "続ける") {
  const box = document.createElement("div");
  box.className = "result";
  const cls = r.rating >= 8 ? "s" : r.rating >= 7 ? "a" : r.rating >= 6 ? "b" : "c";
  box.innerHTML = `
    <div class="r-score">${r.gf} : ${r.ga} <span>${r.res === "W" ? "勝利 🎉" : r.res === "D" ? "引き分け 🤝" : "敗戦 💧"}</span></div>
    ${r.played ? `<div class="r-rating ${cls}">採点 <b>${r.rating.toFixed(1)}</b>${r.mom ? ` <em>⭐ MOM</em>` : ""}</div>
    <div class="r-stats">${r.mins}${T("分", "min")}${r.my ? ` · <b>${esc(typeof roleName === "function" ? roleName({ r: r.my.r, sr: r.my.sr, p: null }) : ROLE_KO[r.my.r])}</b>` : ""} · ${T("勝負どころ", "Moments")} ${r.moments.filter((m) => m.ok).length}/${r.moments.length}</div>${r.my ? `<div class="r-key">${matchKeyLine(r.my)}</div>` : ""}` : `<div class="r-stats">出場できませんでした</div>`}
    ${myStatsHTML(r.my)}
    ${teamStatsHTML(r.tm)}
    ${r.goalsList.length ? `<div class="r-goals">${r.goalsList.map((g) => { const us = !r.mySide || g.side === r.mySide; return `<div class="gl ${us ? "us" : "them"}"><em>${g.min}'</em><span><i>⚽ ${g.sh.id === "me" ? "<b>" + esc(g.sh.n) + "</b>" : esc(g.sh.n)}</i>${g.as ? `<small>アシスト ${g.as.id === "me" ? "<b>" + esc(g.as.n) + "</b>" : esc(g.as.n)}</small>` : ""}</span></div>`; }).join("")}</div>` : ""}
    <div class="r-lines">${lines.map((l) => `<div>${l}</div>`).join("")}</div>
    ${S.rewardPay && S.rewardPay.fresh && typeof W2Reward !== "undefined" && W2Reward.payResultButton ? W2Reward.payResultButton() : ""}
    <button class="btn btn-primary" id="b-res">${btnLabel}</button>`;
  const body = $("mt-body");
  const old = body.querySelector(".result"); if (old) old.remove();
  body.appendChild(box);
  box.scrollIntoView({ behavior: "smooth", block: "start" });
  if (r.mom) Sfx.good();
  const bp = box.querySelector("#b-h5-pay");   // 📺 광고 보고 이번 경기 수당 2배
  if (bp) bp.onclick = async () => { bp.disabled = true; await W2Reward.openPay(); if (S.rewardPay && S.rewardPay.used) { bp.innerHTML = T(`✅ 出場給2倍ゲット <small>+${fmtMoney(S.rewardPay.pay)}</small>`, `✅ Match pay doubled <small>+${fmtMoney(S.rewardPay.pay)}</small>`); bp.classList.add("done"); } else bp.disabled = false; };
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
    lines.push(`⚔️ ライバルとの対戦成績 ${S.h2h.w}勝${S.h2h.d}分${S.h2h.l}敗${r.rvX ? ` · ${esc(S.rival.name)} 採点 ${opts.rvRating ?? "-"}` : ""}`);
    if (r.rivalGoal) lines.push(`😤 ${esc(S.rival.name)}にゴールを許しました`);
  }
  lines.push(...(r.cards || []));
  const prestige = opts.prestige || 1;
  if (!r.played) {
    /* 유명한 선수가 계속 못 뛰면 조금씩 잊혀요 (리그의 얼굴 이상) */
    const gi = fameGrade(S.fame).i;
    if (S.phase === "pro" && gi >= 7 && !opts.big) { const d = Math.round(Math.min(gi, 13) * .4); S.fame = Math.max(0, S.fame - d); lines.push(`⭐ 名声 -${d} (欠場)`); }
    return lines;
  }
  let f = Math.round(fameDelta(r, prestige) * ORIGINS[S.origin].fame * (S.phase === "youth" ? .6 : .6 + prestige * .2) * (opts.big || 1));
  if (opts.wc) f = wcFameMin(f, r, opts.won);
  const fb = typeof F === "function" ? F("fame") : 0;
  const tf = (typeof tfx === "function" ? tfx("fame") : 0), gF = r.goals > 0 ? (typeof tfx === "function" ? tfx("goalFame") : 0) : 0;
  const f2 = (f > 0 && (fb || tf) ? Math.round(f * (1 + fb + tf)) : f) + gF;
  S.fame = Math.max(0, S.fame + f2);
  lines.push(`⭐ 名声 ${f2 >= 0 ? "+" : ""}${f2}${f2 !== f ? " 🎉" : ""}`);
  if (r.mom && S.phase === "pro") addMast(mainStatOf(S.pos), 2);
  const pf = S.form;
  if (r.rating >= 7.6) S.form = clamp(S.form + 1, -3, 3); else if (r.rating <= 5.7) S.form = clamp(S.form - 1, -3, 3);
  if (S.form < pf && G("mental") && Math.random() < G("mental") * .25) { S.form = pf; lines.push("🧘 メンタルコーチのおかげで調子をキープ"); }
  if (S.form !== pf) lines.push(`調子 ${S.form > pf ? "▲" : "▼"} ${formStr(S.form)}`);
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
    m.innerHTML = `<div class="mbox wide${drawn++ ? " still" : ""}"><h3>🥅 PK戦</h3>
      <div class="so"><div class="so-row"><b>${esc(myName)}</b><em>${a}</em><span>${dots(ra)}</span></div>
      <div class="so-row"><b>${esc(oppName)}</b><em>${b}</em><span>${dots(rb)}</span></div></div>
      <p class="so-msg">${msg}</p><div id="so-mg"></div></div>`;
  };
  const decided = (i) => i < 4 ? (a > b + (4 - i) || b > a + (4 - i)) : a !== b;
  for (let i = 0; i < 30; i++) {
    const sh = A[i % A.length];
    draw(`${i + 1}人目のキッカー · <b>${esc(sh.n)}</b>${sh.id === "me" ? " (自分！)" : ""}`);
    await sleepMs(sh.id === "me" ? 200 : 700);
    let ok;
    if (sh.id === "me") { const x = await MG.shot($("so-mg"), { sho: S.stats.sho, gk: eff(gB, "def"), smart: clamp(.36 / DF().shot, .22, .5), pk: true }); ok = x.ok; }
    else ok = Math.random() < pkP(sh, gB);
    ra.push(ok); if (ok) a++; (ok ? Sfx.good : Sfx.bad)();
    const sb = B[i % B.length], okb = Math.random() < pkP(sb, gA);
    draw(`${esc(sh.n)} ${ok ? "成功 ⚽" : "失敗 ❌"}<br/>次のキッカーは${esc(sb.n)}…`);
    await sleepMs(800);
    rb.push(okb); if (okb) b++;
    draw(`${esc(sb.n)} ${okb ? "成功 ⚽" : "失敗 ❌"}`);
    await sleepMs(600);
    if (decided(i)) break;
  }
  draw(a > b ? "🎉 PK戦に勝利！" : "💧 PK戦で敗戦…");
  await new Promise((res) => { const bt = document.createElement("button"); bt.className = "btn btn-primary"; bt.textContent = "続ける"; bt.onclick = res; m.querySelector(".mbox").appendChild(bt); });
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
  return `<div class="scout"><div class="sc-h">🔭 スカウト注目度 <b>${s.pct}</b>${d == null ? "" : d > 0 ? `<em class="up">▲ ${d}</em>` : d < 0 ? `<em class="dn">▼ ${-d}</em>` : `<em>-</em>`}</div>
    <div class="sc-bar"><i style="width:${s.pct}%"></i></div>
    <div class="sc-w">${s.watch.length ? "注目しているチーム：" + s.watch.map((x) => `${x.lg.flag} ${esc(x.club)}`).join(" · ") : "まだ注目しているチームはありません"}</div>
    ${s.next ? `<div class="sc-n">総合があと+${s.need}ほど上がれば、${s.next.lg.flag} <b>${esc(s.next.club)}</b> (${s.next.lg.name})も興味を示しそうです</div>` : ""}
    <div class="sc-t">${S.year === 3 && S.month === 12 ? "この注目度をもとに、もうすぐプロのオファーが届きます" : "実力・名声・大会成績が上がるほど高くなり、ユース卒業時のプロオファーはこれで決まります"}</div></div>`;
}
function tourName() { return S.month === 12 ? (S.year === 3 ? "ユース選手権 · プロのスカウトが集結" : "ユース選手権") : "前期ユースリーグ"; }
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
    const { r, res, m } = await matchFlow({ title: `🏆 ${S.year}年目 ${name}`, sub: `${label}${rival ? " · ⚔️ ライバルチーム" : ""}`, mine, opp: oppT, mySide: "home" });
    let pk = "", win = r.res === "W" ? myName : r.res === "L" ? opp : null;
    if (!win && ko) {
      const so = await shootoutUI(onAt90(m.H), onAt90(m.A), mine.name, oppT.name);
      win = so.aWin ? myName : opp; r.res = so.aWin ? "W" : "L"; pk = ` (PK戦 ${so.a}:${so.b} ${so.aWin ? "勝" : "敗"})`;
    }
    const rvRating = rival ? [...res.ratings].find(([p]) => p.id === "rv")?.[1] : null;
    const lines = applyMatch(r, { rival, rvRating });
    if (r.played) { S.youth.apps++; S.youth.g += r.goals; S.youth.a += r.assists; S.youth.ratings.push(r.rating); }
    if (r.played && S.youth.apps === 1 && typeof track === "function") track("youth_first_match", { ovr: OVR(), diff: S.diff });   // 계측: 유스 첫 경기 (0 → 1 한 번)
    if (r.mom) { S.money += 20; lines.push("💰 MOMボーナス +20万"); }
    results.push({ label, opp, gf: r.gf, ga: r.ga, res: r.res, pk, rating: r.rating, rival });
    log.push(`${label} ${myName} ${r.gf}:${r.ga} ${opp}${pk}`);
    // 조별리그: 내 경기 결과까지 넣은 조 순위 표 (1·2위가 4강)
    if (!ko) {
      rec(h, a, mineH ? r.gf : r.ga, mineH ? r.ga : r.gf);
      const rows = grpRank(groups[myG]).map((n, i) => { const t = tbl[n]; return `<tr class="${n === myName ? "me" : ""}${i < 2 ? " up" : ""}"><td>${i + 1}</td><td class="gt-n">${esc(n)}</td><td>${t.p}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf - t.ga > 0 ? "+" : ""}${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`; }).join("");
      lines.push(`<div class="gt"><div class="gt-h">📋 ${T(`${label}後のグループ順位`, `Group table after ${label}`)} <small>${T("1·2位が準決勝へ", "Top 2 to semis")}</small></div><table class="tbl gt-t"><tr><th>#</th><th>${T("チーム", "Team")}</th><th>${T("試合", "P")}</th><th>${T("勝-分-敗", "W-D-L")}</th><th>${T("得失点", "GD")}</th><th>${T("勝点", "Pts")}</th></tr>${rows}</table></div>`);
    }
    await showResult(r, lines, last ? "大会結果 →" : "次の試合 →");
    return { hg: mineH ? r.gf : r.ga, ag: mineH ? r.ga : r.gf, win, recd: !ko, pk };
  };
  const grpRank = (gp) => [...gp].sort((x, y) => tbl[y].pts - tbl[x].pts || (tbl[y].gf - tbl[y].ga) - (tbl[x].gf - tbl[x].ga) || tbl[y].gf - tbl[x].gf);
  // 조별리그 3라운드 (같은 라운드의 다른 조 경기도 같이)
  const RR = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]];
  for (let md = 0; md < 3; md++) {
    for (const gp of groups) {
      const [i, j, k, l] = RR[md];
      for (const [h, a] of [[gp[i], gp[j]], [gp[k], gp[l]]]) {
        const x = await play(h, a, `グループ${"AB"[groups.indexOf(gp)]} 第${md + 1}戦`, false, false);
        if (!x.recd) rec(h, a, x.hg, x.ag);   // 내 경기는 결과 화면에서 이미 반영
      }
    }
  }
  const A = grpRank(groups[0]), B = grpRank(groups[1]);
  const imIn = [A[0], A[1], B[0], B[1]].includes(myName);
  // 4강 → 결승 (내가 떨어져도 끝까지 시뮬)
  const sf = [[A[0], B[1]], [B[0], A[1]]], fin = [];
  const koRes = [];
  for (const [h, a] of sf) { const x = await play(h, a, "準決勝", true, false); koRes.push({ k: "sf", h, a, ...x }); fin.push(x.win); }
  const fx = await play(fin[0], fin[1], "🏆 決勝", true, true);
  koRes.push({ k: "f", h: fin[0], a: fin[1], ...fx });
  const champ = fx.win, runner = champ === fin[0] ? fin[1] : fin[0];
  // 내가 떨어져 결과 화면이 아직 안 나왔으면
  let title, prize, fame;
  if (champ === myName) { title = "🏆 優勝！"; prize = 100; fame = 8; S.youth.trophies++; if (Sfx.fanfare) Sfx.fanfare(); }
  else if (runner === myName) { title = "🥈 準優勝"; prize = 40; fame = 3; }
  else if (imIn) { title = "🥉 ベスト4"; prize = 25; fame = 2; }
  else { title = `😢 グループステージ${grpRank(groups[myG]).indexOf(myName) + 1}位で敗退`; prize = 10; fame = 1; }
  S.money += prize; S.fame += fame;
  if (typeof achToast === "function") achToast();
  S.youth.deep = (S.youth.deep || 0) + (runner === myName ? 1 : imIn && champ !== myName ? .5 : 0);
  const rvRes = champ === rvName ? "優勝" : runner === rvName ? "準優勝" : fin.includes(rvName) || sf.flat().includes(rvName) ? "準決勝" : "グループステージ敗退";
  addLog(`${name} ${title} (💰+${prize}万、名声 +${fame}) · ライバルチーム ${rvRes}${metRival ? ` · 直接対決${metRival}回` : " · 直接対決なし"}`);
  const gtab = (gp, k) => `<div class="gt"><div class="gt-h"><b>${T(`グループ${k}`, `Group ${k}`)}</b></div><table class="tbl gt-t"><tr><th>#</th><th>${T("チーム", "Team")}</th><th>${T("勝-分-敗", "W-D-L")}</th><th>${T("得失点", "GD")}</th><th>${T("勝点", "Pts")}</th></tr>${grpRank(gp).map((n, i) => { const t = tbl[n]; return `<tr class="${n === myName ? "me" : ""}${i < 2 ? " up" : ""}"><td>${i + 1}</td><td class="gt-n">${esc(n)}${n === rvName ? " ⚔️" : ""}</td><td>${t.w}-${t.d}-${t.l}</td><td>${t.gf - t.ga > 0 ? "+" : ""}${t.gf - t.ga} <small>(${t.gf}:${t.ga})</small></td><td><b>${t.pts}</b></td></tr>`; }).join("")}</table></div>`;
  const koRow = (x) => `<div class="ko-row${x.h === myName || x.a === myName ? " me" : ""}"><span class="${x.win === x.h ? "w" : ""}">${esc(x.h)}${x.h === rvName ? " ⚔️" : ""}</span><b>${x.hg}:${x.ag}${x.pk ? `<small>${esc(x.pk.trim())}</small>` : ""}</b><span class="${x.win === x.a ? "w" : ""}">${esc(x.a)}${x.a === rvName ? " ⚔️" : ""}</span></div>`;
  await modal({
    emoji: title.split(" ")[0], title: `${name} ${title.replace(/^\S+\s/, "")}`, wide: true,
    html: `<div class="tour-sum">${results.map((x) => `<div><span>${x.label}${x.rival ? " ⚔️" : ""}</span><b>${esc(x.opp)}</b><em class="${x.res}">${x.gf}:${x.ga}${x.pk}</em><i>${x.rating ? x.rating.toFixed(1) : "-"}</i></div>`).join("")}</div>
      ${gtab(groups[0], "A")}${gtab(groups[1], "B")}
      <div class="gt"><div class="gt-h"><b>${T("準決勝", "Semi-finals")}</b></div>${koRes.filter((x) => x.k === "sf").map(koRow).join("")}<div class="gt-h" style="margin-top:8px"><b>${T("🏆 決勝", "🏆 Final")}</b></div>${koRes.filter((x) => x.k === "f").map(koRow).join("")}<p class="ko-champ">🏆 ${esc(champ)}${champ === rvName ? " ⚔️" : ""} <small>· ${T("準優勝", "Runner-up")} ${esc(runner)}</small></p></div>
      <p class="small">⚔️ ライバルチーム(${esc(rvName)}) ${rvRes}${metRival ? ` · 今大会の直接対決${metRival}回` : " · 今回は対戦しませんでした"}</p>
      <p>💰 +${prize}万 · ⭐ 名声 +${fame}</p>
      ${scoutHTML()}`,
  });
  S.pending = null;
  if (S.month === 12) await loadingOn(S.year === 3 ? "プロのオファー待ち" : "次のシーズンを準備中");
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
    title: "✍️ プロ契約のオファー",
    hint: `ユース3年間終了！総合 ${OVR()} · ${fameGrade(S.fame).name} · 優勝${S.youth.trophies}回<br/>ライバル<b>${esc(josa(S.rival.name, "은/는"))}</b>は<b>${LEAGUES[S.rival.league].flag} ${esc(S.rival.club)}</b>入りが有力です。`,
    offers, stay: null,
  });
  S.phase = "pro"; S.age = 19; S.rival.age = 19;
  S.pro = S.pro || {};
  joinClub(pick1);
  S.pro.season = 1; S.pro.round = 0;
  await negotiate(pick1, `✍️ ${esc(pick1.club)}と初のプロ契約`);
  S.pro.season = 1; initSeason(true);
  addLog(`✍️ ${LEAGUES[pick1.league].flag} ${pick1.club}に入団！プロデビューのシーズンが始まります。`);
  if (typeof track === "function") track("pro_debut", { tier: LEAGUES[pick1.league].tier, ovr: OVR(), trophies: S.youth.trophies });
  addLog(`📰 ライバル${josa(S.rival.name, "은/는")}は${S.rival.club}に入団。`);
  news(`✍️ 新人${S.name}、${pick1.club}に入団 · ライバル${S.rival.name}は${S.rival.club}へ`);
  S.pending = null; save();
  show("scr-main"); renderMain();
  await tip("t-pro", `プロでは<b>1節ごとに練習1回＋試合1回</b>、1シーズン${ROUNDS}節(ホーム・アウェイ)です。<br/>10か国、19リーグ190クラブの3,040人が毎節同じエンジンで実際に試合をしています。📰 ニュース、🏆 リーグ、👥 スカッドで世界の動きをチェックできます。<br/>リーグ上位なら翌シーズンは<b>大陸カップ</b>、4シーズンごとに<b>ワールドカップ</b>が開催されます。`);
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
    if (r > 0) return +id === lgNow ? `${r}位` : `${r}位 (${LEAGUES[id].flag} ${LEAGUES[id].name})`;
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
        <div class="of-mid"><b>${esc(o.club)}</b><span>${LEAGUES[o.league].flag} ${LEAGUES[o.league].name} · 戦力 ${Math.round(o.str)} · 順位 ${prevRank}</span>
        <span>スタメン確率 <em class="${p >= 60 ? "up" : p < 35 ? "dn" : ""}">${p}%</em> · 出場給 約${fmtMoney(Math.max(baseSalary(o.league, o.str), o.floor || 0))} · <span class="nw">💰 ${T("クラブ資金", "Club funds")} ${fmtFund(clubFund(o.club))}</span></span>
        ${S.contract && S.pro && S.phase === "pro" && S.contract.club === S.pro.club && S.contract.years > 0 && o.club !== S.pro.club ? `<span>✍️ ${esc(S.pro.club)}が移籍を認める確率 <em class="${releaseChance(o) >= .6 ? "up" : releaseChance(o) < .35 ? "dn" : ""}">${Math.round(releaseChance(o) * 100)}%</em></span>` : ""}
        <span class="coach">${coachLine(o.club)}${FORMS[formOf(o.club)].roles.includes(S.pos) ? "" : ` · ⚠️ ${ROLE_KO[S.pos]}の枠なし`}</span>
        <span class="race">${ROLE_KO[S.pos]}の競争相手: ${others.slice(0, 3).map((x) => `${esc(x.n)}${x.id === "rv" ? "⚔️" : ""} ${Math.round(pOvr(x))}`).join(" · ")}</span>
        ${o.big ? `<span class="gulf"><b>💰 ${T("大型オファー", "Big-money offer")}</b>：${T(`現在の出場給の${o.big.mul.toFixed(1)}倍`, `${o.big.mul.toFixed(1)}x your current match fee`)}${o.big.inv ? `、${T("新しい投資家が移籍金を負担", "a new investor covers the fee")}` : ""}</span>` : ""}
        ${LEAGUES[o.league].gulf ? `<span class="gulf">💰 ${T("今の出場給の2倍以上、ただしバロンドールの評価は不利", "2x+ your current match fee, but a weaker Ballon d'Or score")}</span>` : ""}
        ${derbyCard(o)}
        ${rv ? `<span class="rv">⚔️ ライバル${esc(S.rival.name)}のチーム${S.rival.pos === S.pos ? " (同じポジションでレギュラー争い！)" : " (チームメイトになります)"}</span>` : ""}</div></button>`;
      } catch (e) { console.warn(e); return `<button class="offer" data-i="${i}"><div class="of-mid"><b>${esc(o.club)}</b><span>${LEAGUES[o.league] ? LEAGUES[o.league].flag + " " + LEAGUES[o.league].name : ""} · 戦力 ${Math.round(o.str)}</span></div></button>`; }
    }).join("") || `<p class="hint">今回はオファーがありません。</p>`;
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
  if (sf) { addLog(`👥 専属スタッフ維持費 -${fmtMoney(sf.fee)}`); if (sf.lapsed.length) addLog(`⚠️ お金が足りず契約終了：${sf.lapsed.join(", ")}`); }
  for (const [k, c] of Object.entries(S.cups)) if (c.teams.includes(S.pro.club)) news(`${CUPS[k].emoji} ${S.pro.club}、今シーズンは${CUPS[k].name}に出場！`);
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
    title: `${lg.flag} ${lg.name} R${round + 1}`, sub: `${P.season}シーズン目 · ${esc(P.club)} ${isHome ? "ホーム" : "アウェイ"}`,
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
  if (pay != null) lines.push(`💰 出場給 +${fmtMoney(pay)}${r.mom ? " (⭐ MOMボーナス込み)" : r.goals + r.assists ? " (ゴール・アシストボーナス込み)" : ""}`);
  if (syncTrust()) pushSig("newcoach", { n: coachOf(P.club).n, f: coachOf(P.club).f, s: coachOf(P.club).s });
  const tl = r.played ? addTrust(r.rating >= 8 ? 5 : r.rating >= 7.3 ? 3 : r.rating >= 6.6 ? 1 : r.rating <= 5.6 ? -5 : r.rating <= 6.1 ? -2 : 0, `採点 ${r.rating}`) : null;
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
  if (wasBanned) { S.ban--; lines.push("⛔ 出場停止で欠場しました"); }
  else if (S.injured > 0 && !r.cards.some((c) => c.startsWith("🚑"))) { S.injured--; if (!r.played) lines.push("🤕 ケガで欠場しました"); }
  P.lastBench = !starter && S.injured === 0;
  const rvp = W.p.rv;
  if (!rvOpp && rvp.c) {
    const last = S.lgs[rvp.l].res.slice().reverse().find((x) => x.h === rvp.c || x.a === rvp.c);
    if (last) {
      // 라이벌 소식 카드: 라이벌 팀 기준 승패, 스코어, 이번 경기 골·도움, 시즌 기록
      const home = last.h === rvp.c, gf = home ? last.hg : last.ag, ga = home ? last.ag : last.hg;
      const res = gf > ga ? ["W", "勝"] : gf < ga ? ["L", "敗"] : ["D", "分"];
      const gl = (last.g || []).filter((x) => x[2] === rvp.n).length, as = (last.g || []).filter((x) => x[3] === rvp.n).length;
      const mom = last.mom && last.mom[0] === rvp.n;
      const today = [gl ? `<span class="sc1">⚽ ${gl}${T("ゴール", gl > 1 ? " goals" : " goal")}</span>` : "", as ? `<span class="sc1">🅰️ ${as}${T("アシスト", as > 1 ? " assists" : " assist")}</span>` : "", mom ? `<span class="sc1">⭐ MOM</span>` : ""].filter(Boolean).join("") || `<span class="sc1 dim">${T("ゴール・アシストなし", "no goals or assists")}</span>`;
      const resTxt = res[0] === "W" ? T("ライバルチーム勝利", "Rival\u2019s team won") : res[0] === "L" ? T("ライバルチーム敗戦", "Rival\u2019s team lost") : T("ライバルチーム引き分け", "Rival\u2019s team drew");
      const tm = (n, isRv) => `<span class="${isRv ? "rv" : ""}">${isRv ? "⚔️ " : ""}${esc(n)}</span>`;
      lines.push(`<div class="rvn"><div class="rvn-h">⚔️ ${T("ライバル情報", "Rival news")} <b>${esc(rvp.n)}</b><span class="rvn-club">${crestHTML(rvp.c, 16)} ${esc(rvp.c)}</span></div>
        <div class="rvn-m">${tm(last.h, home)}<b>${last.hg} : ${last.ag}</b>${tm(last.a, !home)}</div>
        <div class="rvn-r"><i class="rvn-${res[0]}">${resTxt}</i></div>
        <div class="rvn-sec"><em>${T("今回の試合", "This match")}</em><div class="sc-row">${today}</div></div>
        <div class="rvn-sec"><em>${T("シーズン", "Season")}</em>${statCells(rvp, { rating: true })}</div></div>`);
    }
  }
  const gRank = P.s.g ? topBy(P.league, "g", 60).findIndex((p) => p.id === "me") + 1 : 0;
  lines.push(`<div class="mysn"><div class="mysn-h">📊 ${T("自分のシーズン", "My season")}<span>${T("チーム", "Team")} <b>${rankOrd(myRank())}</b></span>${gRank ? `<span>${T("得点", "Goals")} <b>${rankOrd(gRank)}</b></span>` : ""}</div>${W && W.p.me ? statCells(W.p.me) : `<div class="sc-row"><span class="sc1">⚽ ${P.s.g}</span><span class="sc1">🅰️ ${P.s.a}</span></div>`}</div>`);
  const others = S.lgs[P.league].res.slice(-5).filter((x) => x.h !== P.club && x.a !== P.club);
  lines.push(`<details class="rr"><summary>📋 R${round + 1} 他会場の結果</summary>${others.map((x) => `<div>${esc(x.h)} <b>${x.hg}:${x.ag}</b> ${esc(x.a)} <small>${x.g.map((g) => `${g[0]}' ${esc(g[2])}`).join(", ")}</small></div>`).join("")}</details>`);
  addLog(`${r.res === "W" ? "✅" : r.res === "D" ? "➖" : "❌"} R${round + 1} vs ${opp} ${r.gf}:${r.ga}${r.played ? ` · 採点 ${r.rating}` : " · 出場なし"}${starter || !r.played ? "" : "（途中出場）"}${r.goals ? ` · ⚽${r.goals}` : ""}${r.assists ? ` · 🅰️${r.assists}` : ""}${rvOpp ? " ⚔️" : ""}`);
  // 경기 결과를 바로 저장해요 — 결과 화면에서 나가도 이 경기는 다시 치르지 않아요
  P.round++;
  S.cond = clamp(S.cond + 6, 0, 100);
  S.pending = "cups"; if (!quick) save();
  if (!quick) await showResult(r, lines, round + 1 >= ROUNDS ? "シーズン総括 →" : "続ける");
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
    const stageName = CUP_STAGE[C.stage] || `ベスト${C.stage}`;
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
        if (iWon) { S.money += stagePrize; lines.push(`${cup.emoji} ${C.stage === 2 ? "優勝！！" : "次のラウンド進出！"}${pk ? pk : ""} 💰 +${stagePrize}万`); }
        else lines.push(`💧 ${cup.name} ${stageName}で敗退${pk}`);
        myLine = `${iWon ? "✅" : "❌"} ${stageName} vs ${opp} ${r.gf}:${r.ga}${pk}`;
        addLog(`${cup.emoji} ${cup.name} ${myLine}`);
        if (!quick) await showResult(r, lines, "続ける");
      } else {
        const res = playAI(teamFor(h, { home: true }), teamFor(a));
        winners.push(cupResolve(key, h, a, res).win);
      }
    }
    cupAdvance(key, winners);
    if (C.alive.length === 2 && C.alive.includes(S.pro.club)) pushSig("cupfinal", { cup: cup.name });
    if (C.winner === S.pro.club) { S.career.trophies.push(`${S.pro.season}シーズン目 ${cup.name}`); S.career.awards.push(`${S.pro.season}シーズン目 ${cup.emoji} ${cup.name} 優勝`); S.career.awardScore = (S.career.awardScore || 0) + 12 * cup.weight; S.fame += 20; }
    if (!quick && !myLine) {
      const rs = (C.res || []).slice(-winners.length);
      toast(`<div class="cupt"><b>${cup.emoji} ${cup.name} ${stageName}</b>${rs.map((x) => `<div class="cupt-r"><span class="${x.win === x.h ? "w" : ""}">${crestHTML(x.h, 16)} ${esc(x.h)}</span><em>${x.hg}:${x.ag}</em><span class="${x.win === x.a ? "w" : ""}">${esc(x.a)} ${crestHTML(x.a, 16)}</span>${x.so ? `<small>PK戦 ${x.so}・${esc(x.win)}の勝利</small>` : ""}</div>`).join("")}</div>`, 5000);
    }
  }
}

/* 남은 라운드 빠르게 — 훈련은 자동, 경기는 결과만 */
async function quickSeason(skipAsk) {
  if (!skipAsk) {
    const ok = await modal({ emoji: "⚡", title: "残りの節を早送り", html: `<p>残り${ROUNDS - S.pro.round}節をオート練習＋結果だけ見るで進めます。<br/>イベントはこれまで通り確認します。</p>`, buttons: [{ label: "進める", value: true, cls: "btn-primary" }, { label: "キャンセル", value: false }] });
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
    [T("総合能力値", "Overall"), `${Math.round(o.ovr)} × ${B.ovr}`, o.ovr * B.ovr],
    [T("リーグレベル", "League level"), `${o.tier} × ${B.tier}`, o.tier * B.tier],
    [T("平均採点", "Avg rating"), `(${o.avg.toFixed(2)} − 6.5) × ${B.rate}`, (o.avg - 6.5) * B.rate],
    [T("ゴール・アシスト（大一番のゴールは1.5倍）", "Goals·assists (big-game goals x1.5)"), `(${o.g}${o.bg ? ` + ${o.bg}×0.5` : ""} + ${o.a}×0.8) × ${pf} × ${B.ga}`, (o.g + (o.bg || 0) * B.big + o.a * .8) * pf * B.ga],
    [T("ポジション貢献（守備貢献・無失点・キーパス）", "Role work (def. actions·clean sheets·key passes)"), o.pos === "df" ? `${o.dfa || 0}×0.15 + ${o.cs || 0}` : o.pos === "gk" ? `${o.cs || 0}×1.5` : o.pos === "mf" ? `(${o.dfa || 0} + ${o.kp || 0})×0.05` : "-", ballonDef(o)],
    [T("リーグ順位", "League finish"), `#${o.rank}`, o.rp],
    [T("得点王・アシスト王・MVP", "Golden Boot · Assists · MVP"), [o.boot && "👟", o.ast && "🎯", o.mvp && "👑"].filter(Boolean).join(" ") || "-", (o.boot ? B.boot : 0) + (o.ast ? B.ast : 0) + (o.mvp ? B.mvp : 0)],
    [T("大陸カップ・ワールドカップ", "Cups · World Cup"), (o.cup || 0) + (o.wc || 0) ? "+" + ((o.cup || 0) + (o.wc || 0)).toFixed(1) : "-", (o.cup || 0) + (o.wc || 0)],
    [T("フェアプレー（退場）", "Fair play (red cards)"), o.rc ? `${o.rc} × −${B.red}` : "-", -(o.rc || 0) * B.red],
    [T("同じチームで票が割れる", "Same-team vote split"), o.split ? T("チーム内順位に応じてチームボーナス減少", "team bonus shared") : "-", -(o.split || 0)],
  ];
}
function openBallonInfo() {
  const I = window.__ballon; if (!I || !I.top) return;
  const cols = [I.top, I.me && I.me !== I.top ? I.me : null].filter(Boolean);
  const nm = (c) => `${NATIONS[c.nat] ? NATIONS[c.nat].flag : ""} ${esc(c.name)}`;
  const parts = cols.map(ballonParts);
  const rows = parts[0].map((r, i) => `<tr><td>${r[0].replace(/\s*[(（](.+)[)）]$/, "<small>$1</small>")}</td>${parts.map((p) => `<td><small>${p[i][1]}</small><b>${p[i][2] ? (p[i][2] > 0 ? "+" : "") + p[i][2].toFixed(1) : "0"}</b></td>`).join("")}</tr>`).join("");
  modal({ title: T("🏅 バロンドール計算式", "🏅 Ballon d'Or formula"), wide: true,
    html: `<p class="small">${T("リーグ戦9試合以上出場した全選手を、下記スコアの合計で順位付けします。ポジション倍率：FW 1.0・WG 1.0・MF 1.1・DF 2.6", "Every player with 9+ league games is ranked by this total. Position factor: FW 1.0 · WG 1.0 · MF 1.1 · DF 2.6")}</p>
      <div class="hd-scroll"><table class="tbl bf"><tr><th></th>${cols.map((c, i) => `<th>${i === 0 ? "1. " : I.myRank + ". "}${nm(c)}</th>`).join("")}</tr>${rows}
      <tr class="me"><td><b>${T("合計", "Total")}</b></td>${cols.map((c) => `<td><b>${c.sc.toFixed(1)}</b></td>`).join("")}</tr></table></div>`,
    buttons: [{ label: T("閉じる", "Close"), value: 1, cls: "btn-primary" }] });
}
function ballonScore(o) { const B = BALLON_W; return o.ovr * B.ovr + o.tier * B.tier + (o.avg - 6.5) * B.rate + (o.g + (o.bg || 0) * B.big + o.a * .8) * (POS_FB[o.pos] || 1) * B.ga + (o.rp || 0) + (o.boot ? B.boot : 0) + (o.ast ? B.ast : 0) + (o.mvp ? B.mvp : 0) + (o.cup || 0) + (o.wc || 0) + ballonDef(o) - (o.rc || 0) * B.red; }
/* ---------- 🎖️ 포지션별 기여 ----------
 * 포지션마다 "잘한 것"이 달라요: 공격수는 골, 윙어는 공격 포인트·드리블, 미드는 키패스·패스·수비 가담, 수비는 수비 기여, 골키퍼는 선방·무실점.
 * 리그 순위와 함께 보여줘서 골·도움이 적어도 내 기여가 보이게 해요. */
const defAct = (s) => (s.tc || 0) + (s.ic || 0) + (s.bk || 0);
const CONTRIB = {
  g: { e: "⚽", n: "ゴール", v: (s) => s.g },
  ga: { e: "🔥", n: "ゴール+アシスト", v: (s) => s.g + s.a },
  sot: { e: "🎯", n: "枠内シュート", v: (s) => s.sot || 0 },
  xg: { e: "📈", n: "xG", v: (s) => (s.xg || 0) / 100, f: (x) => x.toFixed(1) },
  dc: { e: "💨", n: "ドリブル成功", v: (s) => s.dc || 0 },
  kp: { e: "🎩", n: "キーパス", v: (s) => s.kp || 0 },
  pp: { e: "🧭", n: "パス成功率", v: (s) => (s.pa || 0) >= s.ap * 20 ? passPct(s) : 0, f: (x) => x + "%" },
  df: { e: "🛡️", n: "守備貢献", v: defAct },
  ic: { e: "✋", n: "インターセプト", v: (s) => s.ic || 0 },
  cl: { e: "🧹", n: "クリア", v: (s) => s.cl || 0 },
  cs: { e: "🧱", n: "無失点", v: (s) => s.cs || 0, only: ["df", "gk"] },
  sv: { e: "🧤", n: "セーブ", v: (s) => s.sv || 0, only: ["gk"] },
};
const POS_CONTRIB = { fw: ["g", "sot", "xg"], wg: ["ga", "dc", "kp"], mf: ["kp", "pp", "df"], df: ["df", "ic", "cs"], gk: ["sv", "cs", "pp"], am: ["ga", "kp", "dc"], cm: ["kp", "pp", "df"], dm: ["df", "ic", "pp"],
  tg: ["g", "sot", "xg"], ss: ["ga", "kp", "dc"], if: ["g", "ga", "dc"], tw: ["ga", "kp", "dc"], cb: ["df", "cl", "cs"], fb: ["df", "kp", "dc"], wb: ["df", "kp", "dc"] };
/* 미드필더 세부 역할 이름 (포메이션 자리 + 능력치로 정해져요) */
const SUB_NAME = { am: "攻撃的ミッドフィルダー", cm: "セントラルミッドフィルダー", dm: "守備的ミッドフィルダー", tg: "ターゲットマン", ss: "セカンドストライカー", if: "インサイドフォワード", tw: "正統派ウインガー", cb: "センターバック", fb: "サイドバック", wb: "ウイングバック" },
  SUB_SHORT = { am: "トップ下", cm: "センターMF", dm: "ボランチ", tg: "ターゲット", ss: "セカンド", if: "インサイド", tw: "正統派", cb: "センターバック", fb: "サイドバック", wb: "ウイングバック" };
const roleName = (p) => subOk(p) ? SUB_NAME[p.sr] : ROLE_KO[p.r];
const contribKeys = (p) => (subOk(p) ? POS_CONTRIB[p.sr] : POS_CONTRIB[p.r]) || POS_CONTRIB.mf;
function contribRank(p, k) {
  const C = CONTRIB[k], minAp = Math.max(1, Math.min(9, Math.floor(p.s.ap * .6)));
  const ps = leaguePlayers(p.l).filter((q) => q.s.ap >= minAp && (!C.only || C.only.includes(q.r)));
  const v = C.v(p.s);
  return { v, rank: v > 0 ? 1 + ps.filter((q) => C.v(q.s) > v).length : 0 };
}
const rankTxt = (n) => T(` · リーグ${n}位`, ` · #${n} in league`);
const ordEn = (n) => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : (["th", "st", "nd", "rd"][n % 10] || "th"));
const rankOrd = (n) => T(`${n}位`, ordEn(n));
/* 경기 결과 화면용 기록 칸: 항목 하나(아이콘·이름·값·순위)가 한 칸이라 중간에서 줄이 안 끊겨요 */
function statCells(p, opt = {}) {
  if (!p || !p.s || !p.s.ap || p.l == null) return `<div class="sc-none">${T("シーズン記録なし", "no season stats")}</div>`;
  const keys = contribKeys(p), cells = keys.map((k) => { const C = CONTRIB[k], r = contribRank(p, k); return { e: C.e, n: C.n, v: C.f ? C.f(r.v) : r.v, rk: r.rank && r.rank <= 10 ? r.rank : 0 }; });
  if (p.s.g > 0 && !keys.includes("g") && !keys.includes("ga")) cells.push({ e: "⚽", n: T("ゴール", "Goals"), v: p.s.g });
  if (p.s.a > 0 && !keys.includes("ga")) cells.push({ e: "🅰️", n: T("アシスト", "Assists"), v: p.s.a });
  if (opt.rating && p.s.ap) cells.push({ e: "⭐", n: T("採点", "Rating"), v: pAvg(p).toFixed(2) });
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
  addLog(T(`🧧 旧正月の福袋・お年玉 💰 +${fmtMoney(m)} · ⭐ +3（${S.flags.lny.n}日目）`, `🧧 Lunar New Year lucky bag · 💰 +${fmtMoney(m)} · ⭐ +3 (day ${S.flags.lny.n})`));
  if (typeof track === "function") track("event_lny_bag", { n: S.flags.lny.n });
  save();
  setTimeout(() => toast(T(`🧧 明けましておめでとうございます！お年玉 💰 +${fmtMoney(m)} · ⭐ +3<br/><small>旧正月イベント${S.flags.lny.n}日目・3日集めると称号</small>`, `🧧 Happy Lunar New Year! 💰 +${fmtMoney(m)} · ⭐ +3<br/><small>Day ${S.flags.lny.n} · collect 3 days for a title</small>`), 4500), 400);
}
/* 🎅 크리스마스 선물 상자 (12/20~12/31): 하루 한 번 메인 화면에 오면 무작위 선물 하나. 5일 모으면 칭호 🎅 산타의 선물 */
function xmasGift() {
  if (!S || !sevOn("xmas") || S.phase === "retired") return;
  const d = kstYmd(evNow()); S.flags.xmas = S.flags.xmas || { n: 0, last: "" };
  if (S.flags.xmas.last === d) return;
  const mk = Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1])[0][0];
  const opts = [
    () => { const m = Math.round(Math.max(60, payRef() * 2)); S.money += m; if (S.money >= 150) S.shopOpen = true; return T(`💰 おこづかい +${fmtMoney(m)}`, `💰 +${fmtMoney(m)}`); },
    () => { const o = addMast(mk, 4); return T(`🧬 ${STAT_NAME[mk]} 熟練度 +4`, `🧬 ${STAT_NAME[mk]} mastery +4`) + (o.length ? " · " + o.map((x) => x.msg).join(" · ") : ""); },
    () => { S.cond = clamp(S.cond + 20, 0, 100); return T("🩹 コンディション +20", "🩹 Condition +20"); },
    () => { S.fame += 6; return T("⭐ 名声 +6", "⭐ Fame +6"); },
  ];
  const got = pick(opts)();
  S.flags.xmas.last = d; S.flags.xmas.n++;
  addLog(T(`🎁 クリスマスプレゼント箱・${got}（${S.flags.xmas.n}日目）`, `🎁 Christmas gift box · ${got} (day ${S.flags.xmas.n})`));
  if (typeof track === "function") track("event_xmas_gift", { n: S.flags.xmas.n });
  save();
  setTimeout(() => toast(T(`🎅 メリークリスマス！プレゼント箱：${got}<br/><small>クリスマスイベント${S.flags.xmas.n}日目・5日集めると称号</small>`, `🎅 Merry Christmas! Gift box: ${got}<br/><small>Day ${S.flags.xmas.n} · collect 5 days for a title</small>`), 4500), 400);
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
  if (!p || !p.s || !p.s.ap || p.l == null) return T("シーズン記録なし", "no season stats");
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
  const v = mustRetire ? "retire" : await modal({ emoji: "📋", title: `${P.season}シーズン目の総括は終わりました`, html: `<p>続いて${wcNext ? "🌍 ワールドカップ" : "💼 移籍市場"}へ進みます。</p>`,
    buttons: [{ label: wcNext ? "🌍 ワールドカップへ →" : "💼 移籍市場 →", value: "next", cls: "btn-primary" }, ...(canRetire ? [{ label: "🎓 ここで引退する", value: "retire" }] : [])] });
  if (v === "retire") return retire();
  if (wcNext) { await loadingOn("ワールドカップ準備中"); await worldCup(); }
  await loadingOn("移籍市場オープン中");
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
  if (mineAw.boots.some((p) => p.id === "me") && P.s.g >= 5) awards.push({ k: "boot", name: "👟 得点王", w: 8 * lg.prestige });
  if (mineAw.asts.some((p) => p.id === "me") && P.s.a >= 4) awards.push({ k: "ast", name: "🎯 アシスト王", w: 6 * lg.prestige });
  if (mineAw.mvp && mineAw.mvp.id === "me") awards.push({ k: "mvp", name: "👑 リーグMVP", w: 10 * lg.prestige });
  if (mineAw.young && mineAw.young.id === "me") awards.push({ k: "young", name: "🌟 最優秀若手選手賞", w: 6 });
  const posAw = (A, id) => [A.pm && A.pm.id === id && (A.pm.s.kp || 0) >= 15 ? "🎩 プレーメーカー賞" : "", A.wall && A.wall.id === id && defAct(A.wall.s) >= 40 ? "🛡️ 最優秀DF賞" : "", A.glove && A.glove.id === id && (A.glove.s.cs || 0) >= 5 ? "🧤 ゴールデングローブ" : ""].filter(Boolean);
  for (const n of posAw(mineAw, "me")) awards.push({ k: "pos", name: n, w: 5 * lg.prestige });
  if (rank === 1) { awards.push({ k: "title", name: `🏆 ${lg.name} 優勝`, w: 8 * lg.prestige }); S.career.trophies.push(`${P.season}シーズン目 ${lg.name}`); }
  // 🎄 연말 시상식 (12/20~1/3, 한국 시각): 평점 7.0 이상으로 시즌을 마치면 연말 특별상 + 리그 수당 3배 보너스 + 칭호
  if (holidayOn() && P.s.apps >= 9 && myAvg >= 7) { awards.push({ k: "holiday", name: T("🎄 年末特別賞", "🎄 Holiday Special Award"), w: 6 }); S.flags.holiday = 1; S.money += lg.pay * 3; addLog(T(`🎄 年末特別賞・💰 +${fmtMoney(lg.pay * 3)}`, `🎄 Holiday Special Award · 💰 +${fmtMoney(lg.pay * 3)}`)); }
  // 🧧 설날 특별상: 설날 이벤트 기간에 평점 6.8 이상으로 시즌을 마치면 리그 수당 2배 보너스
  if (sevOn("lny") && P.s.apps >= 9 && myAvg >= 6.8) { awards.push({ k: "lny", name: T("🧧 旧正月特別賞", "🧧 Lunar New Year Award"), w: 5 }); S.money += lg.pay * 2; addLog(T(`🧧 旧正月特別賞・💰 +${fmtMoney(lg.pay * 2)}`, `🧧 Lunar New Year Award · 💰 +${fmtMoney(lg.pay * 2)}`)); }
  for (const [k, c] of Object.entries(S.cups || {})) if (c.winner && c.winner === P.club) awards.push({ k: "cup", name: `${CUPS[k].emoji} ${CUPS[k].name} 優勝`, w: 0 });
  const rvAwards = [];
  const RA = rvp.l != null ? AW[rvp.l] : null;
  if (RA) {
    if (RA.boots.some((p) => p.id === "rv")) rvAwards.push("👟 得点王");
    if (RA.asts.some((p) => p.id === "rv")) rvAwards.push("🎯 アシスト王");
    if (RA.mvp && RA.mvp.id === "rv") rvAwards.push("👑 リーグMVP");
    rvAwards.push(...posAw(RA, "rv"));
    if (RA.champ === rvp.c) { rvAwards.push("🏆 リーグ優勝"); rv.career.trophies++; }
  }
  for (const [k, c] of Object.entries(S.cups)) if (c.winner === rvp.c) rvAwards.push(`${CUPS[k].emoji} ${CUPS[k].name} 優勝`);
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
  if (myB === 1) { awards.push({ k: "ballon", name: "🏅 バロンドール", w: 0 }); S.career.ballon++; if (typeof F === "function" && F("train") > 0) S.flags.feverBallon = 1; }
  else if (myB && myB <= 3) S.career.ballonTop3++;
  if (rvB === 1) { rvAwards.push("🏅 バロンドール"); rv.career.ballon++; }
  if (cands[0] && cands[0].id !== "me") news(`🏅 ${P.season}シーズン目バロンドール：${cands[0].name}（${NATIONS[cands[0].nat].flag} ${cands[0].club}）`);
  rv.career.g += rs.g + rvp.cs.g; rv.career.a += rs.a + rvp.cs.a; rv.career.awards.push(...rvAwards);

  S.career.apps += P.s.apps + P.cup.ap; S.career.g += P.s.g + P.cup.g; S.career.a += P.s.a + P.cup.a; S.career.mom += P.s.mom;
  S.career.awards.push(...awards.filter((a) => a.k !== "cup").map((a) => `${P.season}シーズン目 ${a.name}`));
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
  for (const l of LEAGUES) news(`🏆 ${l.flag} ${l.name} ${P.season}シーズン目優勝：${AW[l.id].champ}${AW[l.id].boot ? ` · 得点王 ${AW[l.id].boots.map((p) => p.n).join(", ")} ${AW[l.id].boot.s.g}ゴール` : ""}`);

  const myI = seasonImpact(W.p.me), rvI = rvp.s && rvp.s.ap ? seasonImpact(rvp) : 0, dI = myI - rvI;
  const impVerdict = `${!rvI || dI > .05 ? "🔥 今シーズンは自分の勝ち！" : dI < -.05 ? "😤 今シーズンはライバルが一歩上でした" : "🤝 互角の勝負"} <small>（活躍スコア ${myI.toFixed(2)} : ${rvI ? rvI.toFixed(2) : "-"}）</small>`;
  show("scr-season");
  $("ss-title").textContent = `📋 ${P.season}シーズン目の総括・${S.age}歳`;
  const myRow = (n) => n === P.club ? "me" : n === rvp.c ? "rv" : "";
  const pl = (p) => `<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>`;
  const plRow = (p, v) => `<div class="bl ${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><b>${pl(p)}${p.id === "rv" ? " ⚔️" : ""}</b><small>${esc(shortName(p.c))}</small><em>${v}</em></div>`;
  const awLine = (l) => { const A = AW[l.id]; return `<div class="aw-row"><b>${l.flag} ${l.name}</b> 🏆 ${esc(A.champ)} · 👟 ${A.boot ? `${A.boots.map(pl).join(", ")} ${A.boot.s.g}ゴール` : "-"} · 👑 ${A.mvp ? pl(A.mvp) : "-"}</div>`; };
  const cupLine = Object.entries(S.cups).map(([k, c]) => `<div class="aw-row"><b>${CUPS[k].emoji} ${CUPS[k].name}</b> 優勝 ${esc(c.winner || "-")}${c.teams.includes(P.club) ? ` · 自チーム：${c.winner === P.club ? "🏆 優勝" : "敗退"}` : ""}</div>`).join("");
  const wcWon = !!WCW && cands.some((c) => c.id === "me" && c.wc === 15) && (S.career.wcW || []).includes(P.season - 1);   // 지난 시즌 뒤에 열린 월드컵
  const heroAw = awards.find((a) => a.k === "ballon") || awards[0];
  $("ss-body").innerHTML = `${heroAw ? `<div class="ss-hero" style="background-image:url(assets/ceremony.webp)"><div class="ss-aw">${awards.map((a) => `<span class="${a.k === "ballon" ? "gold" : ""}">${a.name}</span>`).join("")}</div></div>` : ""}
    <div class="ss-card"><h4>${lg.flag} ${lg.name} 最終順位</h4>
      <table class="tbl"><tr><th>#</th><th>クラブ</th><th>勝</th><th>分</th><th>敗</th><th>得失</th><th>勝点</th></tr>
      ${tbl.map(([n, t], i) => `<tr class="${myRow(n)} ${zoneCls(P.league, i)}"><td>${i + 1}</td><td>${crestHTML(n, 14)} ${esc(n)}${n === rvp.c ? " ⚔️" : ""}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`).join("")}</table></div>
    <div class="ss-card"><h4>自分のシーズン</h4>
      <p class="label">🎖️ ${roleName(W.p.me)}としての主な貢献</p>${contribHTML(W.p.me)}
      ${seasonStatHTML(W.p.me.s)}
      <div class="ss-me"><div id="ss-av"></div><div>リーグ${P.s.apps}試合（スタメン${P.s.starts}）<br/>⚽ ${P.s.g}ゴール · 🅰️ ${P.s.a}アシスト · MOM ${P.s.mom}<br/>平均採点 <b>${myAvg ? myAvg.toFixed(2) : "-"}</b>${P.cup.ap ? `<br/>大陸カップ${P.cup.ap}試合 ⚽ ${P.cup.g} 🅰️ ${P.cup.a}` : ""}<br/>
      ${awards.length ? awards.map((a) => `<span class="aw">${a.name}</span>`).join(" ") : "<small>今シーズンの受賞はありません</small>"}
      ${prize ? `<br/>💰 優勝賞金 +${prize}万` : ""}<br/>⭐ 名声 +${fameGain}</div></div></div>
    ${wcWon ? `<div class="ss-card"><h4>${T("🌍 前回ワールドカップ優勝", "🌍 Reigning World Cup winner")}</h4><div class="small">${T("今季のバロンドール得点に+15が入りました", "+15 counted in this season's Ballon d'Or score")}</div></div>` : ""}${goalsHTML}${achNew.length ? `<div class="ss-card"><h4>🏅</h4>${achNew.map((m) => `<div class="small">${m}</div>`).join("")}</div>` : ""}
    <div class="ss-card two"><div><h4>👟 得点ランキング</h4>${topBy(P.league, "g", 5).map((p) => plRow(p, p.s.g + "ゴール")).join("")}</div>
      <div><h4>🎯 アシストランキング</h4>${topBy(P.league, "a", 5).map((p) => plRow(p, p.s.a + "アシスト")).join("")}</div></div>
    <div class="ss-card two"><div><h4>🎩 キーパスランキング</h4>${topBy(P.league, "kp", 5).map((p) => plRow(p, (p.s.kp || 0) + "回")).join("")}</div>
      ${S.pos === "gk" ? `<div><h4>🧱 無失点ランキング</h4>${topByF(P.league, (s) => s.cs || 0, 5, ["gk"]).map((p) => plRow(p, (p.s.cs || 0) + "試合")).join("")}</div>` : `<div><h4>🛡️ 守備貢献ランキング</h4>${topByF(P.league, defAct, 5).map((p) => plRow(p, defAct(p.s) + "回")).join("")}</div>`}</div>
    <div class="ss-card rvc"><h4>⚔️ ライバル ${esc(rv.name)}</h4>
      <div>${LEAGUES[rvp.l].flag} ${esc(rvp.c)} （${rankOf(rvp.c)}位） · ${rs.ap}試合 · ⚽ ${rs.g} · 🅰️ ${rs.a} · 平均 ${rs.avg ? rs.avg.toFixed(2) : "-"}<br/>
      ${rvAwards.length ? rvAwards.map((a) => `<span class="aw rv">${a}</span>`).join(" ") : "<small>受賞なし</small>"}</div>
      ${contribHTML(rvp)}
      <div class="ss-vs">${impVerdict}</div><p class="small">活躍スコア＝平均採点＋ポジション別のゴール・アシスト、キーパス、守備貢献（1試合あたり）</p></div>
    <div class="ss-card"><h4>🌍 世界のサッカー</h4>${TOP_LEAGUES.filter((l) => l.id !== P.league).map(awLine).join("")}${cupLine}</div>
    <div class="ss-card"><h4>🔁 昇格・降格</h4>${promoPreview().map((x) => `<div class="small">${LEAGUES[x.lg].flag} ⬆️ ${x.up.map((n) => `<b class="${n === P.club ? "me-t" : ""}">${esc(n)}</b>`).join(", ")} · ⬇️ ${x.down.map((n) => `<b class="${n === P.club ? "me-t" : ""}">${esc(n)}</b>`).join(", ")}</div>`).join("")}</div>
    <div class="ss-card"><h4>🏅 バロンドールランキング</h4>
      ${cands.slice(0, 5).map((c, i) => `<div class="bl ${c.id === "me" ? "me" : c.id === "rv" ? "rv" : ""}"><span>${i + 1}</span><b>${NATIONS[c.nat].flag} <a class="pl" data-pid="${c.id}">${esc(c.name)}</a>${c.id === "rv" ? " ⚔️" : ""}</b><small>${esc(shortName(c.club))} ⚽${c.g} 🅰️${c.a}</small><em>${c.sc.toFixed(1)}</em></div>`).join("")}
      ${myB > 5 ? `<div class="bl me"><span>${myB}</span><b>${esc(S.name)}</b><small></small><em>${cands[myB - 1].sc.toFixed(1)}</em></div>` : ""}
      ${rvB > 5 ? `<div class="bl rv"><span>${rvB}</span><b>${esc(rv.name)} ⚔️</b><small></small><em>${cands[rvB - 1].sc.toFixed(1)}</em></div>` : ""}<button class="btn btn-ghost bf-btn" id="bf-open">${T("📐 計算式を見る（1位 vs 自分）", "📐 See the formula (1st vs me)")}</button></div>`;
  $("ss-av").appendChild(avatarCanvas(S.look, P.kit, 56, { mood: awards.length ? "joy" : undefined }));
  const bfB = $("bf-open"); if (bfB) bfB.onclick = openBallonInfo;
  bindPlayerLinks($("ss-body"));
  if (awards.some((a) => a.k === "ballon")) { Sfx.goal(); if (Sfx.fanfare) Sfx.fanfare(); }
  addLog(`📋 ${P.season}シーズン目 ${rank}位 · ⚽${P.s.g} 🅰️${P.s.a}${awards.length ? " · " + awards.map((a) => a.name).join(", ") : ""}`);
  archiveSeason(P.season);
  S.ssDone = P.season; save();

  const canRetire = S.age >= 31, mustRetire = S.age >= 36;
  const wcNext = P.season % 4 === 0;
  $("ss-acts").innerHTML = mustRetire ? `<button class="btn btn-primary" id="ss-retire">🎓 引退セレモニーへ</button>`
    : `<button class="btn btn-primary" id="ss-next">${wcNext ? "🌍 ワールドカップへ →" : "💼 移籍市場 →"}</button>${canRetire ? `<button class="btn btn-ghost" id="ss-retire">🎓 ここで引退する</button>` : ""}`;
  if (typeof shareSeason === "function") { const sb = document.createElement("button"); sb.className = "btn btn-ghost"; sb.textContent = T("📣 今シーズンを自慢する", "📣 Share this season"); sb.onclick = shareSeason; $("ss-acts").appendChild(sb); }
  const choice = await new Promise((res) => {
    const n = $("ss-next"); if (n) n.onclick = () => res("next");
    const r = $("ss-retire"); if (r) r.onclick = () => res("retire");
  });
  if (choice !== "retire" && !seasonAd(P.season) && typeof instOffer === "function") await instOffer();   // 📲 설치 권유 (광고가 나오는 시즌에는 안 띄워요)
  if (choice !== "retire") await loadingOn(wcNext ? "ワールドカップ準備中" : "移籍市場オープン中");
  if (typeof adNext === "function" && seasonAd(P.season)) await adNext("season_end");
  if (choice === "retire") return retire();
  if (wcNext) { await loadingOn("ワールドカップ準備中"); await worldCup(); }
  await loadingOn("移籍市場オープン中");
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
  const G = (e) => `${e.g}${T("ゴール", e.g === 1 ? " goal" : " goals")}`, A = (e) => `${e.a}${T("アシスト", e.a === 1 ? " assist" : " assists")}`, R = (e) => `${T("評価", "Rating")} ${e.avg.toFixed(1)}`;
  const line = (e) => [R(e), e.g ? G(e) : "", e.a ? A(e) : ""].filter(Boolean).join(" · ");
  const out = [], add = (k, em, name, rec, w, e, txt) => { if (e) out.push({ k, em, name, rec, w, id: e.id, n: e.n, nat: e.nat, txt: txt(e) }); };
  add("mvp", "🏅", T("大会MVP", "Tournament MVP"), T("ワールドカップ大会MVP", "WC MVP"), 25, top(all.filter((e) => e.m >= 4), sc), line);
  add("boot", "👟", T("得点王", "Golden Boot"), T("ワールドカップ得点王", "WC Golden Boot"), 20, top(all.filter((e) => e.g), (e) => e.g, (e) => e.a, (e) => e.avg), G);
  add("ast", "🎯", T("アシスト王", "Top Assists"), T("ワールドカップアシスト王", "WC Top Assists"), 15, top(all.filter((e) => e.a), (e) => e.a, (e) => e.g, (e) => e.avg), A);
  add("gk", "🧤", T("最優秀GK", "Golden Glove"), T("ワールドカップ最優秀GK", "WC Golden Glove"), 15, top(all.filter((e) => e.r === "gk" && e.m >= 4), (e) => sc(e) + e.cs), (e) => `${R(e)} · ${e.cs}${T("試合無失点", e.cs === 1 ? " clean sheet" : " clean sheets")}`);
  add("yp", "🌱", T("最優秀若手", "Young Player"), T("ワールドカップ最優秀若手", "WC Young Player"), 10, top(all.filter((e) => e.ag <= 21 && e.m >= 3), sc), (e) => `${T("", "Age ")}${e.ag}${T("歳", "")} · ${line(e)}`);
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
  if (!run.g.length) await modal({ emoji: "🌍", title: `${year}シーズン目 ワールドカップ開幕`, wide: true, html: `<p>16か国が4つのグループに分かれて優勝を争います。各組2位までが準々決勝へ進みます。</p>
    ${groups.map((g, i) => `<div class="aw-row"><b>グループ${ABC[i]}</b> ${g.map((n) => `${NATIONS[n].flag} ${NATIONS[n].name} <small>(${Math.round(sq[n].str)})</small>`).join(" · ")}</div>`).join("")}
    <p class="small">${meIn ? `${MF} <b>${esc(S.name)}</b>が${NATIONS[MN].name}代表に選出！自分でプレーします。` : kr ? `${MT}代表には選ばれませんでした。結果を見守りましょう。` : `${NATIONS[MN].name}は出場できませんでした。`}</p>`,
    buttons: [{ label: "キックオフ", value: 1, cls: "btn-primary" }] });
  const tableOf = (g) => Object.fromEntries(g.map((n) => [n, { pts: 0, gd: 0, gf: 0, ga: 0, w: 0, d: 0, l: 0, p: 0 }]));
  const grpSort = (t) => Object.entries(t).sort((x, y) => y[1].pts - x[1].pts || y[1].gd - x[1].gd || y[1].gf - x[1].gf);
  const wcTable = (gi, done) => `<div class="wc-tb"><b>${ABC[gi]}${T("グループ", " Group")}</b><table class="tbl"><tr><th>#</th><th></th><th>${T("試合", "P")}</th><th>${T("勝", "W")}</th><th>${T("分", "D")}</th><th>${T("敗", "L")}</th><th>${T("得失", "GD")}</th><th>${T("勝点", "Pts")}</th></tr>${grpSort(TB[gi]).map(([n, x], i) => `<tr class="${n === MN ? "me" : ""} ${done && i < 2 ? "z-pro" : ""}"><td>${i + 1}</td><td>${NATIONS[n].flag} ${NATIONS[n].name}</td><td>${x.p}</td><td>${x.w}</td><td>${x.d}</td><td>${x.l}</td><td>${x.gd > 0 ? "+" : ""}${x.gd}</td><td><b>${x.pts}</b></td></tr>`).join("")}</table></div>`;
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
      ({ res, r, m: mm } = await matchFlow({ title: `🌍 ワールドカップ ${stage}`, sub: `${NATIONS[a].flag} ${NATIONS[a].name} vs ${NATIONS[b].flag} ${NATIONS[b].name}`, mine: krIsA ? A : B, opp: krIsA ? B : A, mySide: krIsA ? "home" : "away" }));
    } else { res = playAI(A, B); mm = res.m; }
    let win = res.hg > res.ag ? a : res.ag > res.hg ? b : null, pk = "";
    if (!win && mustWin) {
      const hOn = onAt90(mm.H), aOn = onAt90(mm.A);
      let so;
      if (mine) { const s = await shootoutUI(krIsA ? hOn : aOn, krIsA ? aOn : hOn, NATIONS[MN].name, NATIONS[krIsA ? b : a].name); so = krIsA ? s : { aWin: !s.aWin, a: s.b, b: s.a }; }
      else so = shootoutAuto(hOn, aOn);
      win = so.aWin ? a : b; pk = ` (PK戦 ${so.a}:${so.b})`;
    }
    const out = { a, b, hg: res.hg, ag: res.ag, win, pk };
    if (mine) {
      S.career.caps = (S.career.caps || 0) + (r.played ? 1 : 0);
      S.career.wcG = (S.career.wcG || 0) + r.goals;
      const lines = applyMatch(r, { prestige: 3, big: 2, wc: true, won: win === MN });
      lines.push(win === MN ? `${MT}の勝利！` : win ? "💧 敗戦" : "🤝 引き分け");
      rec(res, out);
      if (gi != null) { const was = TB[gi]; TB[gi] = JSON.parse(JSON.stringify(was)); recG(gi, out); lines.push(wcTable(gi)); TB[gi] = was; }
      await showResult(r, lines, "続ける");
    } else rec(res, out);
    return out;
  };
  const gm = [[], [], [], []];
  for (let gi = 0; gi < 4; gi++) {
    const g = groups[gi];
    for (const [i, j] of [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]]) {
      const m = await play(g[i], g[j], `グループ${ABC[gi]}`, false, gi);
      recG(gi, m);
      gm[gi].push(m);
    }
  }
  const adv = TB.map((t) => grpSort(t).slice(0, 2).map((x) => x[0]));
  const krQ = adv.flat().includes(MN), koRow = ([a, b], m) => `<div class="aw-row ${a === MN || b === MN ? "wc-me" : ""}">${NATIONS[a].flag} ${NATIONS[a].name} <b>${m ? `${m.hg} : ${m.ag}` : "vs"}</b> ${NATIONS[b].flag} ${NATIONS[b].name}${m && m.pk ? `<small>${m.pk}</small>` : ""}</div>`;
  const krOut = groups.flat().includes(MN) ? (krQ ? T(`${MT}、準々決勝進出！`, `${MT} reach the quarter-finals!`) : T(`${MT}、グループステージ敗退`, `${MT} out in the group stage`)) : "";
  // 8강 대진: 같은 조 두 나라는 결승에서만 다시 만나요
  const QF = [[adv[0][0], adv[1][1]], [adv[2][0], adv[3][1]], [adv[1][0], adv[0][1]], [adv[3][0], adv[2][1]]];
  const koFrom = groups.length * 6;
  if (run.g.length <= koFrom) {
    await modal({ emoji: "🌍", title: T(`${year}シーズン ワールドカップ グループステージ結果`, `Season ${year} World Cup group stage`), wide: true, html: `${groups.map((_, i) => wcTable(i, true)).join("")}<p class="small">${T("各組2位までが準々決勝へ（緑の行）", "Top 2 of each group reach the quarter-finals (green)")}${krOut ? "<br/>" + krOut : ""}</p>`, buttons: [{ label: T("準々決勝の組み合わせ", "See the quarter-finals"), value: 1, cls: "btn-primary" }] });
    await modal({ emoji: "🌍", title: T(`${year}シーズン ワールドカップ 準々決勝`, `Season ${year} World Cup quarter-finals`), wide: true, html: `${QF.map((x) => koRow(x)).join("")}${krQ ? `<p class="small">${krOut}</p>` : ""}`, buttons: [{ label: T("準々決勝へ", "Start the quarter-finals"), value: 1, cls: "btn-primary" }] });
  }
  const qf = [];
  for (const [a, b] of QF) { const m = await play(a, b, "準々決勝", true); qf.push(m); }
  const SF = [[qf[0].win, qf[1].win], [qf[2].win, qf[3].win]], krS = SF.flat().includes(MN);
  if (run.g.length <= koFrom + 4) await modal({ emoji: "🌍", title: T(`${year}シーズン ワールドカップ 準々決勝結果`, `Season ${year} World Cup quarter-final results`), wide: true, html: `${qf.map((m) => koRow([m.a, m.b], m)).join("")}<p class="label">${T("準決勝の組み合わせ", "Semi-final fixtures")}</p>${SF.map((x) => koRow(x)).join("")}${krQ ? `<p class="small">${krS ? T(`${MT}、準決勝進出！`, `${MT} reach the semi-finals!`) : T(`${MT}、準々決勝敗退`, `${MT} out in the quarter-finals`)}</p>` : ""}`, buttons: [{ label: T("準決勝へ", "To the semis"), value: 1, cls: "btn-primary" }] });
  const sf1 = await play(...SF[0], "準決勝", true), sf2 = await play(...SF[1], "準決勝", true);
  const fin = await play(sf1.win, sf2.win, "決勝", true);
  const champ = fin.win;
  const wcGoals = { ...scorer };
  S.wcWinner = { nat: champ, runner: champ === fin.a ? fin.b : fin.a, season: year + 1, goals: wcGoals };
  delete S.wcRun;
  const topId = Object.keys(scorer).sort((x, y) => scorer[y] - scorer[x])[0];
  const aws = run.st ? wcAwards(run.st, champ, S.wcWinner.runner) : topId ? [{ k: "boot", em: "👟", name: T("得点王", "Golden Boot"), rec: T("ワールドカップ得点王", "WC Golden Boot"), w: 20, id: topId, n: run.sn[topId], nat: "", txt: `${scorer[topId]}${T("ゴール", " goals")}` }] : [];
  const boot = aws.find((x) => x.k === "boot");
  news(`🌍 ワールドカップ優勝：${NATIONS[champ].flag} ${NATIONS[champ].name}! 得点王 ${boot ? boot.n + " " + scorer[boot.id] + "ゴール" : "-"}`);
  const krRes = krQ ? (krS ? ([sf1, sf2].some((m) => (m.a === MN || m.b === MN) && m.win === MN) ? (champ === MN ? "🏆 優勝" : "🥈 準優勝") : "準決勝") : "準々決勝") : groups.flat().includes(MN) ? "グループステージ敗退" : "出場なし";
  if (meIn) {
    S.career.wc = (S.career.wc || []).concat([`${year}シーズン ${krRes}`]);
    if (champ === MN) S.career.wcW = (S.career.wcW || []).concat([year]);
    if (champ === MN) { S.career.trophies.push(`${year}シーズン ワールドカップ`); S.career.awards.push(`${year}シーズン 🌍 ワールドカップ優勝`); S.career.awardScore = (S.career.awardScore || 0) + 60; S.fame += 60; }
    for (const x of aws) if (x.id === "me") { S.career.awards.push(`${year}シーズン 🌍 ${x.rec}`); S.career.awardScore = (S.career.awardScore || 0) + x.w; }
    addLog(`🌍 ワールドカップ ${NATIONS[MN].name} ${krRes}`);
  }
  const mRow = (m) => `<div class="wc-m ${m.a === MN || m.b === MN ? "me" : ""}"><span class="${m.win === m.a ? "w" : ""}">${NATIONS[m.a].name} ${NATIONS[m.a].flag}</span><b>${m.hg} : ${m.ag}</b><span class="${m.win === m.b ? "w" : ""}">${NATIONS[m.b].flag} ${NATIONS[m.b].name}</span>${m.pk ? `<small>${m.pk.trim()}</small>` : ""}</div>`;
  const wcResult = `<div class="wc-res"><p class="label">${T("大会表彰", "Awards")}</p>${aws.map((x) => `<div class="wc-aw ${x.id === "me" ? "me" : ""}"><span>${x.em} ${x.name}</span><div><b>${x.nat ? NATIONS[x.nat].flag + " " : ""}${esc(x.n)}</b><small>${x.txt}</small></div></div>`).join("")}
    <p class="label">${T("決勝", "Final")}</p>${mRow(fin)}<p class="label">${T("準決勝", "Semi-finals")}</p>${[sf1, sf2].map(mRow).join("")}<p class="label">${T("準々決勝", "Quarter-finals")}</p>${qf.map(mRow).join("")}
    <p class="label">${T("グループリーグ（タップで開く）", "Group stage (tap to open)")}</p>${groups.map((g, i) => `<details class="wc-g"><summary>${T(ABC[i] + "組", "Group " + ABC[i])} <span>${adv[i].map((n) => `${NATIONS[n].flag} ${NATIONS[n].name}`).join(" · ")}</span></summary>${wcTable(i, true)}${gm[i].map(mRow).join("")}</details>`).join("")}</div>`;
  await modal({ emoji: "🌍", title: `ワールドカップ優勝：${NATIONS[champ].flag} ${NATIONS[champ].name}`, wide: true, img: "assets/ceremony.webp",
    html: (meIn && champ === MN ? `<p class="wc-fame"><b>${T("⭐ 名声 +60", "⭐ Fame +60")}</b></p>` : "") + `<p class="wc-my">${MT} <b>${krRes}</b></p>` + wcResult,
    buttons: [{ label: "移籍市場へ", value: 1, cls: "btn-primary" }] });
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
    decl.push("年齢とともにスピードとスタミナが落ちました");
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
    addLog(upL ? `⬆️ ${P.club}、${LEAGUES[P.league].name}に昇格！` : `⬇️ ${P.club}、${LEAGUES[P.league].name}に降格`);
    save();
    await modal({ emoji: upL ? "⬆️" : "⬇️", title: upL ? "1部昇格！" : "2部降格", html: upL
      ? `<p><b>${esc(P.club)}</b>が<b>${LEAGUES[P.league].flag} ${LEAGUES[P.league].name}</b>に昇格しました！<br/>もっと強いチームと戦います。名声 +8</p>`
      : `<p><b>${esc(P.club)}</b>が<b>${LEAGUES[P.league].flag} ${LEAGUES[P.league].name}</b>に降格しました。<br/>契約はそのままです。移籍市場で他チームのオファーを受けられます。</p>`,
      buttons: [{ label: "移籍市場へ", value: 1, cls: "btn-primary" }] });
    await loadingOn("移籍市場オープン中");
  } else save();
  if (S.contract && S.contract.club === P.club) S.contract.years--;
  S.osDone = P.season; save();
  }
  const ct = S.contract;
  const free = !ct || ct.club !== P.club || ct.years <= 0;
  const oldRv = S.rival.club;
  if (ROVR() > clubStr(S.rival.league, S.rival.club) + 3 || spotRace(S.rival.club, "rv").margin < -4) rivalPickClub();
  const rvMoved = oldRv !== S.rival.club;
  if (rvMoved) news(`🔁 ライバル ${S.rival.name}、${oldRv} → ${S.rival.club}`);
  const score = OVR() + (myAvg - 6.7) * 3 + Math.min(S.fame / 150, 4) + DIFF[S.diff || "normal"].offer;
  const offers = offerList(score + (S.flags.wantMove ? 1.5 : 0), { exclude: P.club, agent: G("agent") > 0, transfer: true }).filter((o) => o.gulf || o.str >= clubStr(P.league, P.club) - 2 || P.lastBench);
  if (S.rival.club !== P.club && !offers.find((o) => o.club === S.rival.club) && Math.abs(clubStr(S.rival.league, S.rival.club) - score) < 7 && Math.random() < .6) {
    const c = clubData(S.rival.league, S.rival.club); offers.push({ league: S.rival.league, club: c[0], str: clubStr(S.rival.league, c[0]), kit: [c[2], c[3]] });
  }
  derbyOffer(offers, score);
  const bigs = bigOffers(offers, free); offers.push(...bigs);
  await tip("t-transfer", "シーズンが終わると<b>移籍オファー</b>が届きます。オファーごとに、そのチームの順位、同じポジションのライバル、スタメン確率が見られます。<br/>AI選手たちも毎オフシーズン実際に移籍し、引退し、新人が加わります。📰 ニュースで確認できます。");
  const market = {
    title: "💼 移籍市場",
    hint: `${decl.length ? "⏳ " + decl.join(", ") + "<br/>" : ""}${free ? "📝 <b>契約満了！</b>自由に移籍するか、契約更新できます。<br/>" : `✍️ 契約残り${ct.years}年 · 移籍にはクラブの同意が必要です。<br/>`}現在 ${LEAGUES[P.league].flag} <b>${esc(P.club)}</b> （戦力 ${Math.round(clubStr(P.league, P.club))}, スタメン確率 ${Math.round(starterProb(P.club) * 100)}%） · 総合 ${OVR()} · 市場価値 ${fmtMV(marketValue(W.p.me))}<br/>${rvMoved ? `📰 ライバル ${esc(S.rival.name)}、<b>${esc(S.rival.club)}</b>へ移籍！` : `ライバル ${esc(josa(S.rival.name, "은/는"))}は${esc(S.rival.club)}に残ります。`}`,
    offers, stay: free ? `✍️ ${P.club}と契約更新の交渉` : `🤝 ${P.club}に残る（契約残り${ct.years}年）`,
  };
  let blocked = false, choice;
  do choice = await offerScreen(market); while (choice && !(await derbyAsk(choice)));
  if (choice && !free && Math.random() >= releaseChance(choice)) {
    addLog(`⛔ ${P.club}が${choice.club}への移籍を拒否しました`);
    await modal({ emoji: "⛔", title: "移籍不成立", html: `<p><b>${esc(P.club)}</b>が移籍に同意しませんでした。<br/>契約が${ct.years}年残っています。</p>`, buttons: [{ label: "OK", value: 1, cls: "btn-primary" }] });
    pushSig("transferblocked", { club: choice.club });
    choice = null; blocked = true;
  }
  if (choice) {
    const from = P.club, fee = choice.big ? bigFee() : marketValue(W.p.me), paid = !free ? `（移籍金 ${fmtMV(fee)}）` : "（フリー移籍）";
    if (choice.gulf) choice.floor = 2 * curSalary();   // 옮기기 전 수당 기준 2배를 계약까지 그대로
    if (!free) { investorTopUp(choice, fee); payFee(choice.club, from, fee); }
    joinClub(choice); addLog(`💼 ${LEAGUES[choice.league].flag} ${choice.club}へ移籍！${paid}`); news(`🔁 ${S.name}、${from} → ${choice.club} 移籍${paid}` + (!free ? T(` · 移籍金は${from}のクラブ資金から`, ` · fee goes to ${from}`) : "")); S.fame += 5;
    const ctN = await negotiate(choice, `✍️ ${esc(choice.club)} 入団交渉`);
    signBonus(fee, free, ctN);
    if (choice.big) S.contract.big = 1;
    const dm = derbyMove(from, choice.club);
    if (choice.big || !dm) pushSig(choice.big ? "bigfirst" : "newclub");
  } else if (free) await negotiate({ league: P.league, club: P.club, str: clubStr(P.league, P.club) }, `✍️ ${esc(P.club)} 契約更新の交渉`);
  if (bigs.length && !choice && !blocked) pushSig("bigfans", { club: bigs[0].club });
  S.flags.wantMove = false; S.flags.renewWill = false;
  if (rvMoved) addLog(`📰 ライバル ${S.rival.name}、${S.rival.club}へ移籍`);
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
function zoneLegend(lgId) { const l = LEAGUES[lgId]; if (l.down == null && l.up == null) return `<p class="small zone-lg">${T("昇降格なし、年俸は最高、バロンドールの評価は不利", "No promotion or relegation · top pay, low Ballon d'Or score")}</p>`; return `<p class="small zone-lg">${l.down != null ? `<i class="z-rel"></i> 降格圏（${LEAGUES[l.down].name}）` : `<i class="z-pro"></i> 昇格圏（${LEAGUES[l.up].name}）`}</p>`; }
function openLeague(lgId = S.pro && S.pro.league, tab = "table") {
  if (!S.lgs || !S.lgs[lgId]) return;   // 프로 데뷔 전(유스) 저장에는 리그 표가 없어요
  const cur = LEAGUES[lgId], top = cur.div === 2 ? LEAGUES[cur.up] : cur;
  const lgBtns = TOP_LEAGUES.map((l) => { const t = cur.div === 2 && l.down != null ? LEAGUES[l.down] : l; return `<button class="${l.id === top.id ? "on" : ""}" data-lg="${t.id}">${t.flag} ${t.name}</button>`; }).join("");
  const divBtns = top.down != null ? `<div class="seg lg-div"><button class="${cur.div === 1 ? "on" : ""}" data-lg="${top.id}">1部</button><button class="${cur.div === 2 ? "on" : ""}" data-lg="${top.down}">2部</button></div>` : "";
  const tabs = [["table", "順位"], ["res", "結果"], ["g", "得点"], ["a", "アシスト"], ["rt", "採点"], ["kp", "キーパス"], ["pp", "パス%"], ["tc", "タックル"], ["cup", "大陸カップ"]].map(([k, n]) => `<button class="${k === tab ? "on" : ""}" data-tab="${k}">${n}</button>`).join("");
  let body;
  const pl = (p) => `<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>`;
  if (tab === "table") {
    body = `<table class="tbl"><tr><th>#</th><th>クラブ</th><th>試合</th><th>勝</th><th>分</th><th>敗</th><th>得失</th><th>勝点</th></tr>${sortedTable(lgId).map(([n, t], i) =>
      `<tr class="${n === S.pro.club ? "me" : n === W.p.rv.c ? "rv" : ""} ${zoneCls(lgId, i)}"><td>${i + 1}</td><td><a class="pl" data-club="${esc(n)}">${crestHTML(n, 14)} ${esc(n)}</a></td><td>${t.p}</td><td>${t.w}</td><td>${t.d}</td><td>${t.l}</td><td>${t.gf - t.ga}</td><td><b>${t.pts}</b></td></tr>`).join("")}</table>`;
    body += zoneLegend(lgId);
  } else if (tab === "res") {
    const rs = S.lgs[lgId].res.slice(-5);
    body = rs.length ? rs.map((x) => `<div class="rep"><div>${crestHTML(x.h, 16)} <b>${esc(x.h)}</b> <em>${x.hg}:${x.ag}</em> <b>${esc(x.a)}</b> ${crestHTML(x.a, 16)}</div><small>${x.g.map((g) => `${g[0]}' ${esc(g[2])}${g[3] ? ` (${esc(g[3])})` : ""}`).join(" · ") || "得点なし"}${x.mom ? ` · ⭐ ${esc(x.mom[0])} ${x.mom[1]}` : ""}${(x.rc || []).map((c) => ` · ${c[2] === "inj" ? "🚑" : "🟥"} ${esc(c[1])} ${c[0]}'`).join("")}${x.ts ? `<br/>支配率 ${x.ts[0]}:${100 - x.ts[0]} · シュート ${x.ts[1]}(${x.ts[2]}):${x.ts[4]}(${x.ts[5]}) · xG ${x.ts[3]}:${x.ts[6]} · パス ${x.ts[7]}%:${x.ts[8]}%` : ""}</small></div>`).join("") : "<p>まだ試合がありません。</p>";
  } else if (tab === "cup") {
    body = Object.entries(S.cups).map(([k, c]) => `<div class="ss-card"><h4>${CUPS[k].emoji} ${CUPS[k].name}</h4><div class="small">出場：${c.teams.map(esc).join(", ")}</div>${c.log.map((l) => `<div class="small">${esc(l)}</div>`).join("") || `<div class="small">第${CUPS[k].at[0]}節のあとに開幕します</div>`}${c.winner ? `<div>🏆 <b>${esc(c.winner)}</b></div>` : c.alive.length > 1 ? `<div class="small">勝ち残り：${c.alive.map(esc).join(", ")}</div>` : ""}</div>`).join("");
  } else {
    const list = topBy(lgId, tab, 15);
    const extra = { kp: ["キーパス", (p) => p.s.kp || 0], pp: ["パス%", (p) => passPct(p.s) + "%"], tc: ["タックル", (p) => `${p.s.tc || 0}/${p.s.ta || 0}`] }[tab];
    body = list.length ? `<table class="tbl"><tr><th>#</th><th>選手</th><th>クラブ</th><th>試合</th><th>⚽</th><th>🅰️</th>${extra ? `<th>${extra[0]}</th>` : ""}<th>採点</th></tr>${list.map((p, i) =>
      `<tr class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><td>${i + 1}</td><td>${NATIONS[p.nat].flag}${pl(p)}${p.id === "rv" ? "⚔️" : ""}</td><td>${esc(shortName(p.c))}</td><td>${p.s.ap}</td><td>${p.s.g}</td><td>${p.s.a}</td>${extra ? `<td><b>${extra[1](p)}</b></td>` : ""}<td>${pAvg(p).toFixed(2)}</td></tr>`).join("")}</table>` : "<p>まだ記録がありません。</p>";
  }
  const p = modal({ title: "🏆 世界のサッカー", wide: true, html: `${divBtns}<div class="seg wrap lg-seg">${lgBtns}</div><div class="seg wrap lg-seg">${tabs}</div><div class="lg-body">${body}</div>`, buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }] });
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
  items.push(`🩹 ${T("コンディション", "Condition")} ${Math.round(cond)}`);
  return `<div class="rd-chips">${items.map((x) => `<span>${x}</span>`).join("")}</div>`;
}
function openSquad(club = S.pro.club) {
  const order = ["gk", "df", "mf", "wg", "fw"];
  const ps = clubPlayers(club).sort((a, b) => order.indexOf(a.r) - order.indexOf(b.r) || pOvr(b) - pOvr(a));
  const xi = bestXI(ps, false, formOf(club));
  const race = club === S.pro.club ? spotRace(club) : null;
  modal({
    title: `${crestHTML(club, 30)} ${esc(club)}`, wide: true,
    html: `<p class="small coach">${coachLine(club)} · <span class="nw">💰 ${T("クラブ資金", "Club funds")} ${fmtFund(clubFund(club))}</span></p>${derbyLine(club)}${formationHTML(club, xi)}${race ? `<p class="small">${race.slots ? `${ROLE_KO[S.pos]}枠 ${race.slots}` : `⚠️ ${race.form}には${ROLE_KO[S.pos]}の枠がありません`} · スタメン確率 <b>${Math.round(race.p * 100)}%</b>${race.kth ? ` · 超えるべき相手 <b>${esc(race.kth.n)} ${Math.round(pOvr(race.kth))}</b>` : ""}</p>` : `<p class="small">${LEAGUES[W.c[club].l].flag} ${LEAGUES[W.c[club].l].name} ${rankOf(club)}位</p>`}
      <div class="tbl-x"><table class="tbl"><tr><th>位置</th><th>選手</th><th>年齢</th><th>能力</th><th>試合</th><th>⚽</th><th>🅰️</th><th>採点</th></tr>${ps.map((p) =>
        `<tr class="${p.id === "me" ? "me" : p.id === "rv" ? "rv" : ""}"><td>${ROLE_KO[p.r]}${xi.includes(p) ? (xi.roles[xi.indexOf(p)] !== p.r ? `→${ROLE_KO[xi.roles[xi.indexOf(p)]]}` : subOk(p) ? `<small>·${SUB_SHORT[p.sr]}</small>` : "") : " <small>控え</small>"}</td><td><small>${p.id === "me" ? S.look.number : p.id === "rv" ? S.rival.look.number : p.no || ""}</small> ${NATIONS[p.nat].flag}<a class="pl" data-pid="${p.id}">${esc(p.n)}</a>${p.inj > 0 ? " 🚑" : ""}</td><td>${ageOf(p)}</td><td><b>${Math.round(pOvr(p))}</b></td><td>${p.s.ap}</td><td>${p.s.g}</td><td>${p.s.a}</td><td>${p.s.ap ? pAvg(p).toFixed(1) : "-"}</td></tr>`).join("")}</table></div>`,
    buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }],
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
    html: `<p class="small">${ROLE_KO[p.r]} · ${ageOf(p)}歳 · ${NATIONS[p.nat].name} · ${p.c ? `<a class="pl" data-club="${esc(p.c)}">${crestHTML(p.c, 14)} ${esc(p.c)}</a>` : "無所属"} · 総合 <b>${Math.round(pOvr(p))}</b> · 市場価値 <b>${fmtMV(marketValue(p))}</b>${p.inj > 0 ? ` · 🚑 ケガ ${p.inj}試合` : ""}</p>
      <div class="roll">${STATS.map((s) => { const t5 = id === "rv" ? S.rival.talent[s.key] === 5 : (aiEnsure(p), aiTal(p, STAT_KEYS.indexOf(s.key)) === 5); return `<div><span>${s.emoji} ${s.name}</span><b class="${st[s.key] > 99 ? "over" : ""}">${Math.round(st[s.key])}</b><i class="${t5 ? "t5" : ""}">${id === "rv" ? talentStr(s.key, S.rival.talent[s.key], trOf(s.key, S.rival)) : aiTalentStr(p, s.key)}</i></div>`; }).join("")}</div>
      ${p.s.ap ? `<p class="label">今シーズンの${roleName(p)}主な貢献</p>${contribHTML(p)}<p class="label">今シーズン詳細</p>${seasonStatHTML(p.s, p.r)}` : ""}
      <table class="tbl"><tr><th>シーズン</th><th>クラブ</th><th>試合</th><th>⚽</th><th>🅰️</th><th>パス%</th><th>キーパス</th><th>採点</th></tr>${hist.slice().reverse().map((h) => `<tr><td>${h.y}${h.now ? "*" : ""}</td><td>${esc(shortName(h.c))}</td><td>${h.ap}</td><td>${h.g}</td><td>${h.a}</td><td>${h.now ? passPct(p.s) : h.pp ?? "-"}</td><td>${h.now ? p.s.kp || 0 : h.kp ?? "-"}</td><td>${h.r ? h.r.toFixed(2) : "-"}</td></tr>`).join("")}</table>
      <p class="small">通算 ⚽ ${hist.reduce((s, h) => s + h.g, 0)} · 🅰️ ${hist.reduce((s, h) => s + h.a, 0)}（記録保存以降）</p>`,
    buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }],
  });
  setTimeout(() => document.querySelectorAll("#modal [data-club]").forEach((a) => a.onclick = () => { $("modal").hidden = true; openSquad(a.dataset.club); }), 0);
}
function openNews() {
  modal({ title: "📰 サッカーニュース", wide: true, html: `<div class="news-list">${(S.news || []).map((n) => `<div><small>${n.t}</small> ${esc(n.m)}</div>`).join("") || "<p>まだニュースがありません。</p>"}</div>`, buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }] });
}

/* ---------- 은퇴 / 선수 카드 ---------- */
/* 명예의 전당 점수: 난이도 배율 (쉬움 ×0.8, 보통 ×1, 어려움 ×1.2) */
/* 전설 칭호를 달고 은퇴한 기록은 금색으로 (칭호 id는 상세 d.ti, v2.14.0부터) */
function hofTtlCls(e) { let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } return d && typeof d.ti === "string" && typeof ttlLg === "function" ? ttlLg(d.ti) : ""; }
function hofTtl(e) { if (e && e.ttl) return e.ttl; let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } return (d && d.ttl) || ""; }
/* 2세 표시: 은퇴 기록 상세 d.gen (v2.18.0부터, 예전 기록에는 없어요) */
function hofGen(e) { let d = e && e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } } const g = Math.floor(Number(d && d.gen)); const nm = T(`${g}世`, `Gen ${g}`); return g >= 2 && g < 100 ? '<i class="hgen">👨‍👦 ' + nm + "</i> " : ""; }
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
  if (typeof hofSubmit === "function") hofSubmit(entry).then((ok) => ok && toast("🌍 世界の殿堂に登録されました！", 3000));
  if (Sfx.fanfare) Sfx.fanfare();
  { const top = STAT_KEYS.slice().sort((a, b) => S.stats[b] - S.stats[a])[0];
    try { localStorage.removeItem(HEIR_KEY); if ((S.gen || 1) < 2) localStorage.setItem(HEIR_KEY, JSON.stringify({ name: S.name, nat: myNat(), score: sc, grade, pos: S.pos, look: S.look, top, money: Math.round(S.money || 0), ballon: S.career.ballon, gen: S.gen || 1, date: entry.date })); } catch {} }
  save();
  show("scr-end");
  if (!$("b-heir")) { const b = document.createElement("button"); b.id = "b-heir"; b.className = "btn btn-primary"; $("b-again").parentNode.insertBefore(b, $("b-again")); b.onclick = startHeir; }
  $("b-heir").innerHTML = T(`👶 2世でつづける <small>${esc(S.name)}の才能と財産を受け継ぎます</small><small>財産は税金10%を引いた額、2世まで</small>`, `👶 Continue as your child <small>Inherit ${esc(S.name)}’s talent and money</small><small>10% tax on money, second generation only</small>`);
  // 버튼은 한 번 만들면 화면에 남아서, 은퇴할 때마다 보일지 다시 정해요 (2세까지만)
  if (!$("heir-end")) { const p = document.createElement("p"); p.id = "heir-end"; p.className = "small"; $("b-again").parentNode.insertBefore(p, $("b-again")); }
  $("b-heir").hidden = !heirRd();
  $("heir-end").hidden = (S.gen || 1) < 2;
  $("heir-end").textContent = T("受け継げるのは2世までです。新しい選手を育てて引退すると、また2世を始められます。", "The family line ends with the second generation. Retire a new player to pass the torch again.");
  const rv = S.rival;
  const cmp = S.career.g + S.career.a - (rv.career.g + rv.career.a);
  $("end-body").innerHTML = `<div class="end-hero">${S.title && S.title !== "worldno1" && typeof titleName === "function" ? `<p class="ttl-end${ttlLg(S.title)}">${titleName(S.title)}</p>` : ""}<p>${esc(S.name)}、${S.age}歳。${S.career.apps}試合の旅を終え、スパイクを脱ぎました。</p></div>
    <canvas id="card" width="540" height="820"></canvas>
    <div class="end-rv"><b>⚔️ ライバルとの結末</b><p>${rivalEnding()}</p>
      <div>通算 自分 ⚽${S.career.g} 🅰️${S.career.a} 🏅${S.career.ballon} · ${esc(rv.name)} ⚽${rv.career.g} 🅰️${rv.career.a} 🏅${rv.career.ballon}</div>
      <div>直接対決 ${S.h2h.w}勝 ${S.h2h.d}分 ${S.h2h.l}敗 · ${cmp > 0 ? "攻撃ポイントは自分が上回りました" : cmp < 0 ? "攻撃ポイントはライバルが上回りました" : "攻撃ポイントは互角"}</div></div>
    <div class="end-list"><b>🏆 キャリア</b>${S.career.awards.slice(-12).map((t) => `<div>${t}</div>`).join("") || "<div>-</div>"}</div>`;
  drawCard($("card"), entry);
  $("b-share").onclick = shareCard;
}
function rivalEnding() {
  const rel = S.rival.rel, n = esc(S.rival.name);
  if (rel >= 40) return `引退セレモニーの日、${josa(n, "이/가")}が花束を持って来てくれました。「お前がいなかったら、俺もここまで来られなかった」2人はいつまでも笑い合いました。`;
  if (rel >= 10) return `${josa(n, "은/는")}はSNSに短く残しました。「最高のライバルへ。お疲れさま」敬意で終わったライバル関係でした。`;
  if (rel > -10) return `${josa(n, "과/와")}との競争は最後まで互角でした。記者たちは2人を、ひとつの時代の2つの顔として記憶しています。`;
  if (rel > -40) return `${josa(n, "은/는")}は引退の知らせに「やっと楽になるな」と答えました。最後まで張り合う仲でした。`;
  return `${josa(n, "과/와")}とは最後まで和解できませんでした。それでもファンは2人の対決をリーグ最高のダービーとして覚えています。`;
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
  ctx.fillText(`${e.apps}試合 · ⚽ ${e.g} · 🅰️ ${e.a} · 🏆 ${e.trophies} · 🏅 ${e.ballon}`, W / 2, 690);
  ctx.fillStyle = "#ff9a9a"; ctx.fillText(`⚔️ vs ${e.rival}  ${e.h2h.w}勝 ${e.h2h.d}分 ${e.h2h.l}敗`, W / 2, 730);
  ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.font = "18px Jua, sans-serif"; ctx.fillText("ザ・ウインガー2：ライバル", W / 2, 785);
}
async function shareCard() {
  const cv = $("card");
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  const file = new File([blob], "the-winger-card.png", { type: "image/png" });
  const text = `⚽ ${S.name} キャリア終了！ ${gradeOf(careerScore())} · ⚽${S.career.g} 🅰️${S.career.a} 🏅バロンドール ${S.career.ballon}回\n#ザウインガー2 ${location.href}`;
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return; }
  } catch {}
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "the-winger-card.png"; a.click();
  try { await navigator.clipboard.writeText(text); toast("カードを保存して結果の文をコピーしました"); } catch { toast("カードを保存しました"); }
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
    html: `<div class="rv-modal"><div id="rvm-av"></div><div><b>${t.mood} ${t.name}</b><br/>${ORIGINS[rv.origin].flag} ${ORIGINS[rv.origin].name} · ${POS[rv.pos].name} · ${rv.age}歳<br/>${rv.club ? `${LEAGUES[rv.league].flag} ${esc(rv.club)}` : ORIGINS[rv.origin].team}<br/>関係 ${relLabel(rv.rel)} （${rv.rel}）</div></div>
      <div class="cmp-head"><span>自分</span><span>能力値</span><span>ライバル</span></div>${rows}
      <div class="cmp-row tot"><b>${OVR()}</b><span>総合</span><b>${ROVR()}</b></div>
      <p class="small">直接対決 ${S.h2h.w}勝 ${S.h2h.d}分 ${S.h2h.l}敗${rv.career.g || rv.career.a ? ` · ライバル通算 ⚽${rv.career.g} 🅰️${rv.career.a}` : ""}${rv.career.ballon ? ` · 🏅${rv.career.ballon}` : ""}</p>
      <p class="small">💡 関係はイベントでの選択で変わります。関係が良いと一緒に練習しようと誘われ、引退セレモニーの結末も変わります。</p>`,
    buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }],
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
  const yRows = S.youth.apps ? `<p class="small">ユース ${S.youth.apps}試合 ⚽${S.youth.g} 🅰️${S.youth.a} · 優勝 ${S.youth.trophies}回 · 平均 ${avg(S.youth.ratings).toFixed(2)}</p>` : "";
  const rows = c.seasons.map((s) => `<tr><td>${s.season}</td><td>${esc(shortName(s.club))}</td><td>${s.rank}</td><td>${s.apps}</td><td>${s.g}</td><td>${s.a}</td>${isDef ? `<td>${s.tc ?? "-"}</td><td>${s.ic ?? "-"}</td><td>${S.pos === "gk" ? (s.sv ?? "-") : (s.cs ?? "-")}</td>` : `<td>${s.pp ?? "-"}</td><td>${s.kp ?? "-"}</td>`}<td>${s.avg ? s.avg.toFixed(2) : "-"}</td><td>${s.ballon}</td></tr>`).join("");
  modal({
    title: "📊 キャリア", wide: true,
    html: `${yRows}${rows ? `<table class="tbl"><tr><th>シーズン</th><th>クラブ</th><th>順位</th><th>試合</th><th>⚽</th><th>🅰️</th>${isDef ? `<th>${T("タックル", "Tkl")}</th><th>${T("インターセプト", "Int")}</th><th>${S.pos === "gk" ? T("セーブ", "Saves") : T("無失点", "CS")}</th>` : `<th>パス%</th><th>キーパス</th>`}<th>採点</th><th>バロン</th></tr>${rows}</table>` : "<p>まだプロの記録がありません。</p>"}
      ${S.phase === "pro" && W && W.p.me.s.ap ? `<p class="label">今シーズン詳細（リーグ）</p>${seasonStatHTML(W.p.me.s)}` : ""}
      <p class="label">通算記録（前シーズンまで）</p>
      <div class="mystats"><span><b>${c.apps}</b><small>試合</small></span><span><b>${c.g}</b><small>⚽ ゴール</small></span><span><b>${c.a}</b><small>🅰️ アシスト</small></span><span><b>${c.mom}</b><small>⭐ MOM</small></span>${isDef ? `<span><b>${DT.tc}</b><small>${T("🛡️ タックル", "🛡️ Tackles")}</small></span><span><b>${DT.ic}</b><small>${T("✂️ インターセプト", "✂️ Interceptions")}</small></span><span><b>${S.pos === "gk" ? DT.sv : DT.cs}</b><small>${S.pos === "gk" ? T("🧤 セーブ", "🧤 Saves") : T("🧱 無失点", "🧱 Clean sheets")}</small></span>` : ""}<span><b>${c.caps || 0}</b><small>${NATIONS[myNat()].flag} 国際Aマッチ · ${(c.ig || 0) + (c.wcG || 0)}ゴール</small></span><span><b class="fm">${fameGrade(S.fame).name}</b><small>名声</small></span></div>
      ${c.wc && c.wc.length ? `<div class="car-wc">${c.wc.map((w) => `<span>🌍 ${esc(w)}</span>`).join("")}</div>` : ""}
      ${c.awards.length ? `<p class="label">優勝と受賞</p>${awardsBySeason(c.awards.map((a) => [a]))}` : ""}
      ${S.phase === "pro" ? `<div class="car-score"><span>現在のキャリアスコア${DF().mult !== 1 ? `（難易度 ${DF().name} ×${DF().mult}）` : ""}</span><b>${careerScore()}</b><em>${gradeOf(careerScore())}</em></div>` : ""}`,
    buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }],
  });
}
/* 능력치 줄을 누르면: 숙련도와 재능 설명 */
function openMast(k) {
  const s = STATS.find((x) => x.key === k), have = (S.mast && S.mast[k]) || 0, need = mastNeed(k), star = S.talent[k], tr = trOf(k);
  const next = star < 5 ? `才能 ★${star + 1}` : TRANS_NAME[tr + 1];
  const tlBtn = S.shopOpen && typeof openTalentLab === "function" && tlOk(k) ? [{ label: T("🧬 才能開発プログラム", "🧬 Talent development"), value: "tl", cls: "btn-ghost" }] : [];
  const goTl = (v) => { if (v === "tl") openTalentLab(k); };
  if (star >= 5) return modal({ emoji: s.emoji, title: T(`${s.name} 超越`, `${s.name} breakthrough`),
    html: `<ul class="tip-list"><li>${T("現在の才能", "Talent")} <b>${talentStr(k)}</b>, ${T("能力値", "stat")} <b>${Math.round(S.stats[k])}</b> / ${T("最大", "max")} <b>${statCap(k)}</b></li>
      ${tr < 3 ? `<li>${T(`🌌 超越ゲージ <b>${Math.round(tgOf(k))}%</b> · 次の挑戦の成功率 <b>${transChance(k)}%</b>`, `🌌 Gauge <b>${Math.round(tgOf(k))}%</b> · next try <b>${transChance(k)}%</b>`)}</li>
      <li>${T(`才能★5で最大値に届くと、練習が<b>超越チャレンジ</b>になります。確率 = 基本${TR_BASE[tr]}% + 才能★ ${star}% + ゲージ × 0.1。失敗するたびにゲージがたまり、満タンになると次の挑戦は<b>確定成功</b>です（最大${TR_PITY[tr] + 1}回）。`, `With talent ★5 at max, training becomes a <b>breakthrough try</b>. Chance = base ${TR_BASE[tr]}% + talent ★ ${star}% + gauge × 0.1. Each fail fills the gauge; when full the next try <b>always succeeds</b> (at most ${TR_PITY[tr] + 1} tries).`)}</li>
      <li>${T("成功すると超越段階+1、最大値+2、能力値+1~2。疲労は通常練習の半分です。MOM・海外研修・才能開発プログラムでもゲージがたまります。", "Success: +1 tier, max +2, stat +1~2. Half the usual fatigue. MOM, training camps and the talent program also fill the gauge.")}</li>
      <li>${T(`🔥 <b>勝負チャレンジ</b>を選ぶと成功率が2倍（現在${boldCh(transChance(k))}%）ですが、失敗すると能力値が1下がり、練習でまた最大値まで戻す必要があります。ゲージは同じようにたまります。挑戦方法は練習ボタンの上で切り替えます。`, `🔥 A <b>bold try</b> doubles the odds (now ${boldCh(transChance(k))}%), but a fail drops the stat by 1, so you must train it back to max first. The gauge still fills. Switch modes above the training buttons.`)}</li>`
      : `<li>${T("🎯 超越III完成！この能力値の練習は<b>感覚トレーニング</b>になります。次の試合だけこの能力値が+5で計算されます（疲労半分）。", "🎯 Transcendence III complete! Training this stat is now <b>sharpness</b>: +5 to it for your next match only (half fatigue).")}</li>`}
      <li>${T("超越はⅠ~Ⅲまで。段階ごとに最大値が2ずつ上がって105まで伸び、年齢による低下も小さくなります。ライバルや世界の全選手も同じ確率ルールです。", "Tiers I-III raise the max by 2 each (up to 105) and slow aging decline. Your rival and every player use the same odds.")}</li></ul>`,
    buttons: [...tlBtn, { label: T("閉じる", "Close"), value: 1, cls: "btn-primary" }] }).then(goTl);
  modal({ emoji: s.emoji, title: `${s.name} 熟練度`,
    html: `<ul class="tip-list"><li>現在の才能 <b>${talentStr(k)}</b>、能力値 <b>${Math.round(S.stats[k])}</b> / 最大 <b>${statCap(k)}</b></li>
      <li>熟練度 <b>${need ? `${have} / ${need}` : "完成"}</b>${need ? ` · 満タンで <b>${next}</b>` : ""}</li>
      <li>この能力値を練習するほど熟練度がたまります。才能★5で最大値（99）なら、練習が🌌 超越チャレンジに変わります。★5になる前に最大値なら、熟練度が2倍たまる覚醒トレーニングです。MOM、海外研修、才能開発プログラムでも上がります。</li>
      <li>才能★が高いほど練習での伸びが大きく、最大値での超越成功率も上がります。超越（Ⅰ~Ⅲ）は段階ごとに最大値を2ずつ上げ、105まで伸びます。</li></ul>`,
    buttons: [...tlBtn, { label: "閉じる", value: 1, cls: "btn-primary" }] }).then(goTl);
}
function shortName(n) { return n.length > 10 ? n.slice(0, 10) + "…" : n; }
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
  if (removed) addLog(`🧹 同じシーズンが二重に記録されたもの${removed}件を整理しました`);
  S.dupFix = 1;
}
/* v2.19.2 전에 공동 득점왕인데 못 받은 상을 채워요. 시즌 기록의 리그 최다 골(lgTop)과 내 골이 같은데 👟가 없으면 지급 */
function fixTiedBoot() {
  const a = { name: "👟 得点王" };
  for (const s of S.career.seasons) {
    const i = LEAGUES.findIndex((l) => l.id === s.league);
    if (!s.lgTop || i < 0 || s.apps < 9 || s.g < 5 || s.g !== s.lgTop[i] || (s.awards || []).some((x) => x.includes("👟"))) continue;
    const w = 8 * LEAGUES[i].prestige, P = s;
    s.awards = [a.name, ...(s.awards || [])];
    S.career.awards.push(`${P.season}シーズン目 ${a.name}`);
    S.career.awardScore = (S.career.awardScore || 0) + w; S.fame += Math.round(w / 2);
    addLog(`👟 ${s.season}シーズン目の得点王（同点受賞）を遅れて受け取りました（${s.g}ゴール）`);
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
    title: "❓ ヘルプ", wide: true,
    html: `<div class="help">
      <p><b>🏋️ 練習とコンディション</b><br/>練習すると能力値↑コンディション↓。コンディションが50未満だと効率が落ち、30未満まで下がる練習はケガのリスクがあります。ボタンに危険度が表示されます。</p>
      <p><b>👔 監督の信頼 · ✍️ 契約</b><br/>試合の採点や選択で監督の信頼が上下し、スタメン争いに反映されます。監督が代わったり移籍したりすると、また積み上げ直しです。プロ契約には期間・出場給・契約解除金があり、契約中の移籍にはクラブの同意が必要です。契約が終わると契約更新かフリー移籍ができます。</p>
      <p><b>📡 さっき起きたこと</b><br/>ハットトリック、連敗、監督交代、決勝進出、ライバルのケガ、代表招集など、実際の試合や世界で起きたことが次のターンのイベントにつながります。</p>
      <p><b>🛍️ ショップ · ⭐ 名声ランク</b><br/>ギアは永続、専属スタッフはシーズンごとに維持費、消耗品はすぐ使います。寄付で名声が上がります。名声は無名 → 有望株 → … → サッカーアイコンのランクで表示されます。ランクが高いほど期待も大きく、不調やチームの負けで名声が下がります。リーグのレベルより高いランクは維持がより難しくなります。</p>
      <p><b>🎉 フィーバータイム · 📢 お知らせ · 🏛️ 世界の殿堂</b><br/>運営イベント期間中は画面上にフィーバーの帯が出て、練習・熟練度・名声・出場給にボーナスがつきます。お知らせはタイトル画面と📢ボタンから見られます。引退するとキャリアが世界の殿堂ランキングに載ります。</p>
      <p><b>🏆 ユース大会</b><br/>8チームが2組に分かれて総当たり戦を行い、各組1・2位が準決勝、決勝へ進みます。ライバルのチームとはグループステージ、準決勝、決勝のどこででも当たる可能性があります。</p>
      <p><b>☁️ セーブ</b><br/>毎試合の結果はすぐにセーブされ、クラウドにも自動でバックアップされます。⚙️ → ☁️で、8桁の引き継ぎコードを使って別の端末でつづきから遊んだり、Googleアカウントと連携したりできます。</p>
      <p><b>⭐ 才能 · 🧬 覚醒 · 🌌 超越</b><br/>星1つごとに練習での成長+15%（★1 0.85倍 ~ ★5 1.45倍）。能力値バーの下の紫のラインが熟練度です。練習（🔥バフ練習は2倍）、MOM、海外研修、才能開発プログラムでたまり、満タンで星+1。才能★5で能力値が最大値（99）なら、練習が🌌 超越チャレンジに変わります：確率で超越I~III（最大値+2ずつ、105まで）、失敗するほど水色のゲージがたまって確率が上がり、満タンで確定成功。超越IIIの後は🎯 感覚トレーニング（次の試合だけ+5）。ライバルや世界の全選手も同じルールで星が上がり、超越します（選手プロフィールで確認）。</p>
      <p><b>⚔️ ライバル</b><br/>ライバルも毎月成長します。大会の決勝、リーグでの直接対決、得点王、バロンドールで何度もぶつかります。イベントでの選択で関係が変わり、結末も変わります。</p>
      <p><b>🔥 勝負どころミニゲーム</b><br/>試合中、自分の選手が絡むチャンスが来たら自分で決めます。ポジションごとによく出るものが違います。</p>
      <ul>
        <li><b>⚽ シュート</b>（FW・WG）：9マスの中からキーパーと逆のコースを選び、パワーゲージを緑で止めます。強すぎるとバーの上、弱いと止められます。</li>
        <li><b>🏃 1対1の突破</b>（WG・FW）：DFの重心が片側に傾いた瞬間（赤い矢印）に、逆へ抜け出します。</li>
        <li><b>🎯 スルーパス</b>（MF）：走り込む味方3人のうち、オフサイドラインを越える前にフリーの味方をタップします。</li>
        <li><b>🛡️ タックル</b>（DF・MF）：相手がボールを大きく出した瞬間（緑）にタックル！早すぎるとファウルでイエローカードです。</li>
        <li><b>🥅 PK · PK戦</b>：チームでシュートが一番うまければ自分がキッカーです。カップ戦・決勝の引き分けはPK戦になります。</li>
      </ul>
      <p>能力値が高いほど判定ゾーンが広く、ゲージが遅くなります。🤖 オートにすると、AI選手と同じ確率で計算されます。</p>
      <p><b>🌍 サッカーの世界</b><br/>10か国の19リーグ、190クラブ3,040人が毎節実際に試合をします。シーズンが終わると1部の下位2チームと2部の上位2チームが入れ替わります。全試合が同じエンジンです：中盤の争いからチャンスが生まれ、シューター・パサー・DF・GKの実際の能力値で結果が決まります。選手たちは年を取り、成長し、移籍し、引退します。</p>
      <p><b>📅 プロ</b><br/>1シーズン${ROUNDS}節（ホーム・アウェイ）。同じポジションの仲間より活躍すればスタメンです。リーグ上位なら翌シーズンは大陸カップ（チャンピオンズカップ・アジア・チャンピオンズカップ）、4シーズンごとにワールドカップ。31歳から引退でき、36歳のシーズンが最後です。</p>
      <p><b>🎚️ 難易度</b><br/>かんたん・ふつう・むずかしいで、成長スピード、ケガ、ライバルの手強さ、移籍オファー、シュートミニゲームの難しさが変わります。</p></div>`,
    buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }],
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
  const head = `<div class="hd-head"><div class="hav" id="hd-av"></div><div><b>${esc(e.name)}</b>${typeof no1Tag === "function" ? no1Tag(e) : ""}${hofTtl(e) ? `<i class="ttl${hofTtlCls(e)}">${esc(hofTtl(e))}</i>` : ""}${hofGen(e)}<small>${POS[e.pos] ? POS[e.pos].name : ""}${d && isNat(d.nat) ? " · " + natTag(d.nat) : ""}${ORIGINS[org] ? " · " + ORIGINS[org].flag + " " + ORIGINS[org].name : ""}${d && d.ag ? ` · ${N(d.ag)}歳で引退` : ""}</small><span>${esc(gradeOf(hofAdj(e)))}</span></div><em>${rank ? rank + "位<br/>" : ""}${hofAdj(e)}点</em></div>`;
  const chips = [["試合", N(e.apps)], ["⚽ ゴール", N(e.g)], ["🅰️ アシスト", N(e.a)], ["最高能力値", N(e.peak)], ["🏆 優勝", N(e.trophies)], ["🏅 バロンドール", N(e.ballon)]];
  if (d) chips.push(["⭐ MOM", N(d.mom)], [`国際Aマッチ · ${N(d.ig)}ゴール`, N(d.caps)]);
  const isDef = e.pos === "df" || e.pos === "gk", dfT = d && A(d.df).length === 5 ? d.df : null;
  if (isDef && dfT) chips.push([T("🛡️ タックル", "🛡️ Tackles"), N(dfT[0])], [T("✂️ インターセプト", "✂️ Interceptions"), N(dfT[1])], e.pos === "gk" ? [T("🧤 セーブ", "🧤 Saves"), N(dfT[4])] : [T("🧱 無失点", "🧱 Clean sheets"), N(dfT[3])]);
  let html = head + `<div class="hd-chips">${chips.map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join("")}</div>`;
  if (d && A(d.s).length) {
    html += `<p class="label">シーズン記録</p><div class="hd-scroll"><table class="tbl"><tr><th>シーズン</th><th>クラブ</th><th>順位</th><th>試合</th>${isDef && dfT ? `<th>${T("タックル", "Tkl")}</th><th>${T("インターセプト", "Int")}</th><th>${e.pos === "gk" ? T("セーブ", "Sv") : T("無失点", "CS")}</th>` : "<th>⚽</th><th>🅰️</th>"}<th>採点</th><th>バロン</th></tr>${A(d.s).map((s) => { s = A(s); const lg = LEAGUES[N(s[2])]; return `<tr><td>${N(s[0])}</td><td>${lg ? lg.flag + " " : ""}${esc(shortName(String(s[1] || "")))}</td><td>${N(s[3]) || "-"}</td><td>${N(s[4])}</td>${isDef && dfT ? (s.length > 9 ? `<td>${N(s[9])}</td><td>${N(s[10])}</td><td>${N(e.pos === "gk" ? s[12] : s[11])}</td>` : "<td>-</td><td>-</td><td>-</td>") : `<td>${N(s[5])}</td><td>${N(s[6])}</td>`}<td>${s[7] ? (N(s[7]) / 100).toFixed(2) : "-"}</td><td>${N(s[8]) ? N(s[8]) + "位" : "-"}</td></tr>`; }).join("")}</table></div>`;
  } else if (e.club) html += `<p class="small">最後のクラブ：${esc(e.club)}</p>`;
  if (isDef && !dfT) html += `<p class="small">${T("守備記録（タックル · インターセプト · 無失点）はv2.4.2以降に引退した選手から表示されます", "Defensive stats (tackles, interceptions, clean sheets) show for players retired after v2.4.2")}</p>`;
  const tr = d ? A(d.tr) : [], aw = d ? A(d.aw) : [], wc = d ? A(d.wc) : [];
  if (tr.length || aw.length || wc.length) html += `<p class="label">優勝と受賞</p>${awardsBySeason([...tr.map((t) => [t, "🏆 ", "tr"]), ...wc.map((t) => [t, "🌍 ワールドカップ ", "wc"]), ...aw.map((t) => [t])])}`;
  if (e.rival) html += `<p class="label">⚔️ ライバル ${esc(e.rival)}</p><p class="small">${h2h ? `直接対決 ${N(h2h[0])}勝 ${N(h2h[1])}分 ${N(h2h[2])}敗` : ""}${d && A(d.rvs).length === 3 ? ` · ライバル通算 ⚽${N(d.rvs[0])} 🅰️${N(d.rvs[1])} 🏅${N(d.rvs[2])}` : ""}</p>`;
  if (d && A(d.y).length === 4 && d.y[0]) html += `<p class="small">ユース ${N(d.y[0])}試合 ⚽${N(d.y[1])} 🅰️${N(d.y[2])} · 優勝 ${N(d.y[3])}回${d.fame ? " · " + esc(d.fame) : ""}</p>`;
  if (e.date) html += `<p class="small">${esc(e.date)} 引退</p>`;
  modal({ title: "🏛️ 殿堂", wide: true, html, buttons: [{ label: "閉じる", value: 1, cls: "btn-primary" }] });
  setTimeout(() => { const av = document.getElementById("hd-av"); if (av) { try { av.appendChild(e.look ? avatarCanvas(e.look, e.kit, 56) : avatarCanvas({ face: FACE_IDS.includes(e.face) ? e.face : FACE_IDS[0], skin: 0, hair: 0, hairColor: 0, number: 0 }, [/^#[0-9a-f]{3,8}$/i.test(e.kit0) ? e.kit0 : "#3b7fd6", "#ffffff"], 56)); } catch { av.textContent = "⚽"; } } }, 0);
}
function openHof(tab = "world") {
  $("hof-tabs").innerHTML = `<button class="${tab === "world" ? "on" : ""}" data-ht="world">${T("🌍 世界ランキング", "🌍 World")}</button><button class="${tab === "week" ? "on" : ""}" data-ht="week">${T("📅 週間ランキング", "📅 Weekly")}</button><button class="${tab === "xi" ? "on" : ""}" data-ht="xi">${T("⭐ ベスト11", "⭐ Best XI")}</button><button class="${tab === "mine" ? "on" : ""}" data-ht="mine">${T("📱 マイ記録", "📱 Mine")}</button>`;
  document.querySelectorAll("[data-ht]").forEach((b) => b.onclick = () => openHof(b.dataset.ht));
  if ((tab === "world" || tab === "week") && typeof openHofWorld === "function") { show("scr-hof"); return openHofWorld(tab === "week" ? "week" : "all"); }
  if (tab === "xi" && typeof openBestXI === "function") { show("scr-hof"); return openBestXI(); }
  const hof = JSON.parse(oldClub(localStorage.getItem(HOF_KEY)) || "[]").map((e) => ({ ...e, sc: hofAdj(e) })).sort((a, b) => b.sc - a.sc);
  $("hof-list").innerHTML = hof.length ? hof.map((e, i) => `<div class="hof-row"><span>${i + 1}</span><div class="hav" data-i="${i}"></div><div><b>${NATIONS[natOf(e)].flag} ${esc(e.name)} ${hofTtl(e) ? `<i class="ttl${hofTtlCls(e)}">${esc(hofTtl(e))}</i> ` : ""}${hofGen(e)}<small>${POS[e.pos].short} · 最高 ${Math.round(e.peak)}${DIFF[e.diff] && e.diff !== "normal" ? ` · ${DIFF[e.diff].name}&nbsp;×${DIFF[e.diff].mult}` : ""}</small></b><span>${gradeOf(e.sc)}</span><small>⚽${e.g} 🅰️${e.a} 🏆${e.trophies} 🏅${e.ballon} · vs ${esc(e.rival)} ${e.h2h.w}-${e.h2h.d}-${e.h2h.l}</small></div><em>${e.sc}</em></div>`).join("") : `<p class="hint">まだ引退した選手がいません。</p>`;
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
window.addEventListener("unhandledrejection", (e) => { if (errNoise(e.reason, "")) { console.warn("[無視した外部エラー]", e.reason); return; } busy = false; console.error(e.reason); const b = errBrief(e.reason); if (typeof track === "function") track("js_error", { msg: b, ver: VERSION }); toast("⚠️ エラーが発生しました。画面を再読み込みすれば、つづきから遊べます。<br/><small>" + esc(b) + "</small>", 6000); });
window.addEventListener("error", (e) => { if (errNoise(e.error || e.message, e.filename)) { console.warn("[無視した外部エラー]", e.message); return; } busy = false; console.error(e.error || e.message); const b = errBrief(e.error || e.message); if (typeof track === "function") track("js_error", { msg: b, ver: VERSION }); });

/* ---------- 시작 ---------- */
preloadFaces();
$("btn-new").onclick = async () => {
  const sv = load();
  if (sv && sv.phase !== "retired") {
    const ok = await modal({ emoji: "⚠️", title: "新しく始めますか？", html: `<p>プレイ中の<b>${esc(sv.name)}</b>の記録が消えます。</p>`, buttons: [{ label: "新しく始める", value: true, cls: "btn-primary" }, { label: "キャンセル", value: false }] });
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
