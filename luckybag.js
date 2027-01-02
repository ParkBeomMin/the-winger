/* 🧧 새해 이벤트: 복주머니 잡기 (2027-01-01 ~ 01-07 KST)
 * 떨어지는 복주머니를 30초 동안 받아요. 날짜로만 켜고 꺼요. 다시 쓸 땐 WIN 에 기간을 더해요.
 * 4개 언어를 이 파일 하나에 담아요(L(ko, en, zh, ja)). 번역 빌드 대상이 아니라 en/zh/ja가 같은 파일을 읽어요.
 * 기기 기록은 w2-lucky 키, 보상 기록은 S.flags.lbag(키 추가만).
 * 순위표는 Firestore w2lucky/<시즌>/r/<uid>: 한 사람당 최고 점수 하나, 이름을 직접 등록한 사람만 올려요.
 * 순위 보상(PRIZE)은 끝난 뒤 최종 순위로 한 번: 1/8 낮 12시(이상한 기록을 지울 시간)부터 1/31까지 접속하면 받아요. */
"use strict";
const W2Lucky = (() => {
  const LANG = ["en", "zh", "ja"].includes(window.W2_LANG) ? window.W2_LANG : "ko";
  const L = (ko, en, zh, ja) => ({ ko, en, zh, ja })[LANG];
  const WIN = [["2027-01-01", "2027-01-07"]];
  const LIVE = /(^|\.)parkbeommin\.github\.io$/.test(location.hostname);
  const QS = new URLSearchParams(location.search || "");
  const KEY = { ko: "w2-lucky", en: "w2en-lucky", zh: "w2zh-lucky", ja: "w2ja-lucky" }[LANG];
  const GAME_URL = "https://parkbeommin.github.io/the-winger/" + (LANG === "ko" ? "" : LANG + "/");
  const SHARE_URL = GAME_URL + "luckybag.html?utm_source=share&utm_medium=social&utm_campaign=luckybag_20270101";
  const TID = "luckybag", DAYS = 3;
  const ymd = (t) => new Date(t + 9 * 3600e3).toISOString().slice(0, 10);
  function now() {
    const q = !LIVE && QS.get("evdate");   // 테스트 주소에서만 ?evdate=YYYY-MM-DD
    return q && /^\d{4}-\d\d-\d\d$/.test(q) ? Date.parse(q + "T12:00:00+09:00") : Date.now();
  }
  const today = () => ymd(now());
  const on = () => { const d = today(); return WIN.some(([a, b]) => d >= a && d <= b); };
  const rd = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { return {}; } };
  const wr = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
  const ev = (name, p = {}) => { if (typeof track === "function") track(name, { lang: LANG, ...p }); };
  const sfx = (k) => { try { if (typeof Sfx !== "undefined" && Sfx[k]) Sfx[k](); } catch {} };
  const say = (m, ms) => { if (typeof toast === "function") toast(m, ms); };
  const hasS = () => typeof S !== "undefined" && !!S && S.phase !== "retired" && !!S.flags;

  /* ---------- 놀이 규칙 (화면과 분리: 테스트에서 그대로 돌려요) ---------- */
  const W = 360, TIME = 30, VMAX = 760, HAND = 104, FOOT = 30;   // HAND·FOOT: 바닥에서 손끝·발끝까지의 높이
  const KIND = { bag: { r: 21, pt: 1 }, ball: { r: 19, pt: 5 }, yellow: { r: 17 }, red: { r: 17 } };
  const bonus = (combo) => combo >= 20 ? 2 : combo >= 10 ? 1 : 0;
  function newRun(H, rnd = Math.random) { return { H, rnd, t: 0, x: W / 2, tx: W / 2, items: [], next: .25, score: 0, combo: 0, top: 0, bags: 0, balls: 0, over: "", fx: [], lastX: W / 2 }; }
  function spawn(g) {
    const k = g.t / TIME, r = g.rnd(), red = g.t < 6 ? 0 : .04 + .05 * k, yel = g.t < 3 ? 0 : .09 + .08 * k, ball = .08;
    const kind = r < red ? "red" : r < red + yel ? "yellow" : r < red + yel + ball ? "ball" : "bag";
    // 받을 수 있는 거리 안에서: 앞 것과 너무 멀지 않게, 같은 자리 연속도 피해요
    let x = 30 + g.rnd() * (W - 60); if (Math.abs(x - g.lastX) > 200) x = (x + g.lastX) / 2;
    g.lastX = x;
    g.items.push({ kind, x, y: -30, v: (g.H * .36) * (1 + .75 * k) * (.9 + g.rnd() * .2) * (kind === "ball" ? 1.2 : 1), a: g.rnd() * 6.28, w: (g.rnd() - .5) * 2.4 });
    g.next = .58 - .24 * k;
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.next -= dt;
    const mv = VMAX * dt; g.x += Math.max(-mv, Math.min(mv, g.tx - g.x)); g.x = Math.max(24, Math.min(W - 24, g.x));
    if (g.next <= 0 && g.t < TIME - .9) spawn(g);
    for (const o of g.items) {
      o.y += o.v * dt; o.a += o.w * dt;
      const good = o.kind === "bag" || o.kind === "ball", top = g.H - HAND - (good ? 8 : -14), bot = g.H - FOOT;
      if (o.y < top || o.y > bot || Math.abs(o.x - g.x) > (good ? 40 : 25)) continue;   // 좋은 건 넉넉하게, 카드는 몸에 닿아야
      o.hit = 1;
      if (good) {
        g.combo++; g.top = Math.max(g.top, g.combo);
        const p = KIND[o.kind].pt + bonus(g.combo); g.score += p; g[o.kind === "bag" ? "bags" : "balls"]++;
        g.fx.push({ k: o.kind, x: o.x, y: o.y, s: "+" + p, t: 0 });
      } else if (o.kind === "yellow") { g.combo = 0; g.fx.push({ k: "yellow", x: o.x, y: o.y, s: "!", t: 0 }); }
      else { g.over = "red"; g.fx.push({ k: "red", x: o.x, y: o.y, s: "", t: 0 }); break; }
    }
    g.items = g.items.filter((o) => !o.hit && o.y < g.H + 40);
    if (!g.over && g.t >= TIME) { g.t = TIME; g.over = "time"; }
  }
  /* 세뱃돈: 점수에 따라 리그 수당 1~3경기분(60점이면 최대). 유스는 20만 원 기준 */
  const FULL = 60;
  const payBase = () => S.phase === "pro" && S.pro && typeof LEAGUES !== "undefined" && LEAGUES[S.pro.league] ? LEAGUES[S.pro.league].pay : 20;
  const payOf = (score, base) => Math.max(1, Math.round(base * (1 + 2 * Math.min(1, Math.max(0, score) / FULL))));
  /* 오늘 첫 판 점수로 한 번만. 시작 화면에서 했으면 선수를 이어할 때 드려요 */
  function grant() {
    const m = rd(), d = today();
    if (!on() || !hasS() || !m.first || m.first.d !== d || m.paid === d) return 0;
    const f = S.flags.lbag = S.flags.lbag || { n: 0, last: "" };
    m.paid = d; wr(m);
    if (f.last === d) return 0;   // 다른 기기에서 이미 받은 선수
    const pay = payOf(m.first.s, payBase());
    f.last = d; f.n++; S.money += pay; if (S.money >= 150) S.shopOpen = true;
    if (typeof addLog === "function") addLog(`🧧 ${T_.name} · ${T_.gift} 💰 +${fmtMoney(pay)}`);
    if (typeof save === "function") save();
    ev("lucky_reward", { pay, score: m.first.s });
    return pay;
  }
  /* 한 판 끝: 기록 저장. 새 최고 기록이면 true */
  function record(score, top = 0) {
    const m = rd(), d = today(), had = m.best != null, best = score > (m.best || 0);
    if (best) { m.best = score; m.bestTop = top; }
    m.days = m.days || []; if (!m.days.includes(d)) m.days.push(d);
    if (!m.first || m.first.d !== d) m.first = { d, s: score };
    m.plays = (m.plays || 0) + 1; wr(m);
    return best && had;
  }

  /* ---------- 순위표 (한 사람당 최고 점수 하나) ---------- */
  const SEASON = "2027ny", RCOL = `w2lucky/${SEASON}/r`, TOPN = 100;
  const DEMO = /\.ts\.net$/.test(location.hostname), DK = KEY + "-demo";   // 확인용 주소는 가짜 순위표만 써요(실제 서버에 쓰지 않게)
  const cleanName = (v) => [...String(v || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim()].reduce((a, c) => (a + c).length <= 12 ? a + c : a, "");   // 서버 규칙과 같은 12자
  const sortRank = (rows) => rows.sort((a, b) => b.score - a.score || (+a.t || 0) - (+b.t || 0));   // 동점이면 먼저 올린 사람이 위
  function demoRows() {
    if (QS.get("rank") === "empty") return [];
    const rows = [["Leo", 148], ["민트초코", 131], ["はると", 117], ["Mia", 104], ["小雨", 92], ["슛돌이", 83], ["Noah", 71], ["감자", 58], ["ゆい", 44], ["Sam", 27]].map(([name, score], i) => ({ id: "d" + i, name, score, t: i + 1 }));
    try { const me = JSON.parse(localStorage.getItem(DK)); if (me) rows.push(me); } catch {}
    return rows;
  }
  async function rankTop() {
    if (DEMO) { if (QS.get("rank") === "fail") throw new Error("demo"); return sortRank(demoRows()); }
    const r = await fbFetch(`${FB_BASE}/w2lucky/${SEASON}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: "r" }], orderBy: [{ field: { fieldPath: "score" }, direction: "DESCENDING" }], limit: TOPN } }) }, 8000);
    if (!r.ok) throw new Error("lucky " + r.status);
    return sortRank((await r.json()).filter((x) => x.document).map((x) => docObj(x.document)));
  }
  let sending = null;
  /* 이름을 등록한 사람의 최고 기록이 서버보다 높으면 올려요. 실패하면 다음 판이나 순위를 열 때 다시 */
  function rankSend() {
    if (sending) return sending;
    const m = rd(); if (!on() || !m.nm || !m.best || m.best <= (m.sent || 0)) return Promise.resolve(true);
    return sending = (async () => {
      const best = m.best, doc = { name: m.nm, score: best, top: m.bestTop || 0, lang: LANG, v: String(typeof VERSION === "undefined" ? "" : VERSION).slice(0, 20) };
      let uid = "me";
      if (DEMO) { if (QS.get("rank") === "fail") return false; localStorage.setItem(DK, JSON.stringify({ id: uid, name: doc.name, score: best, t: Date.now() })); }
      else { const a = await fbAuth(); uid = a.uid; const r = await fbCommit([fsDoc(`${RCOL}/${uid}`, doc)], a.tok); if (!r.ok) { const g = await fbFetch(`${FB_BASE}/${RCOL}/${uid}`, {}, 6000), o = g.ok ? docObj(await g.json()) : null; if (!o || !(o.score >= best)) return false; } }   // 다른 언어판에서 더 높은 점수를 이미 올렸으면 그대로 둬요
      const k = rd(); k.sent = Math.max(k.sent || 0, best); k.uid = uid; wr(k); ev("lucky_rank", { score: best }); return true;
    })().catch(() => false).finally(() => { sending = null; });
  }

  /* ---------- 순위 보상: 리그 수당 n경기분 + 3위까지 칭호. 100위 밖이어도 등록했으면 참가 보상(JOIN) ---------- */
  const PRIZE = [[1, 30], [3, 20], [10, 12], [30, 8], [TOPN, 5]], JOIN = 3, KING = 3, KID = "luckyking", RWK = "w2-lucky-rank-paid";   // RWK: 네 언어판이 같이 써서 한 번만 받아요
  const PAY_FROM = Date.parse("2027-01-08T12:00:00+09:00"), PAY_TO = Date.parse("2027-02-01T00:00:00+09:00");
  const prizeOf = (rank) => { const p = rank > 0 && PRIZE.find(([to]) => rank <= to); return p ? p[1] : JOIN; };
  const payOpen = () => now() >= PAY_FROM && now() < PAY_TO && localStorage.getItem(RWK) !== SEASON;
  let claiming = false, claimAt = 0;
  async function claimRank() {
    const m = rd(); if (claiming || !payOpen() || !hasS() || !m.sent || !m.uid || Date.now() - claimAt < 60000) return 0;
    claiming = true; claimAt = Date.now();
    try {
      const rows = await rankTop(), rank = rows.findIndex((o) => o.id === m.uid) + 1, n = prizeOf(rank);
      if (!hasS() || !payOpen()) return 0;
      const f = S.flags.lbag = S.flags.lbag || { n: 0, last: "" };
      localStorage.setItem(RWK, SEASON);
      if (f.rk === SEASON) return 0;   // 다른 기기에서 이미 받은 선수
      const k = rd(); k.rk = rank; wr(k);
      const pay = Math.round(payBase() * n); f.rk = SEASON; S.money += pay; if (S.money >= 150) S.shopOpen = true;
      if (typeof addLog === "function") addLog(`🏆 ${T_.name} · ${rank ? T_.rankFinal(rank) : T_.joinT} 💰 +${fmtMoney(pay)}`);
      let ttl = []; try { addTitle(); if (rank && rank <= KING) ttl = titleCheck({ only: KID }); } catch {}
      if (typeof save === "function") save();
      ev("lucky_rank_reward", { rank, pay });
      const show = () => modal({ emoji: ["🥇", "🥈", "🥉"][rank - 1] || (rank ? "🏆" : "🧧"), title: rank ? T_.rankFinal(rank) : T_.joinT, html: `<p>🧧 ${T_.name}</p><p>💰 <b>+${fmtMoney(pay)}</b><br/><small>${T_.prizeN(n)}</small></p>${ttl.length ? `<p>${ttl.join("<br/>")}</p>` : ""}`, buttons: [{ label: T_.nice, value: 1, cls: "btn-primary" }] });
      if (typeof popLine === "function") popLine("week", show);
      if (typeof renderMain === "function" && document.getElementById("scr-main") && document.getElementById("scr-main").classList.contains("active")) renderMain();
      return pay;
    } catch { return 0; } finally { claiming = false; }   // 연결이 안 되면 1분 뒤 메인 화면에서 다시
  }

  /* ---------- 문구 ---------- */
  const T_ = {
    name: L("복주머니 잡기", "Lucky Bag Catch", "接福袋", "福袋キャッチ"),
    short: L("복주머니", "Lucky", "福袋", "福袋"),
    sub: L("하늘에서 떨어지는 복주머니를 30초 동안 받아요", "Catch lucky bags falling from the sky for 30 seconds", "30秒内接住从天而降的福袋", "空から落ちてくる福袋を30秒間キャッチ"),
    how: L("손가락으로 좌우로 움직여요", "Slide left and right to move", "左右滑动来移动", "指で左右に動かそう"),
    bag: L("복주머니 1점", "Lucky bag: 1 pt", "福袋 1分", "福袋 1点"),
    ball: L("황금 축구공 5점", "Golden ball: 5 pts", "黄金足球 5分", "黄金ボール 5点"),
    yellow: L("맞으면 콤보 끊김", "Breaks your combo", "碰到会中断连击", "当たるとコンボ終了"),
    red: L("맞으면 바로 퇴장", "Sent off at once", "碰到立即罚下", "当たると即退場"),
    combo: L("10콤보부터 +1점, 20콤보부터 +2점", "+1 pt from 10 combo, +2 from 20", "10连击起每次+1分，20连击起+2分", "10コンボから+1点、20コンボから+2点"),
    gift: L("세뱃돈", "New Year money", "压岁钱", "お年玉"),
    rule: L("하루 첫 판 점수로 세뱃돈을 최대 3경기분 드려요", "First run each day pays up to 3 matches of pay", "每天第一局按得分发压岁钱，最多3场比赛津贴", "1日1回、最初のスコアでお年玉が最大3試合分もらえます"),
    days: (n) => n >= DAYS ? L("새해 칭호를 받았어요", "New Year title unlocked", "已获得新年称号", "新年の称号を獲得しました") : L(`새해 칭호까지 ${n}/${DAYS}일`, `New Year title: day ${n}/${DAYS}`, `新年称号：${n}/${DAYS}天`, `新年の称号まで ${n}/${DAYS}日`),
    until: L("1/7(목) 밤 11시 59분까지", "Until Jan 7, 23:59 KST", "截至1月7日 23:59（韩国时间）", "1/7（木）23:59まで（韓国時間）"),
    go: L("⚽ 시작", "⚽ Start", "⚽ 开始", "⚽ スタート"),
    again: L("🔄 한 판 더", "🔄 Play again", "🔄 再来一局", "🔄 もう一回"),
    share: L("📤 공유", "📤 Share", "📤 分享", "📤 シェア"),
    card: L("🖼️ 카드 저장", "🖼️ Save card", "🖼️ 保存卡片", "🖼️ カード保存"),
    rank: L("🏆 순위", "🏆 Ranking", "🏆 排行榜", "🏆 ランキング"),
    rankSub: L("한 사람당 최고 점수 하나만 올라가요", "One best score per player", "每人只显示最高分", "1人につきベストスコア1つ"),
    rankName: L("순위에 쓸 이름", "Name for the ranking", "排行榜昵称", "ランキングの名前"),
    rankAdd: L("🏆 등록", "🏆 Submit", "🏆 提交", "🏆 登録"),
    rankOpen: L("이름과 점수가 모두에게 보여요", "Your name and score will be public", "昵称和分数将公开显示", "名前とスコアが公開されます"),
    rankMe: (n) => L(`지금 ${n}위예요`, `You are #${n}`, `当前第${n}名`, `現在${n}位`),
    rankOut: L(`아직 ${TOPN}위 밖이에요`, `Not in the top ${TOPN} yet`, `暂未进入前${TOPN}名`, `まだ${TOPN}位圏外です`),
    rankLoad: L("불러오는 중…", "Loading…", "加载中…", "読み込み中…"),
    rankFail: L("순위를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요", "Could not load the ranking. Please try again later", "排行榜加载失败，请稍后再试", "ランキングを読み込めませんでした。あとでもう一度お試しください"),
    sendFail: L("아직 등록하지 못했어요. 순위를 열면 다시 올려요", "Not submitted yet. Open the ranking to retry", "尚未提交成功，打开排行榜会重试", "まだ登録できていません。ランキングを開くと再送します"),
    rankNone: L("첫 번째 기록을 남겨 보세요", "Be the first to set a score", "来留下第一个记录吧", "最初の記録を残そう"),
    rankFinal: (n) => L(`최종 ${n}위!`, `Final rank: #${n}!`, `最终第${n}名！`, `最終${n}位！`),
    prizeN: (n) => L(`경기 수당 ${n}경기분`, `${n} matches of pay`, `${n}场比赛津贴`, `試合手当${n}試合分`),
    prizeT: L("🎁 순위 보상", "🎁 Ranking rewards", "🎁 排名奖励", "🎁 ランキング報酬"),
    prizeR: (a, b) => a === b ? L(`${a}위`, `#${a}`, `第${a}名`, `${a}位`) : L(`${a}~${b}위`, `#${a}-${b}`, `第${a}-${b}名`, `${a}~${b}位`),
    prizeK: L("칭호 「복주머니 왕」", "“Lucky Bag King” title", "称号「福袋之王」", "称号「福袋キング」"),
    prizeW: L("1/8(금) 낮 12시부터 1/31까지 접속하면 최종 순위로 드려요", "Paid by final rank when you log in from Jan 8, 12:00 to Jan 31 KST", "按最终排名发放，请于1月8日12:00至1月31日登录领取（韩国时间）", "最終順位で配布。1/8（金）12:00〜1/31にログインで受け取り（韓国時間）"),
    prizeHook: L("등록만 해도 1/8에 보상을 드려요", "Submit a score and get a reward on Jan 8", "提交成绩即可在1月8日领奖", "登録するだけで1/8に報酬がもらえます"),
    joinT: L("참가 보상", "Entry reward", "参与奖励", "参加報酬"),
    joinR: L("그 밖 등록", "Others", "其他参与者", "その他の登録"),
    nice: L("좋아요", "Nice", "太好了", "やった！"),
    back: L("돌아가기", "Back", "返回", "戻る"),
    close: L("닫기", "Close", "关闭", "閉じる"),
    best: L("최고", "Best", "最高", "ベスト"),
    newBest: L("🎉 새 최고 기록!", "🎉 New best!", "🎉 新纪录！", "🎉 自己ベスト更新！"),
    endT: L("경기 종료!", "Full time!", "比赛结束！", "試合終了！"),
    endR: L("🟥 퇴장!", "🟥 Sent off!", "🟥 被罚下！", "🟥 退場！"),
    pts: (n) => L(`${n}점`, n === 1 ? "1 pt" : `${n} pts`, `${n}分`, `${n}点`),
    comboN: (n) => L(`${n}콤보`, `${n} combo`, `${n}连击`, `${n}コンボ`),
    top: L("최다 콤보", "Top combo", "最高连击", "最大コンボ"),
    got: (m) => L(`💰 세뱃돈 +${m}`, `💰 New Year money +${m}`, `💰 压岁钱 +${m}`, `💰 お年玉 +${m}`),
    later: L("선수를 이어하면 오늘 세뱃돈을 드려요", "Continue your career today to get your New Year money", "今天继续生涯即可领取压岁钱", "今日中に選手を再開するとお年玉がもらえます"),
    paid: L("오늘 세뱃돈은 받았어요. 최고 기록에 도전해요", "New Year money claimed today. Go for your best", "今天的压岁钱已领取，挑战最高分吧", "今日のお年玉は受け取り済み。ベストを目指そう"),
    end: L("이벤트가 끝났어요", "This event has ended", "活动已结束", "イベントは終了しました"),
  };

  /* ---------- 그림 ---------- */
  const ART = {}, NAMES = ["bg", "player", "bag", "ball", "yellow", "red"], EMO = { bag: "🧧", ball: "⚽", yellow: "🟨", red: "🟥", player: "🙌" };
  let kitC = null, kitKey = "";
  function loadArt() { for (const n of NAMES) if (!ART[n]) { const i = ART[n] = new Image(); i.src = `assets/luckybag/${n}.webp`; } }
  const art = (n) => ART[n] && ART[n].complete && ART[n].naturalWidth ? ART[n] : null;
  /* 초록 유니폼을 내 구단 색으로 */
  function playerArt() {
    const im = art("player"); if (!im) return null;
    let c = ""; try { c = hasS() && typeof myKit === "function" ? String(myKit()[0]) : ""; } catch {}
    if (!/^#[0-9a-f]{6}$/i.test(c)) return im;
    if (kitKey === c) return kitC || im;
    kitKey = c; kitC = null;
    try {
      const k = document.createElement("canvas"); k.width = im.naturalWidth; k.height = im.naturalHeight; const x = k.getContext("2d"); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, k.width, k.height), p = d.data, n = parseInt(c.slice(1), 16), R = n >> 16, G = (n >> 8) & 255, B = n & 255;
      for (let i = 0; i < p.length; i += 4) { const g = p[i + 1], e = g - Math.max(p[i], p[i + 2]); if (!p[i + 3] || e < 6) continue; const q = Math.min(1, (e - 6) / 26), l = Math.min(1.3, g / 122), f = (v, c) => Math.min(255, v * (1 - q) + (c * l + 4) * q); p[i] = f(p[i], R); p[i + 1] = f(g, G); p[i + 2] = f(p[i + 2], B); }
      x.putImageData(d, 0, 0); kitC = k;
    } catch {}
    return kitC || im;
  }
  function pic(x, n, cx, cy, h, rot = 0) {
    const im = n === "player" ? playerArt() : art(n); x.save(); x.translate(cx, cy); if (rot) x.rotate(rot);
    if (im) { const w = h * (im.naturalWidth || im.width) / (im.naturalHeight || im.height); x.drawImage(im, -w / 2, -h / 2, w, h); }
    else { x.font = h * .8 + "px sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(EMO[n] || "", 0, 0); }
    x.restore();
  }

  /* ---------- 화면 ---------- */
  let root = null, cv = null, g2 = null, raf = 0, last = 0, run = null, ready = 0, wait = 0, mode = "", H = 600, sc = 1, fitKey = "", flash = 0, keys = 0, fxSeen = 0, lastRes = null;
  const CSS = `#lb{position:fixed;inset:0;z-index:60;background:#14143c;color:#fff;height:100dvh;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;display:flex;justify-content:center}
#lb[hidden]{display:none}
#lb .lb-in{position:relative;width:100%;max-width:520px;height:100%}
#lb canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#lb .lb-x{position:absolute;right:10px;top:calc(10px + env(safe-area-inset-top));z-index:3;width:40px;height:40px;border-radius:50%;border:1.5px solid rgba(255,255,255,.5);background:rgba(16,16,48,.72);color:#fff;font-size:1rem}
#lb .lb-p{position:absolute;left:16px;right:16px;top:50%;transform:translateY(-50%);z-index:2;max-height:calc(100% - 116px);overflow-y:auto;touch-action:pan-y;background:rgba(18,18,52,.94);border:2px solid #ffd76a;border-radius:20px;padding:13px 14px;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.45)}
#lb .lb-p[hidden]{display:none}
#lb h3{margin:0 0 4px;font-family:Jua,sans-serif;font-size:1.5rem;color:#ffe08a;font-weight:400;line-height:1.25}
#lb p{margin:4px 0;font-size:.9rem;line-height:1.45;color:#e6e6ff;word-break:keep-all;overflow-wrap:anywhere}
#lb .lb-g{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin:9px 0}
#lb .lb-g div{display:flex;flex-direction:column;align-items:center;gap:4px;background:rgba(255,255,255,.07);border-radius:12px;padding:7px 6px;font-size:.84rem;line-height:1.3;word-break:keep-all}
#lb .lb-g img{height:40px;width:auto}
#lb .lb-s{font-family:Jua,sans-serif;font-size:3.1rem;line-height:1.1;color:#fff}
#lb .lb-m{color:#ffe08a;font-weight:700}
#lb .lb-r{display:flex;gap:8px;margin-top:10px}
#lb .lb-r .btn{flex:1;margin:0;min-width:0;padding-left:6px;padding-right:6px}
#lb .lb-nm{display:flex;gap:8px;margin-top:8px}
#lb .lb-nm input{flex:1;min-width:0;border-radius:12px;border:1.5px solid #ffd76a;background:#fff;color:#14143c;padding:8px 10px;font-size:16px;-webkit-user-select:text;user-select:text}
#lb .lb-nm .btn{flex:0 0 auto;width:auto;margin:0;padding-left:14px;padding-right:14px}
#lb .lb-pz{margin:6px 0;padding:8px 10px;border-radius:12px;background:rgba(255,215,106,.14);font-size:.86rem;text-align:left}
#lb .lb-pz summary{cursor:pointer;color:#ffe08a;font-weight:700}
#lb .lb-pz div{display:flex;gap:8px;padding:3px 0}
#lb .lb-pz b{flex:0 0 76px}
#lb .lb-pz span{flex:1;min-width:0}
#lb .lb-rl{max-height:40vh;max-height:40dvh;overflow-y:auto;touch-action:pan-y}
#lb .lb-rl ol{list-style:none;margin:6px 0;padding:0}
#lb .lb-rl li{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;font-size:.92rem;text-align:left}
#lb .lb-rl li.me{background:rgba(255,215,106,.22);color:#ffe08a}
#lb .lb-rl li b{flex:0 0 30px;text-align:center}
#lb .lb-rl li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#lb .lb-rl li em{font-style:normal;font-weight:700}
#lb small{color:#b9b9e0;font-size:.78rem}
#btn-lucky{position:absolute;right:8px;bottom:10px;z-index:3;display:flex;align-items:center;gap:4px;padding:8px 12px;border-radius:999px;border:1.5px solid #ffe08a;background:rgba(160,24,24,.9);color:#ffe9ad;font-family:Jua,sans-serif;font-size:.88rem;box-shadow:0 2px 10px rgba(0,0,0,.45)}
#btn-lucky[hidden]{display:none}
.hud-btns button.lb-hb{border-color:#d9a63c;color:#ffe08a}`;
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  let cssOn = false;
  function css() { if (cssOn) return; cssOn = true; const s = el("style"); s.textContent = CSS; document.head.appendChild(s); }
  function build() {
    if (root) return; css();
    root = el("div"); root.id = "lb"; root.hidden = true; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", T_.name);
    root.innerHTML = `<div class="lb-in"><canvas></canvas><button class="lb-x" aria-label="${T_.close}">✕</button><div class="lb-p"></div></div>`;
    document.body.appendChild(root); cv = root.querySelector("canvas"); g2 = cv.getContext("2d");
    root.querySelector(".lb-x").onclick = () => { sfx("tap"); close(); };
    const mv = (e) => { if (mode !== "play" || !run) return; const r = cv.getBoundingClientRect(); run.tx = (e.clientX - r.left) / r.width * W; };
    cv.addEventListener("pointerdown", (e) => { try { cv.setPointerCapture(e.pointerId); } catch {} mv(e); });
    cv.addEventListener("pointermove", mv);
    addEventListener("keydown", (e) => { if (root.hidden || (e.target && e.target.tagName === "INPUT")) return; if (e.key === "ArrowLeft") keys = -1; else if (e.key === "ArrowRight") keys = 1; else if (e.key === "Escape") close(); else return; e.preventDefault(); });
    addEventListener("keyup", (e) => { if (/^Arrow(Left|Right)$/.test(e.key)) keys = 0; });
  }
  const panel = (html) => { const p = root.querySelector(".lb-p"); p.hidden = !html; p.innerHTML = html || ""; p.scrollTop = 0; p.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => { sfx("tap"); ({ go: start, share, card: saveCard, close, rank: openRank, back: () => view(), add: addRank })[b.dataset.a](); }); };
  const nDays = () => (rd().days || []).length;
  function intro() {
    mode = "intro"; run = newRun(H); const m = rd();
    const c = (n) => `<div><img src="assets/luckybag/${n}.webp" alt=""/>${T_[n]}</div>`;
    panel(`<h3>🧧 ${T_.name}</h3><p>${T_.sub}</p><div class="lb-g">${["bag", "ball", "yellow", "red"].map(c).join("")}</div><p>👆 ${T_.how}</p><p>🔥 ${T_.combo}</p><p class="lb-m">💰 ${m.paid === today() ? T_.paid : T_.rule}</p><p><small>🎖️ ${T_.days(nDays())} · ${T_.until}</small></p><div class="lb-r"><button class="btn btn-ghost" data-a="rank">${T_.rank}</button><button class="btn btn-primary" data-a="go">${T_.go}</button></div>`); view = intro;
  }
  const escH = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
  let view = () => intro(), rankNo = 0;
  /* 끝 화면의 순위 칸: 처음이면 이름 등록, 등록했으면 지금 순위 */
  const rankBox = () => rd().nm ? `<p class="lb-m lb-rk">🏆 ${T_.rankLoad}</p>` : rd().best ? `<div class="lb-nm"><input maxlength="12" autocomplete="off" aria-label="${T_.rankName}" placeholder="${T_.rankName}" value="${escH(cleanName(hasS() ? S.name : ""))}"/><button class="btn btn-ghost" data-a="add">${T_.rankAdd}</button></div><p class="lb-m">🎁 ${T_.prizeHook}</p><p><small>${T_.rankOpen}</small></p>` : "";
  const meLine = (i) => `${i < 0 ? T_.rankOut : T_.rankMe(i + 1)} · 🎁 ${T_.prizeN(prizeOf(i + 1))}`;
  const prizeBox = () => `<details class="lb-pz"><summary>${T_.prizeT}</summary>${PRIZE.map(([to, n], i) => `<div><b>${T_.prizeR(i ? PRIZE[i - 1][0] + 1 : 1, to)}</b><span>💰 ${T_.prizeN(n)}${to <= KING ? `<br/>👑 ${T_.prizeK}` : ""}</span></div>`).join("")}<div><b>${T_.joinR}</b><span>💰 ${T_.prizeN(JOIN)}</span></div><small>${T_.prizeW}</small></details>`;
  async function fillRank() {
    const e = root.querySelector(".lb-rk"); if (!e) return;
    let s; if (!await rankSend()) s = T_.sendFail; else try { const i = (await rankTop()).findIndex((o) => o.id === rd().uid); s = meLine(i); } catch { s = T_.rankFail; }
    if (e.isConnected) e.textContent = "🏆 " + s;
  }
  function addRank() {
    const i = root.querySelector(".lb-nm input"), nm = cleanName(i && i.value); if (!nm) { if (i) i.focus(); return say(T_.rankName); }
    const m = rd(); m.nm = nm; wr(m); openRank();
  }
  async function openRank() {
    const no = ++rankNo, back = `<div class="lb-r"><button class="btn btn-ghost" data-a="back">${T_.back}</button><button class="btn btn-primary" data-a="go">${T_.go}</button></div>`;
    const put = (h) => { if (no === rankNo && !root.hidden && root.querySelector(".lb-rl")) root.querySelector(".lb-rl").innerHTML = h; };
    ev("lucky_rank_open"); panel(`<h3>${T_.rank}</h3><p><small>${T_.rankSub}</small></p>${prizeBox()}<div class="lb-rl"><p>${T_.rankLoad}</p></div>${back}`);
    const ok = await rankSend();
    try {
      const rows = await rankTop(), me = rd().uid, i = rows.findIndex((o) => o.id === me);
      put(`${!ok ? `<p class="lb-m">${T_.sendFail}</p>` : rd().nm ? `<p class="lb-m">${meLine(i)}</p>` : ""}${rows.length ? `<ol>${rows.map((o, k) => `<li${o.id === me ? ' class="me"' : ""}><b>${["🥇", "🥈", "🥉"][k] || k + 1}</b><span>${escH(o.name)}</span><em>${T_.pts(Number(o.score) | 0)}</em></li>`).join("")}</ol>` : `<p>${T_.rankNone}</p>`}`);
    } catch { put(`<p>${T_.rankFail}</p>`); }
  }
  function start() {
    if (!on()) { say(T_.end); return close(); }
    fit(); run = newRun(H); ready = 1.5; wait = 3; flash = 0; fxSeen = 0; mode = "play"; panel(""); ev("lucky_play");
  }
  function finish() {
    mode = "done"; const r = run, nb = record(r.score, r.top), firstToday = rd().paid !== today(), pay = grant();
    lastRes = { score: r.score, top: r.top };
    ev("lucky_end", { score: r.score, why: r.over, top: r.top });
    sfx(r.over === "red" ? "bad" : "fulltime"); giveTitle();
    const note = pay ? T_.got(fmtMoney(pay)) : firstToday && !hasS() ? T_.later : T_.paid;
    setTimeout(() => {
      if (mode !== "done" || root.hidden) return;
      (view = () => { panel(`<h3>${r.over === "red" ? T_.endR : T_.endT}</h3><div class="lb-s">${T_.pts(r.score)}</div>${nb ? `<p class="lb-m">${T_.newBest}</p>` : `<p>${T_.best} ${T_.pts(rd().best || 0)}</p>`}<p>🧧 ${r.bags} · ⚽ ${r.balls} · 🔥 ${T_.top} ${r.top}</p><p class="lb-m">${note}</p><p><small>🎖️ ${T_.days(nDays())}</small></p>${rankBox()}<div class="lb-r"><button class="btn btn-ghost" data-a="rank">${T_.rank}</button><button class="btn btn-primary" data-a="go">${T_.again}</button></div><div class="lb-r"><button class="btn btn-ghost" data-a="share">${T_.share}</button><button class="btn btn-ghost" data-a="card">${T_.card}</button></div>`); fillRank(); })();
    }, 900);
  }
  function fit() {
    const b = cv.parentNode.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), k = Math.round(b.width * d) + "x" + Math.round(b.height * d);
    if (k === fitKey) return; fitKey = k;
    cv.width = Math.max(1, Math.round(b.width * d)); cv.height = Math.max(1, Math.round(b.height * d)); sc = cv.width / W; H = cv.height / sc;
    if (run) { const q = H / run.H; run.items.forEach((o) => { o.y *= q; o.v *= q; }); run.H = H; }
  }
  function txt(x, s, a, b, px, col, al = "center") { x.font = px + "px Jua, sans-serif"; x.textAlign = al; x.textBaseline = "alphabetic"; x.lineWidth = px * .2; x.lineJoin = "round"; x.strokeStyle = "rgba(20,16,50,.85)"; x.strokeText(s, a, b); x.fillStyle = col; x.fillText(s, a, b); }
  function backdrop(x, w, h) {
    const im = art("bg"); if (!im) { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#1b2a7a"); q.addColorStop(.7, "#ff8a5c"); q.addColorStop(.86, "#ffd06a"); q.addColorStop(.87, "#3f9a3a"); q.addColorStop(1, "#2c7a2c"); x.fillStyle = q; x.fillRect(0, 0, w, h); return; }
    const s = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * s, ih = im.naturalHeight * s; x.drawImage(im, (w - iw) / 2, h - ih, iw, ih);
  }
  function draw(t) {
    const x = g2; x.setTransform(sc, 0, 0, sc, 0, 0); backdrop(x, W, H);
    const r = run; if (!r) return;
    for (const o of r.items) pic(x, o.kind, o.x, o.y, KIND[o.kind].r * 2 + 8, o.kind === "bag" ? Math.sin(o.a) * .2 : o.a * .5);
    const lean = Math.max(-.16, Math.min(.16, (r.tx - r.x) / 260)), red = r.over === "red";
    x.fillStyle = "rgba(0,40,0,.28)"; x.beginPath(); x.ellipse(r.x, H - FOOT + 1, 27, 6, 0, 0, 7); x.fill();
    pic(x, "player", r.x, H - FOOT - 42 - Math.abs(Math.sin(t * 9)) * (Math.abs(r.tx - r.x) > 3 ? 3 : 0), 90, red ? .35 : lean);
    for (const f of r.fx) { const k = f.t / .7; x.globalAlpha = Math.max(0, 1 - k); if (f.s) txt(x, f.s, f.x, f.y - 14 - k * 38, f.k === "ball" ? 30 : 21, f.k === "yellow" ? "#ffe45a" : f.k === "ball" ? "#ffe45a" : "#fff"); x.globalAlpha = 1; }
    if (flash > 0) { x.fillStyle = `rgba(255,50,50,${flash * .45})`; x.fillRect(0, 0, W, H); }
    if (mode === "play" || mode === "done") {
      const left = Math.max(0, TIME - r.t); txt(x, String(r.score), 16, 50, 40, "#fff", "left");
      txt(x, "⏱ " + Math.ceil(left), W / 2, 42, 24, left <= 5 ? "#ff9a8a" : "#ffe08a");
      if (r.combo >= 3) txt(x, "🔥 " + T_.comboN(r.combo) + (bonus(r.combo) ? ` +${bonus(r.combo)}` : ""), 16, 76, 17, "#ffe08a", "left");
      if (mode === "play" && ready > 0) { txt(x, ready > .5 ? "READY" : "GO!", W / 2, H * .42, 52, "#ffe45a"); txt(x, T_.how, W / 2, H * .42 + 34, 17, "#fff"); }
    }
  }
  const covered = () => { const m = document.getElementById("modal"); return !!m && !m.hidden; };   // 피버 안내 같은 창이 위에 뜨면 놀이를 멈춰요
  function tick(ts) {
    if (!root || root.hidden) return;
    const dt = Math.min(.05, Math.max(0, (ts - last) / 1000)); last = ts; fit();   // 화면이 가려졌다 돌아와도 시간이 건너뛰지 않아요
    if (run) {
      if (mode === "play" && !covered()) {
        if (keys) run.tx = Math.max(24, Math.min(W - 24, run.x + keys * 60));
        if (ready > 0) { if (wait > 0 && NAMES.some((n) => ART[n] && !ART[n].complete)) wait -= dt; else ready -= dt;   // 그림을 받는 동안은 최대 3초 기다려요
          if (ready <= 0) sfx("whistle"); run.x += Math.max(-VMAX * dt, Math.min(VMAX * dt, run.tx - run.x)); }
        else {
          const n = run.fx.length; for (let i = 0; i < 2; i++) step(run, dt / 2);   // 빨리 떨어져도 안 건너뛰게 나눠 계산
          for (const f of run.fx.slice(n)) { sfx({ bag: "coin", ball: "levelup", yellow: "card", red: "card" }[f.k]); if (f.k === "red" || f.k === "yellow") flash = f.k === "red" ? 1 : .5; if (f.k !== "bag" && navigator.vibrate) try { navigator.vibrate(f.k === "red" ? 120 : 30); } catch {} }
          if (run.over) finish();
        }
      }
      run.fx.forEach((f) => f.t += dt); run.fx = run.fx.filter((f) => f.t < .7); flash = Math.max(0, flash - dt * 2.2);
    }
    draw(ts / 1000); raf = requestAnimationFrame(tick);
  }
  function open(src) {
    if (!on()) return say(T_.end);
    build(); loadArt(); root.hidden = false; document.body.style.overflow = "hidden"; kitKey = ""; kitC = null; fitKey = ""; run = null; fit();
    ev("lucky_open", { src: src || "btn" }); intro(); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(tick);
  }
  function close() {
    if (!root || root.hidden) return false;
    root.hidden = true; document.body.style.overflow = ""; cancelAnimationFrame(raf); mode = ""; run = null; keys = 0; panel("");
    if (hasS() && document.getElementById("scr-main").classList.contains("active") && typeof renderMain === "function") renderMain();   // 받은 세뱃돈을 바로 보여줘요
    refreshEntry(); return true;
  }

  /* ---------- 공유 ---------- */
  async function share() {
    const n = lastRes ? lastRes.score : rd().best || 0;
    const text = L(`🧧 복주머니 잡기 ${n}점! 너는 몇 점이야?\n더 윙어 2 새해 이벤트 (1/7까지)`, `🧧 I scored ${n} in Lucky Bag Catch! Can you beat me?\nThe Winger 2 New Year event (until Jan 7)`, `🧧 接福袋得了${n}分！你能得几分？\n边锋2 新年活动（1月7日截止）`, `🧧 福袋キャッチで${n}点！きみは何点？\nザ・ウインガー2 新年イベント（1/7まで）`);
    /* 점수 카드를 그림 파일로 같이 보내요. 링크만 보내면 Threads 글쓰기 화면에 그림이 안 붙어요 */
    let file = null; try { const b = await cardBlob(); file = new File([b], "the-winger-luckybag.png", { type: "image/png" }); } catch {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: text + "\n" + SHARE_URL }); ev("lucky_share", { method: "card" }); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    ev("lucky_share", { method: "link" });
    if (navigator.share) { try { await navigator.share({ title: T_.name, text, url: SHARE_URL }); } catch {} return; }
    let ok = false; try { await navigator.clipboard.writeText(text + "\n" + SHARE_URL); ok = true; } catch {}
    say(ok ? L("🔗 링크를 복사했어요", "🔗 Link copied", "🔗 已复制链接", "🔗 リンクをコピーしました") : SHARE_URL);
  }
  /* 점수 카드의 QR: 언어별 luckybag.html?utm_source=qr 을 미리 만들어 둔 칸(16진수, 37칸). 짧은 주소라야 작게 넣어도 읽혀서 나머지 UTM은 luckybag.html이 붙여요. 주소를 바꾸면 tools/tests/luckybag.test.cjs 안내대로 다시 만들어요 */
  const QN = 37, QR = {"ko": "fe36c77bfc129071d06ead61aebb759184c5dbacf554aec156a47d07faaaaaafe0196d9500be318563e028296b6b8cae740c8e39c238751bb9b51f7b86325c8482ec168b7f6084500772c3183e7eabc17e0e4ba9e70a86a6db11087f1fbc24276e220b3ea623d8a511d76d39cdd4f3225985febc638b5b422cbcf51eff78da7f12193cfdacff80455c8c6bf9c6a8aaf055b32519ba8d3effb5d7bc0b766ea912be0704cd0f191fede40f2f8", "en": "fedd711bfc135052506e92ff08bb756363d5dbaa8097aec160196507faaaaaafe014eda4008bf7359fcdaa64d887b7812acf590890cc68612b95c967a2cdf2bc633d9494c79628c0b275facd8e0372c8f3b9c697bdd46528e873ff6060eb64e1722a6c909ec1785f1eefcf911da5f7ea76374775ec16f8c405b22bff405ab0892d5d361d7afb807df09443fabcafaa104923d51cbadc888ffdd241a8f96e884c7d810427f80d6fe824c9378", "zh": "fe86f11bfc10e852506e927f08bb752d63d5dbad1097aec156d96507faaaaaafe0101da4008b89359fc80384d887b7ce2acf59a918cc68602a1dc967a434f2bc61e9bc94c785bb00b275c70b8e037027b3b9c6a0995465281853ff6065b604e17210c0909ec2bcdf1eefd8b69da5f62eba374764ad26f8c402b92bff407234892d5eff5d7afb805df09443fbdcafaa1048e3d51fbac6888fe5d2e1a8f96e9dcc7d8104dff80d6fea84c9378", "ja": "fec4711bfc139452506e929f08bb754163d5dbaec097aec153196507faaaaaafe0186da4008bbd359fcc2fa4d887b7c72acf594a80cc68613b95c967a6edf2bc621d9494c7962c80b275ea238e0370e8a3b9c69bd9d46528a973ff6060fa64e1726e4c909ec158471eefce199da5f47ef437476d4486f8c409b22bff403bb0892d5d361d7afb805df09443fbb4afaa104de3d51fbafc888fe5d351a8f96e8c4c7d810407f80d6fe924c9378"}[LANG];
  function qr(x, left, top, size) {
    const u = Math.floor(size / (QN + 8)), pad = Math.floor((size - u * QN) / 2);   // 둘레 흰 여백 4칸 이상이라야 카메라가 잘 읽어요
    x.fillStyle = "#fff"; x.fillRect(left, top, size, size); x.fillStyle = "#14143c";
    for (let i = 0; i < QN * QN; i++) if (parseInt(QR[i >> 2], 16) >> (3 - (i & 3)) & 1) x.fillRect(left + pad + (i % QN) * u, top + pad + Math.floor(i / QN) * u, u, u);
  }
  function makeCard() {
    const c = document.createElement("canvas"); c.width = 1080; c.height = 1350; const x = c.getContext("2d"), r = lastRes || { score: rd().best || 0, top: 0 }; backdrop(x, 1080, 1350);
    txt(x, "🧧 " + T_.name, 540, 150, 84, "#ffe08a"); txt(x, L("더 윙어 2: 라이벌", "The Winger 2: Rival", "边锋2：宿敌", "ザ・ウインガー2：ライバル"), 540, 220, 42, "#fff");
    txt(x, T_.pts(r.score), 540, 520, 210, "#fff"); txt(x, `🔥 ${T_.top} ${r.top}`, 540, 610, 54, "#ffe08a");
    [["bag", 170, 760, -.2], ["ball", 330, 690, .1], ["bag", 760, 690, .15], ["ball", 915, 780, -.1]].forEach(([n, a, b, q]) => pic(x, n, a, b, 150, q)); pic(x, "player", 540, 985, 440);
    txt(x, L("찍으면 바로 도전!", "Scan to play!", "扫码挑战！", "読み取って挑戦！"), 927, 1022, 30, "#ffe08a"); qr(x, 815, 1040, 225);
    txt(x, GAME_URL.replace("https://", ""), 540, 1310, 36, "#fff"); return c;
  }
  const cardBlob = () => new Promise((ok, no) => makeCard().toBlob((b) => b ? ok(b) : no(new Error("card")), "image/png"));
  async function saveCard() {
    ev("lucky_share", { method: "image" });
    try { const b = await cardBlob(), a = el("a"); a.href = URL.createObjectURL(b); a.download = "the-winger-luckybag.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say(L("🖼️ 카드를 저장했어요", "🖼️ Card saved", "🖼️ 已保存卡片", "🖼️ カードを保存しました")); } catch {}
  }

  /* ---------- 칭호 (훈련 효과는 없음: 점수 조작을 다 못 막아요) ---------- */
  function addTitle() {
    if (typeof TITLES !== "undefined" && !TITLES.some((t) => t[0] === KID)) {
      let g = {}; try { g = achRd(TITLE_KEY, {}); } catch {}
      if (on() || g[KID] || rd().rk) {
        const nm = L("복주머니 왕", "Lucky Bag King", "福袋之王", "福袋キング"), how = L(`복주머니 잡기 최종 ${KING}위 안`, `Finish top ${KING} in Lucky Bag Catch`, `接福袋最终排名前${KING}`, `福袋キャッチ最終${KING}位以内`);
        TITLES.push([KID, "👑", [nm, nm], [how, how], () => { const r = rd().rk; return r >= 1 && r <= KING; }]);
        TITLE_FX[KID] = { money: .2, fame: .1 };
      }
    }
    if (typeof TITLES === "undefined" || TITLES.some((t) => t[0] === TID)) return;
    let got = {}; try { got = achRd(TITLE_KEY, {}); } catch {}
    if (!on() && !got[TID]) return;   // 이벤트가 끝나면 딴 사람에게만 보여요
    const nm = L("새해 복덩이", "Lucky Charm", "新年福星", "新年の福の神"), how = L(`복주머니 잡기에 ${DAYS}일 참여`, `Play Lucky Bag Catch on ${DAYS} days`, `参加接福袋活动${DAYS}天`, `福袋キャッチに${DAYS}日参加`);
    TITLES.push([TID, "🧧", [nm, nm], [how, how], () => nDays() >= DAYS]);
    TITLE_FX[TID] = { money: .1, mast: .03 };
    TITLE_PROG[TID] = () => [Math.min(DAYS, nDays()), DAYS];
  }
  function giveTitle() {
    try { if (!hasS() || nDays() < DAYS) return; const o = titleCheck({ only: TID }); if (o.length) { save(); setTimeout(() => say(o.join("<br/>"), 3500), 1500); } } catch {}
  }

  /* ---------- 입구 ---------- */
  const isNewbie = () => hasS() && S.phase === "youth" && S.year === 1 && S.youth && S.youth.apps === 0;
  function refreshEntry() {
    const live = on(); if (live) css();
    const hero = document.querySelector("#scr-title .hero"); let b = document.getElementById("btn-lucky");
    if (hero && live && !b) { if (getComputedStyle(hero).position === "static") hero.style.position = "relative"; b = el("button", "", `🧧 <span>${T_.name}</span>`); b.id = "btn-lucky"; b.onclick = (e) => { e.stopPropagation(); open("title"); }; hero.appendChild(b); }
    if (b && b.hidden === live) b.hidden = !live;
    const hb = document.getElementById("hud-btns");
    if (hb && live && hb.children.length && !hb.querySelector(".lb-hb")) { const q = el("button", "lb-hb" + (rd().first && rd().first.d === today() ? "" : " has-dot"), `<i>🧧</i><span>${T_.short}</span>`); q.onclick = () => open("main"); hb.insertBefore(q, hb.firstChild); hb.style.setProperty("--n", hb.children.length); }
  }
  function onMain() {
    refreshEntry(); giveTitle();
    const pay = grant(); if (pay) { setTimeout(() => say(`🧧 ${T_.got(fmtMoney(pay))}`, 3500), 500); return; }
    const m = rd(); if (m.inv || m.plays || isNewbie()) return;   // 안내는 기기당 한 번, 첫 경기 전에는 띄우지 않아요
    setTimeout(() => {
      const a = document.getElementById("scr-main"), md = document.getElementById("modal"), k = rd();
      if (k.inv || k.plays || !on() || !a.classList.contains("active") || !md.hidden || (root && !root.hidden)) return;
      k.inv = 1; wr(k); say(`🧧 <b>${T_.name}</b><br/><small>${T_.sub}</small>`, 6000); const t = document.getElementById("toast"); if (t) t.onclick = () => { t.hidden = true; open("invite"); };
    }, 5600);
  }
  function init() {
    addTitle(); refreshEntry();
    const hb = document.getElementById("hud-btns");
    if (hb && window.MutationObserver && rd().sent && now() < PAY_TO && localStorage.getItem(RWK) !== SEASON) { new MutationObserver(() => { claimRank(); }).observe(hb, { childList: true }); claimRank(); }
    if (!on()) return;
    if (hb && window.MutationObserver) new MutationObserver(() => { if (on() && !hb.querySelector(".lb-hb")) onMain(); }).observe(hb, { childList: true });
    if (QS.get("luckybag") === "open") setTimeout(() => open("link"), 300);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  return { on, open, close, back: close, _t: LIVE ? null : { share, newRun, step, payOf, record, grant, rd, wr, makeCard, cleanName, rankSend, rankTop, openRank, claimRank, prizeOf, finish, setRun: (o) => { run = o; }, W, TIME, get run() { return run; }, get mode() { return mode; } } };
})();
