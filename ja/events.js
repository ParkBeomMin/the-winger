/* 더 윙어 2 - 선택형 이벤트
 * when(S): 나올 수 있나 / once: 커리어에 한 번 / cd: 다시 나오기까지 턴 수
 * choices[].fx(S) → 결과 문장 (S를 직접 바꿔요) */
"use strict";

const R = (S) => S.rival.name;
const mainStat = (S) => Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1])[0][0];
const addStat = (S, k, v) => { S.stats[k] = clamp(S.stats[k] + v, 1, typeof statCap === "function" ? statCap(k) : 99); return `${STAT_NAME[k]} ${v > 0 ? "+" : ""}${v}`; };
const addRel = (S, v) => { S.rival.rel = clamp(S.rival.rel + v, -100, 100); return `ライバル関係 ${v > 0 ? "+" : ""}${v}`; };
const addFame = (S, v) => { S.fame = Math.max(0, S.fame + v); return `名声 ${v > 0 ? "+" : ""}${v}`; };
const addCond = (S, v) => { S.cond = clamp(S.cond + v, 0, 100); return `コンディション ${v > 0 ? "+" : ""}${v}`; };
const addForm = (S, v) => { S.form = clamp(S.form + v, -3, 3); return `調子 ${v > 0 ? "▲" : "▼"}`; };
const addMoney = (S, v) => { S.money = Math.max(0, S.money + v); return `💰 ${v > 0 ? "+" : ""}${v}万`; };
const isPro = (S) => S.phase === "pro";
/* 상황 도우미: 해외에서 뛰는 중인지 · 지금 팀에서 끝낸 시즌 수 */
const abroadNow = (S) => isPro(S) && LEAGUES[S.pro.league] && ORIGINS[S.origin] && LEAGUES[S.pro.league].nat !== (S.nat || ORIGINS[S.origin].nat);
const clubSeasons = (S) => { let n = 0; const ss = (S.career && S.career.seasons) || []; for (let i = ss.length - 1; i >= 0 && ss[i].club === S.pro.club; i--) n++; return n; };

const abroadCost = (S) => Math.round(Math.max(200, (S.contract && S.phase === "pro" ? S.contract.sal : 30) * 10));
const EVENTS = [
  { id: "xmascharity", emoji: "🎄", title: T("クリスマスチャリティーマッチ", "Christmas Charity Match"), cd: 60,
    when: (S) => typeof sevOn === "function" && sevOn("xmas") && S.turn > 1,
    text: (S) => T("クリスマスに子ども病院のチャリティーマッチに招待されました。サンタ帽をかぶった子どもたちが待っているそうです。", "You were invited to a children’s hospital charity match for Christmas. Kids in Santa hats are waiting for you."),
    choices: [
      { label: T("🎅 サンタ姿でプレー", "🎅 Play in a Santa suit"), hint: T("名声大きく↑ コンディション↓", "Fame↑↑ Condition↓"), fx: (S) => [addFame(S, 14), addCond(S, -8)].join(" · ") },
      { label: T("🎁 プレゼントを山ほど持っていく", "🎁 Bring a pile of gifts"), hint: T("💰 · 名声↑ 調子↑", "💰 · Fame↑ Form↑"), fx: (S) => { const c = Math.round(Math.max(40, (S.contract && S.phase === "pro" ? S.contract.sal : 20) * 2)); return [addMoney(S, -c), addFame(S, 8), addForm(S, 1)].join(" · "); } },
      { label: T("🏡 家族と静かに過ごす", "🏡 Spend it quietly with family"), hint: T("コンディション大きく↑", "Condition↑↑"), fx: (S) => addCond(S, 25) },
    ] },
  { id: "xmascard", emoji: "💌", title: T("ライバルからのクリスマスカード", "A Christmas Card from Your Rival"), cd: 60,
    when: (S) => typeof sevOn === "function" && sevOn("xmas") && S.turn > 1,
    text: (S) => T(`${R(S)}からクリスマスカードが届きました。「今年もありがとな。来年は俺が勝つ。」`, `A Christmas card arrived from ${R(S)}: "Thanks for this year. Next year, I win."`),
    choices: [
      { label: T("💌 あたたかく返事", "💌 Reply warmly"), hint: T("ライバル関係↑ 調子↑", "Rivalry↑ Form↑"), fx: (S) => [addRel(S, 12), addForm(S, 1)].join(" · ") },
      { label: T("🔥「来年も俺が勝つ」と返信", "🔥 Reply: \"I’ll win again\""), hint: T("ライバル関係↓ 熟練度↑", "Rivalry↓ Mastery↑"), fx: (S) => [addRel(S, -6), mastLine(mainStat(S), 6)].join(" · ") },
    ] },
  { id: "abroad", emoji: "✈️", title: "海外短期留学の話", cd: 22,
    when: (S) => S.turn > 8 && S.money >= abroadCost(S) && (S.phase === "youth" || S.age <= 24),
    text: (S) => `ヨーロッパの名門アカデミーから2週間の特別留学の誘いが来ました。費用は${fmtMoney(abroadCost(S))}。眠っている才能が目覚めるかも？`,
    choices: [
      { label: "🧬 得意能力を集中強化", hint: "💰 · 得意能力の熟練度 +12", fx: (S) => { S.money -= abroadCost(S); return mastLine(mainStat(S), 12); } },
      { label: "🔀 弱点克服プログラム", hint: "💰 · 一番低い主要能力 +3 · 熟練度 +8", fx: (S) => { const k = Object.entries(POS[S.pos].w).filter(([, w]) => w >= .1).sort((a, b) => S.stats[a[0]] - S.stats[b[0]])[0][0]; S.money -= abroadCost(S); return [addStat(S, k, 3), mastLine(k, 8)].join(" · "); } },
      { label: "🙅 今回は遠慮する", hint: "コンディション↑", fx: (S) => addCond(S, 6) },
    ] },
  { id: "taunt", emoji: "📱", title: "ライバルの挑発", cd: 10,
    when: (S) => S.turn > 2,
    text: (S) => { const gap = (typeof OVR === "function" && typeof ROVR === "function") ? OVR() - ROVR() : 0, mate = isPro(S) && S.rival.club === S.pro.club;
      if (mate) return T(`${josa(R(S), "\uc774/\uac00")}が集合写真で一人だけ真ん中に立った投稿をしました。\n「このチームのエースは誰？ｗ」`, `${R(S)} posted a team photo, standing alone in the middle.\n"Guess who the ace is? lol"`);
      if (gap >= 4) return T(`${josa(R(S), "\uc774/\uac00")}がSNSに投稿しました。\n「最近ちょっと調子いいって？どうせ1シーズンだけだろｗ」`, `${R(S)} posted on social.\n"Doing well lately? Just a one-season wonder lol"`);
      return `${josa(R(S), "\uc774/\uac00")}がSNSに投稿しました。\n「${S.name}？同じ舞台に立つにはまだまだだなｗ」`; },
    choices: [
      { label: "🔥 言い返す", hint: "名声↑ 調子↑ 関係↓", fx: (S) => [addFame(S, 6), addForm(S, 1), addRel(S, -15)].join(" · ") },
      { label: "🤐 プレーで見せる", hint: "次の練習1.6倍", fx: (S) => { S.buff = 1.6; return "次の練習効率1.6倍"; } },
      { label: "😄 笑って流す", hint: "関係↑", fx: (S) => [addRel(S, 12), addFame(S, 2)].join(" · ") },
    ] },
  { id: "night", emoji: "🌙", title: "こっそり夜練？", cd: 6,
    when: (S) => S.cond >= 25,
    text: (S) => `みんなが寝静まった夜、練習場の明かりがまだついています。\n${STAT_NAME[mainStat(S)]}の練習をもう少しやりますか？`,
    choices: [
      { label: "💪 やる", hint: "得意能力↑ コンディション↓", fx: (S) => [addStat(S, mainStat(S), 3), addCond(S, -16)].join(" · ") },
      { label: "😴 ぐっすり寝る", hint: "コンディション↑", fx: (S) => addCond(S, 12) },
    ] },
  { id: "coachpos", emoji: "🧑‍🏫", title: "監督のポジション実験", once: true,
    when: (S) => S.phase === "youth" && S.pos !== "df" && S.turn > 4,
    text: () => `「今日の練習試合、守備ラインでやってみるか？視野が広がるぞ。」`,
    choices: [
      { label: "🙆 やってみます", hint: "守備・スタミナ↑", fx: (S) => [addStat(S, "def", 4), addStat(S, "sta", 2)].join(" · ") },
      { label: "🙅 自分の位置でやります", hint: "得意能力↑ 調子↓", fx: (S) => [addStat(S, mainStat(S), 2), addForm(S, -1)].join(" · ") },
    ] },
  { id: "party", emoji: "🎉", title: "同期からのパーティーの誘い", cd: 12,
    when: (S) => S.phase === "youth",
    text: (S) => `ユースの同期たちが週末にパーティーを開くそうです。${R(S)}も来るってウワサが…`,
    choices: [
      { label: "🕺 行く", hint: "調子↑ 関係↑ コンディション↓", fx: (S) => [addForm(S, 1), addRel(S, 8), addCond(S, -10)].join(" · ") },
      { label: "🏠 休む", hint: "コンディション↑ 次の練習1.2倍", fx: (S) => { S.buff = Math.max(S.buff, 1.2); return addCond(S, 6) + " · 次の練習1.2倍"; } },
    ] },
  { id: "mom", emoji: "📞", title: "母からの電話", cd: 14,
    when: (S) => S.cond < 70,
    text: () => `「ご飯ちゃんと食べてる？もうずいぶん顔を見てないね…」`,
    choices: [
      { label: "🏡 実家に帰る", hint: "コンディション大きく↑ 調子↑", fx: (S) => [addCond(S, 25), addForm(S, 1)].join(" · ") },
      { label: "📱 ビデオ通話だけ", hint: "コンディション↑", fx: (S) => addCond(S, 8) },
    ] },
  { id: "scout", emoji: "🕵️", title: "スカウトが見ている", cd: 8,
    when: (S) => S.phase === "youth" && S.year >= 2,
    text: () => `今日の練習試合、観客席に海外クラブのスカウトの姿が見えます。`,
    choices: [
      { label: "✨ 個人技ショー", hint: "賭け：名声大きく↑ または↓", fx: (S) => Math.random() < .5 + (S.stats.dri - 50) / 150 ? "大成功！" + addFame(S, 14) : "ボールを奪われました… " + addFame(S, -5) },
      { label: "🤝 チームプレー", hint: "名声↑ パス↑", fx: (S) => [addFame(S, 5), addStat(S, "pas", 2)].join(" · ") },
    ] },
  { id: "together", emoji: "🤝", title: "ライバルからの提案", cd: 10,
    when: (S) => S.rival.rel >= 5,
    text: (S) => `${R(S)}：「…なあ。今日終わったら一緒に練習しないか？お前相手にやるのが一番伸びるんだよ。」`,
    choices: [
      { label: "👊 いいよ", hint: "苦手能力2つ↑ 関係↑（ライバルも成長）", fx: (S) => {
        const low = STAT_KEYS.filter((k) => POS[S.pos].w[k] > 0).sort((a, b) => S.stats[a] - S.stats[b]).slice(0, 2);
        low.forEach((k) => { S.stats[k] = clamp(S.stats[k] + 3, 1, statCap(k)); });
        S.rival.stats[mainStatOf(S.rival.pos)] += 2;
        return `${low.map((k) => STAT_NAME[k]).join("·")} +3 · ` + addRel(S, 10);
      } },
      { label: "🙅 一人でやる", hint: "次の練習1.4倍 関係↓", fx: (S) => { S.buff = 1.4; return "次の練習1.4倍 · " + addRel(S, -6); } },
    ] },
  { id: "knee", emoji: "🦵", title: "ひざがうずく", cd: 6,
    when: (S) => S.cond < 40,
    text: () => `練習中、ひざにピリッとした痛みが走りました。トレーナーは休めと言っていますが…`,
    choices: [
      { label: "🧊 休む", hint: "コンディション↑ 安全", fx: (S) => addCond(S, 22) },
      { label: "😤 我慢してプレー", hint: "賭け：ケガのリスク", fx: (S) => {
        if (Math.random() < .45) { S.injured = 1; return "結局ケガ… 1ターン欠場"; }
        return "耐えきりました！" + addStat(S, mainStat(S), 2);
      } },
    ] },
  { id: "mentor", emoji: "🧓", title: "レジェンドのワンポイントレッスン", cd: 18,
    when: (S) => S.money >= 120,
    text: () => `引退したレジェンドの先輩が個人レッスンをしてくれるそうです。レッスン料は120万。`,
    choices: [
      { label: "🙇 受ける（120万）", hint: "得意能力大きく↑ 熟練度↑", fx: (S) => [addMoney(S, -120), addStat(S, mainStat(S), 5), mastLine(mainStat(S), 5)].join(" · ") },
      { label: "🙏 遠慮する", hint: "", fx: () => "また次の機会に…" },
    ] },
  { id: "youtube", emoji: "🎬", title: "YouTuberからのコラボ依頼", cd: 12,
    when: (S) => S.fame >= 20,
    text: () => `登録者80万人のサッカーYouTuberが、一緒にチャレンジ動画を撮ろうと言っています。`,
    choices: [
      { label: "📸 撮る", hint: "名声↑ 💰↑ コンディション↓", fx: (S) => [addFame(S, 10), addMoney(S, 30), addCond(S, -8)].join(" · ") },
      { label: "⚽ 練習に集中", hint: "次の練習1.3倍", fx: (S) => { S.buff = Math.max(S.buff, 1.3); return "次の練習1.3倍"; } },
    ] },
  { id: "agent", emoji: "💼", title: "代理人からの接触", once: true,
    when: (S) => isPro(S) || (S.year === 3 && S.month >= 6),
    text: () => `業界で名の知れた代理人が名刺を差し出してきました。\n「手数料は年俸の10%。そのかわり、もっといいオファーを持ってきますよ。」`,
    choices: [
      { label: "✍️ 契約する", hint: "移籍オファー↑ 年俸交渉↑", fx: (S) => { S.gear.agent = Math.max(S.gear.agent || 0, 1); return "代理人と契約！移籍オファーが増えます"; } },
      { label: "🙅 一人でやる", hint: "", fx: () => "自分のキャリアは自分で守る" },
    ] },
  { id: "ad", emoji: "📺", title: "CM撮影のオファー", cd: 9,
    when: (S) => isPro(S) && S.fame >= 40,
    text: () => `スポーツドリンクのCMモデルの話が来ました。撮影は丸一日かかるそうです。`,
    choices: [
      { label: "🎥 撮る", hint: "💰大きく↑ 名声↑ コンディション↓", fx: (S) => [addMoney(S, 60 * LEAGUES[S.pro.league].prestige), addFame(S, 8), addCond(S, -12)].join(" · ") },
      { label: "🙅 断る", hint: "調子↑", fx: (S) => addForm(S, 1) },
    ] },
  { id: "bench", emoji: "🪑", title: "出場時間の問題", cd: 4,
    when: (S) => isPro(S) && S.pro.lastBench,
    text: () => `またベンチでした。監督室のドアの前に立っています。`,
    choices: [
      { label: "🗣️ 直談判する", hint: "賭け：次の試合スタメン または 名声↓", fx: (S) => {
        if (Math.random() < .3 + ((S.trust ?? 50) - 50) / 100) { S.flags.forceStart = true; return "監督：「いいだろう、次の試合はスタメンだ。証明してみせろ。」"; }
        return "監督の表情がこわばりました… " + [addFame(S, -5), addForm(S, -1), addTrust(-8)].filter(Boolean).join(" · ");
      } },
      { label: "🏋️ 黙々と練習", hint: "次の練習1.4倍", fx: (S) => { S.buff = 1.4; return "次の練習1.4倍"; } },
    ] },
  { id: "interview", emoji: "🎤", title: "試合後のインタビュー", cd: 6,
    when: (S) => isPro(S) && S.pro.round > 0,
    text: (S) => { const st = (S.pro && S.pro.streak) || 0; if (st >= 3) return T(`記者：「${st}連勝中ですが、秘訣は何ですか？${R(S)}選手との比較についてもひと言お願いします。」`, `Reporter: "${st} wins in a row. What's the secret? And a word on comparisons with ${R(S)}?"`); if (st <= -2) return T(`記者：「チームは${-st}連敗ですが、雰囲気はどうですか？${R(S)}選手は好調のようですが。」`, `Reporter: "${-st} straight defeats. How's the mood? ${R(S)} seems to be flying."`); return `記者：「${R(S)}選手とよく比較されますが、ひと言お願いします。」`; },
    choices: [
      { label: "🙇 謙虚に", hint: "名声↑ 関係↑", fx: (S) => [addFame(S, 3), addRel(S, 6)].join(" · ") },
      { label: "😎 自信たっぷりに", hint: "名声↑ 調子↑", fx: (S) => [addFame(S, 6), addForm(S, 1)].join(" · ") },
      { label: "🔥 ライバルを名指し", hint: "名声大きく↑ 関係大きく↓", fx: (S) => [addFame(S, 12), addRel(S, -18)].join(" · ") },
    ] },
  { id: "rivalhurt_old", emoji: "🏥", title: "ライバル負傷のニュース", cd: 30,
    when: () => false,
    text: (S) => `${josa(R(S), "\uc774/\uac00")}が試合中に足首をケガして運び出されたそうです。数週間の欠場が見込まれています。`,
    choices: [
      { label: "💐 お見舞いに行く", hint: "関係大きく↑", fx: (S) => { S.rival.hurt = 2; return addRel(S, 20); } },
      { label: "💬 メッセージだけ", hint: "関係↑", fx: (S) => { S.rival.hurt = 2; return addRel(S, 8); } },
      { label: "😶 知らんぷり", hint: "次の練習1.3倍 関係↓", fx: (S) => { S.rival.hurt = 2; S.buff = 1.3; return "次の練習1.3倍 · " + addRel(S, -8); } },
    ] },
  { id: "national_old", emoji: "🇰🇷", title: "代表招集！", cd: 9,
    when: () => false,
    text: () => `国際Aマッチ期間、代表メンバーに名前が入りました！`,
    choices: [
      { label: "🫡 応じる", hint: "名声大きく↑ 調子↑ コンディション↓", fx: (S) => { S.career.caps = (S.career.caps || 0) + 1; return [addFame(S, 15), addForm(S, 1), addCond(S, -15)].join(" · ") + ` · 国際Aマッチ${S.career.caps}試合`; } },
      { label: "🩹 所属クラブに集中", hint: "コンディション↑", fx: (S) => addCond(S, 12) },
    ] },
  { id: "no10", emoji: "🔟", title: "背番号10の打診", once: true,
    when: (S) => isPro(S) && S.fame >= 80 && S.look.number !== 10,
    text: () => `クラブが象徴的な背番号10をつけてほしいそうです。期待とプレッシャーがセットでついてきます。`,
    choices: [
      { label: "🔟 受け取る", hint: "名声大きく↑", fx: (S) => { S.look.number = 10; return "今日からあなたが10番！" + addFame(S, 12); } },
      { label: "🙂 今の番号のままで", hint: "調子↑", fx: (S) => addForm(S, 1) },
    ] },
  { id: "boots", emoji: "👟", title: "スパイクのスポンサー契約", once: true,
    when: (S) => isPro(S) && S.fame >= 30,
    text: () => `スポーツブランドからスパイクのスポンサー契約の話が来ました。どのラインにしますか？`,
    choices: [
      { label: "⚡ スピードライン", hint: "スピード +3", fx: (S) => addStat(S, "spd", 3) },
      { label: "💥 パワーライン", hint: "シュート +3", fx: (S) => addStat(S, "sho", 3) },
      { label: "🎯 コントロールライン", hint: "パス・ドリブル +2", fx: (S) => [addStat(S, "pas", 2), addStat(S, "dri", 2)].join(" · ") },
    ] },
  { id: "fan", emoji: "✉️", title: "ちびっこファンの手紙", cd: 15,
    when: (S) => S.fame >= 15,
    text: (S) => `「${S.name}選手みたいになりたいです！ぼくも${POS[S.pos].name}なんです！」`,
    choices: [
      { label: "📹 動画で返事", hint: "名声↑ 調子↑", fx: (S) => [addFame(S, 4), addForm(S, 1)].join(" · ") },
      { label: "✍️ サインボールを送る", hint: "調子↑", fx: (S) => addForm(S, 1) },
    ] },
  /* ---------- 상황 맞춤 이벤트 (v2.5): 나이 · 해외 생활 · 팀 순위 · 폼 · 감독 신뢰 · 다음 상대 · 돈 ---------- */
  { id: "homesick", emoji: "🏠", title: T("海外生活のホームシック", "Homesick abroad"), cd: 16,
    when: (S) => abroadNow(S) && clubSeasons(S) <= 1 && S.pro.round >= 3 && S.flags.hsClub !== S.pro.club,   // 팀마다 한 번
    text: (S) => (S.flags.hsClub = S.pro.club, T(`${LEAGUES[S.pro.league].flag} 異国での生活も数週間。毎晩ふるさとの料理が恋しくなって、一人で食べる夕食が長く感じます。`, `A few weeks into life in ${LEAGUES[S.pro.league].flag}. You miss food from home, and dinners alone feel long.`)),
    choices: [
      { label: T("✈️ 家族を呼ぶ", "✈️ Fly the family over"), hint: T("💰 · コンディション↑ 調子↑", "💰 · Cond↑ Form↑"), fx: (S) => [addMoney(S, -Math.max(80, Math.round((S.contract ? S.contract.sal : 50) * 2))), addCond(S, 14), addForm(S, 1)].join(" · ") },
      { label: T("🍜 近所の故郷料理店の常連になる", "🍜 Find a local spot from home"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 8) },
      { label: T("📘 現地の言葉を勉強しはじめる", "📘 Start learning the language"), hint: T("監督の信頼↑", "Coach trust↑"), fx: (S) => tr(S, 6) },
    ] },
  { id: "language", emoji: "🗣️", title: T("通訳なしの戦術ミーティング", "Tactics meeting, no interpreter"), cd: 40,
    when: (S) => abroadNow(S) && clubSeasons(S) === 0 && S.pro.round >= 1 && S.pro.round <= 8 && S.flags.lgClub !== S.pro.club,
    text: (S) => (S.flags.lgClub = S.pro.club, T("監督が戦術ボードを指しながら早口で説明しています。半分は聞き取れて、半分はカンで…", "The coach races through the tactics board. You catch half of it and guess the rest…")),
    choices: [
      { label: T("🙋 終わってから個別に聞く", "🙋 Ask afterwards"), hint: T("監督の信頼↑", "Coach trust↑"), fx: (S) => tr(S, 5) },
      { label: T("👀 チームメイトの動きを見てマネする", "👀 Copy your teammates"), hint: T("調子↑", "Form↑"), fx: (S) => addForm(S, 1) },
      { label: T("😅 とりあえずうなずいておく", "😅 Just nod along"), hint: T("監督の信頼↓", "Coach trust↓"), fx: (S) => tr(S, -4) },
    ] },
  { id: "captain", emoji: "©️", title: T("キャプテンマークの打診", "The captain's armband"), once: true,
    when: (S) => isPro(S) && S.age >= 26 && (S.trust || 0) >= 75 && S.fame >= 120 && clubSeasons(S) >= 2,
    text: (S) => T(`${S.pro.club}の監督に呼ばれました。「今シーズンからキャプテンを任せたい。」`, `The ${S.pro.club} coach calls you in. "I want you to be captain from this season."`),
    choices: [
      { label: T("©️ 光栄です", "©️ It's an honour"), hint: T("名声大きく↑ 監督の信頼↑", "Fame↑↑ Trust↑"), fx: (S) => [addFame(S, 25), tr(S, 8)].join(" · ") },
      { label: T("🙏 今はプレーに集中したいです", "🙏 I'd rather focus on my game"), hint: T("次の練習1.6倍", "Next training x1.6"), fx: (S) => { S.buff = 1.6; return T("次の練習効率1.6倍", "Next training x1.6"); } },
    ] },
  { id: "veteran", emoji: "🧓", title: T("引退時期を聞く記者", "When will you retire?"), cd: 20,
    when: (S) => isPro(S) && S.age >= 32,
    text: (S) => T(`記者：「${S.age}歳ですが、引退の時期について考えたことは？」`, `Reporter: "You're ${S.age} now. Have you thought about retiring?"`),
    choices: [
      { label: T("🔥 まだ見せたいものがたくさんある", "🔥 I've got plenty left"), hint: T("調子↑ 名声↑", "Form↑ Fame↑"), fx: (S) => [addForm(S, 1), addFame(S, 5)].join(" · ") },
      { label: T("🙂 体が許す限りは", "🙂 As long as my body allows"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 10) },
      { label: T("🌱 後輩に道をあけないとね", "🌱 Time to make way for the kids"), hint: T("監督の信頼↑ 名声↑", "Trust↑ Fame↑"), fx: (S) => [tr(S, 5), addFame(S, 4)].join(" · ") },
    ] },
  { id: "rookie", emoji: "🐣", title: T("新人後輩からのお願い", "A rookie asks for help"), cd: 18,
    when: (S) => isPro(S) && S.age >= 27,
    text: (S) => T(`チームに入ったばかりの18歳の新人が近づいてきました。「先輩みたいに${STAT_NAME[mainStat(S)]}がうまくなりたいんです。練習のあと、見てもらえませんか？」`, `An 18-year-old rookie comes over. "I want to be as good at ${STAT_NAME[mainStat(S)]} as you. Could you help me after training?"`),
    choices: [
      { label: T("🤝 一緒に居残り練習", "🤝 Stay and train together"), hint: T("監督の信頼↑ 名声↑ コンディション↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => [tr(S, 5), addFame(S, 4), addCond(S, -8)].join(" · ") },
      { label: T("🗒️ ポイントだけ手短に教える", "🗒️ Give a few quick tips"), hint: T("監督の信頼↑", "Trust↑"), fx: (S) => tr(S, 2) },
      { label: T("🙅 自分の練習で手一杯", "🙅 I'm busy with my own"), hint: T("次の練習1.3倍", "Next training x1.3"), fx: (S) => { S.buff = 1.3; return T("次の練習効率1.3倍", "Next training x1.3"); } },
    ] },
  { id: "relegation", emoji: "😰", title: T("降格圏の危機", "Relegation scrap"), cd: 6,
    when: (S) => isPro(S) && S.pro.round >= 8 && myRank() >= sortedTable().length - 2,
    text: (S) => T(`${S.pro.club}はリーグ${myRank()}位。ロッカールームの空気が重いです。残り試合にチームの運命がかかっています。`, `${S.pro.club} sit ${myRank()}th. The dressing room is tense. The club's fate rides on the remaining games.`),
    choices: [
      { label: T("📣 仲間を集めて励ます", "📣 Rally the squad"), hint: T("監督の信頼↑ 調子↑", "Trust↑ Form↑"), fx: (S) => [tr(S, 6), addForm(S, 1)].join(" · ") },
      { label: T("💪 言葉より練習で", "💪 Let training do the talking"), hint: T("次の練習1.6倍", "Next training x1.6"), fx: (S) => { S.buff = 1.6; return T("次の練習効率1.6倍", "Next training x1.6"); } },
      { label: T("📞 代理人に移籍の相談", "📞 Ask your agent about a move"), hint: T("監督の信頼↓ 移籍志願", "Trust↓ Wants a move"), fx: (S) => { S.flags.wantMove = 1; return [tr(S, -8), T("移籍市場でのオファーが少し増えます", "A few more offers next window")].join(" · "); } },
    ] },
  { id: "derbyeve", emoji: "⚔️", title: T("ライバルチームとの対決前夜", "Eve of the rival showdown"), cd: 5,
    when: (S) => isPro(S) && S.rival.club !== S.pro.club && S.pro.schedule && S.pro.schedule[S.pro.round] === S.rival.club,
    text: (S) => T(`次の対戦相手は${S.rival.club}。${josa(R(S), "\uc774/\uac00")}が記者会見で「今度こそ絶対に勝つ」と言ったそうです。`, `Next up: ${S.rival.club}. ${R(S)} told the press, "This time we win for sure."`),
    choices: [
      { label: T("🎯 相手の映像を分析する", "🎯 Study their tapes"), hint: T("調子↑ 監督の信頼↑", "Form↑ Trust↑"), fx: (S) => [addForm(S, 1), tr(S, 3)].join(" · ") },
      { label: T("🔥 SNSで言い返す", "🔥 Fire back on social"), hint: T("名声↑ 関係↓", "Fame↑ Rivalry↓"), fx: (S) => [addFame(S, 8), addRel(S, -12)].join(" · ") },
      { label: T("😴 いつも通りぐっすり寝る", "😴 Sleep like usual"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 12) },
    ] },
  { id: "slump", emoji: "📉", title: T("スランプ", "In a slump"), cd: 8,
    when: (S) => S.form <= -2 && S.turn > 4,
    text: () => T("最近、試合がうまくいきません。ボールが足につかず、考えすぎてしまいます。", "Nothing's clicking lately. The ball won't stick, and you're overthinking everything."),
    choices: [
      { label: T("🎬 自分の試合映像を見返す", "🎬 Rewatch your games"), hint: T("調子↑", "Form↑"), fx: (S) => addForm(S, 1) },
      { label: T("🧘 一日しっかり休んで頭を空っぽに", "🧘 Take a full day off"), hint: T("コンディション↑ 調子↑", "Cond↑ Form↑"), fx: (S) => [addCond(S, 15), addForm(S, 1)].join(" · ") },
      { label: T("🏃 基礎練習を倍にする", "🏃 Double the basics"), hint: T("得意能力↑ コンディション↓", "Main stat↑ Cond↓"), fx: (S) => [addStat(S, mainStat(S), 2), addCond(S, -12)].join(" · ") },
    ] },
  { id: "rumor", emoji: "📰", title: T("ビッグクラブ移籍のウワサ", "Big-club transfer rumours"), cd: 14,
    when: (S) => isPro(S) && S.form >= 2 && OVR() >= clubStr(S.pro.league, S.pro.club) + 6,
    text: (S) => T(`「${S.name}、ビッグクラブが注目」という記事が出ました。${S.pro.club}のファンがざわついています。`, `"${S.name} on big clubs' radar," says the headline. ${S.pro.club} fans are restless.`),
    choices: [
      { label: T("🏟️「今のチームに集中します」", "🏟️ \"I'm focused on this club\""), hint: T("監督の信頼↑ 名声↑", "Trust↑ Fame↑"), fx: (S) => [tr(S, 6), addFame(S, 4)].join(" · ") },
      { label: T("😏「オファーが来たら考えますよ」", "😏 \"We'll see if offers come\""), hint: T("移籍志願 · 監督の信頼↓", "Wants a move · Trust↓"), fx: (S) => { S.flags.wantMove = 1; return [tr(S, -5), T("移籍市場でのオファーが少し増えます", "A few more offers next window")].join(" · "); } },
      { label: T("🤐 ノーコメント", "🤐 No comment"), hint: T("変化なし", "No change"), fx: () => T("記事はすぐに落ち着きました", "The story soon died down") },
    ] },
  { id: "lowtrust", emoji: "😶", title: T("監督との距離", "Distance from the coach"), cd: 8,
    when: (S) => isPro(S) && (S.trust || 50) < 35,
    text: (S) => T(`最近、${S.pro.club}の監督があまり目を合わせてくれません。練習での指示も短くなりました。`, `The ${S.pro.club} coach barely looks at you lately. Instructions in training are short.`),
    choices: [
      { label: T("🚪 面談を申し込む", "🚪 Ask for a meeting"), hint: T("監督の信頼↑", "Trust↑"), fx: (S) => tr(S, 8) },
      { label: T("💪 練習場に一番乗りする", "💪 Be first at training"), hint: T("監督の信頼↑ コンディション↓", "Trust↑ Cond↓"), fx: (S) => [tr(S, 5), addCond(S, -8)].join(" · ") },
      { label: T("🙄 気にしない", "🙄 Ignore it"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 6) },
    ] },
  { id: "fanboo", emoji: "📣", title: T("ホームのブーイング", "Booed at home"), cd: 8,
    when: (S) => isPro(S) && (S.pro.streak || 0) <= -2,
    text: (S) => T(`連敗中の${S.pro.club}。ホームスタジアムにブーイングが降り注ぎました。`, `${S.pro.club} keep losing, and the home crowd lets them hear it.`),
    choices: [
      { label: T("🙇 試合後にファンへ謝る", "🙇 Apologise to the fans"), hint: T("名声↑", "Fame↑"), fx: (S) => addFame(S, 6) },
      { label: T("🔥 次の試合で見せる", "🔥 Answer on the pitch"), hint: T("調子↑ コンディション↓", "Form↑ Cond↓"), fx: (S) => [addForm(S, 1), addCond(S, -6)].join(" · ") },
      { label: T("🎧 耳をふさいで集中", "🎧 Tune it out"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 8) },
    ] },
  { id: "teammate", emoji: "😠", title: T("チームメイトとの口論", "A row with a teammate"), cd: 16,
    when: (S) => isPro(S) && S.pro.round >= 2,
    text: () => T("練習中の荒いタックルで、チームメイトと口論になりました。みんなが見ています。", "A rough tackle in training sparks a shouting match. Everyone's watching."),
    choices: [
      { label: T("🤝 先に手を差し出す", "🤝 Offer a handshake"), hint: T("監督の信頼↑", "Trust↑"), fx: (S) => tr(S, 5) },
      { label: T("😤 一歩も引かない", "😤 Stand your ground"), hint: T("調子↑ 監督の信頼↓", "Form↑ Trust↓"), fx: (S) => [addForm(S, 1), tr(S, -5)].join(" · ") },
    ] },
  { id: "charity", emoji: "💝", title: T("チャリティーイベントの招待", "Charity invitation"), cd: 20,
    when: (S) => S.money >= 3000 && S.fame >= 100,
    text: () => T("小児病棟の子どもたちのためのチャリティーマッチと寄付イベントに招待されました。", "You're invited to a charity match and fundraiser for a children's ward."),
    choices: [
      { label: T("💝 たっぷり寄付して参加", "💝 Donate big and attend"), hint: T("💰 · 名声大きく↑", "💰 · Fame↑↑"), fx: (S) => [addMoney(S, -Math.round(S.money * .1)), addFame(S, 30)].join(" · ") },
      { label: T("⚽ 試合だけ出る", "⚽ Just play the match"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 10), addCond(S, -6)].join(" · ") },
      { label: T("🙏 今回は遠慮する", "🙏 Not this time"), hint: T("変化なし", "No change"), fx: () => T("次の機会を約束しました", "You promised to come next time") },
    ] },
  { id: "invest", emoji: "💸", title: T("友人からの投資話", "A friend's investment pitch"), cd: 25,
    when: (S) => S.money >= 5000,
    text: () => T("幼なじみがカフェ開業に出資してほしいそうです。うまくいけば大もうけ、でも保証はできないとか。", "A childhood friend wants you to back his cafe. Big upside, no guarantees."),
    choices: [
      { label: T("💸 投資する", "💸 Invest"), hint: T("💰 運まかせ", "💰 Roll the dice"), fx: (S) => { const bet = Math.round(S.money * .15); if (Math.random() < .45) return addMoney(S, Math.round(bet * 1.8)) + T("（大当たり！）", " (it paid off!)"); return addMoney(S, -bet) + T("（お店がつぶれました）", " (the cafe closed)"); } },
      { label: T("🙅 丁寧に断る", "🙅 Politely decline"), hint: T("変化なし", "No change"), fx: () => T("友人は残念がったけど、わかってくれました", "Your friend understood") },
    ] },
  { id: "exam", emoji: "📚", title: T("ユースチームの学業テスト", "Academy school exams"), cd: 10,
    when: (S) => S.phase === "youth" && (S.month === 5 || S.month === 11),
    text: () => T("来週は期末テストです。ユースチームでは成績が低すぎると出場が制限されます。", "Exams are next week. The academy limits match time for very low grades."),
    choices: [
      { label: T("📖 徹夜で勉強する", "📖 Pull an all-nighter"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 3), addCond(S, -10)].join(" · ") },
      { label: T("⚖️ 勉強と練習を半々で", "⚖️ Split study and training"), hint: T("コンディション少し↓", "Cond↓ a bit"), fx: (S) => addCond(S, -4) },
      { label: T("⚽ サッカーだけやる", "⚽ Only football"), hint: T("次の練習1.4倍 · 調子↓", "Next training x1.4 · Form↓"), fx: (S) => { S.buff = 1.4; return [T("次の練習効率1.4倍", "Next training x1.4"), addForm(S, -1)].join(" · "); } },
    ] },
  { id: "youthcap", emoji: "🎖️", title: T("ユースチームのキャプテンに指名", "Academy captain"), once: true,
    when: (S) => S.phase === "youth" && S.year >= 2 && S.fame >= 10,
    text: () => T("ユースのコーチから今シーズンのキャプテンをやってみないかと言われました。同期たちもうなずいています。", "The academy coach wants you as captain this season. Your teammates nod along."),
    choices: [
      { label: T("🎖️ やります", "🎖️ I'll do it"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 8), addCond(S, -5)].join(" · ") },
      { label: T("🙏 まだ荷が重いです", "🙏 Not ready yet"), hint: T("コンディション↑", "Cond↑"), fx: (S) => addCond(S, 6) },
    ] },
  { id: "hometown", emoji: "🏫", title: T("母校のサッカー教室を訪問", "Visiting your old school"), cd: 30,
    when: (S) => isPro(S) && S.fame >= 60,
    text: () => T("初めてサッカーを始めた地元のサッカー教室で、子どもたちの前に立ってほしいそうです。", "Your first football school asks you to come talk to the kids."),
    choices: [
      { label: T("⚽ 一緒にボールを蹴る", "⚽ Play with the kids"), hint: T("名声↑ 調子↑", "Fame↑ Form↑"), fx: (S) => [addFame(S, 8), addForm(S, 1)].join(" · ") },
      { label: T("🎁 サッカーボールをプレゼント", "🎁 Gift footballs"), hint: T("💰 · 名声↑", "💰 · Fame↑"), fx: (S) => [addMoney(S, -50), addFame(S, 12)].join(" · ") },
    ] },
];

function mainStatOf(pos) { return Object.entries(POS[pos].w).sort((a, b) => b[1] - a[1])[0][0]; }

function pickEvent(S) {
  const can = EVENTS.filter((e) => {
    const seen = S.ev[e.id];
    if (e.once && seen != null) return false;
    if (seen != null && S.turn - seen < (e.cd || 8)) return false;
    try { return e.when(S); } catch { return false; }
  });
  const fresh = can.filter((e) => !evRecent(S, e.id)), ok = fresh.length ? fresh : can;   // 최근 8개는 쉬고, 후보가 없을 때만 다시
  // 지금 상황에 딱 맞는 이벤트(라이벌 팀전 전야, 강등권, 야유, 슬럼프, 해외 적응 등)가 있으면 절반 확률로 먼저
  const PRI = ["xmascharity", "xmascard", "derbyeve", "relegation", "fanboo", "slump", "homesick", "language", "captain", "lowtrust", "rumor", "veteran", "exam"];
  const pri = ok.filter((e) => PRI.includes(e.id) || PRI_MORE.includes(e.id));
  if (pri.length && Math.random() < .5) return pickLeast(S, pri);
  return ok.length ? pickLeast(S, ok) : null;
}

/* ---------- 실제 세계에서 일어난 일에 반응하는 이벤트 (신호 → 이벤트) ----------
 * game.js·world.js가 S.sig에 { k, d }를 넣으면, 다음 턴에 우선해서 떠요. */
const tr = (S, v) => addTrust(v) || "監督の信頼は変わらず";
const SIG_EVENTS = {
  hattrick: { emoji: "🎩", title: "ハットトリック記念ボール", text: (S, d) => `${d.opp || "相手"}戦でハットトリック！主審が試合球を手渡してくれました。どうしますか？`,
    choices: [
      { label: "👪 家族にプレゼント", hint: "調子↑ コンディション↑", fx: (S) => [addForm(S, 1), addCond(S, 10)].join(" · ") },
      { label: "✍️ ファンイベントの景品に", hint: "名声大きく↑", fx: (S) => addFame(S, 20) },
      { label: "🏛️ クラブ博物館に寄贈", hint: "監督の信頼↑ 名声↑", fx: (S) => [tr(S, 6), addFame(S, 8)].join(" · ") },
    ] },
  superb: { emoji: "📰", title: "メディアの大絶賛", text: (S, d) => `採点${d.r}！「今日の主役は${S.name}」の見出しがあふれています。`,
    choices: [
      { label: "🙇 チームのおかげです", hint: "監督の信頼↑ 名声↑", fx: (S) => [tr(S, 4), addFame(S, 5)].join(" · ") },
      { label: "😎 まだ始まったばかり", hint: "名声大きく↑ 調子↑", fx: (S) => [addFame(S, 12), addForm(S, 1)].join(" · ") },
    ] },
  awful: { emoji: "😞", title: "最悪の試合のあとで", text: (S, d) => `採点${d.r}。監督はロッカールームでひと言もしゃべりませんでした。`,
    choices: [
      { label: "🙇 先に謝る", hint: "監督の信頼↑", fx: (S) => tr(S, 5) },
      { label: "🎞️ 徹夜で映像分析", hint: "次の練習1.5倍 コンディション↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "次の練習1.5倍 · " + addCond(S, -10); } },
      { label: "🧘 切り替える", hint: "調子↑", fx: (S) => addForm(S, 1) },
    ] },
  redcard: { emoji: "🟥", title: "退場の余波", text: () => `退場シーンがハイライトで何度も流れています。記者たちがコメントを求めています。`,
    choices: [
      { label: "🙇 公の場で謝罪", hint: "監督の信頼↑ 名声↑", fx: (S) => [tr(S, 5), addFame(S, 3)].join(" · ") },
      { label: "📢 判定に抗議", hint: "名声↑ 監督の信頼↓", fx: (S) => [addFame(S, 6), tr(S, -8)].join(" · ") },
      { label: "🤐 静かに反省", hint: "次の練習1.3倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.3); return "次の練習1.3倍 · " + tr(S, 2); } },
    ] },
  matchinjury: { emoji: "🚑", title: "リハビリ方針", text: (S) => `試合中のケガで${S.injured}試合欠場の見込みです。メディカルスタッフがリハビリの方針を聞いています。`,
    choices: [
      { label: "🛌 しっかり休む", hint: "コンディション大きく↑", fx: (S) => addCond(S, 20) },
      { label: "⚡ 早期復帰", hint: "欠場 -1 · 30%で再発", fx: (S) => { if (Math.random() < .3) { S.injured += 2; return "無理して再発… 欠場 +2"; } S.injured = Math.max(0, S.injured - 1); return "早期復帰成功！欠場 -1"; } },
      { label: "🏥 海外の専門病院", hint: "💰 出場給8試合分 · 欠場 -1", fx: (S) => { const c = Math.round(payRef() * 8); if (S.money < c) return "お金が足りず、普通に休みました · " + addCond(S, 10); S.money -= c; S.injured = Math.max(0, S.injured - 1); return `💰 -${fmtMoney(c)} · 欠場 -1`; } },
    ] },
  losing3: { emoji: "🌧️", title: "3連敗、ロッカールームの空気は最悪", text: (S) => `${S.pro.club}が3連敗。みんなうつむいています。`,
    choices: [
      { label: "🗣️ 選手ミーティングを開く", hint: "監督の信頼↑ · 賭け：調子", fx: (S) => [tr(S, 6), Math.random() < .55 ? "流れが変わった！" + addForm(S, 1) : "言葉が空回りしました " + addForm(S, -1)].join(" · ") },
      { label: "🏋️ 個人練習に集中", hint: "次の練習1.4倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "次の練習1.4倍"; } },
      { label: "📵 SNSをしばらく断つ", hint: "コンディション↑", fx: (S) => addCond(S, 8) },
    ] },
  winning4: { emoji: "🔥", title: "4連勝で上り調子", text: (S) => `${S.pro.club}が4連勝！チームメイトが打ち上げをしようと言っています。`,
    choices: [
      { label: "🍖 打ち上げに参加", hint: "調子↑ コンディション↓", fx: (S) => [addForm(S, 1), addCond(S, -8)].join(" · ") },
      { label: "🧊 浮かれずにいこう", hint: "監督の信頼↑", fx: (S) => tr(S, 4) },
    ] },
  newcoach: { emoji: "👔", title: "新監督就任", text: (S, d) => `${S.pro.club}に${d.n}監督がやってきました。${d.f} · ${STYLES[d.s].name}サッカーを掲げています。信頼はイチから積み直しです。`,
    choices: [
      { label: "🤝 先にあいさつに行く", hint: "監督の信頼大きく↑", fx: (S) => tr(S, 10) },
      { label: "📋 戦術を勉強", hint: "監督の信頼↑ パス↑", fx: (S) => [tr(S, 5), addStat(S, "pas", 1)].join(" · ") },
      { label: "⚽ プレーで見せる", hint: "次の練習1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "次の練習1.5倍"; } },
    ] },
  newclub: { emoji: "🧳", title: "新チームになじむ", text: (S) => `${S.pro.club}での最初の1週間。慣れないロッカールームに、慣れない戦術です。`,
    choices: [
      { label: "🍻 チームの食事会に参加", hint: "調子↑ コンディション↓", fx: (S) => [addForm(S, 1), addCond(S, -8)].join(" · ") },
      { label: "📚 言葉・戦術を勉強", hint: "監督の信頼↑", fx: (S) => tr(S, 7) },
      { label: "📹 ホームのファンにあいさつ動画", hint: "名声↑", fx: (S) => addFame(S, 10) },
    ] },
  cupfinal: { emoji: "🏆", title: "決勝前夜", text: (S, d) => `${S.pro.club}が${d.cup}の決勝に進出！決勝を前に、なかなか眠れません。`,
    choices: [
      { label: "😴 早く寝る", hint: "コンディション大きく↑", fx: (S) => addCond(S, 20) },
      { label: "🎞️ 相手の映像を分析", hint: "調子↑", fx: (S) => addForm(S, 1) },
      { label: "👪 家族をスタジアムに招待", hint: "調子↑ 名声↑", fx: (S) => [addForm(S, 1), addFame(S, 5)].join(" · ") },
    ] },
  titlerace: { emoji: "🥇", title: "優勝争い", text: (S, d) => `リーグ${d.rank}位、首位と${d.gap}ポイント差！残り試合はすべて決勝です。`,
    choices: [
      { label: "🎤 インタビューで盛り上げる", hint: "名声↑ 監督の信頼↑", fx: (S) => [addFame(S, 8), tr(S, 2)].join(" · ") },
      { label: "🧊 一試合ずつ集中", hint: "コンディション↑", fx: (S) => addCond(S, 12) },
    ] },
  rivalhurt: { emoji: "🏥", title: "ライバル負傷のニュース", text: (S, d) => `${josa(R(S), "\uc774/\uac00")}が試合中のケガで運び出されたそうです。${d.n}試合欠場とのこと。`,
    choices: [
      { label: "💐 お見舞いに行く", hint: "関係大きく↑", fx: (S) => addRel(S, 20) },
      { label: "💬 メッセージだけ", hint: "関係↑", fx: (S) => addRel(S, 8) },
      { label: "😶 知らんぷり", hint: "次の練習1.3倍 関係↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.3); return "次の練習1.3倍 · " + addRel(S, -8); } },
    ] },
  rivalmate: { emoji: "🤝", title: "ライバルと同じチーム", text: (S) => `今シーズンは${josa(R(S), "\uacfc/\uc640")}と同じユニフォームを着ることに。練習場で顔を合わせました。`,
    choices: [
      { label: "🤝 先に手を差し出す", hint: "関係大きく↑", fx: (S) => addRel(S, 15) },
      { label: "🔥 レギュラー争いを宣言", hint: "次の練習1.4倍 関係↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "次の練習1.4倍 · " + addRel(S, -10); } },
    ] },
  rivalhattrick: { emoji: "😤", title: "ライバルのハットトリック", text: (S, d) => `速報：${R(S)}、${d.club}でハットトリック！ハイライトがどんどん流れてきます。`,
    choices: [
      { label: "👏 お祝いメッセージ", hint: "関係↑", fx: (S) => addRel(S, 8) },
      { label: "🔥 刺激を受けて練習", hint: "次の練習1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "次の練習1.5倍"; } },
    ] },
  benched3: { emoji: "🪑", title: "3試合連続ベンチ", text: () => `3試合連続でベンチです。このままだと成長も止まってしまいそう。`,
    choices: [
      { label: "🗣️ 監督と面談", hint: "信頼しだいで次の試合スタメン", fx: (S) => { if (Math.random() < .35 + ((S.trust ?? 50) - 50) / 80) { S.flags.forceStart = true; return "監督：「次の試合でチャンスをやろう。」 · " + tr(S, 2); } return "監督：「まだだ。」 · " + tr(S, -3); } },
      { label: "📤 移籍を要求", hint: "シーズン末のオファー↑ · 監督の信頼大きく↓", fx: (S) => { S.flags.wantMove = true; return "代理人が動き出しました · " + tr(S, -12); } },
      { label: "🏋️ 黙々と練習", hint: "次の練習1.4倍 · 信頼↑", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "次の練習1.4倍 · " + tr(S, 3); } },
    ] },
  contractlast: { emoji: "✍️", title: "契約最終シーズン", text: (S) => `${S.pro.club}との契約が今シーズンで切れます。クラブが意向を探ってきています。`,
    choices: [
      { label: "🤝 残りたいと伝える", hint: "監督の信頼↑ · 契約更新に有利", fx: (S) => { S.flags.renewWill = true; return tr(S, 5); } },
      { label: "🌍 市場の反応を見る", hint: "シーズン末のオファー↑ · 信頼↓", fx: (S) => { S.flags.wantMove = true; return "代理人がほかのクラブに連絡しました · " + tr(S, -5); } },
    ] },
  national: { get emoji() { return NATIONS[myNat()].flag; }, title: "国際Aマッチ招集！", text: (S, d) => `${NATIONS[myNat()].name}代表のメンバーに名前が入りました！（${d.xi ? "スタメン" : "ベンチ入り"}）相手は${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}です。`,
    choices: [
      { label: "🫡 応じる", hint: "国際Aマッチ出場 · 名声↑ · コンディション↓", fx: (S) => aMatch(S, S._d) },
      { label: "🩹 ケガのケアで辞退", hint: "コンディション↑ · 監督の信頼↑", fx: (S) => [addCond(S, 10), tr(S, 2)].join(" · ") },
    ] },
  wcdropped: { emoji: "📋", title: "ワールドカップメンバー落選", text: () => `ワールドカップの最終メンバーに名前がありません。次の大会まで4年です。`,
    choices: [
      { label: "😤 歯を食いしばる", hint: "次の練習1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "次の練習1.5倍"; } },
      { label: "🏟️ 所属クラブに集中", hint: "監督の信頼↑", fx: (S) => tr(S, 4) },
    ] },
  transferblocked: { emoji: "⛔", title: "クラブが移籍を阻止しました", text: (S, d) => `${d.club}のオファーを受けましたが、${S.pro.club}が移籍を認めませんでした。`,
    choices: [
      { label: "🤝 受け入れる", hint: "監督の信頼↑", fx: (S) => tr(S, 5) },
      { label: "📢 公に不満を言う", hint: "名声↑ 信頼大きく↓ · 次は放出される確率↑", fx: (S) => { S.flags.wantMove = true; return [addFame(S, 5), tr(S, -15)].join(" · "); } },
    ] },
};
function pushSig(k, d = {}) {
  if (!S.sig) S.sig = [];
  if (S.sig.some((x) => x.k === k)) return;
  S.sig.push({ k, d, t: S.turn });
  if (S.sig.length > 4) S.sig.shift();
}
