/* 🎄 크리스마스 소원 슛 (2026-12-22 ~ 12-31 KST)
 * 소원을 적은 공을 끌었다 놓아 차서 모두의 트리에 걸어요. 날짜로만 켜고 꺼요.
 * 4개 언어를 이 파일 하나에 담아요(L(ko, en, zh, ja)). 번역 빌드 대상이 아니라 en/zh/ja가 같은 파일을 읽어요.
 * 저장 형식·재화·밸런스는 건드리지 않아요. 기기 기록은 별도 키(w2-xmas 등)에만 써요.
 * Firestore: w2xmas(문서 id = uid_YYYYMMDD, create만), w2xmasrep(신고, 3건 이상이면 숨김).
 * 라이브 주소(github.io)가 아니면 데모 모드: 서버에 쓰지 않고 예시 소원으로 트리를 채워요. */
"use strict";
const W2Xmas = (() => {
  const LANG = ["en", "zh", "ja"].includes(window.W2_LANG) ? window.W2_LANG : "ko";
  const L = (ko, en, zh, ja) => ({ ko, en, zh: zh || en, ja: ja || en })[LANG];
  const FROM = "2026-12-22", TO = "2026-12-31";
  const LIVE = /(^|\.)parkbeommin\.github\.io$/.test(location.hostname);
  const QS = new URLSearchParams(location.search);
  const KEY = { ko: "w2-xmas", en: "w2en-xmas", zh: "w2zh-xmas", ja: "w2ja-xmas" }[LANG];
  const COL = "w2xmas", RCOL = "w2xmasrep", MAXLEN = 40, HIDE_AT = 3;
  const TREE_MAX = 30, FETCH = 40, MIN_D = 17;   // 트리 하나에 30개(동시에 걸려 31~32개는 괜찮음), 공 사이 최소 거리(논리 px)
  const UTM = "utm_source=share&utm_medium=social&utm_campaign=xmas_20261222";
  const GAME_URL = "https://parkbeommin.github.io/the-winger/" + (LANG === "ko" ? "" : LANG + "/");
  const ymd = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
  function now() {
    // 테스트 주소(라이브가 아님)에서만 ?evdate=YYYY-MM-DD 또는 ?xmas=1 로 날짜를 바꿔 볼 수 있어요
    if (!LIVE) {
      const q = QS.get("evdate"); if (q && /^\d{4}-\d\d-\d\d$/.test(q)) return Date.parse(q + "T12:00:00+09:00");
      if (QS.get("xmas") === "1") return Date.parse("2026-12-24T12:00:00+09:00");
    }
    return Date.now();
  }
  const on = () => { const d = ymd(now()); return d >= FROM && d <= TO; };
  const today = () => ymd(now()).replace(/-/g, "");
  const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  const wr = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
  const ev = (name, p = {}) => { if (typeof track === "function") track(name, { lang: LANG, ...p }); };
  const sfx = (k) => { try { if (typeof Sfx !== "undefined" && Sfx[k]) Sfx[k](); } catch {} };
  const ICO = (a) => `<button class="btn btn-ghost xm-ic" data-a="${a}" aria-label="${escH(T_[a])}" title="${escH(T_[a])}">${a === "share" ? "📤" : "🖼️"}</button>`; // T_ 는 호출 시점에 정의돼 있음
  const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

  /* ---------- 욕설·스팸 필터 ---------- */
  const BAD = ["씨발", "시발", "ㅅㅂ", "ㅆㅂ", "씹", "병신", "ㅂㅅ", "좆", "존나", "졸라", "개새", "새끼", "지랄", "ㅈㄹ", "미친놈", "미친년", "엠창", "느금", "니애미", "니미", "애미", "섹스", "자지", "보지", "창녀", "걸레", "한남", "김치녀", "틀딱", "죽어", "자살",
    "fuck", "fck", "shit", "bitch", "cunt", "dick", "pussy", "nigg", "fag", "porn", "sex", "whore", "slut", "rape", "kill yourself", "kys",
    "操", "肏", "傻逼", "煞笔", "妈的", "他妈", "屌", "婊子", "贱人", "去死", "鸡巴",
    "死ね", "しね", "くそ", "クソ", "ちんこ", "まんこ", "殺す", "ころす", "きもい", "キモい", "ばか", "バカ"];
  function badWish(s) {
    const raw = String(s || "").toLowerCase();
    if (/https?:|www\.|\.(com|net|kr|io|gg|me|ly)\b|@|#/.test(raw)) return true;
    const n = raw.replace(/[\s\d._\-~!?*^·,'"/\\|()[\]{}<>+=]+/g, "");
    return BAD.some((w) => n.includes(w.replace(/\s/g, "")));
  }

  /* ---------- 공 무늬 5종 ---------- */
  const BALLS = [
    { c: "#e23b3b", c2: "#ffd34d", p: "stripe", n: L("빨강 줄무늬", "Red stripes", "红色条纹", "赤ストライプ") },
    { c: "#f5c542", c2: "#ffffff", p: "star", n: L("황금 별", "Gold star", "金色星星", "金の星") },
    { c: "#3b82f6", c2: "#e8f4ff", p: "snow", n: L("파란 눈송이", "Blue snowflake", "蓝色雪花", "青い雪の結晶") },
    { c: "#f4f4f4", c2: "#1d2a24", p: "soccer", n: L("축구공", "Football", "足球", "サッカーボール") },
    { c: "#22a35a", c2: "#ff5a5a", p: "dots", n: L("초록 물방울", "Green dots", "绿色圆点", "緑の水玉") },
    // v2.12.4 추가 7종 (그림이 없으면 단색+무늬로 대신)
    { c: "#f7f7f7", c2: "#ff8a1f", p: "dots", n: L("눈사람", "Snowman", "雪人", "雪だるま") },
    { c: "#ffffff", c2: "#e23b3b", p: "stripe", n: L("페퍼민트 사탕", "Peppermint", "薄荷糖", "ペパーミント") },
    { c: "#d42a2a", c2: "#ffffff", p: "dots", n: L("산타", "Santa", "圣诞老人", "サンタ") },
    { c: "#9a5b2e", c2: "#ff4040", p: "dots", n: L("루돌프", "Reindeer", "驯鹿", "トナカイ") },
    { c: "#c9d1d9", c2: "#1f8a4c", p: "snow", n: L("호랑가시나무", "Holly", "冬青", "ヒイラギ") },
    { c: "#5b2a8c", c2: "#ffd34d", p: "star", n: L("별밤", "Starry night", "星空", "星空") },
    { c: "#f2c230", c2: "#4a2c10", p: "soccer", n: L("황금 축구공", "Golden football", "金色足球", "金のサッカーボール") },
    // v2.12.7 희귀 공 5종 (12~16). 조건을 채우면 열려요. 그림은 balls2.webp
    { c: "#e8b923", c2: "#fff4c2", p: "soccer", n: L("금빛 공", "Gilded ball", "金光球", "金色のボール"), rare: "gold" },
    { c: "#8fd3ff", c2: "#ffffff", p: "snow", n: L("눈꽃 크리스탈", "Snow crystal", "雪花水晶", "雪の結晶クリスタル"), rare: "crystal" },
    { c: "#1b2a6b", c2: "#5dffb0", p: "stripe", n: L("오로라", "Aurora", "极光", "オーロラ"), rare: "aurora" },
    { c: "#8a5228", c2: "#ff2e2e", p: "dots", n: L("빨간 코 루돌프", "Red-nosed reindeer", "红鼻子驯鹿", "赤鼻のトナカイ"), rare: "rudolph" },
    { c: "#c8102e", c2: "#ffd34d", p: "star", n: L("산타 한정", "Santa limited", "圣诞老人限定", "サンタ限定"), rare: "santa" },
  ];
  const BASE_N = 12;
  /* ---------- 희귀 공 해제 조건 (기기 기록 rd()/wr()에만 저장) ---------- */
  const SANTA_DAYS = ["2026-12-24", "2026-12-25"];
  const RARE = {
    gold: { need: 3, prog: (m) => m.mp || 0, how: L("이벤트 기간에 경기 3판", "Play 3 matches during the event", "活动期间进行3场比赛", "イベント期間に3試合プレー"), u: L("판", " matches", "场", "試合") },
    crystal: { need: 1, prog: (m) => (m.g2 ? 1 : 0), how: L("한 경기에서 2골 넣기", "Score 2 goals in one match", "在一场比赛中进2球", "1試合で2ゴール") },
    aurora: { need: 3, prog: (m) => (m.vd || []).length, how: L("서로 다른 날 3일 접속", "Visit on 3 different days", "在3个不同的日子登录", "別々の日に3日ログイン"), u: L("일", " days", "天", "日") },
    rudolph: { need: 1, prog: (m) => ((m.hung || 0) > 0 ? 1 : 0), how: L("소원 공을 처음 걸면", "Hang your first wish ball", "第一次挂上许愿球", "はじめて願いボールを飾る") },
    santa: { need: 1, prog: (m) => (m.santa ? 1 : 0), how: L("12/24~25에 경기 1판", "Play 1 match on Dec 24-25", "12/24~25 进行1场比赛", "12/24〜25に1試合プレー") },
  };
  const rareOf = (i) => (BALLS[i] && BALLS[i].rare ? RARE[BALLS[i].rare] : null);
  const ballOpen = (i, m = rd()) => { const r = rareOf(i); return !r || r.prog(m) >= r.need; };
  function lockText(i) {
    const r = rareOf(i), p = Math.min(r.need, r.prog(rd()));
    return `🔒 <b>${BALLS[i].n}</b>: ${r.how}${r.need > 1 ? ` (${p}/${r.need}${r.u || ""})` : ""}`;
  }
  // 새로 열린 공이 있으면 "🎁 새 공 획득!" 알림 + GA. 한 번 알린 공은 m.got에 남겨요
  function checkUnlocks(src) {
    if (!on()) return [];
    const m = rd(), got = m.got || [], fresh = [];
    for (let i = BASE_N; i < BALLS.length; i++) { const k = BALLS[i].rare; if (!got.includes(k) && ballOpen(i, m)) { got.push(k); fresh.push(i); } }
    if (!fresh.length) return [];
    m.got = got; wr(m);
    for (const i of fresh) ev("xmas_ball_unlock", { ball: BALLS[i].rare, src: src || "" });
    const msg = `🎁 <b>${L("새 공 획득!", "New ball unlocked!", "获得新球！", "新しいボール獲得！")}</b><br/>${fresh.map((i) => "✨ " + BALLS[i].n).join("<br/>")}`;
    if (typeof toast === "function") toast(msg, 4000);
    // 공 고르기 화면이 열려 있으면 자물쇠만 바로 풀어 줘요
    if (root) root.querySelectorAll(".xm-balls [data-b]").forEach((b) => { if (ballOpen(+b.dataset.b, m)) b.classList.remove("lk"); });
    return fresh;
  }
  // 경기 끝: game.js의 summarize() 반환값(결과)만 읽어요. 경기 로직·결과는 그대로. 이벤트 기간이 아니면 아무것도 안 해요
  function onMatch(r) {
    if (!on() || !r || typeof r !== "object") return;
    const m = rd(); m.mp = (m.mp || 0) + 1;
    if ((r.goals | 0) >= 2) m.g2 = 1;
    if (SANTA_DAYS.includes(ymd(now()))) m.santa = 1;
    wr(m);
    setTimeout(() => checkUnlocks("match"), 1600);   // 결과 화면이 뜬 뒤에 알려요
  }
  function hookMatch() {
    if (!on() || typeof window.summarize !== "function" || window.summarize.__xm) return;
    const orig = window.summarize;
    const f = function () { const r = orig.apply(this, arguments); try { onMatch(r); } catch {} return r; };
    f.__xm = 1; window.summarize = f;
  }
  function markVisit() {
    if (!on()) return;
    const m = rd(), d = ymd(now()), vd = m.vd || [];
    if (!vd.includes(d)) { vd.push(d); m.vd = vd.slice(-12); wr(m); }
  }
  /* ---------- 그림 에셋 (assets/xmas). 못 불러오면 아래 canvas 그림으로 대신 ---------- */
  const ART = {}, ART_V = "3"; let artT0 = 0;
  function loadArt() {
    if (!artT0) artT0 = performance.now();
    for (const n of ["bg", "tree", "balls", "balls2", "star", "player", "card", "wind_arrow", "wind_calm"]) {
      if (ART[n]) continue;
      const im = new Image(); im.decoding = "async"; ART[n] = im;
      im.onerror = () => { im._bad = 1; };
      im.src = "assets/xmas/" + n + ".webp?v=" + ART_V;
    }
  }
  const art = (n) => { const im = ART[n]; return im && !im._bad && im.complete && im.naturalWidth > 0 ? im : null; };
  // v2.12.7: 배경·트리 그림이 오기 전엔 임시 트리 대신 "트리 준비 중…". 3초가 지나거나 못 불러오면 그때만 canvas 트리
  const artWait = () => { const k = ["bg", "tree"]; if (k.some((n) => ART[n] && ART[n]._bad)) return false; return k.some((n) => !art(n)) && performance.now() - artT0 < 3000; };
  // balls.webp: 120x153 칸 12개(가로 한 줄), 공 원 중심 (60, 93), 반지름 60. balls2.webp: 같은 칸으로 희귀 공 5개
  const BCELL = { w: 120, h: 153, cx: 60, cy: 93, r: 60 };
  function drawBall(g, x, y, r, b, glow) {
    const B = BALLS[b] || BALLS[0], rare = !!(BALLS[b] && b >= BASE_N), sh = art(rare ? "balls2" : "balls");
    if (sh) {
      const k = r / BCELL.r, i = rare ? b - BASE_N : BALLS[b] ? b : 0;
      g.save();
      if (glow) { g.shadowColor = "rgba(255,240,170,.95)"; g.shadowBlur = r * 1.6; }
      g.drawImage(sh, i * BCELL.w, 0, BCELL.w, BCELL.h, x - BCELL.cx * k, y - BCELL.cy * k, BCELL.w * k, BCELL.h * k);
      g.restore();
      return;
    }
    g.save();
    if (glow) { g.shadowColor = "rgba(255,240,170,.95)"; g.shadowBlur = r * 1.6; }
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = B.c; g.fill();
    g.shadowBlur = 0; g.clip();
    g.fillStyle = B.c2; g.strokeStyle = B.c2; g.lineWidth = Math.max(1, r * .22);
    if (B.p === "stripe") { for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x - r, y + i * r * .8 - r * .5); g.lineTo(x + r, y + i * r * .8 + r * .5); g.stroke(); } }
    else if (B.p === "star") star(g, x, y, r * .62, r * .26, B.c2);
    else if (B.p === "snow") { g.lineWidth = Math.max(1, r * .14); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * r * .7, y - Math.sin(a) * r * .7); g.lineTo(x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7); g.stroke(); } }
    else if (B.p === "soccer") { poly(g, x, y, r * .42, 5, -Math.PI / 2, B.c2); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; poly(g, x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, r * .36, 5, a + Math.PI / 2, B.c2); } }
    else if (B.p === "dots") { for (const [dx, dy] of [[-.4, -.35], [.38, -.1], [-.15, .42], [.45, .5], [-.62, .2], [.05, -.75]]) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * .17, 0, Math.PI * 2); g.fill(); } }
    g.restore();
    // 광택
    g.beginPath(); g.arc(x - r * .35, y - r * .38, r * .26, 0, Math.PI * 2); g.fillStyle = "rgba(255,255,255,.45)"; g.fill();
    // 걸이 고리
    g.fillStyle = "#d9c27a"; g.fillRect(x - r * .22, y - r - r * .28, r * .44, r * .3);
  }
  function star(g, x, y, R, r, fill) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = fill; g.fill(); }
  function poly(g, x, y, r, n, a0, fill) { g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i * Math.PI * 2 / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fillStyle = fill; g.fill(); }

  /* ---------- 장면: 논리 좌표 360 x 600 ---------- */
  const WW = 360, WH = 600, GROUND = 540, KICK_L = 32, KICK_R = 328,   /* 트리 가운데(180) 기준 좌우 대칭, 375×698에서 선수가 안 잘리는 끝 */ BALL0 = { x: KICK_L, y: 520 }, BR = 11;
  // v2.12.7: 좌우 양쪽에서 차게 되면서 트리를 가운데(cx 180)로 옮기고 0.85배로 줄여요. 땅(TG) 기준으로 줄여서 줄기는 그대로 땅에 붙어요
  const TK = .85, TG = 542, ty = (y) => TG + (y - TG) * TK;
  const TREE0 = [[110, 236, 60], [163, 308, 80], [207, 380, 101], [209, 472, 121]];   // v2.12.2 그림 트리 실루엣(원래 크기)
  const TREE = { cx: 180, top: ty(118), base: ty(472), tiers: TREE0.map(([t, b, hw]) => [ty(t), ty(b), hw * TK]) };   // v2.12.2 에셋: 그림 트리(4단) 실루엣에 맞춤   // [꼭대기 y, 밑 y, 밑 반폭]
  function inTree(x, y) {
    for (const [t, b, hw] of TREE.tiers) { if (y < t || y > b) continue; const w = hw * (y - t) / (b - t); if (Math.abs(x - TREE.cx) <= w - 4) return true; }
    return false;
  }
  // slot: 트리 상자 안 위치를 0~99 격자 두 개로 (ix * 100 + iy)
  const SX0 = TREE.cx - 124 * TK, SX1 = TREE.cx + 124 * TK, SY0 = TREE.top, SY1 = TREE.base;
  const toSlot = (x, y) => Math.round((x - SX0) / (SX1 - SX0) * 99) * 100 + Math.round((y - SY0) / (SY1 - SY0) * 99);
  const fromSlot = (s) => { s = Math.max(0, Math.min(9999, s | 0)); return { x: SX0 + Math.floor(s / 100) / 99 * (SX1 - SX0), y: SY0 + (s % 100) / 99 * (SY1 - SY0) }; };
  function randomSlot(seed) {
    let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    for (let i = 0; i < 40; i++) { h = (h * 1103515245 + 12345) >>> 0; const ix = h % 100; h = (h * 1103515245 + 12345) >>> 0; const iy = 12 + h % 86; const p = fromSlot(ix * 100 + iy); if (inTree(p.x, p.y)) return ix * 100 + iy; }
    return 50 * 100 + 70;
  }

  const SNOW = Array.from({ length: 46 }, (_, i) => ({ x: (i * 97) % WW, y: (i * 53) % WH, r: 1 + (i % 3) * .7, v: 12 + (i % 5) * 7 }));
  const STARS = Array.from({ length: 28 }, (_, i) => ({ x: (i * 131) % WW, y: (i * 37) % 200, a: .3 + (i % 4) * .15 }));

  /* ---------- 데이터 ---------- */
  const DEMO = [
    ["유스에서 꼭 주전 되기", "ko", 0], ["Score a hat-trick in the final", "en", 1], ["今年一定要拿金球奖", "zh", 2], ["ライバルに勝ちたい！", "ja", 3], ["라이벌한테 이번엔 이긴다", "ko", 4],
    ["엄마 아빠 건강하세요", "ko", 1], ["Win the Champions Cup", "en", 0], ["希望明年也能踢球", "zh", 4], ["ワールドカップ優勝", "ja", 2], ["발롱도르 3번 받기", "ko", 3],
    ["2세도 레전드로 키우기", "ko", 2], ["Stay injury free", "en", 3], ["家人平安", "zh", 1], ["友達と一緒にプレー", "ja", 4], ["원클럽맨으로 은퇴하기", "ko", 0],
    ["눈 오는 날 축구하고 싶다", "ko", 4], ["Merry Christmas everyone", "en", 2], ["新年快乐", "zh", 0], ["メリークリスマス", "ja", 1], ["시험 잘 보게 해 주세요", "ko", 3],
  ];
  // 테스트 주소용 예시: 트리 1호는 꽉 차고(30개) 2호에 18개가 걸린 모습
  const DEMO_ALL = (() => {
    const out = [], per = {};
    for (let i = 0; i < 48; i++) {
      const [wish, lang, ball] = DEMO[i % DEMO.length], tree = i < TREE_MAX ? 1 : 2;
      const list = per[tree] = per[tree] || [];
      const p0 = fromSlot(randomSlot("d" + i)), p = freeSpot(p0.x, p0.y, list);
      const w = { id: "demo" + i, wish: i < DEMO.length ? wish : wish + (i % 3 ? "" : " 🎄"), lang, ball: (ball + Math.floor(i / DEMO.length) * 5 + i) % BALLS.length, slot: toSlot(p.x, p.y), tree, t: i };
      list.push(w); out.push(w);
    }
    return out;
  })();
  // 같은 트리 안에서 다른 공과 MIN_D보다 가까우면 가장 가까운 빈자리로 밀어요
  function freeSpot(x, y, list) {
    const pts = list.map((w) => fromSlot(w.slot));
    const ok = (px, py) => { const q = fromSlot(toSlot(px, py)); return inTree(q.x, q.y) && pts.every((p) => Math.hypot(p.x - q.x, p.y - q.y) >= MIN_D); };
    if (ok(x, y)) return { x, y };
    for (let r = 3; r <= 120; r += 3) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2 + r * .37, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; if (ok(px, py)) return { x: px, y: py }; }
    return { x, y };
  }

  /* 트리 나누기: 문서마다 tree(정수). 가장 큰 tree가 30개 이상이면 다음 번호로 걸어요.
   * 읽기는 보고 있는 트리 한 그루(최대 40개)와 그 공들에 대한 신고만 읽어요. */
  let trees = {}, reps = {}, latest = 1, viewTree = 1, loading = null;
  const base = () => (typeof FB_BASE !== "undefined" ? FB_BASE : "");
  const dec = (f) => !f ? null : "stringValue" in f ? f.stringValue : "integerValue" in f ? +f.integerValue : "timestampValue" in f ? Date.parse(f.timestampValue) : null;
  async function runQuery(sq) {
    const r = await fetch(base() + ":runQuery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: sq }) });
    if (!r.ok) throw new Error("query " + r.status);
    return (await r.json()).filter((x) => x.document).map((x) => { const d = x.document, o = { id: d.name.split("/").pop() }; for (const k in d.fields || {}) o[k] = dec(d.fields[k]); return o; });
  }
  const eqTree = (n) => ({ fieldFilter: { field: { fieldPath: "tree" }, op: "EQUAL", value: { integerValue: String(n) } } });
  async function fsLatest() {
    const rows = await runQuery({ from: [{ collectionId: COL }], orderBy: [{ field: { fieldPath: "tree" }, direction: "DESCENDING" }], limit: 1 });
    return rows.length ? Math.max(1, rows[0].tree | 0) : 1;
  }
  async function fsCount(n) {
    const r = await fetch(base() + ":runAggregationQuery", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: COL }], where: eqTree(n) }, aggregations: [{ alias: "n", count: {} }] } }) });
    if (!r.ok) throw new Error("count " + r.status);
    const j = await r.json(); return +(((j[0] || {}).result || {}).aggregateFields || {}).n?.integerValue || 0;
  }
  async function fsTree(n) {
    // tree == n 만 거르고 정렬은 기기에서 해요(복합 색인이 필요 없게)
    const rows = (await runQuery({ from: [{ collectionId: COL }], where: eqTree(n), limit: FETCH })).sort((a, b) => (a.t || 0) - (b.t || 0));
    const ids = rows.map((w) => w.id);
    for (let i = 0; i < ids.length; i += 30) {   // IN은 한 번에 30개까지
      try {
        const rs = await runQuery({ select: { fields: [{ fieldPath: "target" }] }, from: [{ collectionId: RCOL }], where: { fieldFilter: { field: { fieldPath: "target" }, op: "IN", value: { arrayValue: { values: ids.slice(i, i + 30).map((s) => ({ stringValue: s })) } } } } });
        for (const id of ids.slice(i, i + 30)) delete reps[id];
        for (const d of rs) if (d.target) reps[d.target] = (reps[d.target] || 0) + 1;
      } catch {}
    }
    return rows;
  }
  const demoTree = (n) => DEMO_ALL.filter((w) => w.tree === n);
  async function getTree(n, fresh) {
    if (!fresh && trees[n]) return trees[n];
    trees[n] = LIVE ? await fsTree(n) : demoTree(n);
    return trees[n];
  }
  const myMaxTree = () => Object.values(rd().days || {}).reduce((m, w) => Math.max(m, w.tree || 1), 0);
  // 새 공이 걸릴 트리: 가장 큰 번호가 30개 이상이면 +1
  function openTreeNow() { const n = Math.max(latest, myMaxTree()), c = countIn(n); return c >= TREE_MAX ? n + 1 : n; }
  function countIn(n) { const ids = new Set((trees[n] || []).map((w) => w.id)); for (const [d, w] of Object.entries(rd().days || {})) if ((w.tree || 1) === n) ids.add((w.uid || "me") + "_" + d); return ids.size; }
  async function fsList() {
    trees = {};
    latest = LIVE ? await fsLatest() : 2;
    await getTree(latest, true);
    if (viewTree < 1 || viewTree > navMax()) viewTree = openTreeNow() > navMax() ? navMax() : openTreeNow();
    if (viewTree !== latest) await getTree(viewTree);
  }
  const navMax = () => Math.max(latest, myMaxTree(), 1);
  function load(first) {
    if (first) viewTree = 0;
    if (!loading) loading = fsList().catch(() => { if (viewTree < 1) viewTree = Math.max(1, myMaxTree()); trees[viewTree] = trees[viewTree] || []; }).finally(() => { loading = null; if (root && !root.hidden && mode === "tree" && !card) setMode("tree", root.querySelector(".xm-msg") && root.querySelector(".xm-msg").innerHTML); draw(); });
    return loading;
  }
  async function goTree(n) {
    n = Math.max(1, Math.min(navMax(), n)); if (n === viewTree && trees[n]) return;
    viewTree = n; card = null; const old = root && root.querySelector(".xm-card"); if (old) old.remove();
    navUI(); draw();
    try { await getTree(n); } catch { trees[n] = trees[n] || []; }
    if (viewTree === n) { if (mode === "tree") setMode("tree"); else { navUI(); draw(); } }
  }
  function visible(n = viewTree) {
    const me = rd(), mine = me.days || {}, myRep = me.rep || {};
    const out = (trees[n] || []).filter((w) => (reps[w.id] || 0) < HIDE_AT && !myRep[w.id] && typeof w.wish === "string" && !badWish(w.wish));
    // 내 공(서버에 못 올라간 것 포함)은 그 트리에서 항상 보여요
    for (const [d, w] of Object.entries(mine)) {
      if ((w.tree || 1) !== n) continue;
      const id = (w.uid || "me") + "_" + d, f = out.find((x) => x.id === id);
      if (f) f.mine = 1; else out.push({ id, wish: w.wish, ball: w.ball, slot: w.slot, lang: LANG, tree: n, mine: 1 });
    }
    return out.slice(0, FETCH + 5);
  }
  async function hangRemote(rec) {
    if (!LIVE) return { ok: true, demo: true, tree: rec.tree };
    if (typeof fbAuth !== "function") return { ok: false, why: "noauth" };
    const a = await fbAuth();
    // 걸기 직전에 최신 트리를 다시 세요. 그 사이 꽉 찼으면 다음 트리로
    try { const n = await fsLatest(), c = await fsCount(n); rec.tree = Math.max(rec.tree, c >= TREE_MAX ? n + 1 : n); } catch {}
    const id = a.uid + "_" + rec.day;
    const w = { update: { name: `projects/${FB.p}/databases/(default)/documents/${COL}/${id}`, fields: { uid: { stringValue: a.uid }, wish: { stringValue: rec.wish }, ball: { integerValue: String(rec.ball) }, slot: { integerValue: String(rec.slot) }, tree: { integerValue: String(rec.tree) }, lang: { stringValue: LANG } } },
      updateTransforms: [{ fieldPath: "t", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
    const r = await fetch(FB_BASE + ":commit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.tok }, body: JSON.stringify({ writes: [w] }) });
    return { ok: r.ok, status: r.status, uid: a.uid, tree: rec.tree };
  }
  async function reportRemote(target) {
    if (!LIVE || typeof fbAuth !== "function") return;
    const a = await fbAuth();
    const w = { update: { name: `projects/${FB.p}/databases/(default)/documents/${RCOL}/${target}__${a.uid}`, fields: { target: { stringValue: target }, uid: { stringValue: a.uid } } },
      updateTransforms: [{ fieldPath: "t", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } };
    await fetch(FB_BASE + ":commit", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + a.tok }, body: JSON.stringify({ writes: [w] }) });
  }

  /* ---------- 화면 ---------- */
  let root = null, cv = null, g = null, raf = 0, mode = "tree", draft = { wish: "", ball: 0 }, shot = null, aim = null, wind = 0, fails = 0, card = null, hit = null, lastT = 0, scale = 1, ox = 0, oy = 0;
  const T_ = {
    title: L("🎄 크리스마스 소원 슛", "🎄 Christmas Wish Kick", "🎄 圣诞许愿射门", "🎄 クリスマス願いシュート"),
    sub: L("소원을 적은 공을 차서 모두의 트리에 걸어요", "Write a wish on a ball and kick it onto everyone's tree", "把愿望写在球上，踢到大家的圣诞树上", "願いを書いたボールを蹴って、みんなのツリーに飾ろう"),
    go: L("🎄 소원 공 차기", "🎄 Kick a wish ball", "🎄 踢许愿球", "🎄 願いを蹴る"),
    write: L("소원을 적어 주세요 (40자)", "Write your wish (40 chars)", "写下你的愿望（40字）", "願いを書いてね（40文字）"),
    ph: L("예: 내년엔 발롱도르!", "e.g. Ballon d'Or next year!", "例：明年拿金球奖！", "例：来年こそバロンドール！"),
    pick: L("공 무늬", "Ball design", "球的图案", "ボールの柄"),
    toKick: L("⚽ 차러 가기", "⚽ Go kick", "⚽ 去射门", "⚽ 蹴りに行く"),
    loading: L("🎄 트리 준비 중…", "🎄 Getting the tree ready…", "🎄 圣诞树准备中…", "🎄 ツリーを準備中…"),
    hint: L("공을 뒤로 끌었다 놓아요. 끈 방향이 각도, 거리가 힘이에요", "Pull back and release. Direction = angle, distance = power", "向后拖动再松开。方向决定角度，距离决定力度", "後ろに引いて離そう。向きが角度、距離がパワー"),
    edit: L("✏️ 소원 고치기", "✏️ Edit wish", "✏️ 修改愿望", "✏️ 願いを直す"),
    miss: L("아깝다! 다시 차 봐요", "So close! Try again", "差一点！再踢一次", "惜しい！もう一回"),
    assist: L("바람이 멎었어요. 점선을 길게 보여 드릴게요", "The wind has died down. Longer aim line now", "风停了。瞄准线变长了", "風がやみました。ガイドを長く表示します"),
    hung: L("🎉 트리에 걸렸어요!", "🎉 It's on the tree!", "🎉 挂上圣诞树了！", "🎉 ツリーに飾れた！"),
    done: L("오늘 소원을 걸었어요 ✨ 내일 또 걸 수 있어요", "Wish hung for today ✨ Come back tomorrow for another", "今天的愿望已挂上 ✨ 明天可以再挂一个", "今日の願いは飾りました ✨ 明日もう一つ飾れます"),
    share: L("📤 친구 초대", "📤 Invite", "📤 邀请好友", "📤 招待する"),
    save: L("🖼️ 카드 저장", "🖼️ Save card", "🖼️ 保存卡片", "🖼️ カード保存"),
    tree: L("🌲 트리 보기", "🌲 View tree", "🌲 看圣诞树", "🌲 ツリーを見る"),
    close: L("닫기", "Close", "关闭", "閉じる"),
    wind: L("바람", "Wind", "风", "風"),
    calm: L("바람 없음", "No wind", "无风", "無風"),
    report: L("🚩 신고", "🚩 Report", "🚩 举报", "🚩 通報"),
    reported: L("신고했어요. 이 공은 이제 안 보여요", "Reported. You won't see this ball again", "已举报。你将不再看到这个球", "通報しました。このボールは表示されなくなります"),
    bad: L("이 소원은 걸 수 없어요. 고운 말로 적어 주세요", "That wish can't be hung. Please keep it kind", "这个愿望不能挂。请使用文明用语", "その願いは飾れません。やさしい言葉でお願いします"),
    empty: L("소원을 한 글자 이상 적어 주세요", "Please write at least one character", "请至少写一个字", "1文字以上書いてね"),
    tap: L("공을 누르면 소원이 보여요", "Tap a ball to read the wish", "点球可以看到愿望", "ボールをタップすると願いが見えます"),
    pending: L("모두의 트리에 올리는 중 문제가 생겨 내 기기에만 걸었어요", "Couldn't reach everyone's tree, so it's saved on this device", "暂时无法上传到大家的树，已保存在本机", "みんなのツリーに届かなかったので、この端末に保存しました"),
    mine: L("내 소원", "My wish", "我的愿望", "わたしの願い"),
    demo: L("테스트: 예시 소원", "Test: sample wishes", "测试：示例愿望", "テスト：サンプル"),
    count: (n) => L(`소원 ${n}개`, `${n} wishes`, `${n} 个愿望`, `願い ${n} 個`),
    treeN: (n) => L(`트리 ${n}호`, `Tree #${n}`, `${n} 号树`, `ツリー ${n} 号`),
    full: L("꽉 참", "Full", "已满", "満員"),
    myTree: L("⭐ 내 트리", "⭐ My tree", "⭐ 我的树", "⭐ わたしのツリー"),
    nextTree: (n) => L(`트리가 꽉 차서 ${n}호 트리에 걸어요`, `This tree is full, so yours goes on tree #${n}`, `这棵树满了，挂到 ${n} 号树`, `満員なので ${n} 号ツリーに飾ります`),
    reset: L("🧹 내 기록 지우기 (테스트 주소 전용)", "🧹 Clear my record (test only)", "🧹 清除我的记录（仅测试）", "🧹 記録を消す（テスト専用）"),
    resetDone: L("기록을 지웠어요. 다시 찰 수 있어요", "Record cleared. You can kick again", "已清除记录，可以再踢一次", "記録を消しました。もう一度蹴れます"),
    tries: (n) => L(`${n}번째 시도`, `Try ${n}`, `第 ${n} 次`, `${n} 回目`),
    rareHint: L("✨ 희귀 공: 누르면 여는 방법이 보여요", "✨ Rare balls: tap to see how to unlock", "✨ 稀有球：点一下查看解锁方法", "✨ レアボール：タップで入手方法を表示"),
    adMore: L("📺 광고 보고 하나 더", "📺 Watch ad for 1 more", "📺 看广告再挂一个", "📺 広告を見てもう1つ"),
    adTitle: L("소원 하나 더", "One more wish", "再许一个愿", "願いをもう1つ"),
    adPrompt: L("광고 1편을 끝까지 보면 오늘 소원 공을 하나 더 걸 수 있어요. 하루 1번까지예요.", "Finish 1 ad to hang one more wish ball today. Once a day.", "完整观看1条广告，今天可以再挂一个许愿球。每天1次。", "広告を1本最後まで見ると、今日もう1つ願いボールを飾れます。1日1回までです。"),
    adGo: L("📺 광고를 봤어요! 소원을 하나 더 적어 주세요", "📺 Thanks for watching! Write one more wish", "📺 已看完广告！再写一个愿望吧", "📺 広告を見ました！もう1つ願いを書いてね"),
    adNo: L("지금 볼 수 있는 광고가 없어요. 내일 다시 걸 수 있어요", "No ad available right now. Come back tomorrow", "暂时没有可看的广告。明天可以再挂", "今見られる広告がありません。明日また飾れます"),
    adSkip: L("광고를 끝까지 보지 않아 공을 받지 못했어요", "The ad wasn't finished, so no extra ball", "广告未看完，未获得额外的球", "広告を最後まで見なかったため、追加できません"),
    doneAd: L("오늘 소원을 걸었어요 ✨ 광고를 보면 하나 더 걸 수 있어요", "Wish hung today ✨ Watch an ad to hang one more", "今天的愿望已挂好 ✨ 看广告可以再挂一个", "今日の願いを飾りました ✨ 広告を見るともう1つ飾れます"),
    doneAll: L("오늘 소원 2개를 다 걸었어요 ✨ 내일 또 걸 수 있어요", "Both wishes hung for today ✨ Come back tomorrow", "今天的2个愿望都挂好了 ✨ 明天再来", "今日の願いを2つ飾りました ✨ また明日"),
  };
  const CSS = `#xm{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#06121f;color:#eef6f0;height:100dvh;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
#xm[hidden]{display:none}
#xm .xm-top{display:flex;align-items:center;gap:8px;padding:8px 10px 4px;flex:none}
#xm .xm-top h3{margin:0;font-family:Jua,sans-serif;font-size:1.05rem;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#xm .xm-x{width:36px;height:36px;border-radius:50%;border:1.5px solid #2a5a3c;background:rgba(255,255,255,.05);color:#eef6f0;font-size:1rem;flex:none}
#xm .xm-info{display:flex;justify-content:space-between;gap:8px;padding:0 12px;font-size:.74rem;color:#9db8a6;flex:none;min-height:18px}
#xm .xm-info b{color:#ffe45a;font-weight:700}
#xm .xm-cv{flex:1;min-height:0;position:relative}
#xm canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#xm .xm-bot{flex:none;padding:8px 12px calc(10px + env(safe-area-inset-bottom));background:linear-gradient(#06121f00,#06121f 18%);display:flex;flex-direction:column;gap:7px}
#xm .xm-row{display:flex;gap:8px}
#xm .xm-row .btn{flex:1;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;padding-left:8px;padding-right:8px}
#xm .xm-row .btn.xm-ic{flex:0 0 46px;padding:0;font-size:1.15rem}
#xm .xm-msg{font-size:.8rem;text-align:center;color:#cfe3d6;line-height:1.4;min-height:1.1em}
#xm .xm-msg.warn{color:#ffb4b4}
#xm textarea{width:100%;box-sizing:border-box;resize:none;height:52px;padding:8px 10px;border-radius:12px;border:1.5px solid #2a5a3c;background:#12291c;color:#eef6f0;font-size:16px;font-family:inherit;user-select:text;-webkit-user-select:text;touch-action:auto}
#xm .xm-lbl{display:flex;justify-content:space-between;font-size:.76rem;color:#9db8a6}
#xm .xm-balls{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
#xm .xm-balls button{position:relative;aspect-ratio:1;max-height:46px;width:100%;border-radius:50%;border:2px solid transparent;background:radial-gradient(circle at 50% 55%,rgba(255,255,255,.10),rgba(255,255,255,.02) 70%);padding:0;transition:transform .12s,border-color .12s,background .12s;display:flex;align-items:center;justify-content:center;justify-self:center}
#xm .xm-balls button:active{transform:scale(.92)}
#xm .xm-balls button.on{border-color:#ffe45a;background:radial-gradient(circle at 50% 55%,rgba(255,228,90,.35),rgba(255,228,90,.06) 72%);transform:scale(1.08);box-shadow:0 0 12px rgba(255,228,90,.45)}
#xm .xm-balls button.on::after{content:"✓";position:absolute;right:-3px;bottom:-3px;width:16px;height:16px;border-radius:50%;background:#ffe45a;color:#14301f;font-size:11px;line-height:16px;font-weight:700}
#xm .xm-balls canvas{position:static;width:38px;height:38px}
#xm .xm-balls button.lk canvas{filter:grayscale(.75) brightness(.8);opacity:.8}
#xm .xm-balls button.lk::before{content:"🔒";position:absolute;right:-2px;bottom:-3px;font-size:12px;line-height:1}
#xm .xm-balls button.rr:not(.lk){box-shadow:0 0 9px rgba(255,214,90,.55);border-color:rgba(255,214,90,.55)}
#xm .xm-balls button.rr.on{border-color:#ffe45a}
#xm .xm-bn{color:#ffe45a;font-weight:700}
#xm .xm-card{position:absolute;left:12px;right:12px;bottom:10px;background:rgba(11,30,20,.96);border:1.5px solid #ffe45a;border-radius:14px;padding:10px 12px;font-size:.92rem;line-height:1.45;box-shadow:0 6px 24px rgba(0,0,0,.5)}
#xm .xm-card .w{word-break:break-all}
#xm .xm-card .r{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:.74rem;color:#9db8a6}
#xm .xm-card button{border:1px solid #5a3a3a;background:none;color:#ffb4b4;border-radius:10px;padding:4px 8px;font-size:.74rem}
#xm .xm-nav{position:absolute;top:6px;left:0;right:0;display:flex;justify-content:center;align-items:center;gap:6px;pointer-events:none;z-index:2}
#xm .xm-nav[hidden]{display:none}
#xm .xm-nav>*{pointer-events:auto}
#xm .xm-nav button{min-width:34px;height:30px;border-radius:15px;border:1.5px solid #2a5a3c;background:rgba(6,18,31,.78);color:#eef6f0;font-size:.82rem;padding:0 9px}
#xm .xm-nav button:disabled{opacity:.3}
#xm .xm-nav .t{background:rgba(6,18,31,.78);border-radius:15px;padding:5px 11px;font-family:Jua,sans-serif;font-size:.86rem;color:#ffe45a;white-space:nowrap}
#xm .xm-nav .me{border-color:#c9a94a;color:#ffe45a}
#xm .xm-reset{align-self:center;border:1px dashed #5a6b62;background:none;color:#9db8a6;border-radius:10px;padding:3px 10px;font-size:.72rem}
#btn-xmas{position:absolute;right:8px;bottom:10px;z-index:3;display:flex;align-items:center;gap:4px;padding:7px 11px;border-radius:999px;border:1.5px solid #ffe45a;background:rgba(120,20,20,.82);color:#ffe45a;font-family:Jua,sans-serif;font-size:.86rem;box-shadow:0 2px 10px rgba(0,0,0,.45);animation:xmB 2.4s ease-in-out infinite}#btn-xmas[hidden]{display:none}@keyframes xmB{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}@media (prefers-reduced-motion:reduce){#btn-xmas{animation:none}}
.hud-btns button.xm-hb{border-color:#c9a94a;color:#ffe45a}`;

  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  let cssOn = false;
  function css() { if (cssOn) return; cssOn = true; const st = el("style"); st.textContent = CSS; document.head.appendChild(st); }
  function build() {
    if (root) return;
    css();
    root = el("div"); root.id = "xm"; root.hidden = true; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", T_.title);
    root.innerHTML = `<div class="xm-top"><h3>${T_.title}</h3><button class="xm-x" aria-label="${T_.close}">✕</button></div>
      <div class="xm-info"><span class="xm-l"></span><span class="xm-r"></span></div>
      <div class="xm-cv"><canvas></canvas><div class="xm-nav" hidden><button data-n="-1" aria-label="prev">◀</button><span class="t"></span><button data-n="1" aria-label="next">▶</button><button class="me"></button></div></div><div class="xm-bot"></div>`;
    document.body.appendChild(root);
    cv = root.querySelector("canvas"); g = cv.getContext("2d");
    root.querySelector(".xm-x").onclick = close;
    root.querySelectorAll(".xm-nav [data-n]").forEach((b) => b.onclick = () => { sfx("tap"); goTree(viewTree + +b.dataset.n); });
    root.querySelector(".xm-nav .me").onclick = () => { sfx("tap"); const l = rd().last; goTree((l && l.tree) || myMaxTree() || 1); };
    cv.addEventListener("pointerdown", pDown); cv.addEventListener("pointermove", pMove);
    cv.addEventListener("pointerup", pUp); cv.addEventListener("pointercancel", () => { aim = null; });
    window.addEventListener("resize", () => { if (!root.hidden) { fit(); draw(); } });
    // v2.12.8: 아래 버튼 칸 높이가 화면마다 달라져서(공 고르기·슛·슛 뒤) 그림판 칸 크기가 바뀌면 비율을 다시 재요. 안 그러면 트리가 세로로 눌려 보여요
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { if (!root.hidden) { fit(); draw(); } }).observe(cv.parentNode);
  }
  let fitKey = "";
  function fit(soft) {
    const box = cv.parentNode.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const k = Math.round(box.width * dpr) + "x" + Math.round(box.height * dpr);
    if (soft && k === fitKey) return;   // 크기가 그대로면 캔버스를 다시 만들지 않아요
    fitKey = k;
    cv.width = Math.max(1, Math.round(box.width * dpr)); cv.height = Math.max(1, Math.round(box.height * dpr));
    scale = Math.min(cv.width / WW, cv.height / WH); ox = (cv.width - WW * scale) / 2; oy = cv.height - WH * scale;   // 바닥에 붙여요
  }
  const toW = (e) => { const r = cv.getBoundingClientRect(), dpr = cv.width / r.width; return { x: ((e.clientX - r.left) * dpr - ox) / scale, y: ((e.clientY - r.top) * dpr - oy) / scale }; };

  let prevBgm;
  function open(src) {
    if (!on()) return;
    build(); loadArt(); root.hidden = false; document.body.style.overflow = "hidden";
    ev("xmas_open", { src: src || "btn" });
    const m = rd(); m.opened = (m.opened || 0) + 1; wr(m); markVisit();
    setTimeout(() => checkUnlocks("open"), 700);
    if (typeof Bgm !== "undefined") { if (Bgm.mode !== "xmas") prevBgm = Bgm.mode; Bgm.set("xmas"); }
    setMode("tree"); fit(); load(true); loop();
  }
  function close() { if (!root) return; root.hidden = true; document.body.style.overflow = ""; cancelAnimationFrame(raf); raf = 0; card = null; aim = null; shot = null; if (typeof Bgm !== "undefined" && Bgm.mode === "xmas") Bgm.set(prevBgm || "menu"); refreshEntry(); }
  // 하루 1개(+광고 1개) 제한은 라이브 주소에서만. 테스트 주소에선 몇 번이든 다시 걸 수 있어요
  const AD_SUF = "_ad";   // 광고로 건 두 번째 공: 문서 id uid_YYYYMMDD_ad
  const dayHung = () => !!(rd().days || {})[today()];
  const adHung = () => !!(rd().days || {})[today() + AD_SUF];
  const adPass = () => rd().adPass === today() && dayHung() && !adHung();   // 광고를 끝까지 봐서 오늘 두 번째 공을 걸 수 있음
  const LIMIT = LIVE || /[?&]xmday=1/.test(location.search);   // 테스트 주소에서 ?xmday=1 이면 하루 제한 화면을 그대로 흉내(서버 쓰기는 여전히 없음)
  const hungToday = () => LIMIT && dayHung() && !adPass();
  let adFail = false;   // 이번 접속에서 광고가 안 나왔으면 버튼을 숨겨요
  const adOk = () => !adFail && typeof W2Reward !== "undefined" && typeof W2Reward.xmasAdOk === "function" && W2Reward.xmasAdOk();
  const canAd = () => dayHung() && !adHung() && !adPass() && adOk();
  async function watchAd() {
    if (!canAd()) return setMode("tree");
    let res = "unavailable";
    try { res = await W2Reward.xmasAd(T_.adTitle, T_.adPrompt); } catch {}
    if (res === "viewed") {
      const m = rd(); m.adPass = today(); wr(m);
      ev("xmas_ad_wish", { day: today() });
      draft = { wish: "", ball: ballOpen(draft.ball) ? draft.ball : 0 };
      return setMode("write", T_.adGo);
    }
    if (res === "busy" || res === "cancel") return setMode("tree");
    if (res === "unavailable") adFail = true;
    setMode("tree", res === "dismissed" ? T_.adSkip : T_.adNo, true);
  }
  function resetMine() {
    for (const k of ["w2-xmas", "w2en-xmas", "w2zh-xmas", "w2ja-xmas"]) try { localStorage.removeItem(k); } catch {}
    draft = { wish: "", ball: 0 }; fails = 0; shot = null; aim = null; hit = null; adFail = false;
    viewTree = Math.max(1, Math.min(viewTree, navMax())); setMode("tree", T_.resetDone);
  }
  function navUI() {
    const nav = root && root.querySelector(".xm-nav"); if (!nav) return;
    nav.hidden = !(mode === "tree" || mode === "hung");
    const max = navMax(), n = countIn(viewTree), mt = (rd().last || {}).tree || myMaxTree();
    nav.querySelector(".t").textContent = `🎄 ${T_.treeN(viewTree)} · ${n >= TREE_MAX ? T_.full : n + "/" + TREE_MAX}`;
    nav.querySelector("[data-n='-1']").disabled = viewTree <= 1;
    nav.querySelector("[data-n='1']").disabled = viewTree >= max;
    const me = nav.querySelector(".me"); me.textContent = T_.myTree; me.hidden = !mt || mt === viewTree;
  }
  function newWind() { wind = fails >= 3 ? 0 : Math.round((Math.random() * 2 - 1) * 4); BALL0.x = Math.random() < .5 ? KICK_L : KICK_R; }   // 바람 -4 ~ +4 단계, 차는 자리도 매번 좌우 랜덤(v2.12.7)
  function setMode(m, msg, warn) {
    mode = m; card = null;
    const bot = root.querySelector(".xm-bot"), me = rd();
    const n = visible().length;
    root.querySelector(".xm-l").innerHTML = mode === "shoot" ? `${T_.wind} <b>${wind === 0 ? T_.calm : (wind < 0 ? "← " : "→ ") + Math.abs(wind)}</b>` : `${T_.treeN(viewTree)} · ${T_.count(n)}${LIVE ? "" : " · " + T_.demo}`;
    root.querySelector(".xm-r").textContent = mode === "shoot" && fails ? T_.tries(fails + 1) : mode === "shoot" ? T_.treeN(shootTree) : mode === "tree" ? T_.tap : "";
    if (m === "tree") {
      const done = hungToday(), ad = canAd(), both = LIMIT && dayHung() && adHung();
      bot.innerHTML = `<div class="xm-msg ${warn ? "warn" : ""}">${msg || (both ? T_.doneAll : done ? (ad ? T_.doneAd : T_.done) : adPass() ? T_.adGo : T_.sub)}</div>
        <div class="xm-row">${done ? (ad ? `<button class="btn btn-primary" data-a="ad">${T_.adMore}</button>${ICO("share")}` : `<button class="btn btn-primary" data-a="share">${T_.share}</button>`) : `<button class="btn btn-primary" data-a="write">${T_.go}</button>${ad ? `<button class="btn btn-ghost xm-ic" data-a="ad" aria-label="${escH(T_.adMore)}" title="${escH(T_.adMore)}">📺</button>` : ICO("share")}`}${ICO("save")}<button class="btn btn-ghost xm-ic" data-a="close" aria-label="${escH(T_.close)}" title="${escH(T_.close)}">✕</button></div>${LIVE ? "" : `<button class="xm-reset" data-a="reset">${T_.reset}</button>`}`;
    } else if (m === "write") {
      if (!ballOpen(draft.ball)) draft.ball = 0;
      bot.innerHTML = `<div class="xm-lbl"><span>${T_.write}</span><span class="xm-n">0/${MAXLEN}</span></div>
        <textarea maxlength="${MAXLEN}" placeholder="${escH(T_.ph)}">${escH(draft.wish)}</textarea>
        <div class="xm-lbl"><span>${T_.pick}</span><span class="xm-bn">${BALLS[draft.ball].n}</span></div>
        <div class="xm-balls">${BALLS.map((b, i) => `<button data-b="${i}" class="${[i === draft.ball ? "on" : "", b.rare ? "rr" : "", ballOpen(i) ? "" : "lk"].join(" ").trim()}" aria-label="${escH(b.n)}${ballOpen(i) ? "" : " 🔒"}"><canvas width="76" height="76"></canvas></button>`).join("")}</div>
        <div class="xm-msg ${warn ? "warn" : ""}">${msg || T_.rareHint}</div>
        <div class="xm-row"><button class="btn btn-ghost" data-a="tree">←</button><button class="btn btn-primary" data-a="kick" style="flex:3">${T_.toKick}</button></div>`;
      const paintBalls = () => bot.querySelectorAll(".xm-balls canvas").forEach((c, i) => { const x = c.getContext("2d"); x.clearRect(0, 0, 76, 76); drawBall(x, 38, 44, 27, i); });
      paintBalls(); if (!art("balls")) { const im = ART.balls; if (im && !im._bad) im.addEventListener("load", () => { if (root && bot.querySelector(".xm-balls")) paintBalls(); }, { once: true }); }
      const ta = bot.querySelector("textarea"), cnt = bot.querySelector(".xm-n");
      const upd = () => { draft.wish = ta.value.replace(/\s+/g, " ").slice(0, MAXLEN); cnt.textContent = `${[...ta.value].length}/${MAXLEN}`; };
      ta.oninput = upd; upd();
      bot.querySelectorAll("[data-b]").forEach((b) => b.onclick = () => {
        const i = +b.dataset.b, mg = bot.querySelector(".xm-msg"); sfx("tap");
        if (!ballOpen(i)) { mg.className = "xm-msg"; mg.innerHTML = lockText(i); return; }   // 잠긴 공: 조건과 진행도만 보여 줘요
        draft.ball = i; bot.querySelectorAll("[data-b]").forEach((x) => x.classList.toggle("on", x === b)); bot.querySelector(".xm-bn").textContent = BALLS[draft.ball].n;
        mg.className = "xm-msg"; mg.innerHTML = BALLS[i].rare ? "✨ " + BALLS[i].n : "";
      });
    } else if (m === "shoot") {
      bot.innerHTML = `<div class="xm-msg ${warn ? "warn" : ""}">${msg || T_.hint}</div><div class="xm-row"><button class="btn btn-ghost" data-a="write">${T_.edit}</button></div>`;
    } else if (m === "hung") {
      const ad = LIMIT && canAd();
      bot.innerHTML = `<div class="xm-msg ${warn ? "warn" : ""}">${msg || T_.hung}</div><div class="xm-row"><button class="btn btn-primary" data-a="share">${T_.share}</button>${ad ? `<button class="btn btn-ghost xm-ic" data-a="ad" aria-label="${escH(T_.adMore)}" title="${escH(T_.adMore)}">📺</button>` : ""}${ICO("save")}<button class="btn btn-ghost xm-ic" data-a="tree" aria-label="${escH(T_.tree)}" title="${escH(T_.tree)}">🌲</button></div>`;
    }
    bot.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => act(b.dataset.a));
    navUI(); draw();
  }
  let shootTree = 1;
  async function toShoot() {
    newWind(); shot = null; hit = null;
    // 차기 전에 공이 걸릴 트리를 보여 줘요(꽉 찼으면 다음 번호 빈 트리)
    shootTree = openTreeNow(); viewTree = shootTree; card = null;
    setMode("shoot");
    if (!trees[shootTree]) { try { await getTree(shootTree); } catch { trees[shootTree] = []; } draw(); }
  }
  function act(a) {
    sfx("tap");
    if (a === "close") close();
    else if (a === "tree") setMode("tree");
    else if (a === "reset") resetMine();
    else if (a === "ad") watchAd();
    else if (a === "write") { if (hungToday()) return setMode("tree"); setMode("write"); }
    else if (a === "kick") {
      const w = draft.wish.trim();
      if (!w) return setMode("write", T_.empty, true);
      if (badWish(w)) return setMode("write", T_.bad, true);
      toShoot();
    } else if (a === "share") shareLink();
    else if (a === "save") saveCard();
  }

  /* ---------- 조작: 끌었다 놓기 ---------- */
  const MAXPULL = 150, VMAX = 1000, GRAV = 900, WINDK = 42;
  function pDown(e) {
    const p = toW(e);
    if (mode === "tree") { pickBall(p); return; }
    if (mode !== "shoot" || shot) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    aim = { sx: p.x, sy: p.y, x: p.x, y: p.y };
  }
  function pMove(e) { if (!aim) return; const p = toW(e); aim.x = p.x; aim.y = p.y; }
  function launchVec() {
    if (!aim) return null;
    let dx = aim.sx - aim.x, dy = aim.sy - aim.y; const d = Math.hypot(dx, dy);
    if (d < 8) return null;
    const pw = Math.min(1, d / MAXPULL); dx /= d; dy /= d;
    return { vx: dx * pw * VMAX, vy: dy * pw * VMAX, pw };
  }
  function pUp() {
    const v = launchVec(); aim = null;
    if (!v || v.pw < .12 || mode !== "shoot") return;
    shot = { x: BALL0.x, y: BALL0.y, vx: v.vx, vy: v.vy, pw: v.pw, t: 0, trail: [] };
    sfx("kick"); ev("xmas_shoot", { n: fails + 1, wind });
  }
  function step(dt) {
    if (!shot) return;
    const sub = 4, h = dt / sub;
    for (let i = 0; i < sub; i++) {
      const r = advance(shot, h);
      if (r === "hit") return onHit(shot.end[0], shot.end[1]);
      if (r === "miss") return onMiss();
    }
    shot.trail.push([shot.x, shot.y]); if (shot.trail.length > 18) shot.trail.shift();
  }
  // 공 한 걸음. 트리에 닿으면 바로 멈추지 않고 차는 힘(pw)만큼 그 높이 폭의 20~80%를 더 파고든 뒤 붙어요(v2.12.7: 가장자리 몰림 방지)
  function advance(s, h) {
    s.vx += wind * WINDK * h; s.vy += GRAV * h;
    const px = s.x, py = s.y; s.x += s.vx * h; s.y += s.vy * h; s.t += h;
    const inside = inTree(s.x, s.y) && s.t > .05;
    if (s.depth == null) {
      if (inside) { s.depth = 2 * inTreeW(s.y) * (.2 + .6 * Math.max(0, Math.min(1, s.pw == null ? .5 : s.pw))); s.trav = 0; s.end = [s.x, s.y]; if (s.depth < 1) return "hit"; }
    } else if (inside) {
      s.trav += Math.hypot(s.x - px, s.y - py); s.end = [s.x, s.y];
      if (s.trav >= s.depth) return "hit";
    } else return "hit";   // 트리 밖으로 나가면 마지막 트리 안 자리
    if (s.y > GROUND - BR || s.x < -40 || s.x > WW + 40 || s.t > 4) return s.depth != null ? "hit" : "miss";
    return null;
  }
  // 테스트 주소 전용: 실제 advance로 한 번 날려 보고 붙는 자리만 돌려줘요(저장 없음)
  function simKick(vx, vy, pw, side, w) {
    const keep = [BALL0.x, wind]; BALL0.x = side === "R" ? KICK_R : KICK_L; if (w != null) wind = w;
    const s = { x: BALL0.x, y: BALL0.y, vx, vy, pw, t: 0 }; let r = null;
    for (let i = 0; i < 4000 && !r; i++) r = advance(s, 1 / 240);
    BALL0.x = keep[0]; wind = keep[1];
    return r === "hit" ? { x: s.end[0], y: s.end[1], entry: null } : null;
  }
  function onMiss() {
    shot = null; fails++; sfx("miss");
    const assist = fails === 3; newWind();
    setMode("shoot", assist ? T_.assist : T_.miss, !assist);
  }
  async function onHit(x0, y0) {
    shot = null; sfx("ding");
    const tree = shootTree, sp = freeSpot(x0, y0, visible(tree)), x = sp.x, y = sp.y;
    const viaAd = adPass(), slot = toSlot(x, y), day = today() + (viaAd ? AD_SUF : "");
    const rec = { wish: draft.wish.trim(), ball: draft.ball, slot, day, tree, at: Date.now() };
    hit = { x, y, t: performance.now() };
    const me = rd(); me.days = me.days || {}; me.days[day] = { wish: rec.wish, ball: rec.ball, slot, tree }; me.hung = (me.hung || 0) + 1; me.last = rec; if (viaAd) delete me.adPass; wr(me);
    ev("xmas_hang", { tries: fails + 1, tree, ball: rec.ball, ad: viaAd ? 1 : 0 });
    fails = 0; draft.wish = ""; viewTree = tree;
    setMode("hung");
    let msg = null;
    try {
      const r = await hangRemote(rec);
      if (r.ok) { const m2 = rd(); if (r.uid) m2.days[day].uid = r.uid; if (r.tree && r.tree !== tree) { m2.days[day].tree = r.tree; m2.last.tree = r.tree; viewTree = r.tree; msg = T_.nextTree(r.tree); } wr(m2); }
      else msg = T_.pending;
    } catch { msg = T_.pending; }
    if (msg && mode === "hung") setMode("hung", T_.hung + "<br/><small>" + msg + "</small>");
    giveTitle();
    setTimeout(() => checkUnlocks("hang"), 900);   // 첫 공을 걸면 루돌프
    if (LIVE) load();
  }

  /* ---------- 트리 보기: 공 누르기 · 신고 ---------- */
  function pickBall(p) {
    const list = visible(); let best = null, bd = 18;
    for (const w of list) { const q = fromSlot(w.slot); const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = w; } }
    const cvw = root.querySelector(".xm-cv"); const old = cvw.querySelector(".xm-card"); if (old) old.remove();
    card = best ? best.id : null; draw();
    if (!best) return;
    sfx("tap");
    const c = el("div", "xm-card", `<div class="w">${best.mine ? `<b>${T_.mine}</b> · ` : ""}${escH(best.wish)}</div><div class="r"><span>${({ ko: "🇰🇷", en: "🌐", zh: "🇨🇳", ja: "🇯🇵" })[best.lang] || ""}</span>${best.mine ? "" : `<button>${T_.report}</button>`}</div>`);
    cvw.appendChild(c);
    const rb = c.querySelector("button");
    if (rb) rb.onclick = (e) => { e.stopPropagation(); const m = rd(); m.rep = m.rep || {}; m.rep[best.id] = 1; wr(m); reportRemote(best.id).catch(() => {}); c.remove(); card = null; setMode("tree", T_.reported); };
  }

  /* ---------- 그리기 ---------- */
  // 그림 트리 자리: 판정(TREE.tiers)은 그대로, 그림만 그 위에 얹어요
  const TREE_IMG = { x: TREE.cx - 128 * TK, y: ty(104), w: 256 * TK, h: (TG - 104) * TK };
  function scene(x, opt = {}) {
    const bg = art("bg"), tr = art("tree"), st = art("star");
    if (bg && !opt.noBg) {
      x.fillStyle = "#0b2a3f"; x.fillRect(-600, -400, WW + 1200, WH + 400);
      // 배경 그림의 잔디 선(높이 90.5%)을 GROUND에 맞추고, 보이는 칸을 다 덮게
      const v = opt.vis || { x0: 0, x1: WW, y0: 0 };
      const bw = Math.max(v.x1 - v.x0, (GROUND - v.y0) / .905 * (bg.naturalWidth / bg.naturalHeight)), bh = bw * bg.naturalHeight / bg.naturalWidth;
      x.drawImage(bg, (v.x0 + v.x1) / 2 - bw / 2, GROUND - bh * .905, bw, bh);
    }
    if (bg || opt.noBg) {
      if (tr) x.drawImage(tr, TREE_IMG.x, TREE_IMG.y, TREE_IMG.w, TREE_IMG.h);
      else sceneTree(x, opt);
      if (st) { x.save(); x.shadowColor = "#ffe45a"; x.shadowBlur = 18; x.drawImage(st, TREE.cx - 22 * TK, TREE.top - 40 * TK, 44 * TK, 43 * TK); x.restore(); }
      else { x.save(); x.shadowColor = "#ffe45a"; x.shadowBlur = 16; star(x, TREE.cx, TREE.top - 16, 17, 7, "#ffe45a"); x.restore(); }
      return;
    }
    // 밤하늘
    const sky = x.createLinearGradient(0, 0, 0, WH); sky.addColorStop(0, "#071a33"); sky.addColorStop(.7, "#0b2a3f"); sky.addColorStop(1, "#0e3326");
    x.fillStyle = sky; x.fillRect(-600, -400, WW + 1200, WH + 400);
    for (const s of STARS) { x.globalAlpha = s.a; x.fillStyle = "#fff"; x.fillRect(s.x, s.y, 1.6, 1.6); }
    x.globalAlpha = 1;
    // 잔디 + 하프라인
    x.fillStyle = "#14532d"; x.fillRect(-600, GROUND, WW + 1200, WH - GROUND + 200);
    x.fillStyle = "#166534"; for (let i = -16; i < 26; i += 2) x.fillRect(i * 40, GROUND, 40, WH - GROUND);
    x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = 2; x.beginPath(); x.moveTo(-600, GROUND + 1); x.lineTo(WW + 600, GROUND + 1); x.stroke();
    // 눈 덮인 바닥
    x.fillStyle = "rgba(255,255,255,.85)"; x.beginPath(); x.moveTo(-600, GROUND); for (let i = -600; i <= WW + 600; i += 30) x.quadraticCurveTo(i + 15, GROUND - 6, i + 30, GROUND); x.lineTo(WW + 600, GROUND + 4); x.lineTo(-600, GROUND + 4); x.fill();
    if (art("tree")) { x.drawImage(art("tree"), TREE_IMG.x, TREE_IMG.y, TREE_IMG.w, TREE_IMG.h); if (art("star")) { x.save(); x.shadowColor = "#ffe45a"; x.shadowBlur = 18; x.drawImage(art("star"), TREE.cx - 22 * TK, TREE.top - 40 * TK, 44 * TK, 43 * TK); x.restore(); return; } }
    else sceneTree(x, opt);
    x.save(); x.shadowColor = "#ffe45a"; x.shadowBlur = 16; star(x, TREE.cx, TREE.top - 16, 17, 7, "#ffe45a"); x.restore();
  }
  function sceneTree(x, opt = {}) {
    // 트리 줄기
    x.fillStyle = "#5b3a1e"; x.fillRect(TREE.cx - 13, TREE.base - 4, 26, GROUND - TREE.base + 4);
    // 트리 단
    const tiers = TREE.tiers.slice().reverse();
    for (const [t, b, hw] of tiers) {
      const gr = x.createLinearGradient(TREE.cx - hw, 0, TREE.cx + hw, 0); gr.addColorStop(0, "#0f5a2e"); gr.addColorStop(.5, "#1f8a45"); gr.addColorStop(1, "#0c4a26");
      x.fillStyle = gr; x.beginPath(); x.moveTo(TREE.cx, t - 6); x.lineTo(TREE.cx + hw, b); x.quadraticCurveTo(TREE.cx, b + 14, TREE.cx - hw, b); x.closePath(); x.fill();
      x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.moveTo(TREE.cx - hw, b); x.quadraticCurveTo(TREE.cx, b + 14, TREE.cx + hw, b); x.quadraticCurveTo(TREE.cx, b + 6, TREE.cx - hw, b); x.fill();
    }
    // 전구 줄
    const tt = opt.t || 0;
    for (let i = 0; i < 26; i++) { const y = TREE.top + 30 + i * 13, w = (inTreeW(y) - 8) * Math.sin(i * 1.7); x.globalAlpha = .5 + .5 * Math.sin(tt * 3 + i); x.fillStyle = ["#ffe45a", "#ff6b6b", "#8fc4ff", "#6ee7a0"][i % 4]; x.beginPath(); x.arc(TREE.cx + w, y, 2.2, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
  }
  function windGauge(x, t) {
    const n = Math.abs(wind), dir = wind < 0 ? -1 : 1, cx = WW / 2, cy = 64;
    if (n === 0) {
      const im = art("wind_calm"), r = 19 + Math.sin(t * 2) * 1;
      x.save(); x.translate(cx, cy); x.rotate(t * .4);
      if (im) x.drawImage(im, -r, -r, r * 2, r * 2);
      else { x.strokeStyle = "#dbeafe"; x.lineWidth = 2.4; x.lineCap = "round"; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(-Math.cos(a) * r * .8, -Math.sin(a) * r * .8); x.lineTo(Math.cos(a) * r * .8, Math.sin(a) * r * .8); x.stroke(); } }
      x.restore(); return;
    }
    const im = art("wind_arrow"), h = 30, w = im ? h * im.naturalWidth / im.naturalHeight : 42, step = w * .62, tot = w + step * (n - 1), wob = Math.sin(t * 6) * 1.5;
    x.save(); x.translate(cx, cy); x.scale(dir, 1); x.translate(-tot / 2, 0);
    for (let i = 0; i < n; i++) {
      const px = i * step + (i === n - 1 ? wob : 0);
      x.globalAlpha = .55 + .45 * (i + 1) / n;
      if (im) x.drawImage(im, px, -h / 2, w, h);
      else { x.fillStyle = "#ff5a5a"; x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, -5); x.lineTo(px + w - 12, -5); x.lineTo(px + w - 12, -11); x.lineTo(px + w, 0); x.lineTo(px + w - 12, 11); x.lineTo(px + w - 12, 5); x.lineTo(px, 5); x.closePath(); x.fill(); x.stroke(); }
    }
    x.restore(); x.globalAlpha = 1;
  }
  function inTreeW(y) { let w = 0; for (const [t, b, hw] of TREE.tiers) if (y >= t && y <= b) w = Math.max(w, hw * (y - t) / (b - t)); return w; }
  function draw(ts) {
    if (!g || !root || root.hidden) return;
    fit(true);   // v2.12.8: 화면이 바뀌어 그림판 칸 크기가 달라졌으면 바로 비율을 다시 재요(ResizeObserver가 늦거나 없을 때 대비)
    const t = (ts || performance.now()) / 1000;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#06121f"; g.fillRect(0, 0, cv.width, cv.height);
    g.setTransform(scale, 0, 0, scale, ox, oy);
    if (artWait()) { g.globalAlpha = .55 + .35 * Math.sin(t * 4); g.fillStyle = "#e2e8f0"; g.font = "15px Jua, sans-serif"; g.textAlign = "center"; g.fillText(T_.loading, WW / 2, WH / 2 - 20); g.textAlign = "left"; g.globalAlpha = 1; return; }
    scene(g, { t, vis: { x0: -ox / scale, x1: (cv.width - ox) / scale, y0: -oy / scale } });
    // 걸린 공들
    const list = visible();
    for (const w of list) {   // 희귀 공 뒤 은은한 후광 (공보다 먼저 그려요)
      if ((w.ball | 0) < BASE_N || !BALLS[w.ball | 0]) continue;
      const p = fromSlot(w.slot), r = w.mine ? 9 : 7.5, a = .35 + .65 * Math.max(0, Math.sin(t * 2.2 + (w.slot % 97) * .37));
      g.globalAlpha = a * .5; g.fillStyle = "#fff3b0"; g.beginPath(); g.arc(p.x, p.y + r * .15, r * 1.35, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    }
    for (const w of list.slice().reverse()) { const p = fromSlot(w.slot); drawBall(g, p.x, p.y, w.mine ? 9 : 7.5, w.ball | 0, w.mine || card === w.id); }
    // 희귀 공은 은은하게 반짝여요: 공마다 작은 별 하나(그림자·필터 없이 선 4개)
    for (const w of list) {
      if ((w.ball | 0) < BASE_N || !BALLS[w.ball | 0]) continue;
      const p = fromSlot(w.slot), r = w.mine ? 9 : 7.5, ph = (w.slot % 97) * .37, a = .35 + .65 * Math.max(0, Math.sin(t * 2.2 + ph));
      const sx = p.x + r * .6, sy = p.y - r * .55, L2 = r * (.45 + a * .6);
      g.globalAlpha = a; g.strokeStyle = "#fffbe6"; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(sx - L2, sy); g.lineTo(sx + L2, sy); g.moveTo(sx, sy - L2); g.lineTo(sx, sy + L2); g.stroke();
      g.globalAlpha = 1;
    }
    if (hit) { const k = Math.min(1, (performance.now() - hit.t) / 900); g.globalAlpha = 1 - k; g.strokeStyle = "#ffe45a"; g.lineWidth = 2; g.beginPath(); g.arc(hit.x, hit.y, 10 + k * 40, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; if (k >= 1) hit = null; }
    // 눈
    for (const s of SNOW) { const y = (s.y + t * s.v) % WH, xx = (s.x + Math.sin(t + s.y) * 8 + (mode === "shoot" ? wind * t * 16 : 0)) % WW; g.fillStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc((xx + WW) % WW, y, s.r, 0, Math.PI * 2); g.fill(); }
    if (mode === "shoot") {
      // 킥 지점
      g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.ellipse(BALL0.x, GROUND - 2, 24, 6, 0, 0, Math.PI * 2); g.fill();
      // 바람 표시(v2.12.7): 리본 화살표를 세기만큼 1~4개 겹쳐요. 왼쪽 바람이면 좌우 뒤집기, 무풍이면 눈송이. 깃발(flag.webp)은 안 그려요
      windGauge(g, t);
      // 차는 선수 (그림이 있을 때만)
      const pim = art("player");
      if (pim) { const ph = 96, pw = ph * pim.naturalWidth / pim.naturalHeight, kick = shot ? 1 : 0; g.save(); if (BALL0.x === KICK_R) { g.translate(2 * BALL0.x, 0); g.scale(-1, 1); } g.drawImage(pim, BALL0.x - pw + 14 - kick * 4, GROUND + 4 - ph, pw, ph); g.restore(); }   // 오른쪽에서 찰 땐 좌우 뒤집기
      if (shot) {
        g.globalAlpha = .35; shot.trail.forEach(([a, b], i) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(a, b, 2 + i * .2, 0, Math.PI * 2); g.fill(); }); g.globalAlpha = 1;
        drawBall(g, shot.x, shot.y, BR, draft.ball);
      } else {
        const v = launchVec();
        if (v) {
          // 점선 미리보기: 앞부분만 (3번 실패 뒤엔 길게)
          const span = fails >= 3 ? 1.1 : .32;
          let px = BALL0.x, py = BALL0.y, vx = v.vx, vy = v.vy; const h = 1 / 60;
          g.fillStyle = "#ffe45a"; g.strokeStyle = "rgba(60,20,0,.55)"; g.lineWidth = 1.2;
          for (let s = 0, k = 0; s < span; s += h, k++) { vx += wind * WINDK * h; vy += GRAV * h; px += vx * h; py += vy * h; if (k % 3 === 0 && k >= 3) { const rr = 3.4 - Math.min(1.6, s * 2.2); g.beginPath(); g.arc(px, py, rr, 0, Math.PI * 2); g.fill(); g.stroke(); } if (py > GROUND) break; }
          // 당기는 줄
          g.strokeStyle = "rgba(255,228,90,.8)"; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(BALL0.x, BALL0.y); g.lineTo(BALL0.x - v.vx / VMAX * MAXPULL * .7, BALL0.y - v.vy / VMAX * MAXPULL * .7); g.stroke(); g.setLineDash([]);
          // 힘 게이지
          g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(BALL0.x - 28, GROUND + 14, 56, 7); g.fillStyle = v.pw > .85 ? "#ff7a7a" : "#ffe45a"; g.fillRect(BALL0.x - 28, GROUND + 14, 56 * v.pw, 7);
        }
        drawBall(g, BALL0.x, BALL0.y, BR, draft.ball);
        if (!aim && fails === 0) { const a = (Math.sin(t * 4) + 1) / 2; g.globalAlpha = .55 + a * .4; g.fillStyle = "#fff"; g.font = "bold 13px Jua, sans-serif"; g.textAlign = "center"; const R_ = BALL0.x === KICK_R ? -1 : 1; g.fillText(R_ > 0 ? "👆 ↙" : "↘ 👆", BALL0.x + R_ * (12 + a * 6), BALL0.y + 34 + a * 4); g.globalAlpha = 1; g.textAlign = "left"; }
      }
    }
  }
  function loop() { cancelAnimationFrame(raf); lastT = performance.now(); const f = (ts) => { if (!root || root.hidden) return; const dt = Math.min(.05, (ts - lastT) / 1000); lastT = ts; step(dt); draw(ts); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); }

  /* ---------- 공유 카드 ---------- */
  function makeCard(last) {
    const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d");
    // 트리 전체(별~잔디)가 카드 가운데 판에 꽉 차게
    const top = 220, bot = H - 300, y0 = ty(92), y1 = GROUND + 12, s = (bot - top) / (y1 - y0), offx = W / 2 - TREE.cx * s, offy = top - y0 * s;
    const cbg = art("card");
    x.fillStyle = "#06121f"; x.fillRect(0, 0, W, H);
    if (cbg) x.drawImage(cbg, 0, 0, W, H);
    x.save(); x.beginPath(); x.rect(0, top, W, bot - top); x.clip(); x.translate(offx, offy); x.scale(s, s);
    if (cbg && art("tree")) { const sg = x.createRadialGradient(TREE.cx, GROUND + 2, 10, TREE.cx, GROUND + 2, 130); sg.addColorStop(0, "rgba(255,255,255,.85)"); sg.addColorStop(1, "rgba(255,255,255,0)"); x.save(); x.translate(TREE.cx, GROUND + 2); x.scale(1, .12); x.translate(-TREE.cx, -(GROUND + 2)); x.fillStyle = sg; x.beginPath(); x.arc(TREE.cx, GROUND + 2, 130, 0, Math.PI * 2); x.fill(); x.restore(); scene(x, { t: 1, noBg: 1 }); }
    else scene(x, { t: 1 });
    for (const w of visible((last && last.tree) || viewTree).slice(0, FETCH).reverse()) { const p = fromSlot(w.slot); if (!w.mine || !last) drawBall(x, p.x, p.y, 7.5, w.ball | 0); }
    if (last) { // 내 공 자리만 노란 점선으로 (소원 글자는 카드에 넣지 않는다)
      const mp = fromSlot(last.slot);
      x.strokeStyle = "#ffe45a"; x.lineWidth = 2.2; x.setLineDash([4, 3]); x.beginPath(); x.arc(mp.x, mp.y, 19, 0, Math.PI * 2); x.stroke(); x.setLineDash([]);
      drawBall(x, mp.x, mp.y, 12, last.ball, true);
    }
    x.restore();
    x.textAlign = "center"; x.fillStyle = "#ffe45a"; x.font = "64px Jua, sans-serif"; x.fillText(T_.title.replace("🎄 ", "🎄 "), W / 2, 120);
    x.fillStyle = "#cfe3d6"; x.font = "34px Jua, sans-serif"; x.fillText(L("더 윙어 2: 라이벌", "The Winger 2: Rival", "边锋2：宿敌", "ザ・ウインガー2：ライバル"), W / 2, 178);
    // 초대 문구 + 기간 (소원 글자는 공유하지 않는다)
    const bx = 70, by = H - 270, bw = W - 140, bh = 150;
    x.fillStyle = "rgba(11,30,20,.92)"; x.strokeStyle = "#ffe45a"; x.lineWidth = 4; rr(x, bx, by, bw, bh, 28); x.fill(); x.stroke();
    const inv = L("소원을 적은 공을 차서 트리에 걸어 보세요", "Write a wish, kick the ball onto the tree", "写下愿望，把球踢上圣诞树", "願いを書いたボールを蹴ってツリーに飾ろう");
    x.fillStyle = "#eef6f0"; let fs = 44; do { x.font = fs + "px Jua, sans-serif"; } while (x.measureText(inv).width > bw - 60 && --fs > 28); x.fillText(inv, W / 2, by + 64);
    x.fillStyle = "#ffe45a"; x.font = "36px Jua, sans-serif"; x.fillText(L("🗓️ 12/22 ~ 12/31 기간 한정", "🗓️ Dec 22 – Dec 31 only", "🗓️ 12/22 ~ 12/31 限时", "🗓️ 12/22〜12/31 期間限定"), W / 2, by + 118);
    const gu = GAME_URL.replace("https://", ""); x.font = "30px sans-serif"; const gw = x.measureText(gu).width + 44; x.fillStyle = "rgba(6,18,31,.82)"; rr(x, W / 2 - gw / 2, H - 92, gw, 56, 28); x.fill(); x.fillStyle = "#cfe3d6"; x.fillText(gu, W / 2, H - 53);
    return c;
  }
  // 공유는 링크만 (v2.12.6). 이미지를 같이 보내면 카톡·인스타가 글과 링크를 버리는 경우가 많다.
  // 링크는 이벤트 미리보기 주소 xmas.html (og 그림·문구가 크리스마스용, 열면 게임 ?…&xmas=open 으로 넘어감)
  const SHARE_URL = GAME_URL + "xmas.html?" + UTM;
  async function shareLink() {
    const url = SHARE_URL;
    const text = L("🎄 더 윙어 2 크리스마스 소원 슛!\n너도 소원 공 차서 트리에 걸어 봐 (12/31까지)", "🎄 The Winger 2 Christmas Wish Kick!\nKick your own wish ball onto the tree (until Dec 31)", "🎄 边锋2 圣诞许愿射门！\n你也来把许愿球踢上圣诞树吧（12/31截止）", "🎄 ザ・ウインガー2 クリスマス願いシュート！\nきみも願いボールを蹴ってツリーに飾ろう（12/31まで）");
    ev("xmas_share", { lang: LANG, method: "link" });
    if (navigator.share) { try { await navigator.share({ title: T_.title, text, url }); } catch {} return; } // 취소해도 조용히
    let ok = false;
    try { await navigator.clipboard.writeText(text + "\n" + url); ok = true; } catch {}
    if (!ok) { try { const t = document.createElement("textarea"); t.value = text + "\n" + url; t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); ok = document.execCommand("copy"); t.remove(); } catch {} }
    if (typeof toast === "function") toast(ok ? L("🔗 초대 링크를 복사했어요", "🔗 Invite link copied", "🔗 已复制邀请链接", "🔗 招待リンクをコピーしました") : url);
  }
  // 카드 이미지는 저장만 (링크 복사 없음). 인스타 스토리용.
  async function saveCard() {
    const me = rd(), last = me.last || Object.values(me.days || {}).pop();
    const c = makeCard(last || null); // 아직 안 건 사람은 내 공 표시 없이 초대 카드만
    ev("xmas_share", { lang: LANG, method: "image" });
    try {
      const blob = await new Promise((r) => c.toBlob(r, "image/png"));
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "the-winger-xmas.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      if (typeof toast === "function") toast(L("🖼️ 카드를 저장했어요", "🖼️ Card saved", "🖼️ 已保存卡片", "🖼️ カードを保存しました"));
    } catch {}
  }
  function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function wrapText(x, s, cx, y, maxW, lh) { const ch = [...s]; let line = "", lines = []; for (const c of ch) { if (x.measureText(line + c).width > maxW) { lines.push(line); line = c; } else line += c; } lines.push(line); lines = lines.slice(0, 2); lines.forEach((l, i) => x.fillText(l, cx, y + i * lh - (lines.length - 1) * lh / 2)); }

  /* ---------- 칭호(꾸밈만, 효과 없음) ---------- */
  const TID = "xmaswish";
  function addTitle() {
    if (typeof TITLES === "undefined" || TITLES.some((t) => t[0] === TID)) return;
    let got = {}; try { got = typeof achRd === "function" ? achRd(TITLE_KEY, {}) : {}; } catch {}
    if (!on() && !got[TID]) return;   // 이벤트가 끝난 뒤엔 딴 사람에게만 보여요
    const nm = L("소원을 건 선수", "Wish Keeper", "许愿球员", "願いを飾った選手"), how = L("크리스마스 소원 슛에서 소원 공 걸기", "Hang a wish ball in the Christmas Wish Kick", "在圣诞许愿射门中挂上愿望球", "クリスマス願いシュートで願いボールを飾る");
    TITLES.push([TID, "🎄", [nm, nm], [how, how], () => (rd().hung || 0) > 0]);
  }
  function giveTitle() {
    try {
      if (typeof S === "undefined" || !S || typeof titleCheck !== "function") return;
      const out = titleCheck({ only: TID });
      if (out.length) { if (typeof save === "function") save(); if (typeof toast === "function") setTimeout(() => toast(out.join("<br/>"), 3500), 600); }
    } catch {}
  }

  /* ---------- 입구: 타이틀 🎄 버튼 · 메인 상단 🎄 버튼 ---------- */
  const isNewbie = () => typeof S !== "undefined" && S && S.phase === "youth" && S.year === 1 && S.youth && S.youth.apps === 0;
  function refreshEntry() {
    if (on()) css();
    const hero = document.querySelector("#scr-title .hero");   // 타이틀 그림 위에 띄워서 화면 높이를 늘리지 않아요
    if (hero) {
      let b = document.getElementById("btn-xmas");
      if (on() && !b) { if (getComputedStyle(hero).position === "static") hero.style.position = "relative"; b = el("button"); b.id = "btn-xmas"; b.innerHTML = `🎄 <span>${T_.title.replace("🎄 ", "")}</span>`; b.onclick = (e) => { e.stopPropagation(); open("title"); }; hero.appendChild(b); }
      if (b) b.hidden = !on();
    }
    const hb = document.getElementById("hud-btns");
    if (hb && on() && !hb.querySelector(".xm-hb")) {
      const b = el("button", "xm-hb", `<i>🎄</i><span>${L("소원", "Wish", "许愿", "願い")}</span>`); b.onclick = () => open("main");
      hb.insertBefore(b, hb.firstChild); hb.style.setProperty("--n", hb.children.length);
    }
  }
  function invite() {
    // 첫 경기 전 신규 사용자에겐 띄우지 않아요. 기기당 한 번, 다른 창이 없을 때 짧은 알림만
    if (!on() || isNewbie() || hungToday()) return;
    const m = rd(); if (m.inv) return;
    setTimeout(() => {
      const main = document.getElementById("scr-main"), md = document.getElementById("modal");
      if (!main || !main.classList.contains("active") || (md && !md.hidden) || (root && !root.hidden) || isNewbie()) return;
      const m2 = rd(); if (m2.inv) return; m2.inv = 1; wr(m2);
      if (typeof toast === "function") { toast(`🎄 <b>${T_.title.replace("🎄 ", "")}</b><br/><small>${T_.sub} · ${L("눌러서 열기", "tap to open", "点击打开", "タップで開く")}</small>`, 6000); const t = document.getElementById("toast"); if (t) t.onclick = () => { t.hidden = true; open("invite"); }; }
    }, 5600);
  }
  function init() {
    addTitle(); refreshEntry(); markVisit(); hookMatch();
    if (on()) loadArt();   // 이벤트 기간엔 페이지가 뜰 때 그림을 미리 받아 둬요(첫 화면 트리 깜빡임 방지)
    if (on()) setTimeout(() => { hookMatch(); checkUnlocks("visit"); }, 2500);   // 접속 3일째면 오로라 알림
    const hb = document.getElementById("hud-btns");
    if (hb && window.MutationObserver) new MutationObserver(() => { if (on() && !hb.querySelector(".xm-hb")) { refreshEntry(); invite(); if ((rd().hung || 0) > 0) giveTitle(); } }).observe(hb, { childList: true });
    const ts = document.getElementById("scr-title");
    if (ts && window.MutationObserver) { let q = 0; new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; if (on() && !document.getElementById("btn-xmas")) refreshEntry(); }); }).observe(ts, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] }); }
    window.addEventListener("load", refreshEntry);
    if (on() && QS.get("xmas") === "open") setTimeout(() => open("link"), 300);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  return { on, open, close, badWish, inTree, toSlot, fromSlot, _onMatch: LIVE ? null : onMatch, _sim: LIVE ? null : simKick, _side: () => BALL0.x === KICK_R ? "R" : "L", _shoot: LIVE ? null : async (w, side) => { draft.wish = draft.wish || "test"; await toShoot(); if (w != null) wind = w; if (side) BALL0.x = side === "R" ? KICK_R : KICK_L; setMode("shoot"); draw(); return { wind, side: BALL0.x === KICK_R ? "R" : "L" }; }, _tree: LIVE ? null : (n, rows) => { if (n) viewTree = n; if (n && rows) { trees[n] = rows; latest = Math.max(latest, n); } setMode("tree"); draw(); return (trees[viewTree] || []).length; }, _ratio: LIVE ? null : () => { const r = cv.getBoundingClientRect(); return { mode, buf: +(cv.width / cv.height).toFixed(3), box: +(r.width / r.height).toFixed(3) }; }, _state: () => ({ mode, wind, fails, shot: !!shot, LIVE, ad: canAd(), adPass: adPass(), open: BALLS.map((_, i) => ballOpen(i) ? 1 : 0).join("") }) };
})();
