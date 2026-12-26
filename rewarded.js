/* Optional H5 rewards: cosmetic portrait, pro career cash, and additional pre-match training. */
"use strict";

const W2Reward = (() => {
  // Switch only with a separately approved rollout after AdSense consent coverage is verified.
  const PROD_REWARD_READY = true;   // 2026-12-15 AdSense 유럽 동의 메시지 게시 후 켬
  const locale = window.W2_LANG || document.documentElement.lang;
  const text = ({
    ko: {
      trainButton: "더 훈련하기 · 광고", trainTitle: "광고 추가 훈련", trainPick: "능력치 하나를 고르세요. 광고 1편을 끝까지 보면 영구적으로 올라요. 80 미만은 +2, 80부터는 +1이에요.", trainPrompt: "광고 1편을 끝까지 보면 이 능력치가 영구적으로 +{n} 올라가요. 경기당 1회, 하루 최대 5회예요.", trainSuccess: "영구 +{n} 적용 완료", trainLeft: "오늘 남은 횟수", trainReset: "남은 횟수는 한국 시간 자정에 초기화돼요.",
      payButton: "방금 경기 수당 2배 · 광고", payTitle: "경기 수당 2배", payPrompt: "광고 1편을 끝까지 보면 방금 경기 수당만큼 더 받아요. 하루 3번까지예요.", payDone: "경기 수당을 한 번 더 받았어요!",
      rehabButton: "재활 1턴 앞당기기 · 광고", rehabTitle: "집중 재활", rehabPrompt: "광고 1편을 끝까지 보면 부상 기간이 1턴 줄어요. 하루 1번까지예요.", rehabDone: "재활이 1턴 빨라졌어요!",
      cashEntry: "광고 보고 게임머니 500만 원", cashTitle: "프로 후원금",
      cashPrompt: "광고 1편을 끝까지 보면 게임머니 500만 원을 받아요. 하루 1회, 현금으로 바꾸거나 다른 사람에게 보낼 수 없어요.",
      cashReceived: "게임머니 500만 원을 받았어요!", cashSaveFailed: "보상을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.",
      entry: "광고로 선수 초상화 바꾸기", portrait: "선수 초상화 바꾸기", cancel: "취소", watch: "광고 보기",
      prompt: "광고를 끝까지 보면 기존 선수 초상화를 다시 고를 수 있어요. 경기와 순위에는 영향이 없어요.",
      loading: "볼 수 있는 광고가 있는지 확인하고 있어요.", playing: "광고를 보는 중이에요.",
      unavailable: "지금 볼 수 있는 광고가 없어요. 게임은 그대로 이어갈 수 있어요.", dismissed: "광고를 끝까지 보지 않아 보상이 적용되지 않았어요.",
      choose: "원하는 초상화를 골라 주세요.", tile: "초상화", changed: "선수 초상화를 바꿨어요.",
      notice: "웹 선택형 광고 보상", body: "커리어 메뉴에서 선택할 수 있어요. 초상화는 커리어당 한 번 바꿀 수 있고, 프로 첫 경기 출전 후에는 광고 1편을 끝까지 보고 게임머니 500만 원을 하루 한 번 받을 수 있어요. 프로 경기 직전에는 원하는 능력치를 영구적으로 올릴 수 있어요(80 미만 +2, 80부터 +1, 경기당 1회, 하루 최대 5회). 프로 경기가 끝나면 그 경기 수당을 한 번 더(하루 3번) 받을 수 있고, 다쳤을 때는 재활을 1턴 앞당길 수 있어요(하루 1번).",
    },
    en: {
      trainButton: "Extra training · ad", trainTitle: "Extra training", trainPick: "Pick one stat. Finish 1 ad for a permanent boost: +2 below 80, +1 from 80 up.", trainPrompt: "Finish 1 ad to increase this stat permanently by {n}. Once per match, up to five times a day.", trainSuccess: "Permanent +{n} applied", trainLeft: "Uses left today", trainReset: "The daily limit resets at midnight Korea time.",
      payButton: "Double this match pay · ad", payTitle: "Double match pay", payPrompt: "Finish 1 ad to get this match’s pay again. Up to 3 times a day.", payDone: "You got your match pay again!",
      rehabButton: "Speed up rehab by 1 turn · ad", rehabTitle: "Intensive rehab", rehabPrompt: "Finish 1 ad to cut your injury by 1 turn. Once a day.", rehabDone: "Rehab is 1 turn faster!",
      cashEntry: "Watch an ad for ₩5M in-game", cashTitle: "Pro sponsorship bonus",
      cashPrompt: "Finish watching 1 ad to earn ₩5M in career funds. Once per day, in-game only. Not redeemable or transferable.",
      cashReceived: "₩5M added to your career funds!", cashSaveFailed: "The reward could not be saved. Please try again later.",
      entry: "Watch an ad to change portrait", portrait: "Change player portrait", cancel: "Cancel", watch: "Watch ad",
      prompt: "Finish watching an ad to pick a new portrait for your current player. This does not affect matches or rankings.",
      loading: "Checking for an available ad…", playing: "Playing ad…",
      unavailable: "No ad is available right now. You can keep playing as usual.", dismissed: "The ad was not completed, so no reward was given.",
      choose: "Pick a portrait.", tile: "Portrait", changed: "Player portrait changed.",
      notice: "Optional ad rewards on the web", body: "Choose in the Career menu. Change your portrait once per career, or after your first pro appearance finish 1 ad to earn ₩5M in career funds once per day. Before a pro match, choose a stat for a permanent boost (+2 below 80, +1 from 80 up), once per match and up to five times per day. After a pro match, get that match’s pay again (up to 3 times a day). When injured, cut your recovery by 1 turn (once a day).",
    },
    zh: {
      trainButton: "额外训练 · 广告", trainTitle: "额外训练", trainPick: "请选择一项能力。完整观看1条广告可永久提升：低于80提升2点，80及以上提升1点。", trainPrompt: "完整观看1条广告可使这项能力永久提升{n}点。每场限1次，每天最多5次。", trainSuccess: "已永久提升{n}点", trainLeft: "今日剩余次数", trainReset: "次数在韩国时间午夜重置。",
      payButton: "刚才比赛奖金翻倍 · 广告", payTitle: "比赛奖金翻倍", payPrompt: "完整观看1条广告，可再领一次刚才比赛的奖金。每天最多3次。", payDone: "已再次领取比赛奖金！",
      rehabButton: "康复提前1回合 · 广告", rehabTitle: "强化康复", rehabPrompt: "完整观看1条广告，伤病时间减少1回合。每天1次。", rehabDone: "康复加快了1回合！",
      cashEntry: "看广告领500万游戏币", cashTitle: "职业赞助奖励",
      cashPrompt: "完整观看1条广告可领取500万游戏币。每天限领1次，仅限游戏内使用，不能提现或转让。",
      cashReceived: "已获得500万游戏币！", cashSaveFailed: "奖励保存失败，请稍后重试。",
      entry: "观看广告更换球员头像", portrait: "更换球员头像", cancel: "取消", watch: "观看广告",
      prompt: "完整观看广告后，可以为当前球员重新选择头像。这不会影响比赛或排名。",
      loading: "正在查找可播放的广告…", playing: "正在播放广告…",
      unavailable: "暂时没有可播放的广告，你可以照常继续游戏。", dismissed: "广告未播放完毕，未发放奖励。",
      choose: "请选择球员头像。", tile: "头像", changed: "球员头像已更换。",
      notice: "网页版可选广告奖励", body: "可在生涯菜单选择。每段生涯可更换一次头像；首次参加职业比赛后，每天完整观看1条广告可获得500万游戏币。职业比赛开始前，还可永久提升所选能力（低于80提升2点，80及以上提升1点），每场1次、每天最多5次。职业比赛结束后，可再领一次该场奖金（每天最多3次）；受伤时可让康复提前1回合（每天1次）。",
    },
    ja: {
      trainButton: "追加練習 · 広告", trainTitle: "広告で追加練習", trainPick: "能力をひとつ選んでください。広告を1本最後まで見ると永久に上がります。80未満は+2、80以上は+1です。", trainPrompt: "広告を1本最後まで見ると、この能力が永久に+{n}されます。1試合1回、1日最大5回までです。", trainSuccess: "永久+{n}を反映しました", trainLeft: "今日の残り回数", trainReset: "残り回数は毎日0時（日本時間）にリセットされます。",
      payButton: "今の試合の出場給2倍 · 広告", payTitle: "出場給2倍", payPrompt: "広告を1本最後まで見ると、今の試合の出場給をもう1回分もらえます。1日3回までです。", payDone: "出場給をもう1回分もらいました！",
      rehabButton: "リハビリを1ターン短縮 · 広告", rehabTitle: "集中リハビリ", rehabPrompt: "広告を1本最後まで見ると、ケガの期間が1ターン短くなります。1日1回までです。", rehabDone: "リハビリが1ターン早まりました！",
      cashEntry: "広告を見てゲームマネー500万ウォン", cashTitle: "プロ支援金",
      cashPrompt: "広告を1本最後まで見ると、ゲームマネー500万ウォンをもらえます。1日1回、現金への交換や他の人への譲渡はできません。",
      cashReceived: "ゲームマネー500万ウォンを受け取りました！", cashSaveFailed: "報酬を保存できませんでした。少し待ってからもう一度お試しください。",
      entry: "広告で選手の顔を変える", portrait: "選手の顔を変える", cancel: "キャンセル", watch: "広告を見る",
      prompt: "広告を最後まで見ると、今の選手の顔をもう一度選び直せます。試合や順位には影響しません。",
      loading: "見られる広告があるか確認しています。", playing: "広告を再生中です。",
      unavailable: "今見られる広告がありません。ゲームはこのまま続けられます。", dismissed: "広告を最後まで見なかったため、報酬は付与されませんでした。",
      choose: "好きな顔を選んでください。", tile: "顔", changed: "選手の顔を変えました。",
      notice: "Web版の任意広告報酬", body: "キャリアメニューから選べます。顔はキャリアごとに1回変更でき、プロ初出場後は広告を1本最後まで見ると、ゲームマネー500万ウォンを1日1回もらえます。プロの試合直前には、好きな能力を永久に上げられます（80未満は+2、80以上は+1、1試合1回、1日最大5回）。プロの試合後は、その試合の出場給をもう1回分もらえます（1日3回まで）。ケガをしたときは、リハビリを1ターン短縮できます（1日1回まで）。",
    },
  })[locale] || null;
  const query = new URLSearchParams(location.search);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && /^https?:$/.test(location.protocol);
  const firstParty = location.origin === "https://parkbeommin.github.io" && /^\/the-winger(?:\/(?:en|zh|ja))?(?:\/index\.html|\/)?$/.test(location.pathname);
  const embedded = window.top !== window.self || /\b(?:wv|FBAN|FBAV|Instagram|Line|KAKAOTALK)\b|; wv\)/i.test(navigator.userAgent) ||
    !!window.ReactNativeWebView || !!window.Capacitor?.isNativePlatform?.();
  const modes = ["viewed", "dismissed", "nofill", "timeout", "duplicate", "error"];
  const mode = !embedded && local && modes.includes(query.get("rewardtest")) ? query.get("rewardtest") : null;
  const live = PROD_REWARD_READY && !embedded && firstParty && !query.has("rewardtest") && query.get("adtest") !== "1";
  const blocked = ["noads", "rec", "portal"].some((key) => query.getAll(key).includes("1"));
  const enabled = !blocked && (mode !== null || live);
  const supported = !embedded && (local || firstParty);
  const safe = (career = S) => !!(supported && text && career && career === S && career.look && !career.pending &&
    (career.phase === "youth" || career.phase === "pro") && $("scr-main").classList.contains("active"));
  const CASH_AMOUNT = 500; // All career amounts use units of ₩10,000.
  const CASH_LEDGER = "w2-h5-pro-cash-last-kst-day-v1";
  const dayKey = () => new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const debuted = c => c.phase === "pro" && !!c.pro && ((c.career?.apps || 0) + (c.pro.s?.apps || 0) + (c.pro.cup?.ap || 0) > 0);
  function canClaimCash(career = S, day = dayKey()) {
    if (!enabled || !navigator.locks?.request || !safe(career) || !debuted(career) || !Number.isFinite(career.money)) return false;
    try { return (localStorage.getItem(CASH_LEDGER) || "") < day && (career.rewardCashDay || "") < day; }
    catch { return false; }
  }
  const TRAIN_MAX = 5;
  const TRAIN_LEDGER = "w2-h5-pro-training-kst-v1";
  // Localized saves are separate. The daily counter is shared on this origin.
  const matchNumber = c => Number.isInteger(c?.pro?.season) && c.pro.season > 0 && Number.isInteger(c.pro.round) && c.pro.round >= 0 && c.pro.round < 1000 ? c.pro.season * 1000 + c.pro.round : 0;
  function trainingProgress(day = dayKey()) {
    const raw = localStorage.getItem(TRAIN_LEDGER);
    if (raw === null) return { raw, used: 0 };
    const info = JSON.parse(raw);
    if (!info || typeof info.day !== "string" || !Number.isInteger(info.used) || info.used < 0 || info.used > TRAIN_MAX) return { raw, used: TRAIN_MAX };
    return { raw, used: info.day > day ? TRAIN_MAX : info.day === day ? info.used : 0 };
  }
  function trainingAvailable(career = S, match = matchNumber(career), day = dayKey()) {
    if (!enabled || !navigator.locks?.request || !career || career !== S || !debuted(career) || career.pending !== "match" || !match || matchNumber(career) !== match || !$("scr-main").classList.contains("active") || (career.rewardTrainingMatch || 0) >= match) return 0;
    try {
      const disk = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      if (disk && disk.name === career.name && (disk.rewardTrainingMatch || 0) >= match) return 0;
      return TRAIN_MAX - trainingProgress(day).used;
    } catch { return 0; }
  }
  // 화면에 보이는(반올림한) 능력치가 80 미만이면 +2, 80부터는 +1
  const trainAmount = value => Math.round(value) < 80 ? 2 : 1;
  const trainKeys = career => STAT_KEYS.filter(k => Number.isFinite(career.stats?.[k]) && career.stats[k] + trainAmount(career.stats[k]) <= statCap(k, career));
  function trainingButton() {
    const left = trainingAvailable();
    return left > 0 && trainKeys(S).length ? `<button class="btn btn-ghost" id="b-h5-extra-training">${text.trainButton}<small>${text.trainLeft} ${left}/${TRAIN_MAX}</small></button>` : "";
  }
  const button = () => busy || !safe() ? [] : [
    ...(S.rewardPortrait === "ready" || (enabled && !S.rewardPortrait) ? [{ label: S.rewardPortrait === "ready" ? text.portrait : text.entry, value: "reward-portrait" }] : []),
    ...(canClaimCash() ? [{ label: text.cashEntry, value: "reward-cash" }] : []),
  ];
  let audioPaused = false;
  const muted = (value) => { if (audioPaused === value) return; audioPaused = value; if (typeof Bgm !== "undefined") Bgm.refresh(); };

  function mock(p) {
    if (mode === "error") throw Error("local reward error");
    if (mode === "timeout") return;
    if (mode === "nofill") return p.adBreakDone({ breakStatus: "noAdPreloaded" });
    p.beforeReward(() => {
      p.beforeAd();
      setTimeout(() => {
        if (mode === "dismissed") p.adDismissed();
        else { p.adViewed(); if (mode === "duplicate") p.adViewed(); }
        p.afterAd();
        p.adBreakDone({ breakStatus: mode === "dismissed" ? "dismissed" : "viewed" });
      }, 650);
    });
  }

  function request(career, cash = false, workout = null, gen = null) {
    const eligible = () => gen ? gen.eligible() : workout ? trainingAvailable(career, workout.match) > 0 && trainKeys(career).includes(workout.stat) : cash ? canClaimCash(career) : safe(career);
    return new Promise((resolve) => {
      const m = $("modal"), app = $("app");
      let stage = "waiting", outcome = "unavailable", owned, timer, locked = false, inertBefore, soundConfigured = false;
      const owns = () => m.firstElementChild === owned && !m.hidden;
      function finish(result = outcome) {
        if (stage === "done") return;
        stage = "done"; clearTimeout(timer);
        if (locked) { app.inert = inertBefore; muted(false); }
        if (soundConfigured) try { adConfig({ sound: "on" }); } catch {}
        if (owns()) { m.hidden = true; m.replaceChildren(); }
        resolve(result);
      }
      function panel(message, buttons) {
        const p = modal({ title: gen ? gen.title : workout ? text.trainTitle : cash ? text.cashTitle : text.portrait, html: `<p role="status">${message}</p>`, buttons });
        owned = m.firstElementChild;
        return p;
      }
      const cancel = { label: text.cancel, value: false };
      panel(text.loading, [cancel]).then(() => { if (stage === "waiting") finish("cancel"); });
      timer = setTimeout(finish, 2000);
      try {
        if (!mode && typeof Sfx !== "undefined" && Sfx.muted) { adConfig({ sound: "off" }); soundConfigured = true; }
        const place = mode ? mock : adBreak;
        place({
          type: "reward", name: gen ? gen.name : workout ? "pro_prematch_training" : cash ? "pro_sponsor_500" : "career_portrait",
          beforeReward(showAd) {
            if (stage !== "waiting" || !owns() || !eligible()) return;
            stage = "offer"; clearTimeout(timer); timer = setTimeout(() => finish("cancel"), 60000);
            panel(gen ? gen.prompt : workout ? `<b>${esc(STAT_NAME[workout.stat])}</b> · ${text.trainPrompt.replace("{n}", trainAmount(career.stats[workout.stat]))}` : cash ? text.cashPrompt : text.prompt, [{ label: text.watch, value: true, cls: "btn-primary" }, cancel]);
            // Call Google's show function from the explicit opt-in click, not the menu click.
            m.querySelector('[data-i="0"]').onclick = () => {
              if (stage !== "offer" || !owns() || !eligible() || document.hidden) return finish("cancel");
              stage = "accepted"; clearTimeout(timer);
              panel(text.playing, []);
              timer = setTimeout(finish, 2000);
              try { showAd(); } catch { finish(); }
            };
            m.querySelector('[data-i="1"]').onclick = () => finish("cancel");
          },
          beforeAd() {
            if (stage !== "accepted") return;
            stage = "showing"; clearTimeout(timer); timer = setTimeout(() => finish("unavailable"), 60000);
            locked = true; inertBefore = app.inert; app.inert = true; muted(true);
          },
          adViewed() { if ((stage === "showing" || stage === "closed") && outcome === "unavailable") outcome = "viewed"; },
          adDismissed() { if (stage === "showing" || stage === "closed") outcome = "dismissed"; },
          afterAd() { if (stage === "showing") { stage = "closed"; muted(false); } },
          adBreakDone(info) {
            // The status is not a reward signal by itself; adViewed must also have fired.
            finish(outcome === "viewed" && info?.breakStatus !== "viewed" ? "unavailable" : outcome);
          },
        });
      } catch { finish(); }
    });
  }

  const SPONSOR_TARGET = 100;
  const sponsorCount = (career = S) => Number.isSafeInteger(career?.rewardAdCount) && career.rewardAdCount > 0 ? career.rewardAdCount : 0;
  const countReward = career => { career.rewardAdCount = Math.min(Number.MAX_SAFE_INTEGER, sponsorCount(career) + 1); };
  const restoreCount = (career, previous) => { if (previous === undefined) delete career.rewardAdCount; else career.rewardAdCount = previous; };
  function sponsorMessage(career) {
    if (career !== S || sponsorCount(career) < SPONSOR_TARGET || typeof titleCheck !== "function") return [];
    try { const out = titleCheck({ only: "h5partner" }); if (out.length) save(); return out; } catch { return []; }
  }
  function grantPortrait(career) {
    const count = career.rewardAdCount, prevTs = career._ts;
    try {
      career.rewardPortrait = "ready"; countReward(career); career._ts = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(career));
    } catch {
      delete career.rewardPortrait; restoreCount(career, count);
      if (prevTs === undefined) delete career._ts; else career._ts = prevTs;
      return false;
    }
    save(); return true;
  }

  function choose(career) {
    const faces = FACE_IDS.filter((face) => face !== career.look.face);
    modal({ title: text.portrait, wide: true,
      html: `<p>${text.choose}</p><div class="face-grid">${faces.map((face) => `<button class="face-pick" data-reward-face="${face}" aria-label="${text.tile} ${FACE_IDS.indexOf(face) + 1}"></button>`).join("")}</div>`,
      buttons: [{ label: text.cancel, value: false }] });
    const m = $("modal"), owner = m.firstElementChild;
    m.querySelectorAll("[data-reward-face]").forEach((b) => {
      const face = b.dataset.rewardFace;
      b.appendChild(avatarCanvas({ ...career.look, face }, myKit(), 64));
      b.onclick = () => {
        if (m.firstElementChild !== owner || !safe(career) || career.rewardPortrait !== "ready" || !faces.includes(face)) return;
        career.look.face = face; career.rewardPortrait = "used";
        m.querySelector(".m-btns button").click();
        save();
        $("hud-av")?.replaceChildren(avatarCanvas(career.look, myKit(), 48));
        toast(text.changed);
      };
    });
  }

  async function open() {
    if (busy || !safe() || document.hidden || !$("modal").hidden) return;
    const career = S;
    if (career.rewardPortrait !== "ready" && (!enabled || career.rewardPortrait)) return;
    busy = true;
    try {
      if (!career.rewardPortrait) {
        const result = await request(career);
        if (!safe(career) || career.rewardPortrait) return;
        if (result !== "viewed") { if (result !== "cancel") toast(text[result]); return; }
        if (!grantPortrait(career)) return toast(text.cashSaveFailed);
        const unlocked = sponsorMessage(career); if (unlocked.length) toast(unlocked.join(" · "));
      }
      if ($("modal").hidden && !document.hidden) choose(career);
    } finally {
      busy = false;
    }
  }

  function grantCash(career) {
    const day = dayKey();
    if (!canClaimCash(career, day)) return false;
    const previous = { money: career.money, day: career.rewardCashDay, ts: career._ts, count: career.rewardAdCount };
    let ledger, marked = false;
    try {
      ledger = localStorage.getItem(CASH_LEDGER);
      localStorage.setItem(CASH_LEDGER, day); marked = true;
      career.money += CASH_AMOUNT; career.rewardCashDay = day; career._ts = Date.now(); countReward(career);
      localStorage.setItem(SAVE_KEY, JSON.stringify(career));
    } catch {
      career.money = previous.money; restoreCount(career, previous.count);
      if (previous.day === undefined) delete career.rewardCashDay; else career.rewardCashDay = previous.day;
      if (previous.ts === undefined) delete career._ts; else career._ts = previous.ts;
      if (marked) try { if (ledger === null) localStorage.removeItem(CASH_LEDGER); else localStorage.setItem(CASH_LEDGER, ledger); } catch {}
      return false;
    }
    // Use the existing sync path only after the local save succeeds.
    save();
    if (typeof track === "function") track("h5_reward_granted", { placement: "pro_sponsor_500", amount: CASH_AMOUNT });
    return true;
  }
  async function openCash() {
    if (busy || !canClaimCash() || document.hidden || !$("modal").hidden) return;
    const career = S;
    busy = true;
    try {
      await navigator.locks.request(CASH_LEDGER, { ifAvailable: true }, async lock => {
        if (!lock || !canClaimCash(career) || document.hidden || !$("modal").hidden) return;
        const result = await request(career, true);
        if (!safe(career)) return;
        if (result !== "viewed") { if (result !== "cancel") toast(text[result]); return; }
        if (!grantCash(career)) return toast(text.cashSaveFailed);
        const unlocked = sponsorMessage(career); renderMain(); toast([text.cashReceived, ...unlocked].join(" · "));
      });
    } catch { if (safe(career)) toast(text.cashSaveFailed); }
    finally { busy = false; }
  }

  function grantTraining(career, match, stat) {
    const day = dayKey();
    if (!trainingAvailable(career, match, day) || !trainKeys(career).includes(stat)) return false;
    const prev = { value: career.stats[stat], match: career.rewardTrainingMatch, ts: career._ts, count: career.rewardAdCount };
    const amount = trainAmount(prev.value);
    let progress, marked = false;
    try {
      progress = trainingProgress(day);
      localStorage.setItem(TRAIN_LEDGER, JSON.stringify({ day, used: progress.used + 1 })); marked = true;
      career.stats[stat] = prev.value + amount;
      career.rewardTrainingMatch = match; countReward(career);
      career._ts = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(career));
    } catch {
      career.stats[stat] = prev.value; restoreCount(career, prev.count);
      if (prev.match === undefined) delete career.rewardTrainingMatch; else career.rewardTrainingMatch = prev.match;
      if (prev.ts === undefined) delete career._ts; else career._ts = prev.ts;
      if (marked) try { if (progress.raw === null) localStorage.removeItem(TRAIN_LEDGER); else localStorage.setItem(TRAIN_LEDGER, progress.raw); } catch {}
      return false;
    }
    save();
    if (typeof track === "function") track("h5_reward_granted", { placement: "pro_prematch_training", stat, amount });
    return amount;
  }
  async function openTraining() {
    const career = S, match = matchNumber(career);
    if (busy || !trainingAvailable(career, match) || document.hidden || !$("modal").hidden) return;
    const keys = trainKeys(career);
    if (!keys.length) return;
    busy = true;
    try {
      await navigator.locks.request(TRAIN_LEDGER, { ifAvailable: true }, async lock => {
        if (!lock || !trainingAvailable(career, match) || document.hidden || !$("modal").hidden) return;
        const stat = await modal({ title: text.trainTitle, grid: true, html: `<p>${text.trainPick}</p><p class="small">${text.trainReset}</p>`,
          buttons: [...trainKeys(career).map(k => ({ label: `${STAT_NAME[k]} +${trainAmount(career.stats[k])}`, value: k })), { label: text.cancel, value: null }] });
        if (!stat || !trainingAvailable(career, match) || !trainKeys(career).includes(stat) || document.hidden) return;
        const result = await request(career, false, { match, stat });
        if (career !== S || match !== matchNumber(career)) return;
        if (result !== "viewed") { if (result !== "cancel") toast(text[result]); return; }
        const amount = grantTraining(career, match, stat);
        if (!amount) return toast(text.cashSaveFailed);
        const unlocked = sponsorMessage(career); renderMain(); toast([`${esc(STAT_NAME[stat])} · ${text.trainSuccess.replace("{n}", amount)}`, ...unlocked].join(" · "));
      });
    } catch { if (career === S) toast(text.cashSaveFailed); }
    finally { busy = false; }
  }

  /* v2.10.0 추가 자리: 📺 경기 수당 2배 (하루 3번) · 🩹 재활 1턴 앞당기기 (하루 1번). 하루 횟수는 이 기기·탭 공유, 한국 시각 자정 초기화 */
  const DAILY = { pay: ["w2-h5-pay-double-kst-v1", 3], rehab: ["w2-h5-rehab-kst-v1", 1] };
  function dailyUsed(kind, day = dayKey()) {
    try { const raw = localStorage.getItem(DAILY[kind][0]); if (raw === null) return 0; const o = JSON.parse(raw);
      if (!o || typeof o.day !== "string" || !Number.isInteger(o.used) || o.used < 0) return DAILY[kind][1];
      return o.day > day ? DAILY[kind][1] : o.day === day ? o.used : 0; } catch { return DAILY[kind][1]; }
  }
  const dailyLeft = (kind) => DAILY[kind][1] - dailyUsed(kind);
  function payOk(career = S) { return !!(enabled && navigator.locks?.request && safe0(career, "scr-match") && career.phase === "pro" && career.rewardPay && !career.rewardPay.used && career.rewardPay.pay > 0 && dailyLeft("pay") > 0); }
  function rehabOk(career = S) { return !!(enabled && navigator.locks?.request && safe0(career) && career.injured > 0 && dailyLeft("rehab") > 0); }
  // 메인 화면이면 다음 경기 대기(pending=match) 중에도 돼요
  const safe0 = (career, scr = "scr-main") => !!(supported && text && career && career === S && career.look && (career.phase === "youth" || career.phase === "pro") && $(scr).classList.contains("active") && career.pending !== "tournament");
  function extraButtons() {
    const out = [];
    if (rehabOk()) out.push(`<button class="btn btn-ghost" id="b-h5-rehab">${text.rehabButton}<small>🩹 ${S.injured} → ${S.injured - 1}</small></button>`);
    return out.join("");
  }
  // 📺 경기 수당 2배는 경기 결과 화면에서 (v2.10.0)
  function payResultButton() { return payOk() ? `<button class="btn btn-ghost" id="b-h5-pay">${text.payButton}<small>+${fmtMoney(S.rewardPay.pay)} · ${text.trainLeft} ${dailyLeft("pay")}/${DAILY.pay[1]}</small></button>` : ""; }
  function grantDaily(kind, career, apply, undo) {
    const day = dayKey(), key = DAILY[kind][0];
    let raw = null, marked = false; const prevTs = career._ts, count = career.rewardAdCount;
    try {
      raw = localStorage.getItem(key); localStorage.setItem(key, JSON.stringify({ day, used: dailyUsed(kind, day) + 1 })); marked = true;
      apply(); countReward(career); career._ts = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(career));
    } catch {
      undo(); restoreCount(career, count); if (prevTs === undefined) delete career._ts; else career._ts = prevTs;
      if (marked) try { if (raw === null) localStorage.removeItem(key); else localStorage.setItem(key, raw); } catch {}
      return false;
    }
    save(); return true;
  }
  async function openDaily(kind) {
    const career = S, ok = kind === "pay" ? payOk : rehabOk;
    if (busy || !ok(career) || document.hidden || !$("modal").hidden) return;
    busy = true;
    try {
      await navigator.locks.request(DAILY[kind][0], { ifAvailable: true }, async lock => {
        if (!lock || !ok(career)) return;
        const pk = kind === "pay" ? career.rewardPay.k : null;
        const gen = kind === "pay" ? { name: "pro_match_pay_double", title: text.payTitle, prompt: `💰 +${fmtMoney(career.rewardPay.pay)} · ${text.payPrompt}`, eligible: () => ok(career) && career.rewardPay.k === pk }
          : { name: "injury_rehab", title: text.rehabTitle, prompt: `🩹 ${career.injured} → ${career.injured - 1} · ${text.rehabPrompt}`, eligible: () => ok(career) };
        const result = await request(career, false, null, gen);
        if (career !== S) return;
        if (result !== "viewed") { if (result !== "cancel") toast(text[result]); return; }
        if (!gen.eligible()) return;
        let done;
        if (kind === "pay") { const amt = career.rewardPay.pay; done = grantDaily("pay", career, () => { career.money += amt; career.rewardPay.used = true; }, () => { career.money -= amt; career.rewardPay.used = false; }); if (done && typeof track === "function") track("h5_reward_granted", { placement: gen.name, amount: amt }); }
        else { const before = career.injured; done = grantDaily("rehab", career, () => { career.injured = Math.max(0, before - 1); }, () => { career.injured = before; }); if (done && typeof track === "function") track("h5_reward_granted", { placement: gen.name, amount: 1 }); }
        if (!done) return toast(text.cashSaveFailed);
        const unlocked = sponsorMessage(career); if (kind !== "pay") renderMain(); toast([kind === "pay" ? text.payDone : text.rehabDone, ...unlocked].join(" · "));
      });
    } catch { if (career === S) toast(text.cashSaveFailed); }
    finally { busy = false; }
  }

  /* v2.12.7 크리스마스 소원 슛: 광고 1편 끝까지 보면 오늘 소원 공 하나 더 (하루 1회 제한·기록은 xmas.js가). 보상은 꾸밈(소원 공)뿐, 세이브·재화 변화 없음 */
  const xmasAdOk = () => !!(enabled && text && supported);
  async function xmasAd(title, prompt) {
    if (busy || !xmasAdOk() || document.hidden || !$("modal").hidden) return "busy";
    busy = true;
    try { return await request(null, false, null, { name: "xmas_extra_wish", title, prompt, eligible: () => xmasAdOk() }); }
    finally { busy = false; }
  }
  const notice = enabled && text ? { id: "web-reward-portrait", title: text.notice, body: text.body, pin: false, at: Date.UTC(2026, 11, 15) } : null;
  return { xmasAdOk, xmasAd, button, open, openCash, trainingButton, openTraining, extraButtons, payResultButton, openPay: () => openDaily("pay"), openRehab: () => openDaily("rehab"), sponsorCount, sponsorVisible: () => enabled || sponsorCount() > 0, notice, get audioPaused() { return audioPaused; } };
})();
