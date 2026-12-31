/* 더 윙어 2 - 온라인: 🎉 피버 타임 · 📢 공지사항 · 🏛️ 세계 명예의 전당
 * 전부 TheWinger Firestore(cloud.js의 FB, FB_BASE, fbAuth, fbCommit, fsDoc)를 써요.
 * 피버·공지는 누구나 읽고, 쓰기는 관리자(admin.html, 구글 로그인)만 돼요. */
"use strict";

const fv = (f) => !f ? null : "stringValue" in f ? (typeof clubFix === "function" ? clubFix(f.stringValue) : f.stringValue) : "integerValue" in f ? +f.integerValue : "doubleValue" in f ? f.doubleValue : "booleanValue" in f ? f.booleanValue : "timestampValue" in f ? Date.parse(f.timestampValue) : "mapValue" in f ? Object.fromEntries(Object.entries(f.mapValue.fields || {}).map(([k, x]) => [k, fv(x)])) : null;
const docObj = (d) => { const o = {}; for (const k in d.fields || {}) o[k] = fv(d.fields[k]); o.id = d.name.split("/").pop(); return o; };
async function fsList(col, n = 30) {
  const r = await fbFetch(`${FB_BASE}/${col}?pageSize=${n}`, {}, 6000);
  if (!r.ok) throw new Error(col + " " + r.status);
  return ((await r.json()).documents || []).map(docObj);
}
const rdj = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const wrj = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ---------- 🎉 피버 타임 ----------
 * 운영자가 기간과 효과를 열면 그동안 모두에게 붙는 보너스. 받은 구간은 저장해 두고,
 * 화면이 바뀔 때마다 지금 시각으로 다시 판정해요(이미 켜 둔 화면에도 떠요).
 * 운영 실수로 큰 값이 들어와도 게임이 무너지지 않게 읽는 쪽에서 상한을 걸어요. */
const FEVER_CAP = { train: 1.0, mast: 1.0, fame: .5, money: .5, rate: .4 };
const FEVER_LABEL = { train: "Training gains", mast: "Mastery", fame: "Fame gain", money: "Fees · Prizes", rate: "Match rating" };
const FEVER_KEY = "w2-fever", FEVER_SEEN = "w2-fever-seen";
function feverNorm(o) {
  if (!o) return null;
  const from = +o.from, to = +o.to;
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null;
  const eff = {};
  for (const k in FEVER_CAP) { const v = Number(o.eff && o.eff[k]); if (Number.isFinite(v) && v > 0) eff[k] = Math.min(v, FEVER_CAP[k]); }
  const rep = o.rep === "daily" || o.rep === "weekly" ? o.rep : "none";
  const t0 = clamp(+o.t0 || 0, 0, 1440), t1 = clamp(+o.t1 || 0, 0, 1440);
  const days = String(o.days || "0123456").replace(/[^0-6]/g, "");
  return { id: String(o.id || "fever"), emoji: String(o.emoji || "🎉").slice(0, 4), title: String((window.W2_LANG === "en" && o.title_en) || o.title || "Fever Time").slice(0, 40), note: String((window.W2_LANG === "en" && o.note_en) || o.note || "").slice(0, 120), from, to, eff, rep, t0, t1, days };
}
/* 반복 피버: 기간(from~to) 안에서 매일 또는 고른 요일의 t0~t1분(한국 시각)만 켜져요. 자정을 넘기는 구간(22:00~02:00)도 돼요.
 * 돌려주는 값은 '이번 회차'의 시작·끝(알림을 회차마다 한 번 띄우려고) */
const KST = 9 * 3600000;
function occurrence(e, now) {
  if (now < e.from || now >= e.to) return null;
  if (e.rep === "none") return { from: e.from, to: e.to };
  const k = new Date(now + KST), mins = k.getUTCHours() * 60 + k.getUTCMinutes();
  const dayStart = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST;   // 오늘 0시(KST)의 실제 시각
  const wrap = e.t1 <= e.t0;
  const tryDay = (d0, wd) => {
    if (e.rep === "weekly" && !e.days.includes(String(wd))) return null;
    const s = d0 + e.t0 * 60000, en = d0 + (wrap ? e.t1 + 1440 : e.t1) * 60000;
    return now >= s && now < en ? { from: Math.max(s, e.from), to: Math.min(en, e.to) } : null;
  };
  return tryDay(dayStart, k.getUTCDay()) || (wrap && mins < e.t1 ? tryDay(dayStart - 86400000, (k.getUTCDay() + 6) % 7) : null);
}
/* 지금 켜진 피버 전부 (여러 개면 효과를 더하고, 상한은 그대로) */
function feverAll() {
  const box = rdj(FEVER_KEY), now = Date.now();
  return ((box && box.rows) || []).map(feverNorm).filter(Boolean).map((e) => { const oc = occurrence(e, now); return oc ? { ...e, ocFrom: oc.from, ocTo: oc.to } : null; }).filter(Boolean);
}
function feverLive() {
  const all = feverAll();
  if (!all.length) return null;
  const eff = {};
  for (const e of all) for (const k in e.eff) eff[k] = Math.min(FEVER_CAP[k], (eff[k] || 0) + e.eff[k]);
  return { ...all[0], eff, more: all.length - 1, to: Math.min(...all.map((e) => e.ocTo)), from: all[0].ocFrom };
}
/* 게임 로직이 부르는 값: 효과가 없으면 0 */
function F(k) { const e = feverLive(); return e && e.eff[k] ? e.eff[k] * (1 + (typeof tfx === "function" ? tfx("fever") : 0)) : 0; }
const feverEffText = (e) => Object.keys(e.eff).map((k) => k === "rate" ? `${FEVER_LABEL[k]} +${e.eff[k].toFixed(1)}` : `${FEVER_LABEL[k]} +${Math.round(e.eff[k] * 100)}%`).join(" · ");
function leftText(to) {
  let s = Math.max(0, Math.floor((to - Date.now()) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400; const h = Math.floor(s / 3600); s -= h * 3600; const m = Math.floor(s / 60);
  return d ? `${d}d ${h}h left` : h ? `${h}h ${m}m left` : m ? `${m}m left` : "Ending soon";
}
async function feverRefresh() {
  try {
    const rows = await fsList("w2fever", 20), now = Date.now();
    wrj(FEVER_KEY, { at: now, rows: rows.filter((r) => +r.to > now).map((r) => ({ id: r.id, emoji: r.emoji, title: r.title, note: r.note, title_en: r.title_en, note_en: r.note_en, from: r.from, to: r.to, eff: r.eff, rep: r.rep, t0: r.t0, t1: r.t1, days: r.days })) });
  } catch {}
  feverTick();
}
function feverTick() {
  const e = feverLive();
  let bar = document.getElementById("fever-bar");
  if (!e) { if (bar) bar.remove(); document.body.classList.remove("fever-on"); return; }
  if (!bar) { bar = document.createElement("div"); bar.id = "fever-bar"; document.body.prepend(bar); bar.onclick = () => feverAnnounce(e, true); }
  document.body.classList.add("fever-on");
  bar.innerHTML = `<span>${esc(e.emoji)}</span><b>${esc(e.title)}${e.more ? ` +${e.more} more` : ""}</b><em>${feverEffText(e)}</em><small>${leftText(e.to)}</small>`;
  feverAnnounce(e);
}
const popLine = (k, run) => (typeof popup === "function" ? popup(k, run) : $("modal").hidden && run());   // 옛 화면 저장본의 game.js에는 줄이 없어요
function feverAnnounce(e, force) {
  const stamp = `${e.id}@${e.from}`;
  if (!force) {   // 차례가 왔을 때 아직 켜져 있는 피버만 알려요
    if (rdj(FEVER_SEEN) !== stamp) popLine("fever", () => { const n = feverLive(); if (n && rdj(FEVER_SEEN) !== `${n.id}@${n.from}`) return feverAnnounce(n, true); });
    return;
  }
  wrj(FEVER_SEEN, stamp);
  return modal({ emoji: esc(e.emoji), title: esc(e.title), html: `${e.note ? `<p>${esc(e.note)}</p>` : ""}<p class="fv-big">${feverEffText(e)}</p><p class="small">${leftText(e.to)} · until ${new Date(e.to).toLocaleString("en-US")}</p>`, buttons: [{ label: "Nice!", value: 1, cls: "btn-primary" }] });
}

/* ---------- 📢 공지사항 ---------- */
const NOTICE_KEY = "w2-notices", NOTICE_SEEN = "w2-notice-seen";
async function noticeRefresh() {
  try {
    const rows = (await fsList("w2notices", 30)).filter((r) => !r.hide).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || (+b.at || 0) - (+a.at || 0));
    wrj(NOTICE_KEY, rows.slice(0, 20).map((r) => ({ id: r.id, title: r.title, body: r.body, title_en: r.title_en || "", body_en: r.body_en || "", at: +r.at || 0, pin: !!r.pin })));
  } catch {}
  noticeBadge();
}
const notices = () => rdj(NOTICE_KEY) || [];
const rewardNoticeKey = "w2-seen-web-rewards-training";
const rewardNotice = () => typeof W2Reward !== "undefined" && W2Reward.notice;   // 옛 화면 저장본에는 rewarded.js가 없을 수 있어요
function noticeUnread() { const seen = rdj(NOTICE_SEEN) || 0; return notices().filter((n) => n.at > seen).length + (rewardNotice() && !rdj(rewardNoticeKey) ? 1 : 0); }
function noticeBadge() {
  const b = document.getElementById("btn-notice");
  if (b) { b.classList.toggle("has-dot", noticeUnread() > 0); b.dataset.n = noticeUnread() || ""; }
  const h = document.querySelector('[data-h="notice"]');
  if (h) h.classList.toggle("has-dot", noticeUnread() > 0);
}
function openNotices() {
  const list = notices().map((n) => window.W2_LANG === "en" && n.title_en ? { ...n, title: n.title_en, body: n.body_en || n.body } : n);
  wrj(NOTICE_SEEN, Math.max(0, ...list.map((n) => n.at)));
  if (rewardNotice()) { list.push(rewardNotice()); list.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.at - a.at); wrj(rewardNoticeKey, true); }
  noticeBadge();
  modal({ title: "📢 Notices", wide: true,
    html: list.length ? list.map((n) => `<details class="notice" ${n.pin ? "open" : ""}><summary>${n.pin ? "📌 " : ""}<b>${esc(n.title)}</b> <small>${n.at ? new Date(n.at).toLocaleDateString("en-US") : ""}</small></summary><div>${esc(n.body || "").replace(/\n/g, "<br/>")}</div></details>`).join("") : "<p>No notices yet.</p>",
    buttons: [{ label: "Close", value: 1, cls: "btn-primary" }] });
}

/* ---------- 🏛️ 세계 명예의 전당 ---------- */
const HOF_SENT = "w2-hof-sent";
async function hofSubmit(e) {
  try {
    const a = await fbAuth();
    const doc = {
      uid: a.uid, name: String(e.name).slice(0, 12), pos: e.pos, origin: S.origin, nat: myNat(), diff: S.diff || "normal",
      score: Math.round(e.score), grade: String(e.grade).slice(0, 30), peak: Math.round(e.peak), apps: e.apps | 0, g: e.g | 0, a: e.a | 0,
      ballon: e.ballon | 0, trophies: e.trophies | 0, club: String((S.career.clubs || []).slice(-1)[0] || "").slice(0, 20),
      rival: String(e.rival).slice(0, 12), face: String(S.look.face || ""), kit0: String((e.kit || [])[0] || "#3b7fd6").slice(0, 9), v: VERSION,
    };
    try { if (e.d) { const ds = JSON.stringify(e.d); if (ds.length <= 6000) doc.d = ds; } } catch { /* 상세 없이 */ }
    const id = `${a.uid.slice(0, 10)}_${Date.now().toString(36)}`;
    // 거부되면 상세(d) 빼고 → 국적(nat) 빼고 → 둘 다 빼고 다시 보내요 (서버 규칙이 nat을 받기 전에도 등록은 되게)
    const drop = (...ks) => Object.fromEntries(Object.entries(doc).filter(([k]) => !ks.includes(k)));
    let r;
    for (const x of [doc, ...(doc.d ? [drop("d")] : []), drop("nat"), ...(doc.d ? [drop("d", "nat")] : [])]) {
      const w = fsDoc(`w2hof/${id}`, x); w.currentDocument = { exists: false };
      r = await fbCommit([w], a.tok); if (r.ok) break;
    }
    if (r.ok) { const s = rdj(HOF_SENT) || []; s.push(id); wrj(HOF_SENT, s); if (typeof no1Check === "function") no1Check(true); }
    return r.ok;
  } catch { return false; }
}
async function hofTop(n = 50) {
  const body = { structuredQuery: { from: [{ collectionId: "w2hof" }], orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }], limit: n } };
  const r = await fbFetch(`${FB_BASE}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, 8000);
  if (!r.ok) throw new Error("hof " + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => docObj(x.document));
}
/* ---------- 🏛️ 세계 명예의 전당: 전체 · 이번 주 (더보기) ----------
 * 점수는 서버에서 높은 순으로 50명씩 가져와요(더보기). 2026-11-21 이전 기록은 난이도 배율을 따로 곱해야 해서
 * 그 기록들은 처음에 한 번 따로 가져와 같이 줄 세워요 → 배율 적용 점수 순서가 정확해요. */
const HOF_ADJ_SINCE = Date.parse("2026-11-21T15:45:00Z"), HOF_PAGE = 50;
const hofQ = async (sq) => {
  const r = await fbFetch(`${FB_BASE}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "w2hof" }], ...sq } }) }, 9000);
  if (!r.ok) throw new Error("hof " + r.status);
  return (await r.json()).filter((x) => x.document).map((x) => { const o = docObj(x.document); o._ref = x.document.name; o.sc = hofAdj(o); return o; });
};
const tsv = (ms) => ({ timestampValue: new Date(ms).toISOString() });
/* 주간: 한국 시간 월요일 0시 ~ 다음 월요일 0시 */
function weekStart(ms = Date.now()) { const k = new Date(ms + 9 * 3600e3); const dow = (k.getUTCDay() + 6) % 7; return Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() - dow) - 9 * 3600e3; }
const weekId = (ws) => new Date(ws + 9 * 3600e3).toISOString().slice(0, 10);
/* 나라별 순위: 한국이 아닌 나라는 서버에 nat으로 따로 물어요. 한국은 nat이 없는 예전 기록도 한국이라서
 * (없는 필드는 서버에서 못 찾아요) 높은 순으로 끝까지 넘겨 가며 한국 기록만 모아요. */
let HOF_NAT = "";   // "" = 모든 나라
const ff = (f, op, value) => ({ fieldFilter: { field: { fieldPath: f }, op, value } });
const allOf = (...filters) => ({ compositeFilter: { op: "AND", filters } });
const natEq = (n) => ff("nat", "EQUAL", { stringValue: n });
const byDesc = (f) => [{ field: { fieldPath: f }, direction: "DESCENDING" }, { field: { fieldPath: "__name__" }, direction: "DESCENDING" }];
const curAt = (e, f) => ({ values: [{ integerValue: String(e[f]) }, { referenceValue: e._ref }], before: false });
async function hofWeek(ws, nat = "") {
  const N = 400, get = (end) => hofQ({ where: allOf(...(nat && nat !== "kr" ? [natEq(nat)] : []), ff("t", "GREATER_THAN_OR_EQUAL", tsv(ws)), ff("t", "LESS_THAN", tsv(end))), orderBy: [{ field: { fieldPath: "t" }, direction: "DESCENDING" }], limit: N });
  let page = await get(ws + 7 * 864e5); const by = new Map(page.map((e) => [e.id, e]));
  while (nat === "kr" && page.length === N) {   // 한국만 고르면 400명 밖의 기록도 이어서 확인
    const at = new Date(page[N - 1].t).getTime(), n = by.size; if (!at) break;
    page = await get(at + 1); page.forEach((e) => by.set(e.id, e)); if (by.size === n) break;
  }
  return [...by.values()].filter((e) => !nat || natOf(e) === nat).sort((a, b) => b.sc - a.sc);
}
/* 주간 랭킹 보상: 매주 테마가 바뀌어요 (주 번호로 정해서 모두에게 같은 보상) — 다음에 새로 키우는 선수에게 */
const LEGACY = "w2-legacy", WK_CLAIM = "w2-wk-claim";
const WK_TIER = [{ upto: 1, emoji: "🏆" }, { upto: 3, emoji: "🥈" }, { upto: 10, emoji: "🎖️" }];
// 보상 조각: star(재능 ★+1, k=능력치 또는 "key"=주력), mast(숙련), money(시작 자금, 만), gear(장비 레벨), fame(시작 명성)
const WK_THEMES = [
  { id: "talent", emoji: "🧬", name: ["재능 주간", "Talent week"], t: [{ star: "key", money: 300 }, { star: "key" }, { mast: "key", n: 12 }] },
  { id: "speed", emoji: "⚡", name: ["스피드 주간", "Speed week"], t: [{ star: "spd", gear: "insole", lv: 2 }, { star: "spd" }, { gear: "insole", lv: 1, mast: "spd", n: 8 }] },
  { id: "rich", emoji: "💰", name: ["재벌 주간", "Rich week"], t: [{ money: 1500 }, { money: 800 }, { money: 400 }] },
  { id: "gear", emoji: "🛍️", name: ["장비 주간", "Gear week"], t: [{ gear: "boots", lv: 2, gear2: "gps", lv2: 1 }, { gear: "boots", lv: 1, gear2: "gps", lv2: 1 }, { gear: "gps", lv: 1 }] },
  { id: "star", emoji: "⭐", name: ["스타 주간", "Star week"], t: [{ fame: 100, money: 300 }, { fame: 60 }, { fame: 30 }] },
  { id: "finisher", emoji: "🎯", name: ["결정력 주간", "Finisher week"], t: [{ star: "sho", mast: "sho", n: 8 }, { star: "sho" }, { mast: "sho", n: 12 }] },
  { id: "engine", emoji: "🫀", name: ["강철 체력 주간", "Engine week"], t: [{ star: "sta", money: 300 }, { star: "sta" }, { mast: "sta", n: 12 }] },
  { id: "wall", emoji: "🛡️", name: ["철벽 주간", "Wall week"], t: [{ star: "def", gear: "shin", lv: 1 }, { star: "def" }, { mast: "def", n: 12 }] },
];
const hash32 = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function weekTheme(ws) {
  const pick = (w) => WK_THEMES[hash32("w2wk" + weekId(w)) % WK_THEMES.length];
  const a = pick(ws), b = pick(ws - 7 * 864e5);
  return a === b ? WK_THEMES[(WK_THEMES.indexOf(a) + 1) % WK_THEMES.length] : a;   // 지난주와 같은 테마는 피해요
}
const wkTier = (rank) => WK_TIER.findIndex((r) => rank <= r.upto);
const statN = (k) => k === "key" ? T("주력 능력치", "key stat") : STAT_NAME[k];
const gearN = (id) => { const g = SHOP2.find((x) => x.id === id); return g ? `${g.emoji}${g.name}` : id; };
function wkRewardTxt(r) {
  return [r.star ? T(`${statN(r.star)} 재능 ★+1`, `+1★ ${statN(r.star)}`) : "", r.mast ? T(`${statN(r.mast)} 숙련 +${r.n}`, `+${r.n} ${statN(r.mast)} mastery`) : "",
    r.gear ? `${gearN(r.gear)} Lv.${r.lv}` : "", r.gear2 ? `${gearN(r.gear2)} Lv.${r.lv2}` : "", r.fame ? T(`시작 명성 +${r.fame}`, `+${r.fame} starting fame`) : "", r.money ? T(`시작 자금 +${r.money}만`, `+${r.money}0k starting money`) : ""].filter(Boolean).join(" · ");
}
async function weeklyClaimCheck() {
  try {
    const sent = rdj(HOF_SENT) || []; if (!sent.length) return;
    const prev = weekStart() - 7 * 864e5, wid = weekId(prev);
    if (localStorage.getItem(WK_CLAIM) === wid) return;
    const rows = await hofWeek(prev), mine = new Set(sent);
    localStorage.setItem(WK_CLAIM, wid);
    const i = rows.findIndex((e) => mine.has(e.id)); if (i < 0 || i >= 10) return;
    const th = weekTheme(prev), tier = wkTier(i + 1), rw = th.t[tier], L = rdj(LEGACY) || [];
    L.push({ wk: wid, rank: i + 1, name: rows[i].name, theme: th.id }); wrj(LEGACY, L);
    let ttl = ""; try { if (i === 0 && weekChamp(wid)) ttl = `<p>🎖️ ${titleName("weekchamp")}<br/><small class="ttl-fx">✨ ${titleFxText("weekchamp")}</small></p>`; } catch { /* 보상은 그대로 */ }
    if (typeof track === "function") track("weekly_rank_reward", { rank: i + 1, theme: th.id });
    popLine("week", () => modal({ emoji: WK_TIER[tier].emoji, title: T(`지난주 주간 랭킹 ${i + 1}위!`, `#${i + 1} in last week's ranking!`), html: `<p>${th.emoji} <b>${T(th.name[0], th.name[1])}</b> · <b>${esc(rows[i].name)}</b>${T("의 기록으로 보상을 받았어요.", " earned you a reward.")}</p><p class="small">🎁 ${wkRewardTxt(rw)}<br/>${T("다음에 새 선수를 만들면 바로 적용돼요.", "Applied when you create your next player.")}</p>${ttl}`, buttons: [{ label: T("좋아요", "Nice"), value: 1, cls: "btn-primary" }] }));
  } catch { /* 다음에 다시 */ }
}
/* 새 선수 시작 때: 쌓인 보상 중 가장 좋은 순위 것 하나를 써요 */
function applyLegacy() {
  const L = rdj(LEGACY) || []; if (!L.length) return null;
  L.sort((a, b) => a.rank - b.rank); const it = L.shift(); wrj(LEGACY, L);
  const th = WK_THEMES.find((x) => x.id === it.theme) || WK_THEMES[0], tier = wkTier(it.rank); if (tier < 0) return null;
  const rw = th.t[tier];
  const keys = Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const kOf = (k) => k === "key" ? (keys.find((x) => S.talent[x] < 5) || keys[0]) : k;
  if (rw.star) { const k = kOf(rw.star); if (S.talent[k] < 5) S.talent[k]++; }
  if (rw.mast) { const k = kOf(rw.mast); S.mast = S.mast || {}; S.mast[k] = (S.mast[k] || 0) + rw.n; }
  S.gear = S.gear || {};
  if (rw.gear) S.gear[rw.gear] = Math.max(S.gear[rw.gear] || 0, rw.lv);
  if (rw.gear2) S.gear[rw.gear2] = Math.max(S.gear[rw.gear2] || 0, rw.lv2);
  if (rw.fame) S.fame += rw.fame;
  if (rw.money) { S.money += rw.money; if (S.money >= 150) S.shopOpen = true; }
  const nm = `${WK_TIER[tier].emoji} ${th.emoji} ${T(th.name[0], th.name[1])}`;
  addLog(`🎁 ${nm} ${T("보상", "reward")}: ${wkRewardTxt(rw)}`);
  return { nm, txt: wkRewardTxt(rw) };
}
let HW = null;   // 세계 전체 목록 상태 (더보기)
async function hwInit() {
  if (HW && Date.now() - HW.at <= 5 * 60e3) return;
  const old = await hofQ({ where: { fieldFilter: { field: { fieldPath: "t" }, op: "LESS_THAN", value: tsv(HOF_ADJ_SINCE) } }, orderBy: [{ field: { fieldPath: "t" }, direction: "DESCENDING" }], limit: 300 });
  HW = { at: Date.now(), byId: new Map(old.map((e) => [e.id, e])), cursor: null, end: false, shown: HOF_PAGE };
}
async function hwPage() {
  const sq = { orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }, { field: { fieldPath: "__name__" }, direction: "DESCENDING" }], limit: HOF_PAGE };
  if (HW.cursor) sq.startAt = { values: [{ integerValue: String(HW.cursor.score) }, { referenceValue: HW.cursor._ref }], before: false };
  const page = await hofQ(sq);
  for (const e of page) HW.byId.set(e.id, e);
  if (page.length < HOF_PAGE) HW.end = true; else HW.cursor = page[page.length - 1];
}
/* 점수가 같으면 먼저 등록한 기록이 위, 그것도 같으면 문서 id 순 (세계 랭킹 1위 칭호도 이 순서를 써요) */
const hofAt = (e) => new Date(e.t).getTime() || 0;
const hofOrd = (a, b) => b.sc - a.sc || hofAt(a) - hofAt(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/* 점수 순서가 확실한 데까지만 (아직 안 가져온 쪽에 더 높은 점수가 없게) */
function hwReady() { const cut = HW.end ? -1 : (HW.cursor ? Math.round(+HW.cursor.score) : Infinity); return [...HW.byId.values()].filter((e) => HW.end || e.sc >= cut).sort(hofOrd); }
/* 나라별 목록 (모양은 전체 목록과 같아요: 50명씩, 5분 동안 다시 안 불러와요) */
const NW = {};
async function natSrc(nat) {
  if (!nat || nat === "kr") { await hwInit(); return { end: () => HW.end, page: hwPage, all: () => [...HW.byId.values()].filter((e) => !nat || natOf(e) === nat), ready: () => hwReady().filter((e) => !nat || natOf(e) === nat) }; }
  let q = NW[nat]; if (!q || Date.now() - q.at > 5 * 60e3) q = NW[nat] = { at: Date.now(), rows: [], cur: null, end: false };
  return { end: () => q.end, all: () => q.rows, page: async () => {
    const pg = await hofQ({ where: natEq(nat), orderBy: byDesc("score"), limit: HOF_PAGE, ...(q.cur ? { startAt: curAt(q.cur, "score") } : {}) });
    q.rows.push(...pg); if (pg.length < HOF_PAGE) q.end = true; else q.cur = pg[pg.length - 1];
  }, ready: () => q.rows.filter((e) => q.end || e.sc >= Math.round(+q.cur.score)).sort((a, b) => b.sc - a.sc) };
}
/* 득점, 도움 순위 */
async function natTop(f, nat) {
  if (!nat) return hofQ({ orderBy: [{ field: { fieldPath: f }, direction: "DESCENDING" }], limit: STAT_TOP });
  if (nat !== "kr") return hofQ({ where: natEq(nat), orderBy: byDesc(f), limit: STAT_TOP });
  const out = []; let cur = null;
  for (;;) {
    const pg = await hofQ({ orderBy: byDesc(f), limit: HOF_PAGE, ...(cur ? { startAt: curAt(cur, f) } : {}) });
    out.push(...pg.filter((e) => natOf(e) === nat)); cur = pg[pg.length - 1];
    if (pg.length < HOF_PAGE || out.length >= STAT_TOP || !(+cur[f] > 0)) return out;
  }
}
const natPick = () => `<select class="hof-nat" id="hof-nat" aria-label="${T("나라 고르기", "Choose a country")}"><option value="">${T("🌐 모든 나라", "🌐 All countries")}</option>${Object.keys(NATIONS).map((n) => `<option value="${n}"${n === HOF_NAT ? " selected" : ""}>${natTag(n)}</option>`).join("")}</select>`;
const natNone = (nat) => T(`${natTag(nat)} 선수 기록이 아직 없어요. 첫 주인공이 되어 보세요!`, `No records for ${natTag(nat)} yet. Be the first!`);

/* ---------- ⭐ 베스트 11 (v2.12.0) ----------
 * 명예의 전당 은퇴 기록에서 포지션마다 점수가 높은 순으로 뽑아요. 이 게임은 골키퍼를 키울 수 없어서
 * 필드 선수 11명(4-2-3-2: 공격수 2, 윙어 2, 미드필더 3, 수비수 4). 점수가 같으면 먼저 은퇴한 선수가 자리를 지켜요.
 * 읽기만 해요 (저장 데이터·서버 쓰기 없음). */
const XI_NEED = { fw: 2, wg: 2, mf: 3, df: 4 };
const XI_SLOTS = [["fw", 35, 14], ["fw", 65, 14], ["wg", 14, 36], ["mf", 50, 38], ["wg", 86, 36], ["mf", 29, 60], ["mf", 71, 60], ["df", 14, 82], ["df", 38, 85], ["df", 62, 85], ["df", 86, 82]];
function pickXI(rows) {
  const by = { fw: [], wg: [], mf: [], df: [] }, at = (e) => Number.isFinite(+e.t) && +e.t > 0 ? +e.t : Number.isFinite(Date.parse(e.date)) ? Date.parse(e.date) : Infinity;
  rows.slice().sort((a, b) => b.sc - a.sc || at(a) - at(b)).forEach((e) => { if (by[e.pos] && by[e.pos].length < XI_NEED[e.pos]) by[e.pos].push(e); });
  const used = {};
  return XI_SLOTS.map(([pos, x, y]) => { used[pos] = (used[pos] || 0) + 1; return { pos, x, y, e: by[pos][used[pos] - 1] || null }; });
}
const xiFull = (rows) => Object.keys(XI_NEED).every((k) => rows.filter((e) => e.pos === k).length >= XI_NEED[k]);
const XI_PITCH = `<svg class="xi-lines" viewBox="0 0 100 130" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="rgba(255,255,255,.28)" stroke-width=".6"><rect x="3" y="3" width="94" height="124" rx="1"/><line x1="3" y1="65" x2="97" y2="65"/><circle cx="50" cy="65" r="11"/><rect x="25" y="3" width="50" height="17"/><rect x="38" y="3" width="24" height="6"/><rect x="25" y="110" width="50" height="17"/><rect x="38" y="121" width="24" height="6"/></g><circle cx="50" cy="65" r=".9" fill="rgba(255,255,255,.4)"/></svg>`;
let XI_MODE = "all";
async function openBestXI(mode = XI_MODE) {
  XI_MODE = mode;
  const box = $("hof-list"), tok = (openBestXI.tok = (openBestXI.tok || 0) + 1);
  const N = (x) => Number.isFinite(+x) ? Math.round(+x) : 0;
  const modes = `<div class="seg xi-mode"><button class="${mode === "all" ? "on" : ""}" data-xm="all">${T("🌍 역대", "🌍 All-time")}</button><button class="${mode === "week" ? "on" : ""}" data-xm="week">${T("📅 이번 주", "📅 This week")}</button></div>`;
  const bindModes = () => box.querySelectorAll("[data-xm]").forEach((b) => b.onclick = () => { if (b.dataset.xm !== XI_MODE) openBestXI(b.dataset.xm); });
  box.innerHTML = modes + `<p class="hint">${T("불러오는 중…", "Loading…")}</p>`; bindModes();
  if (typeof track === "function") track("best11_open", { mode });
  const mine = new Set(rdj(HOF_SENT) || []);
  try {
    let rows;
    if (mode === "week") rows = await hofWeek(weekStart());
    else { await hwInit(); let n = 0; while (!HW.end && !xiFull(hwReady()) && n++ < 30) await hwPage(); rows = hwReady(); }
    if (tok !== openBestXI.tok || !box.querySelector("[data-xm]")) return;   // 그사이 다른 탭으로 옮겼으면 그리지 않아요
    const xi = pickXI(rows), got = xi.filter((s) => s.e).length;
    const cut = {}; for (const s of xi) if (s.e) cut[s.pos] = Math.min(cut[s.pos] ?? Infinity, s.e.sc);
    const myIn = xi.filter((s) => s.e && mine.has(s.e.id));
    const myBest = rows.filter((e) => mine.has(e.id) && XI_NEED[e.pos] && !myIn.some((s) => s.e === e)).map((e) => ({ e, gap: (cut[e.pos] ?? 0) - e.sc + 1 })).sort((a, b) => a.gap - b.gap)[0];
    const myLine = myIn.length ? `<p class="xi-my in">${T(`🎉 베스트 11에 내 선수가 있어요: ${myIn.map((s) => esc(s.e.name)).join(", ")}`, `🎉 Your ${myIn.map((s) => esc(s.e.name)).join(", ")} made the Best XI!`)}</p>`
      : myBest ? `<p class="xi-my">${T(`내 최고 ${POS[myBest.e.pos].name} ${esc(myBest.e.name)}, ${N(myBest.e.sc)}점 → 베스트 11까지 ${N(Math.max(1, myBest.gap))}점`, `Your best ${POS[myBest.e.pos].short} ${esc(myBest.e.name)}, ${N(myBest.e.sc)} → ${N(Math.max(1, myBest.gap))} pts to the Best XI`)}</p>` : "";
    const slot = (s, i) => `<button class="xi-slot${s.e ? "" : " empty"}${s.e && mine.has(s.e.id) ? " me" : ""}" style="left:${s.x}%;top:${s.y}%;animation-delay:${i * 45}ms" data-xi="${i}"${s.e ? "" : " disabled"} aria-label="${s.e ? T(`${esc(s.e.name)} 커리어 보기`, `View ${esc(s.e.name)}'s career`) : T(`${POS[s.pos].name} 자리 비어 있음`, `${POS[s.pos].short} slot open`)}"><span class="xi-av">${s.e ? "" : "?"}</span><b>${s.e ? esc(s.e.name) : T("비어 있음", "Open")}</b><small>${POS[s.pos].short}${s.e ? ` ${N(s.e.sc)}` : ""}</small></button>`;
    box.innerHTML = modes + `<div class="xi-pitch">${XI_PITCH}<span class="xi-form">4-2-3-2</span>${xi.map(slot).join("")}</div>` + myLine
      + `<p class="small xi-hint">${T("👆 선수를 누르면 커리어를 볼 수 있어요", "👆 Tap a player to see the career.")}</p>`
      + `<details class="xi-rule"><summary>${T("ⓘ 뽑는 기준", "ⓘ How players are picked")}</summary><ul>${mode === "week" ? `<li>${T("이번 주(월요일부터) 은퇴한 선수만", "This week's retirees only (from Monday)")}</li>` : ""}<li>${T("포지션마다 명예의 전당 점수 1위", "Top Hall of Fame score per position")}</li><li>${T("골키퍼가 없는 게임이라 필드 선수 11명", "No keepers in this game, so 11 outfielders")}</li><li>${T("점수가 같으면 먼저 은퇴한 선수", "On a tie, the earlier retiree stays")}</li>${got < 11 ? `<li>${T("빈자리는 그 포지션으로 은퇴하면 채워져요", "Retire at an open position to fill it")}</li>` : ""}</ul></details>`;
    bindModes();
    box.querySelectorAll("[data-xi]").forEach((b) => {
      const s = xi[+b.dataset.xi]; if (!s.e) return;
      b.onclick = () => hofDetailFetch(s.e, 0);
      try { b.querySelector(".xi-av").appendChild(avatarCanvas({ face: FACE_IDS.includes(s.e.face) ? s.e.face : FACE_IDS[0], skin: 0, hair: 0, hairColor: 0, number: 0 }, [/^#[0-9a-f]{3,8}$/i.test(s.e.kit0) ? s.e.kit0 : "#3b7fd6", "#ffffff"], 40)); } catch { b.querySelector(".xi-av").textContent = "⚽"; }
    });
  } catch { if (tok === openBestXI.tok) { box.innerHTML = modes + `<p class="hint">${T("연결에 실패했어요. 잠시 뒤에 다시 해 주세요.", "Couldn't connect. Please try again later.")}</p>`; bindModes(); } }
}
/* ---------- ⚽🅰️🛡️ 기록 순위 (v2.12.0, 세계 랭킹·주간 랭킹 탭 안) ----------
 * 득점, 도움은 서버에서 그 값 높은 순으로 20명. 수비는 선수 상세(d.df)에만 있어서 수비수 기록을 받아 폰에서 합산해요.
 * 읽기만 해요 (저장 형식·서버 쓰기 변화 없음). */
let RK_VIEW = "sum";
const STAT_TOP = 20;
function rkViews() { return `<div class="seg rk-view">${[["sum", T("🏛️ 종합", "🏛️ Overall")], ["g", T("⚽ 득점", "⚽ Goals")], ["a", T("🅰️ 도움", "🅰️ Assists")], ["d", T("🛡️ 수비", "🛡️ Defense")]].map(([k, l]) => `<button class="${RK_VIEW === k ? "on" : ""}" data-rv="${k}">${l}</button>`).join("")}</div>`; }
function defPts(e) {
  if (e._df !== undefined) return e._df;
  let d = e.d; if (typeof d === "string") { try { d = JSON.parse(d); } catch { d = null; } }
  const f = d && Array.isArray(d.df) ? d.df : null;
  return (e._df = f ? { tc: f[0] | 0, ic: f[1] | 0, cs: f[3] | 0, v: (f[0] | 0) + (f[1] | 0) + (f[3] | 0) } : null);
}
async function statRank(mode, box, tok, head, bind, mine, N) {
  const v = RK_VIEW, nat = HOF_NAT;
  try {
    let rows;
    if (mode === "week") rows = await hofWeek(weekStart(), nat);
    else if (v === "d") { const df = ff("pos", "EQUAL", { stringValue: "df" }); rows = await hofQ({ where: nat && nat !== "kr" ? allOf(df, natEq(nat)) : df, limit: 500 }); }
    else rows = await natTop(v, nat);
    if (nat) rows = rows.filter((e) => natOf(e) === nat);
    if (tok !== openHofWorld.tok || !box.querySelector("[data-rv]")) return;
    const val = (e) => v === "d" ? (defPts(e) ? defPts(e).v : -1) : N(e[v]);
    if (v === "d") rows = rows.filter((e) => e.pos === "df");
    rows = rows.filter((e) => val(e) > 0).sort((a, b) => val(b) - val(a) || b.sc - a.sc).slice(0, STAT_TOP);
    const sub = (e) => v === "d" ? `${T("태클", "Tackles")} ${defPts(e).tc}, ${T("가로채기", "Int.")} ${defPts(e).ic}, ${T("무실점", "Clean sheets")} ${defPts(e).cs}`
      : `${N(e.apps)}${T("경기", " apps")}, ${v === "g" ? `🅰️ ${N(e.a)}` : `⚽ ${N(e.g)}`}`;
    const row = (e, i) => `<div class="hof-row xi-sr${mine.has(e.id) ? " me" : ""}" data-sr="${i}"><span>${i < 3 ? ["🥇", "🥈", "🥉"][i] : i + 1}</span><div class="hav"></div><div><b>${NATIONS[natOf(e)].flag} ${esc(e.name)} ${hofGen(e)}<small>${POS[e.pos] ? POS[e.pos].short : ""}</small></b><small>${sub(e)}</small></div><em>${val(e)}</em></div>`;
    const ttl = v === "g" ? T("⚽ 득점 순위", "⚽ Top scorers") : v === "a" ? T("🅰️ 도움 순위", "🅰️ Top assists") : T("🛡️ 수비 순위", "🛡️ Top defenders");
    const rule = v === "d" ? `<li>${T("수비수만, 태클 + 가로채기 + 무실점 합계", "Defenders only: tackles + interceptions + clean sheets")}</li><li>${T("수비 기록이 저장되기 전에 은퇴한 선수는 빠져요", "Players retired before defense stats were saved are not listed")}</li>` : `<li>${v === "g" ? T("은퇴할 때까지 넣은 골 합계", "Career goals at retirement") : T("은퇴할 때까지 올린 도움 합계", "Career assists at retirement")}</li>`;
    box.innerHTML = head + `<p class="xi-st">${ttl} TOP ${STAT_TOP}</p>` + (rows.length ? rows.map(row).join("") : `<p class="hint">${nat ? natNone(nat) : T("아직 기록이 없어요.", "No records yet.")}</p>`)
      + `<p class="small xi-hint">${T("👆 선수를 누르면 커리어를 볼 수 있어요", "👆 Tap a player to see the career.")}</p><details class="xi-rule"><summary>${T("ⓘ 순위 기준", "ⓘ How it's ranked")}</summary><ul>${mode === "week" ? `<li>${T("이번 주(월요일부터) 은퇴한 선수만", "This week's retirees only (from Monday)")}</li>` : ""}${rule}<li>${T("같으면 명예의 전당 점수가 높은 선수가 위", "Ties go to the higher Hall of Fame score")}</li></ul></details>`;
    bind();
    box.querySelectorAll("[data-sr]").forEach((r) => {
      const e = rows[+r.dataset.sr]; r.onclick = () => hofDetailFetch(e, 0);
      try { r.querySelector(".hav").appendChild(avatarCanvas({ face: FACE_IDS.includes(e.face) ? e.face : FACE_IDS[0], skin: 0, hair: 0, hairColor: 0, number: 0 }, [/^#[0-9a-f]{3,8}$/i.test(e.kit0) ? e.kit0 : "#3b7fd6", "#ffffff"], 44)); } catch { r.querySelector(".hav").textContent = "⚽"; }
    });
  } catch { if (tok === openHofWorld.tok) { box.innerHTML = head + `<p class="hint">${T("연결에 실패했어요. 잠시 뒤에 다시 해 주세요.", "Couldn't connect. Please try again later.")}</p>`; bind(); } }
}
async function openHofWorld(mode = "all", view = RK_VIEW) {
  RK_VIEW = view;
  const box = $("hof-list"), tok = (openHofWorld.tok = (openHofWorld.tok || 0) + 1), views = natPick() + rkViews(), nat = HOF_NAT;
  const bindV = () => { box.querySelectorAll("[data-rv]").forEach((b) => b.onclick = () => { if (b.dataset.rv !== RK_VIEW) openHofWorld(mode, b.dataset.rv); }); $("hof-nat").onchange = (ev) => { HOF_NAT = ev.target.value; openHofWorld(mode, RK_VIEW); }; };
  box.innerHTML = views + `<p class="hint">${T("불러오는 중…", "Loading…")}</p>`;
  const mine = new Set(rdj(HOF_SENT) || []);
  const chk = typeof no1Check === "function" ? no1Check() : null;   // 지금 1위 확인
  const N = (x) => Number.isFinite(+x) ? Math.round(+x) : 0;
  bindV();
  if (view !== "sum") { if (typeof track === "function") track("hof_rank_open", { mode, view }); return statRank(mode, box, tok, views, bindV, mine, N); }
  const row = (e, i) => `<div class="hof-row ${mine.has(e.id) ? "me" : ""}"><span>${i + 1}</span><div class="hav" data-w="${i}"></div><div><b>${NATIONS[natOf(e)].flag} ${esc(e.name)} ${typeof no1Tag === "function" ? no1Tag(e) : ""}${hofTtl(e) ? `<i class="ttl${hofTtlCls(e)}">${esc(hofTtl(e))}</i> ` : ""}${hofGen(e)}<small>${POS[e.pos] ? POS[e.pos].short : ""} · ${T("최고", "peak")} ${N(e.peak)}${DIFF[e.diff] && e.diff !== "normal" ? ` · ${DIFF[e.diff].name}&nbsp;×${DIFF[e.diff].mult}` : ""}</small></b><span>${esc(gradeOf(e.sc))}</span><small>⚽${N(e.g)} 🅰️${N(e.a)} 🏆${N(e.trophies)} 🏅${N(e.ballon)} · ${esc(e.club)}</small></div><em>${N(e.sc)}</em></div>`;
  const draw = (rows, head, more, foot) => {
    if (tok !== openHofWorld.tok) return;
    box.innerHTML = views + head + (rows.length ? rows.map(row).join("") : `<p class="hint">${nat ? natNone(nat) : mode === "week" ? T("이번 주에 은퇴한 선수가 아직 없어요. 첫 주인공이 되어 보세요!", "No retirements this week yet. Be the first!") : T("아직 등록된 선수가 없어요. 첫 레전드가 되어 보세요!", "No players yet. Be the first legend!")}</p>`)
      + (more ? `<button class="btn btn-ghost" id="hof-more">${T("더보기", "Show more")}</button>` : "") + (foot || "");
    bindV();
    box.querySelectorAll("[data-w]").forEach((d) => { const r = d.closest(".hof-row"); if (r) r.onclick = () => hofDetailFetch(rows[+d.dataset.w], +d.dataset.w + 1); });
    box.querySelectorAll("[data-w]").forEach((d) => { const e = rows[+d.dataset.w]; try { d.appendChild(avatarCanvas({ face: FACE_IDS.includes(e.face) ? e.face : FACE_IDS[0], skin: 0, hair: 0, hairColor: 0, number: 0 }, [/^#[0-9a-f]{3,8}$/i.test(e.kit0) ? e.kit0 : "#3b7fd6", "#ffffff"], 44)); } catch { d.textContent = "⚽"; } });
  };
  try {
    if (mode === "week") {
      const ws = weekStart(), [rows] = await Promise.all([hofWeek(ws, nat), chk]), left = ws + 7 * 864e5 - Date.now(), th = weekTheme(ws);
      let shown = HOF_PAGE;
      const myI = rows.findIndex((e) => mine.has(e.id));
      const head = `<div class="wk-info"><b>📅 ${T("이번 주 랭킹", "This week")}</b> <small>${left < 36e5 ? T(`마감까지 ${Math.max(1, Math.ceil(left / 6e4))}분`, `ends in ${Math.max(1, Math.ceil(left / 6e4))}m`) : T(`마감까지 ${Math.floor(left / 864e5)}일 ${Math.floor(left % 864e5 / 36e5)}시간`, `ends in ${Math.floor(left / 864e5)}d ${Math.floor(left % 864e5 / 36e5)}h`)}</small>
        ${nat ? `<div class="small">${T("보상은 모든 나라를 합친 주간 순위로 받아요.", "Rewards use the weekly ranking of all countries combined.")}</div>` : `<div class="small"><b>${th.emoji} ${T(`이번 주 테마: ${th.name[0]}`, `This week: ${th.name[1]}`)}</b><br/>${WK_TIER.map((r, i) => `${r.emoji} ${i ? `${WK_TIER[i - 1].upto + 1}~${r.upto}${T("위", "")}` : T("1위", "#1")}: ${wkRewardTxt(th.t[i])}`).join("<br/>")}<br/>${T("보상은 매주 테마가 바뀌어요.", "Rewards change every week.")} ${T("보상은 다음 주에 앱을 열면 받고, 새로 키우는 선수에게 적용돼요.", "Claim when you open the app next week; applies to your next new player.")}</div>`}
        ${myI >= 0 ? `<div class="wk-me">${T(`내 최고 순위: ${myI + 1}위`, `Your best: #${myI + 1}`)}</div>` : ""}</div>`;
      const go = () => { draw(rows.slice(0, shown), head, rows.length > shown); const b = $("hof-more"); if (b) b.onclick = () => { shown += HOF_PAGE; go(); }; };
      return go();
    }
    // 전체: 옛 기록(배율 따로)은 한 번에, 나머지는 점수 순으로 50명씩
    const src = await natSrc(nat), ready = src.ready, pg = nat ? { shown: HOF_PAGE } : HW;
    const fill = async () => { while (!src.end() && ready().length < pg.shown) await src.page(); };
    await fill(); await chk;
    if (tok !== openHofWorld.tok) return;
    if (!nat && typeof no1Sync === "function" && no1Sync(ready()[0], HW.at)) { HW = null; return openHofWorld(mode, view); }
    const go = () => {
      const all = ready(), rows = all.slice(0, pg.shown);
      const myBest = src.all().filter((e) => mine.has(e.id)).sort((a, b) => b.sc - a.sc)[0];
      const myRank = myBest ? all.findIndex((e) => e.id === myBest.id) + 1 : 0;
      const foot = myBest && (!myRank || myRank > pg.shown) ? `<p class="small wk-me">${T(`내 최고 기록 ${esc(myBest.name)} · ${N(myBest.sc)}점${myRank ? ` · ${nat ? `${natTag(nat)} ${myRank}위` : `세계 ${myRank}위`}` : ""}`, `Your best ${esc(myBest.name)} · ${N(myBest.sc)}${myRank ? ` · ${nat ? `${natTag(nat)} #${myRank}` : `#${myRank}`}` : ""}`)}</p>` : "";
      draw(rows, "", all.length > pg.shown || !src.end(), foot);
      const b = $("hof-more"); if (b) b.onclick = async () => { b.disabled = true; b.textContent = T("불러오는 중…", "Loading…"); pg.shown += HOF_PAGE; try { await fill(); } catch { pg.shown -= HOF_PAGE; } go(); };
    };
    go();
  } catch { if (tok !== openHofWorld.tok) return; box.innerHTML = views + `<p class="hint">${T("연결에 실패했어요. 잠시 뒤에 다시 해 주세요.", "Couldn't connect. Please try again later.")}</p>`; bindV(); }
}
/* 자세히 보기: 목록엔 상세가 다 있어서 그대로 열어요 */
function hofDetailFetch(e, rank) { openHofDetail(e, rank); }

/* ---------- 📮 광고 문의 ----------
 * 이메일을 화면에 드러내지 않고, 문의는 Firestore(w2contact)에만 쌓여요. 읽기는 운영 페이지(관리자)만 돼요. */
const INQ_LAST = "w2-inq-last";
async function openAdInquiry() {
  const last = +(localStorage.getItem(INQ_LAST) || 0);
  if (Date.now() - last < 3600 * 1000) { toast(T("📮 문의를 이미 보냈어요. 1시간 뒤에 다시 보낼 수 있어요.", "📮 Already sent. You can send again in an hour.")); return; }
  const f = { name: "", contact: "", msg: "" };
  const p = modal({ emoji: "📮", title: T("광고 · 제휴 문의", "Advertising inquiry"), html: `<p class="small">${T("더 윙어 2 하단 배너, 게임 안 이벤트·아이템 협찬 등 무엇이든 남겨 주세요. 확인 후 적어 주신 연락처로 답드려요.", "Banner ads, in-game sponsorship, anything. We will reply to the contact you leave.")}</p>
    <div class="inq"><input id="inq-name" maxlength="40" placeholder="${T("회사 · 이름 (선택)", "Company / name (optional)")}"/>
    <input id="inq-contact" maxlength="80" placeholder="${T("답받을 연락처 (이메일 등)", "Reply contact (email etc.)")}"/>
    <textarea id="inq-msg" maxlength="1000" rows="5" placeholder="${T("문의 내용", "Your message")}"></textarea></div>`,
    buttons: [{ label: T("보내기", "Send"), value: "send", cls: "btn-primary" }, { label: T("취소", "Cancel"), value: null }] });
  setTimeout(() => { for (const k of ["name", "contact", "msg"]) { const el = document.getElementById("inq-" + k); if (el) el.oninput = () => (f[k] = el.value); } }, 0);
  if ((await p) !== "send") return;
  const name = f.name.trim().slice(0, 40), contact = f.contact.trim().slice(0, 80), msg = f.msg.trim().slice(0, 1000);
  if (contact.length < 3 || msg.length < 5) { toast(T("⚠️ 연락처와 문의 내용을 적어 주세요", "⚠️ Please add a contact and a message")); return openAdInquiry(); }
  try {
    const a = await fbAuth();
    const id = `q${Date.now().toString(36)}${a.uid.slice(0, 6)}`;
    const w = fsDoc(`w2contact/${id}`, { uid: a.uid, name, contact, msg, lang: window.W2_LANG === "en" ? "en" : "ko", v: String(VERSION).slice(0, 20) }); w.currentDocument = { exists: false };
    const r = await fbCommit([w], a.tok);
    if (!r.ok) throw new Error(r.status);
    localStorage.setItem(INQ_LAST, String(Date.now()));
    track("ad_inquiry_sent");
    toast(T("📮 문의를 보냈어요. 고마워요!", "📮 Sent. Thank you!"), 3000);
  } catch { toast(T("⚠️ 보내지 못했어요. 잠시 뒤에 다시 해 주세요.", "⚠️ Could not send. Please try again later.")); }
}

/* ---------- 시작 ---------- */
function onlineStart() {
  feverRefresh(); noticeRefresh();
  setTimeout(weeklyClaimCheck, 2500);   // 지난주 주간 랭킹 보상
  setInterval(() => { if (!document.hidden) { feverRefresh(); noticeRefresh(); } }, 10 * 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) feverTick(); });
}

onlineStart();
