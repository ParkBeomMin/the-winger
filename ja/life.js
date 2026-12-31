/* 더 윙어 2 - 선수 생활: 명성 등급 · 상점(장비·전담팀·소모품·기부) · 감독 신뢰 · 계약 */
"use strict";

/* ---------- ⭐ 명성 등급 ---------- */
const FAME_GRADES = [
  [0, "🌱 無名"], [30, "🌿 有望株"], [100, "⭐ 注目の新星"], [170, "👕 一軍レギュラー"], [250, "🌟 リーグスター"],
  [370, "📣 ファンのヒーロー"], [500, "🏅 代表クラス"], [680, "🎯 リーグの顔"], [900, "💫 ワールドスター"], [1200, "🚀 スーパースター"],
  [1600, "👑 レジェンド級"], [2100, "🏛️ 生ける伝説"], [2800, "🐐 サッカーアイコン"], [3800, "⚡ サッカーの神"],
  [4400, "🌠 時代の主役"], [5200, "🗿 不滅の伝説"], [6200, "🪐 伝説を超えた伝説"], [7500, "🌌 サッカーそのもの"],
];
function fameGrade(f) {
  let i = 0; for (let k = 0; k < FAME_GRADES.length; k++) if (f >= FAME_GRADES[k][0]) i = k;
  const next = FAME_GRADES[i + 1];
  return { i, name: FAME_GRADES[i][1], next: next ? next[1] : null, need: next ? Math.ceil(next[0] - f) : 0, pct: next ? (f - FAME_GRADES[i][0]) / (next[0] - FAME_GRADES[i][0]) : 1 };
}

/* ---------- 🛍️ 상점 ----------
 * gear: 한 번 사면 영구 / staff: 고용(시즌마다 유지비) / item: 바로 쓰는 소모품 / give: 기부·라이프스타일(명성) */
const SHOP2 = [
  { id: "boots", cat: "gear", emoji: "👟", name: "特注スパイク", desc: "シュート・ドリブル +2", price: [150, 500, 1500, 5000, 15000] },
  { id: "insole", cat: "gear", emoji: "🦶", name: "スピードインソール", desc: "スピード +2", price: [200, 800, 3000, 10000] },
  { id: "guard", cat: "gear", emoji: "🧲", name: "守備バランスベルト", desc: "守備 +2", price: [200, 800, 3000, 10000] },
  { id: "passball", cat: "gear", emoji: "🎯", name: "パス感覚トレーニングボール", desc: "パス +2", price: [200, 800, 3000, 10000] },
  { id: "compress", cat: "gear", emoji: "🎽", name: "コンプレッションウェア", desc: "スタミナ +2", price: [200, 800, 3000, 10000] },
  { id: "shin", cat: "gear", emoji: "🛡️", name: "カーボン製すね当て", desc: "ケガのリスク -20%", price: [300, 1200, 5000] },
  { id: "gps", cat: "gear", emoji: "📡", name: "GPSトラッキングベスト", desc: "練習効率 +6%", price: [400, 1500, 6000] },
  { id: "jump", cat: "gear", emoji: "🦘", name: "ジャンプトレーナー", desc: "ヘディング決定力 +4 · CKでのヘディング機会 +30%（レベルごと）", price: [500, 2000, 7000] },
  { id: "studs", cat: "gear", emoji: "🦵", name: "タックル用スタッド", desc: "自分のタックル成功 +3%p · 1対1で抜かれる確率 -3%p（レベルごと）", price: [400, 1500, 6000] },
  { id: "aerial", cat: "gear", emoji: "🪖", name: "空中戦トレーニング機", desc: "相手のクロス・CK阻止 +4%p · CK守備での競り合い +40%（レベルごと）", price: [400, 1500, 6000] },
  { id: "balance", cat: "gear", emoji: "🛹", name: "バランスボード", desc: "プレス下のキープ力：タックルで奪われる確率 -3%p · プレスを受けた時のパス +1.2%p（レベルごと）", price: [400, 1500, 6000] },
  { id: "vision", cat: "gear", emoji: "🔭", name: "縦パス・ビジョン練習", desc: "前へのパス成功 +1.5%p · 縦パスの選択 +10%（レベルごと）", price: [500, 2000, 7000] },
  { id: "trainer", cat: "staff", emoji: "🧑‍🏫", name: "パーソナルトレーナーチーム", desc: "練習効率 +10%", price: [300, 1000, 3000] },
  { id: "recovery", cat: "staff", emoji: "🧊", name: "リハビリ・回復センター", desc: "休養 +8 · 練習の疲労 -2", price: [200, 700, 2000] },
  { id: "nutrition", cat: "staff", emoji: "🥗", name: "専属栄養士", desc: "毎ターン コンディション +2", price: [250, 900, 3000] },
  { id: "mental", cat: "staff", emoji: "🧘", name: "メンタルコーチ", desc: "不調の試合でも25%で調子をキープ", price: [400, 1500, 5000] },
  { id: "analyst", cat: "staff", emoji: "📊", name: "戦力分析官", desc: "オート勝負どころ成功 +4%p", price: [600, 2500, 8000] },
  { id: "agent", cat: "staff", emoji: "💼", name: "代理人", desc: "移籍オファー +1 · 年俸交渉 +8%", price: [300, 2000, 10000] },
  { id: "chef", cat: "staff", emoji: "🍳", name: "専属シェフ", desc: "31歳以降の衰えによる低下幅 -15%", price: [3000] },
  { id: "interp", cat: "staff", emoji: "🗣️", name: "通訳・適応マネージャー", desc: "新チームでは監督の信頼 +10からスタート", price: [1500] },
  { id: "cover", cat: "staff", emoji: "🧱", name: "カバーリングコーチ", desc: "シュートコースのカバー +15% · 自分のシュートブロック +3%p（レベルごと）", price: [500, 2000, 7000] },
  { id: "reader", cat: "staff", emoji: "🕵️", name: "インターセプト分析コーチ", desc: "パスコースでのインターセプト +12% · マーク相手へのパス -1.5%p（レベルごと）", price: [500, 2000, 7000] },
  { id: "creator", cat: "staff", emoji: "🎨", name: "プレーメーカーコーチ", desc: "自分のパスから生まれたシュートの期待値 +5% · 決定的なパスの選択 +20%（レベルごと）", price: [600, 2500, 8000] },
  { id: "massage", cat: "item", emoji: "💆", name: "スポーツマッサージ", desc: "コンディション +30", cost: () => Math.max(30, payRef() * 1.5) },
  { id: "camp", cat: "item", emoji: "🏕️", name: "特別個人キャンプ", desc: "次の練習 2倍", cost: () => Math.max(80, payRef() * 4) },
  { id: "cryo", cat: "item", emoji: "❄️", name: "クライオセラピー", desc: "ケガが1ターン早く回復", cost: () => Math.max(100, payRef() * 6) },
  { id: "talk", cat: "item", emoji: "📋", name: "監督と面談", desc: "監督の信頼 +8（シーズン2回まで）", cost: () => Math.max(60, payRef() * 3) },
  { id: "mreset", cat: "item", emoji: "🧘", name: "メンタルリセット", desc: "調子が1段階回復", cost: () => Math.max(50, payRef() * 2) },
  { id: "video", cat: "item", emoji: "🎬", name: "相手分析ビデオ", desc: "次の試合 オート勝負どころ成功 +10%", cost: () => Math.max(60, payRef() * 2.5) },
  { id: "talentlab", cat: "item", emoji: "🧬", name: "才能開発プログラム", desc: "選んだ能力値の熟練度 +6（ボタンで能力値を選択）", cost: () => Math.max(150, payRef() * 8) },
  { id: "clinic", cat: "give", emoji: "⚽", name: "少年サッカー教室を支援", desc: "名声 +30（シーズン1回）", price: [1000], repeat: true },
  { id: "car", cat: "give", emoji: "🏎️", name: "スーパーカー", desc: "名声 +15", price: [20000] },
  { id: "house", cat: "give", emoji: "🏠", name: "海辺の豪邸", desc: "名声 +25", price: [30000] },
  { id: "foundation", cat: "give", emoji: "🤝", name: "慈善財団を設立", desc: "名声 +150 · キャリアスコア +20", price: [10000] },
  { id: "scholar", cat: "give", emoji: "🎓", name: "ユース奨学財団", desc: "名声 +60 · キャリアスコア +10", price: [15000] },
  { id: "stadium", cat: "give", emoji: "🏟️", name: "故郷にサッカー場を寄贈", desc: "名声 +400 · キャリアスコア +40", price: [50000] },
];
/* 상점 아이콘: assets/shop/<id>.webp (뮤즈 제작, 화풍 A). 그림을 못 불러오면 이모지로 */
const shopIc = (it) => `<span class="shop-ic" data-e="${it.emoji}"><img src="assets/shop/${it.id}.webp" alt="" width="44" height="44" loading="lazy" onerror="this.parentNode.textContent=this.parentNode.dataset.e" /></span>`;
const SHOP_CAT = [["gear", "🎽 ギア"], ["staff", "👥 専属スタッフ"], ["item", "🧴 消耗品"], ["give", "💝 寄付・生活"]];
const G = (id) => (S && S.gear && S.gear[id]) || 0;
function payRef() { return S.contract && S.phase === "pro" ? S.contract.sal : 20; }
function staffFee() { return SHOP2.filter((x) => x.cat === "staff").reduce((s, x) => s + (G(x.id) ? Math.round(x.price[G(x.id) - 1] * .25) : 0), 0); }
/* 시즌이 시작될 때 전담팀 유지비를 내요. 돈이 모자라면 비싼 쪽부터 계약이 끝나요 */
function payStaff() {
  let fee = staffFee();
  if (!fee) return null;
  const lapsed = [];
  while (fee > S.money) {
    const it = SHOP2.filter((x) => x.cat === "staff" && G(x.id)).sort((a, b) => b.price[G(b.id) - 1] - a.price[G(a.id) - 1])[0];
    if (!it) break;
    S.gear[it.id]--; lapsed.push(it.name); fee = staffFee();
  }
  S.money -= fee;
  return { fee, lapsed };
}
function shopBuy(it, key) {
  const lv = G(it.id);
  if (it.cat === "item") {
    const c = Math.round(it.cost());
    // 결과는 상점 창 안(누른 줄 바로 아래)에 보여줘요: { ok, msg }
    if (S.money < c) return { ok: false, msg: T(`💸 お金が足りません（あと${fmtMoney(c - S.money)}必要）`, `💸 Not enough money (${fmtMoney(c - S.money)} short)`) };
    if (it.id === "cryo" && !(S.injured > 0)) return { ok: false, msg: T("🙆 今はケガをしていません", "🙆 You're not injured right now") };
    if (it.id === "massage" && S.cond >= 100) return { ok: false, msg: T("🙆 コンディションはすでに満タンです", "🙆 Condition is already full") };
    if (it.id === "camp" && (S.buff || 1) >= 2) return { ok: false, msg: T("🏕️ 次の練習2倍はすでに適用中です", "🏕️ Your next training is already doubled") };
    const ssnK = S.pro ? "p" + S.pro.season : "y" + S.year;
    if (it.id === "talk" && ((S.flags.talk || {})[ssnK] || 0) >= 2) return { ok: false, msg: T("📋 今シーズンの面談は2回とも済みました", "📋 You've used both talks this season") };
    if (it.id === "talk" && (S.trust ?? 50) >= 100) return { ok: false, msg: T("🙆 監督の信頼はすでに最高です", "🙆 Coach trust is already maxed") };
    if (it.id === "mreset" && (S.form || 0) >= 2) return { ok: false, msg: T("🙆 調子はすでに良好です", "🙆 Your form is already great") };
    if (it.id === "video" && S.video) return { ok: false, msg: T("🎬 次の試合の分析はもう準備できています", "🎬 Next match analysis is already ready") };
    S.money -= c;
    let eff = "";
    if (it.id === "massage") { const b0 = S.cond; S.cond = clamp(S.cond + 30, 0, 100); eff = T(`コンディション ${Math.round(b0)} → ${Math.round(S.cond)}`, `Condition ${Math.round(b0)} → ${Math.round(S.cond)}`); }
    if (it.id === "camp") { S.buff = Math.max(S.buff || 1, 2); eff = T("次の練習 2倍", "Next training ×2"); }
    if (it.id === "talk") { S.flags.talk = { [ssnK]: ((S.flags.talk || {})[ssnK] || 0) + 1 }; const t0 = S.trust ?? 50; addTrust(8); eff = T(`監督の信頼 ${Math.round(t0)} → ${Math.round(S.trust)}（今シーズン ${S.flags.talk[ssnK]}/2）`, `Trust ${Math.round(t0)} → ${Math.round(S.trust)} (${S.flags.talk[ssnK]}/2 this season)`); }
    if (it.id === "mreset") { S.form = clamp((S.form || 0) + 1, -3, 3); eff = T(`調子 → ${formStr(S.form)}`, `Form → ${formStr(S.form)}`); }
    if (it.id === "video") { S.video = 1; eff = T("次の試合 オート勝負どころ +10%", "Next match auto moments +10%"); }
    if (it.id === "cryo") { S.injured = Math.max(0, S.injured - 1); eff = S.injured > 0 ? T(`ケガ 残り${S.injured}ターン`, `${S.injured} injury turn(s) left`) : T("ケガから回復！", "Fully recovered!"); }
    if (it.id === "talentlab") { const o = addMast(key, 6); toast(o.length ? o.map((x) => x.msg).join(" · ") : `🧬 ${STAT_NAME[key]} 熟練度 +6`, 3000); if (S.awake) S.awake.length = 0; }
    addLog(`🛍️ ${it.name} (${fmtMoney(c)})`); Sfx.good(); save();
    return { ok: true, msg: `✅ ${it.name}${eff ? " · " + eff : ""} · −${fmtMoney(c)}` };
  }
  const once = it.cat === "give" && !it.repeat;
  if (once && lv) return { ok: false, msg: T("すでに持っています", "Already owned") };
  if (it.repeat && S.flags["give_" + it.id] === (S.pro ? S.pro.season : S.year)) return { ok: false, msg: T("🙆 今シーズンはすでに支援しました", "🙆 Already sponsored this season") };
  const price = it.price[it.repeat ? 0 : lv];
  if (price == null) return { ok: false, msg: T("最高レベルです", "Already at max level") };
  if (S.money < price) return { ok: false, msg: T(`💸 お金が足りません（あと${fmtMoney(price - S.money)}必要）`, `💸 Not enough money (${fmtMoney(price - S.money)} short)`) };
  S.money -= price;
  if (!it.repeat) S.gear[it.id] = lv + 1;
  if (it.id === "boots") { S.stats.sho = clamp(S.stats.sho + 2, 1, statCap("sho")); S.stats.dri = clamp(S.stats.dri + 2, 1, statCap("dri")); }
  if (it.id === "insole") S.stats.spd = clamp(S.stats.spd + 2, 1, statCap("spd"));
  const gk = { guard: "def", passball: "pas", compress: "sta" }[it.id];   // 능력치 장비 (v2.18.0)
  if (gk) S.stats[gk] = clamp(S.stats[gk] + 2, 1, statCap(gk));
  const fameAdd = { clinic: 30, car: 15, house: 25, foundation: 150, stadium: 400, scholar: 60 }[it.id];
  if (fameAdd) { S.fame += fameAdd; if (it.id === "foundation" || it.id === "stadium" || it.id === "scholar") S.career.awardScore = (S.career.awardScore || 0) + (it.id === "stadium" ? 40 : it.id === "scholar" ? 10 : 20); news(`💝 ${S.name}, ${it.name}${it.id === "clinic" ? "" : "!"}`); }
  if (it.repeat) S.flags["give_" + it.id] = S.pro ? S.pro.season : S.year;
  addLog(`🛍️ ${it.name}${it.cat === "gear" || it.cat === "staff" ? ` Lv.${S.gear[it.id]}` : ""} (${fmtMoney(price)})`);
  if (typeof track === "function") track("shop_buy", { item: it.id });
  Sfx.good(); save();
  return { ok: true, msg: `✅ ${it.name}${it.cat === "gear" || it.cat === "staff" ? ` Lv.${S.gear[it.id]}` : ""}${fameAdd ? ` · ⭐ +${fameAdd}` : ""} · −${fmtMoney(price)}` };
}
async function openShop(cat = "gear") {
  const row = (it) => {
    const lv = G(it.id);
    if (it.id === "talentlab") return `<div class="shop-row">${shopIc(it)}<div><b>${it.name}</b><small>${T("選んだ能力値の熟練度 +6 · 覚醒・超越の変化を確認してから買えます", "+6 mastery to a stat · preview awakening and breakthrough first")}</small></div><button class="btn btn-primary sm" data-tl="1">${T("開く", "Open")}</button></div>`;
    if (it.cat === "item") return `<div class="shop-row">${shopIc(it)}<div><b>${it.name}</b><small>${it.desc}</small></div><button class="btn btn-primary sm" data-buy="${it.id}" ${S.money < it.cost() ? "disabled" : ""}>${fmtMoney(Math.round(it.cost()))}</button></div>`;
    const max = it.cat === "give" ? (it.repeat ? 99 : 1) : it.price.length;
    const done = !it.repeat && lv >= max;
    const price = it.price[it.repeat ? 0 : lv];
    const fee = it.cat === "staff" && lv ? ` · 維持費 ${fmtMoney(Math.round(it.price[lv - 1] * .25))}/シーズン` : "";
    const given = it.repeat && S.flags["give_" + it.id] === (S.pro ? S.pro.season : S.year);
    return `<div class="shop-row">${shopIc(it)}<div><b>${it.name}${it.cat === "gear" || it.cat === "staff" ? ` Lv.${lv}/${max}` : lv ? " ✓" : ""}</b><small>${it.desc}${fee}</small></div>${done ? "<em>所持</em>" : given ? "<em>支援済み</em>" : `<button class="btn btn-primary sm" data-buy="${it.id}" ${S.money < price ? "disabled" : ""}>${fmtMoney(price)}</button>`}</div>`;
  };
  const html = () => `<p class="small">💰 所持金 <b>${fmtMoney(S.money)}</b>${staffFee() ? ` · 専属スタッフ維持費 ${fmtMoney(staffFee())}/シーズン` : ""}</p>
    <div class="seg wrap lg-seg">${SHOP_CAT.map(([k, n]) => `<button class="${k === cat ? "on" : ""}" data-cat="${k}">${n}</button>`).join("")}</div>
    ${cat === "staff" ? `<p class="small">専属スタッフはシーズン開始ごとに維持費がかかります。お金が足りないと契約終了です。</p>` : ""}
    ${SHOP2.filter((x) => x.cat === cat).map(row).join("")}`;
  const p = modal({ title: "🛍️ ショップ", wide: true, html: `<div id="shop-in">${html()}</div>`, buttons: [{ label: "閉じる", value: 1, cls: "btn-ghost" }] });
  let last = null;
  // 돈이 모자라도 누를 수 있게(이유를 알려줘요), 소모품은 지금 상태 표시, 방금 산 결과는 그 줄 바로 아래에
  const decorate = () => {
    const box = $("shop-in"); if (!box) return;
    box.querySelectorAll("[data-buy]").forEach((b) => { if (b.disabled) { b.disabled = false; b.classList.add("lack"); } });
    const tk = ((S.flags.talk || {})[S.pro ? "p" + S.pro.season : "y" + S.year]) || 0;
    const st = { massage: T(`現在 ${Math.round(S.cond)}`, `now ${Math.round(S.cond)}`), camp: (S.buff || 1) >= 2 ? T("適用中", "active") : "", cryo: S.injured > 0 ? T(`ケガ ${S.injured}ターン`, `injured ${S.injured}`) : T("ケガなし", "not injured"), talk: T(`信頼 ${Math.round(S.trust ?? 50)} · ${tk}/2`, `trust ${Math.round(S.trust ?? 50)} · ${tk}/2`), mreset: T(`現在 ${formStr(S.form || 0)}`, `now ${formStr(S.form || 0)}`), video: S.video ? T("準備OK", "ready") : "" };
    for (const [id, t] of Object.entries(st)) { const b = box.querySelector(`[data-buy="${id}"]`), sm = b && b.closest(".shop-row") && b.closest(".shop-row").querySelector("small"); if (sm && t) sm.insertAdjacentHTML("beforeend", ` <i class="shop-st">${t}</i>`); }
    if (last && last.msg) {
      const row = box.querySelector(`[data-buy="${last.id}"]`), at = row ? row.closest(".shop-row") : null;
      const el = `<div class="shop-msg ${last.ok ? "ok" : "no"}" role="status">${last.msg}</div>`;
      if (at) at.insertAdjacentHTML("afterend", el); else box.insertAdjacentHTML("afterbegin", el);
      const m = box.querySelector(".shop-msg"); if (m && m.scrollIntoView) m.scrollIntoView({ block: "nearest" });
      if (row) { row.classList.add("hit"); setTimeout(() => row.classList.remove("hit"), 400); }
    }
  };
  const bind = () => {
    decorate();
    document.querySelectorAll("#shop-in [data-cat]").forEach((b) => b.onclick = () => { cat = b.dataset.cat; last = null; $("shop-in").innerHTML = html(); bind(); });
    document.querySelectorAll("#shop-in [data-tl]").forEach((b) => b.onclick = () => { const c = document.querySelector("#modal [data-i]"); if (c) c.click(); openTalentLab(null, "shop"); });
    document.querySelectorAll("#shop-in [data-buy]").forEach((b) => b.onclick = () => { const r = shopBuy(SHOP2.find((x) => x.id === b.dataset.buy), b.dataset.k); last = r ? { ...r, id: b.dataset.buy } : null; if (last && !last.ok && typeof Sfx !== "undefined" && Sfx.bad) Sfx.bad(); $("shop-in").innerHTML = html(); bind(); });
  };
  bind();
  await p; renderMain();
}

/* ---------- 🧬 재능 개발 프로그램 (전용 창) ----------
 * 능력치를 고르면 이번 구매로 숙련·각성·초월 게이지가 어떻게 변하는지 미리 보여주고, 확인 버튼을 눌러야 결제돼요 */
const tlItem = () => SHOP2.find((x) => x.id === "talentlab");
const tlAmt = () => 6 * (1 + ((typeof F === "function" && F("mast")) || 0));   // 피버 중엔 숙련 보너스가 붙어요
const TL_KEYS = { am: ["pas", "sho"], cm: ["pas", "sta"], dm: ["def", "pas"], tg: ["sho", "spd"], ss: ["sho", "dri"], if: ["sho", "dri"], tw: ["dri", "pas"], cb: ["def", "sta"], fb: ["spd", "def"], wb: ["spd", "sta"] };
function tlMainKeys() {
  const me = typeof W !== "undefined" && W && W.p && W.p.me, sr = me && typeof subOk === "function" && subOk(me) ? me.sr : null;
  if (sr && TL_KEYS[sr]) return TL_KEYS[sr];
  return Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]);
}
/* n번 샀을 때의 결과 (addMast와 같은 규칙) */
function tlPreview(k, n) {
  let tal = S.talent[k], m = (S.mast && S.mast[k]) || 0, tg = tgOf(k);
  const tr = trOf(k), amt = tlAmt(), ev = [];
  for (let i = 1; i <= n; i++) {
    if (tal < 5) {
      m += amt;
      while (tal < 5 && m >= MAST_NEED[tal]) { m -= MAST_NEED[tal]; tal++; ev.push({ i, to: tal }); }
      if (tal >= 5) { if (m && tr < 3) tg = Math.min(100, tg + m * trStep(tr) / 2); m = 0; }
    } else if (tr < 3) tg = Math.min(100, tg + amt * trStep(tr) / 2);
  }
  return { tal, m, tg, ev, chance: tal >= 5 && tr < 3 ? (tg >= 100 ? 100 : Math.min(100, Math.round(TR_BASE[tr] + tal + tg * .1))) : 0 };
}
const tlOk = (k) => !(S.talent[k] >= 5 && (trOf(k) >= 3 || tgOf(k) >= 100));
const tlToNext = (k) => S.talent[k] < 5 ? Math.max(1, Math.ceil((mastNeed(k) - ((S.mast && S.mast[k]) || 0)) / tlAmt())) : 99;
function buyTalent(k, n) {
  const it = tlItem(), c = Math.round(it.cost()), out = [];
  let done = 0;
  for (let i = 0; i < n; i++) { if (S.money < c) break; S.money -= c; done++; out.push(...addMast(k, 6)); }
  if (S.awake) S.awake.length = 0;
  if (done) addLog(`🛍️ ${it.name} ×${done} → ${STAT_NAME[k]} (${fmtMoney(c * done)})`);
  save();
  return { out, done };
}
function openTalentLab(pre, back) {
  const it = tlItem(), main = tlMainKeys();
  let sel = pre && tlOk(pre) ? pre : null, qty = 1;
  const html = () => {
    const c = Math.round(it.cost()), maxQ = Math.max(1, Math.min(5, Math.floor(S.money / c)));
    if (qty > maxQ) qty = maxQ;
    const near = STAT_KEYS.filter((k) => tlOk(k) && S.talent[k] < 5).sort((a, b) => tlToNext(a) - tlToNext(b))[0];
    const fb = (typeof F === "function" && F("mast")) || 0, amt = Math.round(tlAmt() * 10) / 10;
    const rows = STATS.map((s) => {
      const k = s.key, pv = sel === k ? tlPreview(k, qty) : null, can = tlOk(k);
      let bar, line;
      if (S.talent[k] < 5) {
        const need = mastNeed(k), have = (S.mast && S.mast[k]) || 0, w0 = have / need * 100;
        const add = pv ? (pv.ev.length ? 100 - w0 : (pv.m - have) / need * 100) : 0;
        bar = `<div class="tl-bar"><i style="width:${w0}%"></i>${pv ? `<b style="left:${w0}%;width:${Math.max(0, add)}%"></b>` : ""}</div>`;
        line = pv ? (pv.ev.length ? pv.ev.map((e) => T(`⚡ ${e.i}回目で★${e.to - 1} → ★${e.to} 覚醒！`, `⚡ Purchase ${e.i}: ★${e.to - 1} → ★${e.to}!`)).join(" ") : T(`熟練度 ${Math.round(have)} → ${Math.round(pv.m)} / ${need} · 覚醒まであと${tlToNext(k) - qty}回`, `Mastery ${Math.round(have)} → ${Math.round(pv.m)} / ${need} · ${tlToNext(k) - qty} more to awaken`))
          : T(`熟練度 ${Math.round(have)} / ${need} · 覚醒まであと${tlToNext(k)}回`, `Mastery ${Math.round(have)} / ${need} · ${tlToNext(k)} to awaken`);
      } else if (trOf(k) < 3) {
        const g = tgOf(k);
        bar = `<div class="tl-bar tg"><i style="width:${g}%"></i>${pv ? `<b style="left:${g}%;width:${Math.max(0, pv.tg - g)}%"></b>` : ""}</div>`;
        line = g >= 100 ? T("🌌 ゲージ満タン · 次の超越チャレンジは成功確定（練習でチャレンジ）", "🌌 Gauge full · next breakthrough try is certain (train it)")
          : pv ? T(`🌌 超越ゲージ ${Math.round(g)}% → ${Math.round(pv.tg)}% · 超越確率 ${transChance(k)}% → ${pv.chance}%`, `🌌 Gauge ${Math.round(g)}% → ${Math.round(pv.tg)}% · chance ${transChance(k)}% → ${pv.chance}%`)
          : T(`🌌 超越ゲージ ${Math.round(g)}% · 超越確率 ${transChance(k)}%`, `🌌 Gauge ${Math.round(g)}% · chance ${transChance(k)}%`);
      } else { bar = `<div class="tl-bar done"><i style="width:100%"></i></div>`; line = T("✦✦✦ 完成", "✦✦✦ Complete"); }
      const badge = `${k === near ? `<em class="tl-bd near">${T("⚡ 覚醒間近", "⚡ Close")}</em>` : ""}${main.includes(k) ? `<em class="tl-bd main">${T("🎯 主力", "🎯 Key")}</em>` : ""}`;
      return `<button class="tl-row ${sel === k ? "on" : ""}" data-k="${k}" ${can ? "" : "disabled"}><div class="tl-top"><span>${s.emoji} ${s.name} <b>${Math.round(S.stats[k])}</b></span><span class="tl-st">${talentStr(k)}</span>${badge}</div>${bar}<small>${line}</small></button>`;
    }).join("");
    return `<p class="small">${T("1回", "Each")} <b>${fmtMoney(c)}</b> · ${T("熟練度", "mastery")} +${fb ? `<s>6</s> <b>${amt}</b> 🎉${T("フィーバー", "Fever")}` : "6"} · 💰 ${T("所持金", "You have")} <b>${fmtMoney(S.money)}</b><br/><span class="tl-note">${T("価格は年俸に連動し、年俸が上がると価格も上がります", "Price follows your salary")}</span></p>
      <div class="tl-list">${rows}</div>
      <div class="tl-qty"><span>${T("回数", "Times")}</span>${[1, 2, 3, 4, 5].map((q) => `<button class="${q === qty ? "on" : ""}" data-q="${q}" ${q > maxQ ? "disabled" : ""}>×${q}</button>`).join("")}</div>
      <button class="btn btn-primary tl-go" id="tl-go" ${sel && S.money >= c * qty ? "" : "disabled"}>${sel ? `🧬 ${T(`${STAT_NAME[sel]}に使う`, `Use on ${STAT_NAME[sel]}`)} ×${qty} · ${fmtMoney(c * qty)}<small>${T("残金", "Left")} ${fmtMoney(S.money - c * qty)}</small>` : T("能力値を選んでください", "Pick a stat")}</button>`;
  };
  const p = modal({ emoji: "🧬", title: T("才能開発プログラム", "Talent development"), wide: true, html: `<div id="tl-in">${html()}</div>`, buttons: [{ label: T("閉じる", "Close"), value: 1, cls: "btn-ghost" }] });
  const bind = () => {
    document.querySelectorAll("#tl-in [data-k]").forEach((b) => b.onclick = () => { sel = b.dataset.k; Sfx.tap(); $("tl-in").innerHTML = html(); bind(); });
    document.querySelectorAll("#tl-in [data-q]").forEach((b) => b.onclick = () => { qty = +b.dataset.q; $("tl-in").innerHTML = html(); bind(); });
    const go = $("tl-go");
    if (go) go.onclick = async () => {
      if (!sel) return;
      const k = sel, r = buyTalent(k, qty);
      if (!r.done) return toast(T("お金が足りません", "Not enough money"));
      const aw = r.out.filter((x) => x.kind === "awake");
      if (aw.length) {
        if (Sfx.levelup) Sfx.levelup(); else Sfx.good();
        await modal({ emoji: "🧬", title: T("才能覚醒！", "Talent awakened!"), html: `<p class="tl-aw">${aw.map((x) => x.msg).join("<br/>")}</p><p class="small">${T("星が増えるほど練習での成長幅が大きくなります", "Higher stars mean bigger training gains")}</p>`, buttons: [{ label: T("OK", "Nice"), value: 1, cls: "btn-primary" }] });
      } else {
        Sfx.good();
        toast(r.out.length ? r.out.map((x) => x.msg).join(" · ") : `🧬 ${STAT_NAME[k]} ${S.talent[k] < 5 ? T(`熟練度 ${Math.round(S.mast[k] || 0)} / ${mastNeed(k)}`, `mastery ${Math.round(S.mast[k] || 0)} / ${mastNeed(k)}`) : T(`超越ゲージ ${Math.round(tgOf(k))}%`, `gauge ${Math.round(tgOf(k))}%`)}`, 3000);
      }
      if (typeof renderMain === "function" && S.phase) renderMain();
      openTalentLab(tlOk(k) ? k : null, back);
    };
  };
  bind();
  p.then(() => { if (back === "shop") openShop("item"); else if (typeof renderMain === "function") renderMain(); });
}


/* ---------- 👔 감독 신뢰 ----------
 * 0~100. 선발 경쟁에 ±6 정도로 실려요. 감독이 바뀌거나 이적하면 다시 쌓아야 해요. */
function syncTrust() {
  if (!S.pro || !W) return false;
  const co = coachOf(S.pro.club);
  if (S.trustCoach !== co.n) {
    const changed = !!S.trustCoach && S.trustClub === S.pro.club;
    const newClub = S.trustClub !== S.pro.club;
    S.trustCoach = co.n; S.trustClub = S.pro.club; S.trust = (changed ? 45 : 50) + (newClub && G("interp") ? 10 : 0);
    return changed;
  }
  return false;
}
function addTrust(v, why) {
  if (S.trust == null) S.trust = 50;
  const before = S.trust;
  if (v < 0) v *= 1 + (typeof tfx === "function" ? tfx("trust") : 0);   // 칭호 효과: 신뢰 하락 절반(원클럽맨·완벽주의자) / 더 크게(악동)
  S.trust = clamp(Math.round(S.trust + v), 0, 100);
  return S.trust !== before ? `👔 監督の信頼 ${v > 0 ? "+" : ""}${S.trust - before}${why ? `（${why}）` : ""}` : null;
}
function trustLabel(t = S.trust ?? 50) { return t >= 80 ? "💚 絶対的信頼" : t >= 60 ? "🙂 信頼" : t >= 40 ? "😐 普通" : t >= 20 ? "😟 疑念" : "🧊 冷遇"; }

/* ---------- ✍️ 계약 ----------
 * 기간(년) · 라운드 수당 · 바이아웃. 계약 중 이적은 구단 동의가 필요해요. */
function plainSalary(lg, str) { return Math.round(LEAGUES[lg].pay * Math.pow(OVR() / 65, 2) * (1 + (str - 70) / 80) * (1 + G("agent") * .08)); }
function baseSalary(lg, str) {
  const v = plainSalary(lg, str);
  return LEAGUES[lg].gulf ? Math.max(v, 2 * curSalary()) : v;   // 걸프는 지금 받는 수당의 2배 이상을 보장해요
}
/* 지금 소속팀 라운드 수당 (계약이 있으면 계약 수당) */
function curSalary() {
  if (!S.pro || LEAGUES[S.pro.league].gulf) return 0;
  const c = S.contract; if (c && c.club === S.pro.club && c.sal) return c.sal;
  return Math.round(LEAGUES[S.pro.league].pay * Math.pow(OVR() / 65, 2) * (1 + (clubStr(S.pro.league, S.pro.club) - 70) / 80) * (1 + G("agent") * .08));
}
function defaultYears() { return S.age <= 23 ? 4 : S.age <= 28 ? 3 : 2; }
function releaseOf(sal) { return Math.max(1, Math.round(Math.max(marketValue(W.p.me) * 1.6, sal * 36 / 10000))); }   // 억 단위 (시장가치의 1.6배, 최소 두 시즌 연봉)
/* 협상: 그대로 / 조금 더 / 크게. 실패하면 처음 제안으로 */
async function negotiate(o, title) {
  const base = Math.max(baseSalary(o.league, o.str), o.floor || 0), yrs = defaultYears();
  const pAsk = clamp(.72 + G("agent") * .08 + (S.fame >= 250 ? .08 : 0) + (S.flags.renewWill && S.pro && o.club === S.pro.club ? .1 : 0), .3, .95), pBig = clamp(.38 + G("agent") * .1 + (S.fame >= 500 ? .1 : 0), .15, .85);
  const v = await modal({
    emoji: "✍️", title: title || `${esc(o.club)} 契約交渉`, wide: true,
    html: `<p>クラブの提示：<b>${yrs}年</b> · 出場給 <b>${fmtMoney(base)}</b><br/><small>契約解除金 ${fmtMV(releaseOf(base))} · ゴール・アシストごとに出場給の15%ボーナス</small></p>
      <p class="small">代理人 Lv.${G("agent")} · 名声 ${fameGrade(S.fame).name}</p>`,
    buttons: [
      { label: `🤝 そのままサイン（${fmtMoney(base)}）`, value: 1, cls: "btn-primary" },
      { label: `📈 もう少し（+15%）`, hint: `成功確率 ${Math.round(pAsk * 100)}%`, value: 2 },
      { label: `💰 強気に要求（+35%）`, hint: `成功確率 ${Math.round(pBig * 100)}% · 失敗すると監督の信頼 -5`, value: 3 },
    ],
  });
  let sal = base, msg = "提示どおりにサインしました";
  if (v === 2) { if (Math.random() < pAsk) { sal = Math.round(base * 1.15); msg = "交渉成功！出場給 +15%"; } else msg = "クラブに断られ、最初の条件でサインしました"; }
  if (v === 3) { if (Math.random() < pBig) { sal = Math.round(base * 1.35); msg = "交渉大成功！出場給 +35%"; } else { msg = "クラブの機嫌を損ねました。最初の条件でサイン"; S.trustPenalty = 5; } }
  S.contract = { club: o.club, years: yrs, sal, rel: releaseOf(sal), since: S.pro ? S.pro.season || 1 : 1 };
  addLog(`✍️ ${o.club}と${yrs}年契約 · 出場給 ${fmtMoney(sal)} · ${msg}`);
  toast(`✍️ ${msg}`, 2800);
  return S.contract;
}
/* ✍️ 계약금: 이적료의 1% (에이전트 레벨마다 +0.25%p), 자유 이적은 시장가치의 0.5%. 새 계약 한 시즌 수당의 1.5배까지 */
const fmtFund = (v) => (v < 0 ? "−" : "") + fmtMV(Math.abs(Math.round(v)));
function signBonus(fee, free, ct) {
  if (!fee) return 0;
  const rate = free ? .005 : .01 + G("agent") * .0025, sal = (ct && ct.sal) || 0;
  const b = Math.round(Math.min(fee * 10000 * rate, sal * ROUNDS * 1.5));
  if (b <= 0) return 0;
  S.money += b;
  const pct = (rate * 100).toFixed(rate * 100 % 1 ? 2 : 0) + "%";
  addLog(T(`💰 契約金 +${fmtMoney(b)}（${free ? "フリー移籍" : "移籍金 " + fmtMV(fee)}の${pct}）`, `💰 Signing bonus +${fmtMoney(b)} (${pct} of ${free ? "market value" : "the fee"})`));
  toast(T(`💰 契約金 +${fmtMoney(b)}`, `💰 Signing bonus +${fmtMoney(b)}`), 2600);
  return b;
}
/* 계약 중 다른 구단 제안을 받아들이면 지금 구단이 동의해야 해요 */
function releaseChance(o) {
  const c = S.contract;
  if (!c || c.club !== S.pro.club || c.years <= 0) return 1;
  const up = LEAGUES[o.league].tier - LEAGUES[S.pro.league].tier;
  let p = .35 + up * .22 + (c.years <= 1 ? .35 : 0) + ((S.trust ?? 50) < 35 ? .15 : 0) + (S.pro.lastBench ? .1 : 0) + (o.big ? BIG.rel : 0) - derbyRel(o.club);
  return clamp(p, .12, .95);
}
function contractLine() {
  const c = S.contract;
  if (!c || !S.pro || c.club !== S.pro.club) return "";
  return `✍️ 契約残り${c.years}年 · 出場給 ${fmtMoney(c.sal)} · 契約解除金 ${fmtMV(c.rel)}`;
}

/* ---------- 🇰🇷 A매치: 실제 국가대표 명단(세계 선수 풀에서 뽑은 베스트)으로 소집 · 실제 경기 ---------- */
function callUp() {
  if (!W || S.injured > 0) return;
  const nat = myNat(), fl = NATIONS[nat].flag, sq = nationSquads(11), kr = sq[nat];
  if (!kr) return;
  const inXI = kr.xi.some((p) => p.id === "me"), inBench = kr.bench.some((p) => p.id === "me");
  const opps = Object.keys(sq).filter((n) => n !== nat);
  news(`${fl} 国際Aマッチのメンバー発表 · キャプテン ${[...kr.xi].sort((a, b) => pOvr(b) - pOvr(a))[0].n}${inXI || inBench ? ` · ${S.name}が選出` : ""}`);
  if (inXI || inBench) pushSig("national", { xi: inXI, opp: pick(opps) });
}
function aMatch(S, d) {
  const nat = myNat(), fl = NATIONS[nat].flag, sq = nationSquads(11);
  if (!d || !sq[nat] || !sq[d.opp]) return "国際Aマッチが中止になりました";
  const A = natTeam(sq, nat), B = natTeam(sq, d.opp), m = typeof ENG5 !== "undefined" && ENG5.on ? runSim(A, B, { moments: true, auto: autoMoment }) : genMatch(A, B);
  if (!m.sim) resolveAuto(m);
  const res = finishMatch(m), x = [...res.all.values()].find((v) => v.p.id === "me");
  const out = [`${natTag(nat)} ${res.hg}:${res.ag} ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}`];
  if (x) {
    S.career.caps = (S.career.caps || 0) + 1; S.career.ig = (S.career.ig || 0) + x.g;
    out.push(`${x.mins}分出場 · 採点 ${res.ratings.get(x.p)}${x.g ? ` · ⚽${x.g}` : ""}${x.a ? ` · 🅰️${x.a}` : ""} · 国際Aマッチ ${S.career.caps}試合`);
    out.push(addFame(S, 8 + x.g * 6 + (res.mom === x.p ? 6 : 0)));
    if (x.g) news(`${fl} ${S.name}、国際Aマッチ${NATIONS[d.opp].name}戦でゴール！`);
  } else out.push("ベンチから見守りました · " + addFame(S, 3));
  out.push(addCond(S, -12));
  return out.join(" · ");
}
/* 신호 이벤트 하나 꺼내기 (오래된 건 버려요) */
function takeSig() {
  if (!S.sig || !S.sig.length) return null;
  S.sig = S.sig.filter((x) => S.turn - x.t <= 4 && SIG_EVENTS[x.k]);
  while (S.sig.length) {
    const s = S.sig.shift();
    // 같은 종류는 너무 자주 안 뜨게 (예: 평점 극찬·A매치 소집·연승은 한동안 쉬어요)
    const SIG_CD = { superb: 8, national: 12, winning4: 12, losing3: 8, titlerace: 6, awful: 6, rivalhattrick: 8, rivalmate: 30, contractlast: 30, matchinjury: 4, winnergoal: 12, drought: 10 };
    if (SIG_FLAVOR.has(s.k) && evRecent(S, s.k)) continue;   // 최근 8개 안에 나온 단순 반응은 쉬어요
    if (S.ev["sig_" + s.k] != null && S.turn - S.ev["sig_" + s.k] < (SIG_CD[s.k] || 3)) continue;
    return s;
  }
  return null;
}
const EV_IMG = new Set(["ad", "agent", "bench", "boots", "coachpos", "fan", "interview", "knee", "mentor", "mom", "national", "night", "no10", "party", "rivalhurt", "scout", "taunt", "together", "youtube", "xmascharity", "xmascard"]);
const SIG_IMG = { benched3: "bench", awful: "bench", superb: "interview", newclub: "together", rivalhattrick: "taunt", matchinjury: "knee", contractlast: "agent", transferblocked: "agent", winning4: "party", losing3: "night", newcoach: "coachpos", wcdropped: "night", winnergoal: "interview", drought: "night", docu: "youtube", paparazzi: "interview", idol: "mentor", kidmistake: "together", foreignmate: "together", agentplan: "agent", bigfans: "fan", bigfirst: "together", numberask: "fan" };
function evImg(id) { const k = SIG_IMG[id] || id; return EV_IMG.has(k) ? `assets/ev_${k}.webp` : null; }
/* 명성 등급이 오르면 알려줘요 */
function checkFameUp() {
  const g = fameGrade(S.fame).i;
  if (S.fameI == null || S.fameV !== 2) { S.fameI = g; S.fameV = 2; return; }   // v2: 등급이 14단계로 늘어 옛 번호는 다시 맞춰요
  if (g > S.fameI) { S.fameI = g; const n = FAME_GRADES[g][1]; addLog(`⭐ 名声ランク上昇：${n}`); toast(`⭐ 名声ランクUP！${n}`, 3000); if (g >= 4) news(`⭐ ${S.name}、ついに「${n.replace(/^\S+\s/, "")}」に`); }
  else if (g < S.fameI) { S.fameI = g; const n = FAME_GRADES[g][1]; addLog(`⭐ 名声ランク低下：${n}`); toast(`⭐ 名声ランクDOWN… ${n}`, 3000); }
}

/* ---------- 🧬 재능 각성 · 🌌 초월 ----------
 * 99 전: 능력치마다 숙련도가 쌓여요(훈련 1, 🔥버프 훈련 2, MOM 2, 연수·프로그램). 다 차면 재능 별 +1 (훈련 성장 배율).
 * 99(최대치)부터: 그 능력치 훈련은 🌌 초월 도전. 성공 확률 = 기본(단계별) + 재능 ★ + 초월 게이지 × 0.1,
 *   실패할 때마다 게이지가 차고 꽉 차면 다음 도전은 확정 성공(천장). 성공하면 최대치 +2, 능력치 +1~2.
 *   ★5가 됐거나 최대치에 닿은 능력치의 숙련 보상(MOM·연수·프로그램)은 게이지로 들어가요.
 * 초월 III(105) 다음은 🎯 감각 훈련: 다음 경기에서만 그 능력치 +5. 라이벌과 AI 선수도 같은 확률 규칙. */
const MAST_NEED = [0, 12, 18, 26, 36];   // [지금 별] → 다음 별까지
const TR_BASE = [5, 2, 1], TR_PITY = [16, 24, 32];   // 초월 I·II·III: 기본 확률(%), 천장(실패 횟수)
const TRANS_NAME = ["", "超越I", "超越II", "超越III"];
const trOf = (k, E = S) => (E.trans && E.trans[k]) || 0;
const talentLv = (k, E = S) => E.talent[k] + trOf(k, E);
function mastNeed(k, E = S) { return E.talent[k] < 5 ? MAST_NEED[E.talent[k]] : 0; }
function statCap(k, E = S) { return 99 + trOf(k, E) * 2; }
const atCapOf = (k, E = S) => E.stats[k] >= statCap(k, E) - .05;
const tgOf = (k, E = S) => (E.tg && E.tg[k]) || 0;
const trStep = (tr) => 100 / TR_PITY[Math.min(2, tr)];
function addTg(k, pts, E = S) { if (!E.tg) E.tg = {}; E.tg[k] = Math.round(Math.min(100, (E.tg[k] || 0) + pts) * 10) / 10; }
function transChance(k, E = S) {
  const tr = trOf(k, E); if (tr >= 3) return 0;
  const g = tgOf(k, E); return g >= 100 ? 100 : Math.min(100, Math.round(TR_BASE[tr] + E.talent[k] + g * .1));
}
function talentStr(k, tal = S.talent[k], tr = trOf(k)) {
  return `${"★".repeat(tal)}${"☆".repeat(5 - tal)}${tr ? `<i class="trs">${"✦".repeat(tr)}</i>` : ""}`;
}
function awakeNotify(out, k, E) {
  if (E !== S) {   // 라이벌: 뉴스와 내 로그로만
    for (const o of out) if (o.kind === "trans" || E.talent[k] === 5) { news(`${o.kind === "trans" ? "🌌" : "🧬"} ライバル${E.name}、${STAT_NAME[k]}が${o.kind === "trans" ? TRANS_NAME[E.trans[k]] + "に到達" : "才能★5に覚醒"}`); addLog(`⚔️ ライバル${E.name}：${o.msg.replace(/^\S+\s/, "")}`); }
    return out;
  }
  for (const o of out) { addLog(o.msg); if (o.kind === "trans" || S.talent[k] === 5) news(`${o.kind === "trans" ? "🌌" : "🧬"} ${S.name}、${STAT_NAME[k]}が${o.kind === "trans" ? TRANS_NAME[S.trans[k]] + "に到達" : "才能★5に覚醒"}`); }
  if (out.length) (S.awake = S.awake || []).push(...out);
  return out;
}
function addMast(k, n, E = S) {
  if (E === S) { const mb = (typeof F === "function" ? F("mast") : 0) + (typeof tfx === "function" ? tfx("mast") : 0); if (mb) { const x = n * (1 + mb); n = Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); } }
  if (!E.mast) E.mast = {};
  if (!E.trans) E.trans = {};
  const out = [];
  if (E.talent[k] < 5) {   // ★5 전에는 최대치여도 숙련은 별(재능)로
    E.mast[k] = (E.mast[k] || 0) + n;
    while (E.talent[k] < 5 && E.mast[k] >= MAST_NEED[E.talent[k]]) {
      E.mast[k] -= MAST_NEED[E.talent[k]];
      E.talent[k]++; out.push({ k, kind: "awake", msg: `🧬 才能覚醒！${STAT_NAME[k]} ★${E.talent[k] - 1} → ★${E.talent[k]}` });
    }
    if (E.talent[k] >= 5) { const left = E.mast[k]; E.mast[k] = 0; if (left && trOf(k, E) < 3) addTg(k, left * trStep(trOf(k, E)) / 2, E); }
  } else if (trOf(k, E) < 3) addTg(k, n * trStep(trOf(k, E)) / 2, E);
  return awakeNotify(out, k, E);
}
/* 🌌 초월 도전 한 번: 성공하면 단계 +1(최대치 +2, 능력치 +1~2), 실패하면 게이지 +천장 한 칸(× mult)
 * 🔥 모험 도전(bold): 성공 확률 2배, 대신 실패하면 그 능력치 -1 (다시 훈련으로 채워야 도전 가능) */
const boldCh = (ch) => Math.min(100, ch * 2);
function transAttempt(k, E = S, mult = 1, bold = false) {
  const tr = trOf(k, E); if (tr >= 3 || E.talent[k] < 5) return null;   // 초월은 ★5부터
  if (!E.trans) E.trans = {};
  const ch = bold ? boldCh(transChance(k, E)) : transChance(k, E);
  if (Math.random() * 100 < ch) {
    E.trans[k] = tr + 1; if (E.tg) E.tg[k] = 0;
    const up = randi(1, 2), b = E.stats[k];
    E.stats[k] = Math.min(statCap(k, E), E.stats[k] + up);
    awakeNotify([{ k, kind: "trans", msg: `🌌 超越！${STAT_NAME[k]} ${TRANS_NAME[E.trans[k]]} · 最大値 ${statCap(k, E)}` }], k, E);
    return { ok: true, ch, up: E.stats[k] - b };
  }
  addTg(k, trStep(tr) * mult, E);
  if (bold) E.stats[k] = Math.max(1, E.stats[k] - 1);
  return { ok: false, ch, next: bold ? boldCh(transChance(k, E)) : transChance(k, E), lost: bold ? 1 : 0 };
}

/* ---------- 세계의 AI 선수도 같은 규칙 ----------
 * p.tl = 재능 별 6자리("342513"), p.tr = 초월 6자리, p.ms = 숙련 6칸. STAT_KEYS 순서. */
function aiEnsure(p) {
  if (p.tl) return;
  const w = roleW(p.r);
  p.tl = STAT_KEYS.map((k) => Math.min(5, rollTalent() + ((p.pot || 0) >= 7 && (w[k] || 0) >= .15 ? 1 : 0))).join("");
  p.tr = "000000"; p.ms = [0, 0, 0, 0, 0, 0];
}
const aiTal = (p, i) => +p.tl[i], aiTr = (p, i) => +(p.tr || "000000")[i];
const aiCap = (p, i) => 99 + aiTr(p, i) * 2;
function aiTalentStr(p, k) { aiEnsure(p); const i = STAT_KEYS.indexOf(k); return talentStr(k, aiTal(p, i), aiTr(p, i)); }
function aiAddMast(p, i, n) {
  aiEnsure(p);
  const out = [], k = STAT_KEYS[i], set = (s, v) => s.slice(0, i) + v + s.slice(i + 1);
  const tg = () => { if (!p.tg) p.tg = [0, 0, 0, 0, 0, 0]; return p.tg; };
  // 옛 저장: ★5 뒤에 쌓아 둔 숙련은 같은 비율만큼 초월 게이지로
  if (aiTal(p, i) >= 5 && p.ms[i] > 0) { if (aiTr(p, i) < 3) tg()[i] = Math.min(95, Math.round(tg()[i] + p.ms[i] / [30, 40, 50][aiTr(p, i)] * 100)); p.ms[i] = 0; }
  for (let u = 0; u < n; u++) {
    const tr = aiTr(p, i), cap = p.st[k] >= aiCap(p, i);
    if (aiTal(p, i) < 5) {
      if (++p.ms[i] >= MAST_NEED[aiTal(p, i)]) { p.ms[i] = 0; p.tl = set(p.tl, aiTal(p, i) + 1); if (aiTal(p, i) === 5) out.push("★5"); }
    } else if (tr < 3) {
      const g = tg();
      if (!cap) { g[i] = Math.min(100, Math.round((g[i] + trStep(tr) / 2) * 10) / 10); continue; }
      const ch = g[i] >= 100 ? 100 : TR_BASE[tr] + aiTal(p, i) + g[i] * .1;
      if (Math.random() * 100 < ch) { p.tr = set(p.tr, tr + 1); g[i] = 0; p.st[k] = Math.min(aiCap(p, i), p.st[k] + randi(1, 2)); out.push(TRANS_NAME[tr + 1]); }
      else g[i] = Math.min(100, Math.round((g[i] + trStep(tr)) * 10) / 10);
    }
  }
  return out;
}
/* 한 시즌 동안 쌓인 숙련 — 나와 같은 규칙: 프로 한 시즌 훈련 18번(포지션 가중치대로 고르고 10%는 아무 능력치) + MOM 1회당 주력 +2 */
function aiSeasonMast(p) {
  aiEnsure(p);
  const w = roleW(p.r), gain = [0, 0, 0, 0, 0, 0], hit = [];
  const ent = STAT_KEYS.map((k, i) => [i, w[k] || 0]).filter(([, x]) => x > 0), tot = ent.reduce((s, [, x]) => s + x, 0);
  for (let t = 0; t < ROUNDS; t++) {
    let i;
    if (Math.random() < .1) i = randi(0, 5);
    else { let r = Math.random() * tot; i = ent[ent.length - 1][0]; for (const [j, x] of ent) { if ((r -= x) <= 0) { i = j; break; } } }
    gain[i]++;
  }
  const main = ent.reduce((b, e) => e[1] > b[1] ? e : b, ent[0])[0];
  gain[main] += ((p.s && p.s.mom) || 0) * 2;
  gain.forEach((n, i) => { if (n) for (const t of aiAddMast(p, i, n)) hit.push(`${STAT_NAME[STAT_KEYS[i]]} ${t}`); });
  return hit;
}
const mastLine = (k, n) => { const o = addMast(k, n); return `${STAT_NAME[k]} 熟練度 +${n}${o.length ? " · " + o.map((x) => x.msg).join(" · ") : ""}`; };
/* 각성·초월이 생기면 크게 알려줘요 */
async function showAwake() {
  if (!S.awake || !S.awake.length) return;
  const list = S.awake.splice(0);
  const tr = list.some((x) => x.kind === "trans");
  (Sfx.levelup || Sfx.good)();
  await modal({ emoji: tr ? "🌌" : "🧬", title: tr ? "限界を超えました！" : "才能が目覚めました！",
    html: `${list.map((x) => `<p class="awake ${x.kind}">${x.msg}</p>`).join("")}<p class="small">${tr ? "超越した能力値は99を超えて成長でき、年齢による衰えも小さくなります。" : "星が多いほど練習で早く成長します。★5の次は超越です。"}</p>`,
    buttons: [{ label: "よし！", value: 1, cls: "btn-primary" }] });
}
/* 재능 별 확률 (만들 때): ★1 20% · ★2 27% · ★3 27% · ★4 21% · ★5 5% */
function rollTalent() { const r = Math.random(); return r < .2 ? 1 : r < .47 ? 2 : r < .74 ? 3 : r < .95 ? 4 : 5; }
