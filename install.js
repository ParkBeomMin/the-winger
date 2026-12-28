/* 더 윙어 2 - 📲 설치 권유 창 · 설치 선물 · 아이폰 선수 옮기기 (v2.20.0). 네 언어판이 같이 써요 (ach.js, share.js 다음에 불러요)
 * 선물은 설치한 순간이 아니라 홈 화면 아이콘으로 열었을 때 한 번 줘요 (아이폰은 설치 신호가 없어서 이렇게만 확인돼요)
 * 기기 기록(INST_KEY) n: 권유 창을 띄운 횟수, at: 마지막으로 띄운 시각, inst: 설치 신호를 받음, got: 선물 받은 날, skip: 코드 입력을 넘김, day: 앱 실행을 센 날
 * 선수 저장의 S.flags.inst: 이 선수로 선물을 받음 (이전 코드로 옮겨 다시 받지 못하게) */
"use strict";

const INST_KEY = "w2-install", INST_MONEY = 1000, INST_GAP = 7 * 86400e3, INST_MAX = 3;   // 돈 단위는 만 원
const INST_L = {
  ko: { money: "1,000만 원", ttl: "홈그라운드", cond: "홈 화면 아이콘으로 게임 열기", fx: "기념 칭호 (효과 없음)", ttlTag: "전용 칭호",
    offer: "홈 화면에서 바로 이어하기", offerSub: "설치하고 아이콘으로 열면 선물을 드려요", go: "설치하기", later: "나중에", ok: "알겠어요",
    done: "📲 설치했어요! 홈 화면 아이콘으로 열면 선물이 있어요", done0: "📲 홈 화면에 추가했어요!",
    how: "홈 화면에 추가하기", share: "<b>공유</b> 누르기", shareSub: "안 보이면 ⋯ 메뉴 안에 있어요", add: "<b>홈 화면에 추가</b> 누르기", open: "새 아이콘으로 열기", openCode: "새 아이콘으로 열고 <b>코드 넣기</b>",
    menu: "브라우저 <b>메뉴</b> 누르기", addAnd: "<b>홈 화면에 추가</b> 또는 <b>앱 설치</b>", code: "선수 이전 코드", codeSub: "24시간 안에 한 번 쓸 수 있어요", making: "만드는 중…", fail: "연결에 실패했어요. 다시 눌러 주세요", retry: "다시 만들기", copy: "복사", copied: "복사했어요",
    ext: "브라우저로 열어 주세요", extSub: "이 앱 안에서는 설치할 수 없어요", extMenu: "오른쪽 위 <b>메뉴</b> 누르기", extOpen: "<b>브라우저로 열기</b>", extCode: "열린 화면에 <b>코드 넣기</b>", extGo: "브라우저 열기",
    bring: "키우던 선수 데려오기", bringSub: "설치할 때 받은 8자리 코드를 넣어 주세요", bringNo: "코드가 없으면 쓰던 브라우저에서 ⚙️ → ☁️ 저장 · 기기 이전", bringGo: "데려오기", fresh: "처음부터 하기", len: "8자리 코드를 확인해 주세요",
    gift: "설치 선물 도착!", take: "받기", log: "📲 설치 선물" },
  en: { money: "₩10M", ttl: "Home Ground", cond: "Open the game from your home screen", fx: "Keepsake title (no effect)", ttlTag: "Exclusive title",
    offer: "Play right from your home screen", offerSub: "Install, then open the icon to get your gift", go: "Install", later: "Later", ok: "Got it",
    done: "📲 Installed! Open it from your home screen for your gift", done0: "📲 Added to your home screen!",
    how: "Add to Home Screen", share: "Tap <b>Share</b>", shareSub: "Can’t see it? Look inside the ⋯ menu", add: "Tap <b>Add to Home Screen</b>", open: "Open the new icon", openCode: "Open the new icon and <b>enter the code</b>",
    menu: "Open the browser <b>menu</b>", addAnd: "<b>Add to Home screen</b> or <b>Install app</b>", code: "Player transfer code", codeSub: "Works once, within 24 hours", making: "Creating…", fail: "Connection failed. Please try again", retry: "Try again", copy: "Copy", copied: "Copied",
    ext: "Open in your browser", extSub: "You can’t install from inside this app", extMenu: "Tap the <b>menu</b> at the top right", extOpen: "<b>Open in browser</b>", extCode: "<b>Enter the code</b> on the page that opens", extGo: "Open browser",
    bring: "Bring your player over", bringSub: "Enter the 8-character code you got when installing", bringNo: "No code? In your old browser: ⚙️ → ☁️ Save & transfer", bringGo: "Bring over", fresh: "Start fresh", len: "Please check the 8-character code",
    gift: "Your install gift is here!", take: "Claim", log: "📲 Install gift" },
  ja: { money: "1,000万ウォン", ttl: "本拠地", cond: "ホーム画面のアイコンからゲームを開く", fx: "記念称号（効果なし）", ttlTag: "限定称号",
    offer: "ホーム画面からすぐ続きを", offerSub: "追加してアイコンから開くとプレゼント", go: "追加する", later: "あとで", ok: "わかりました",
    done: "📲 追加しました！ホーム画面のアイコンから開くとプレゼントがあります", done0: "📲 ホーム画面に追加しました！",
    how: "ホーム画面に追加", share: "<b>共有</b>をタップ", shareSub: "見えないときは ⋯ メニューの中にあります", add: "<b>ホーム画面に追加</b>をタップ", open: "新しいアイコンから開く", openCode: "新しいアイコンから開いて<b>コードを入力</b>",
    menu: "ブラウザの<b>メニュー</b>をタップ", addAnd: "<b>ホーム画面に追加</b>または<b>アプリをインストール</b>", code: "選手の引き継ぎコード", codeSub: "24時間以内に1回だけ使えます", making: "作成中…", fail: "接続できませんでした。もう一度お試しください", retry: "作り直す", copy: "コピー", copied: "コピーしました",
    ext: "ブラウザで開いてください", extSub: "このアプリの中では追加できません", extMenu: "右上の<b>メニュー</b>をタップ", extOpen: "<b>ブラウザで開く</b>", extCode: "開いた画面で<b>コードを入力</b>", extGo: "ブラウザを開く",
    bring: "育てた選手を引き継ぐ", bringSub: "追加のときに出た8桁のコードを入力してください", bringNo: "コードがないときは、元のブラウザで ⚙️ → ☁️ から作れます", bringGo: "引き継ぐ", fresh: "最初から始める", len: "8桁のコードを確認してください",
    gift: "プレゼント到着！", take: "受け取る", log: "📲 追加プレゼント" },
  zh: { money: "1000万", ttl: "主场", cond: "从主屏幕图标打开游戏", fx: "纪念称号（无效果）", ttlTag: "专属称号",
    offer: "从主屏幕直接继续游戏", offerSub: "安装后从图标打开，即可领取礼物", go: "安装", later: "以后再说", ok: "知道了",
    done: "📲 安装完成！从主屏幕图标打开即可领取礼物", done0: "📲 已添加到主屏幕！",
    how: "添加到主屏幕", share: "点击<b>分享</b>", shareSub: "找不到的话，在 ⋯ 菜单里", add: "点击<b>添加到主屏幕</b>", open: "从新图标打开", openCode: "从新图标打开并<b>输入代码</b>",
    menu: "点击浏览器<b>菜单</b>", addAnd: "<b>添加到主屏幕</b>或<b>安装应用</b>", code: "球员转移代码", codeSub: "24小时内可使用一次", making: "生成中…", fail: "连接失败，请重试", retry: "重新生成", copy: "复制", copied: "已复制",
    ext: "请用浏览器打开", extSub: "在此应用内无法安装", extMenu: "点击右上角<b>菜单</b>", extOpen: "<b>在浏览器中打开</b>", extCode: "在打开的页面<b>输入代码</b>", extGo: "打开浏览器",
    bring: "转移你的球员", bringSub: "请输入安装时获得的8位代码", bringNo: "没有代码？在原浏览器点 ⚙️ → ☁️ 即可生成", bringGo: "转移", fresh: "重新开始", len: "请检查8位代码",
    gift: "安装礼物到了！", take: "领取", log: "📲 安装礼物" },
}[["en", "ja", "zh"].includes(window.W2_LANG) ? window.W2_LANG : "ko"];

TITLES.push(["homescr", "🏠", [INST_L.ttl, INST_L.ttl], [INST_L.cond, INST_L.cond], () => !!instRd().got || !!(S.flags && S.flags.inst)]);
TITLE_FX.homescr = { note: INST_L.fx };   // 능력치는 안 줘요: 설치가 안 되는 기기에서 랭킹이 불리해지지 않게

const instRd = () => { const o = achRd(INST_KEY, {}); return o && typeof o === "object" ? o : {}; };
const instWr = (p) => achWr(INST_KEY, { ...instRd(), ...p });
const instTrack = (n, p) => { if (typeof track === "function") track(n, p); };
const instSaved = () => { const s = load(); return !!(s && s.name); };
const instIOS = () => isIOS() || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);   // 아이패드는 맥으로 보여요
const instInApp = () => /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|Barcelona|\bLine\/|NAVER\(inapp|DaumApps|MicroMessenger|; wv\)/i.test(navigator.userAgent);
/* app: 이미 앱으로 실행 중, inapp: 카톡·Threads 같은 앱 안, ios: 직접 추가, prompt: 설치 창을 바로 열 수 있음, menu: 안드로이드 메뉴로, "": 설치 못 함 */
function instEnv() {
  if (isStandalone()) return "app";
  if (instInApp()) return "inapp";
  if (instIOS()) return "ios";
  if (installEvt) return "prompt";
  return /android/i.test(navigator.userAgent) ? "menu" : "";
}

(() => {
  const st = document.createElement("style");
  st.textContent = `#modal:has(.inst-sheet){align-items:flex-end;padding:0}
#modal:has(.inst-sheet) .mbox{max-width:480px;border-radius:20px 20px 0 0;border-bottom:0;padding-bottom:calc(18px + env(safe-area-inset-bottom,0px));animation:inst-up .28s ease-out}
@keyframes inst-up{from{transform:translateY(100%)}to{transform:none}}
@media (prefers-reduced-motion:reduce){#modal:has(.inst-sheet) .mbox{animation:none}}
.inst-ic{width:64px;height:64px;border-radius:15px;display:block;margin:2px auto 4px}
.inst-rw{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0 4px}
.inst-rw>div{background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:10px 4px;line-height:1.35}
.inst-rw i{display:block;font-style:normal;font-size:1.7rem}.inst-rw b{display:block;color:var(--acc2);font-size:1rem}.inst-rw small{color:var(--dim);font-size:14px}
.inst-st{list-style:none;margin:10px 0 4px;padding:0;text-align:left}
.inst-st li{display:flex;align-items:center;gap:12px;background:var(--card);border:1.5px solid var(--line);border-radius:14px;padding:9px 12px;margin-top:8px;line-height:1.4;font-size:1rem}
.inst-st li>span{flex:0 0 40px;width:40px;height:40px;border-radius:10px;background:#0b1e14;display:grid;place-items:center;color:var(--sky);font-size:1.4rem}
.inst-st li>span img{width:40px;height:40px;border-radius:10px}.inst-st li>div{min-width:0;flex:1}.inst-st:lang(ko){word-break:keep-all}.inst-st small{display:block;color:var(--dim);font-size:14px}
.inst-code{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px}.inst-code b{font-size:1.15rem;letter-spacing:.02em;color:var(--acc);white-space:nowrap}
.inst-code button{flex:none;min-height:40px;padding:0 12px;border-radius:10px;background:var(--acc);color:#0b2416;font-weight:700;font-size:14px}
.inst-in{width:100%;box-sizing:border-box;margin:12px 0 6px;padding:12px;border-radius:12px;border:1.5px solid var(--line);background:#0b1e14;color:var(--text);font-size:1.5rem;font-weight:800;letter-spacing:.1em;text-align:center;text-transform:uppercase}
.inst-dim{color:var(--dim);font-size:14px}`;
  document.head.appendChild(st);
})();

const INST_SVG = (d) => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const INST_IC = {
  share: INST_SVG(`<path d="M12 15V3m0 0L8 7m4-4 4 4"/><path d="M8 10H5v11h14V10h-3"/>`), add: INST_SVG(`<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>`),
  menu: "⋮", ext: INST_SVG(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`), app: `<img src="assets/icon-192.png" alt="" />`, key: "🔑",
};
const instRow = (ic, t, sub = "") => `<li><span>${INST_IC[ic]}</span><div>${t}${sub ? `<small>${sub}</small>` : ""}</div></li>`;
const instReward = () => `<div class="inst-rw"><div><i>💰</i><b>${INST_L.money}</b></div><div><i>🏠</i><b>${INST_L.ttl}</b><small>${INST_L.ttlTag}</small></div></div>`;

/* ---------- 권유 창: 시즌 결산 뒤, 7일에 한 번, 최대 3번 ---------- */
function instCan(now = Date.now()) {
  const o = instRd(), env = instEnv();
  if (!instIOS() && !/android/i.test(navigator.userAgent)) return false;   // PC에는 권하지 않아요 (첫 화면의 설치 버튼과 선물은 그대로)
  return !!env && env !== "app" && !o.got && !o.inst && (o.n || 0) < INST_MAX && !(o.at && now - o.at < INST_GAP);
}
async function instOffer(force) {
  if (force !== true && !instCan()) return;
  const n = (instRd().n || 0) + 1, env = instEnv();
  instWr({ n, at: Date.now() }); instTrack("pwa_offer_view", { env, n });
  const v = await modal({ html: `<div class="inst-sheet"><img class="inst-ic" src="assets/icon-192.png" alt="" /><h3>${INST_L.offer}</h3><p>${INST_L.offerSub}</p>${instReward()}</div>`,
    buttons: [{ label: `📲 ${INST_L.go}`, value: 1, cls: "btn-primary" }, { label: INST_L.later, value: 0 }] });
  if (v) await instGo("season");
}

/* ---------- 설치하기: 기기에 맞는 방법으로 ---------- */
async function instGo(where) {
  const env = instEnv(); instTrack("pwa_offer_click", { env, where });
  if (env === "prompt") {
    const e = installEvt; installEvt = null;   // 설치 창은 한 번만 쓸 수 있어요. 설치 완료 안내는 appinstalled에서
    try { await e.prompt(); await e.userChoice; } catch {}
    titleExtras(); return;
  }
  const code = (env === "ios" || env === "inapp") && instSaved();   // 저장 공간이 바뀌는 곳이면 선수부터 챙겨요
  const codeRow = code ? `<li><span>${INST_IC.key}</span><div>${INST_L.code}<div class="inst-code" id="inst-code"></div><small>${INST_L.codeSub}</small></div></li>` : "";
  let steps, title = INST_L.how, btns = [{ label: INST_L.ok, value: 0, cls: "btn-primary" }], sub = "";
  const ext = env === "inapp" ? instExtUrl() : "";
  if (env === "inapp") {
    title = INST_L.ext; sub = `<p>${INST_L.extSub}</p>`;
    steps = codeRow + (ext ? "" : instRow("menu", INST_L.extMenu)) + instRow("ext", INST_L.extOpen) + (code ? instRow("app", INST_L.extCode) : "");
    if (ext) btns = [{ label: `🌐 ${INST_L.extGo}`, value: 1, cls: "btn-primary" }, { label: INST_L.later, value: 0 }];
  } else if (env === "ios") steps = codeRow + instRow("share", INST_L.share, INST_L.shareSub) + instRow("add", INST_L.add) + instRow("app", code ? INST_L.openCode : INST_L.open);
  else steps = instRow("menu", INST_L.menu) + instRow("add", INST_L.addAnd) + instRow("app", INST_L.open);
  const p = modal({ title, html: `${sub}<ol class="inst-st">${steps}</ol>`, buttons: btns });
  if (code) instCode();
  if (await p) location.href = ext;
}
/* 카톡은 전용 주소, 안드로이드의 다른 앱은 크롬으로. 아이폰의 다른 앱은 메뉴로만 열 수 있어요 */
function instExtUrl() {
  const u = GAME_URL + "?src=move", ua = navigator.userAgent;
  if (/KAKAOTALK/i.test(ua)) return "kakaotalk://web/openExternal?url=" + encodeURIComponent(u);
  return /android/i.test(ua) ? `intent://${u.replace(/^https:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;end` : "";
}
let instMade = null;   // 같은 저장이면 만든 코드를 다시 보여줘요
async function instCode() {
  const box = () => document.getElementById("inst-code"), el = box(); if (!el) return;
  el.innerHTML = `<span class="inst-dim">${INST_L.making}</span>`;
  try {
    if (typeof flushSave === "function" && saveTimer) flushSave();
    const ts = load()._ts; if (!instMade || instMade.ts !== ts) instMade = { ts, code: await makeTransfer() };
    if (box() !== el) return;
    el.innerHTML = `<b>${trFmt(instMade.code)}</b><button type="button">${INST_L.copy}</button>`;
    el.querySelector("button").onclick = async () => { try { await navigator.clipboard.writeText(trFmt(instMade.code)); toast(INST_L.copied); } catch { getSelection().selectAllChildren(el.querySelector("b")); } };
  } catch {
    if (box() !== el) return;
    el.innerHTML = `<span class="inst-dim">${INST_L.fail}</span><button type="button">${INST_L.retry}</button>`; el.querySelector("button").onclick = instCode;
  }
}

/* ---------- 새 저장 공간에서 처음 열었을 때: 선수부터 옮겨요 ---------- */
async function instBring() {
  let val = "";
  for (;;) {
    const p = modal({ emoji: "🔑", title: INST_L.bring, html: `<p>${INST_L.bringSub}</p><input class="inst-in" id="inst-in" maxlength="9" placeholder="ABCD-2345" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="${INST_L.code}" /><p class="inst-dim">${INST_L.bringNo}</p>`,
      buttons: [{ label: INST_L.bringGo, value: 1, cls: "btn-primary" }, { label: INST_L.fresh, value: 0 }] });
    const i = document.getElementById("inst-in");
    if (i) { i.value = val; i.oninput = () => { val = i.value; }; i.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) document.querySelector("#modal [data-i='0']").click(); }; }
    if (!await p) { instWr({ skip: 1 }); return; }
    const code = trNorm(val); if (code.length !== 8) { toast(INST_L.len); continue; }
    try {
      const o = await redeemTransfer(code); if (!o) continue;   // 이유는 redeemTransfer가 알려요
      if (!o.name) throw new Error("save");
      localStorage.setItem(SAVE_KEY, JSON.stringify(o));   // 저장이 된 다음에만 코드를 지워요
      await deleteTransfer(code); instTrack("pwa_move", {}); applySave(o); return;
    } catch { toast(INST_L.fail); }
  }
}

/* ---------- 설치 선물 ---------- */
let instIdle = 0;
/* 메인 화면이 다른 창에 가리지 않고 두 번 연속 비어 있을 때만 띄워요 (출석·코치 창과 겹치지 않게) */
function instFree() {
  const m = document.getElementById("modal"), main = document.getElementById("scr-main");
  if (!S || !["youth", "pro"].includes(S.phase) || busy || ["season", "cups", "offers"].includes(S.pending)) return false;
  if (S.phase === "youth" && S.year === 1 && S.youth && S.youth.apps === 0) return false;   // 첫 경기 전에는 게임부터
  if (document.hidden || !main || !main.classList.contains("active") || (m && !m.hidden)) return false;
  const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!top && main.contains(top);
}
async function instTick() {
  if (!isStandalone() || instRd().got) return;
  if (S && S.flags && S.flags.inst) { instWr({ got: kstDay() }); return; }   // 다른 기기에서 이미 받고 옮겨 온 선수
  instIdle = instFree() ? instIdle + 1 : 0; if (instIdle < 2) return;
  instIdle = 0;
  if (await modal({ emoji: "🎁", title: INST_L.gift, html: instReward(), buttons: [{ label: INST_L.take, value: 1, cls: "btn-primary" }] })) instClaim();
}
function instClaim() {
  if (!S || instRd().got || (S.flags && S.flags.inst)) return false;
  S.flags = S.flags || {}; S.flags.inst = 1; S.money += INST_MONEY; if (S.money >= 150) S.shopOpen = true;
  addLog(`${INST_L.log} 💰 +${INST_L.money}`);
  titleCheck({ only: "homescr" }); save(); flushSave();
  instWr({ got: kstDay() }); instTrack("pwa_gift", {});
  renderMain(); if (typeof Sfx !== "undefined" && Sfx.fanfare) Sfx.fanfare();
  toast(`💰 +${INST_L.money} · 🏠 ${INST_L.ttl}`, 4000);
  return true;
}

addEventListener("appinstalled", () => { const got = instRd().got; instWr({ inst: 1 }); toast(got ? INST_L.done0 : INST_L.done, 5000); });
if (isStandalone() && instRd().day !== kstDay()) { instWr({ day: kstDay() }); instTrack("pwa_open", { os: instIOS() ? "ios" : "other" }); }   // 기기마다 하루 한 번
if (isStandalone()) setInterval(instTick, 900);
if (!instSaved() && !instRd().skip && ((isStandalone() && instIOS()) || (!instInApp() && /[?&]src=move\b/.test(location.search)))) setTimeout(instBring, 400);
