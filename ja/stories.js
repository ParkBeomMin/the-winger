/* 더 윙어 2 - 선택지 이벤트 추가분 (v2.15.0)
 * 새 이벤트 24개 · 자주 나오는 이벤트의 다른 문구 · 최근 이벤트 기록 · 앞선 답을 기억하는 이야기
 * 선택지마다 얻는 것과 잃는 것을 함께 둬요. 저장에는 evr(최근 8개), evc(본 횟수), mem(기억)만 더해요 */
"use strict";

/* 수당 n경기치 돈 */
const payN = (S, n) => { const v = Math.round(payRef() * Math.abs(n)); S.money = Math.max(0, S.money + (n < 0 ? -v : v)); return `💰 ${n < 0 ? "-" : "+"}${fmtMoney(v)}`; };
const canPay = (S, n) => S.money >= payRef() * n;
const setBuff = (S, v) => { S.buff = Math.max(S.buff || 1, v); return T(`次の練習${v}倍`, `Next training x${v}`); };
const joinFx = (...a) => a.filter(Boolean).join(", ");
const inSeason = (S, n = 2) => isPro(S) && S.pro.round >= n;
const nextOpp = (S) => (isPro(S) && S.pro.schedule ? S.pro.schedule[S.pro.round] : null);

/* ---------- 앞선 답 기억하기 ----------
 * 이벤트 id → [이야기, 선택지마다의 태도(1 따뜻하게, -1 차갑게)] */
const MEM_SEED = {
  numberask: ["junior", [1, -1, 1]], kidmistake: ["junior", [1, 1, -1]], rookie: ["junior", [1, 1, -1]],
  docu: ["press", [1, 1, -1]], paparazzi: ["press", [1, -1, -1]],
  together: ["rival", [1, -1]], rivalhurt: ["rival", [1, 1, -1]],
  invest: ["invest", [1, -1]],
};
const MEM_GAP = { junior: 9, press: 8, rival: 9, invest: 10 };
const memOf = (S, k) => (S.mem && S.mem[k]) || null;
const memDue = (S, k) => { const m = memOf(S, k); return isPro(S) && !!m && S.turn - m.t >= MEM_GAP[k]; };
const warm = (S, k) => { const m = memOf(S, k); return !m || m.c > 0; };

/* 이벤트를 본 기록: 최근 8개, 본 횟수, 기억 */
const EV_RECENT = 8;
function noteEvent(id, choice) {
  S.evr = (S.evr || []).filter((x) => x !== id).concat([id]).slice(-EV_RECENT);
  S.evc = S.evc || {}; S.evc[id] = (S.evc[id] || 0) + 1;
  if (id.startsWith("st_")) { if (S.mem) delete S.mem[id.slice(3)]; return; }
  const seed = MEM_SEED[id]; if (!seed) return;
  S.mem = S.mem || {};
  if (!S.mem[seed[0]]) S.mem[seed[0]] = { t: S.turn, c: seed[1][choice] || 1 };
}
const evRecent = (S, id) => !!S.evr && S.evr.includes(id);
/* 덜 본 이벤트가 더 잘 나와요 */
function pickLeast(S, list) {
  const w = list.map((e) => 1 / (1 + ((S.evc && S.evc[e.id]) || 0)));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) if ((r -= w[i]) <= 0) return list[i];
  return list[list.length - 1];
}
/* 같은 이벤트도 볼 때마다 문구가 돌아가요 (첫 번째는 원래 문구) */
function evText(ev, S, d) {
  const v = EV_VAR[ev.id], n = v ? ((S.evc && S.evc[ev.id]) || 0) % (v.length + 1) : 0;
  if (n) { try { return v[n - 1](S, d); } catch (e) { console.warn("evText", ev.id, e); } }
  return ev.text(S, d);
}
const EV_VAR = {
  superb: [
    (S, d) => T(`採点${d.r}。解説者が「いまリーグ最高の${POS[S.pos].name}」と絶賛しました。各局からコメント依頼が届いています。`, `Rated ${d.r}. The pundit called you "the best ${POS[S.pos].name} in the league right now". Every station wants a word.`),
    (S, d) => S.age >= 30 ? T(`採点${d.r}！「${S.age}歳で全盛期が再来」という記事が一面を飾りました。`, `Rated ${d.r}! "A second prime at ${S.age}," reads the front page.`) : T(`採点${d.r}！「${S.age}歳が試合を支配」という記事が一面を飾りました。`, `Rated ${d.r}! "At ${S.age}, running the whole show," reads the front page.`),
  ],
  winning4: [
    (S) => T(`4連勝で順位も${myRank()}位。ロッカールームの音楽がどんどん大きくなり、誰かが焼肉屋を予約したそうです。`, `Four in a row and ${myRank()}th in the table. The dressing-room speaker keeps getting louder, and someone booked a grill house.`),
    (S) => S.age >= 28 ? T(`4連勝！若手たちが「先輩のおごりですよね？」と目を輝かせています。`, `Four straight wins! The young lads look at you: "Dinner's on you, right?"`) : T(`4連勝！ベテランたちが「今日は逃がさないぞ、若いの」と肩を組んできます。`, `Four straight wins! The veterans throw an arm around you: "No skipping tonight, kid."`),
  ],
  national: [
    (S, d) => T(`代表監督から直接電話が来ました。「${POS[S.pos].name}に君が必要だ。」（${d.xi ? "スタメン" : "ベンチ"}）相手は${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}。`, `The national coach called in person: "I need you at ${POS[S.pos].name}." (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}.`),
    (S, d) => T(`クラブの日程が詰まる中、代表メンバーが発表されました。（${d.xi ? "スタメン" : "ベンチ"}）相手は${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}、これまでの国際Aマッチは${S.career.caps || 0}試合。`, `The club schedule is packed, and the national squad is out. (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}. Your caps so far: ${S.career.caps || 0}.`),
  ],
  awful: [
    (S, d) => T(`採点${d.r}。バスの中は静まり返っています。スマホを開くと「${POS[S.pos].name}が穴だった」というコメントが真っ先に目に入りました。`, `Rated ${d.r}. The bus is silent. You open your phone: "${POS[S.pos].name} was the weak link."`),
    (S, d) => S.age >= 30 ? T(`採点${d.r}。記者席から「さすがに年齢かな」という声が聞こえてきました。`, `Rated ${d.r}. From the press box: "Is age catching up?"`) : T(`採点${d.r}。コーチが黙って交代ボードを片づけています。今日の試合が頭の中で何度も再生されます。`, `Rated ${d.r}. The assistant quietly packs away the sub board. The match keeps replaying in your head.`),
  ],
  titlerace: [
    (S, d) => T(`現在${d.rank}位、勝ち点差は${d.gap}。練習場の壁に、誰かが残り試合数を大きく書きました。`, `You're ${d.rank}th, ${d.gap} points in it. Someone wrote the games left in big numbers on the training-ground wall.`),
    (S, d) => T(`${S.pro.club}のファンが早朝から練習場の前に集まっています。${d.rank}位、勝ち点差${d.gap}。話題は優勝のことばかりです。`, `${S.pro.club} fans gather at the training ground before dawn. ${d.rank}th, ${d.gap} points in it. All they talk about is the title.`),
  ],
  newclub: [
    (S) => T(`${S.pro.club}のロッカールームのドアを開けると、全員が振り向きました。${POS[S.pos].name}の並びに自分の名前があります。`, `Every head turns as you open the ${S.pro.club} dressing room. Your name is on a peg among the other ${POS[S.pos].name} options.`),
    (S) => S.age >= 28 ? T(`${S.pro.club}での最初の1週間。${S.age}歳のベテランへの期待が大きいのか、みんな口数が少なめです。`, `First week at ${S.pro.club}. They expect a lot from a ${S.age}-year-old veteran, and nobody says much.`) : T(`${S.pro.club}での最初の1週間。道に迷って、練習場にぎりぎりで到着しました。`, `First week at ${S.pro.club}. You got lost and barely made training on time.`),
  ],
  losing3: [
    (S) => T(`3連敗で${myRank()}位。キャプテンがドアを閉め、「今日は全員、本音で話そう」と言いました。`, `Three losses in a row, ${myRank()}th now. The captain shuts the door: "Let's all be honest today."`),
    () => T("3連敗。食堂では誰も冗談を言いません。監督室の明かりは夜遅くまでついています。", "Three losses in a row. Nobody jokes at lunch, and the coach's light stays on late."),
  ],
  homesick: [
    (S) => (S.flags.hsClub = S.pro.club, T("ビデオ通話を切ると、部屋がやけに静かです。冷蔵庫には水と卵しかありません。", "The video call ends and the flat feels too quiet. There's only water and eggs in the fridge.")),
    (S) => (S.flags.hsClub = S.pro.club, S.age <= 23 ? T(`${S.age}歳、知らない街。休みの日に連絡できる人がまだいません。`, `${S.age} years old in a strange city, and nobody to call on a day off yet.`) : T("地元の友だちの集合写真が上がっていました。自分だけいない場所に、つい目がいきます。", "Friends back home posted a group photo. You keep noticing the gap where you'd be.")),
  ],
  contractlast: [
    (S) => T(`${S.pro.club}のGMがコーヒーをすすめてきます。「契約が今シーズンまでなのは知っているね？正直な気持ちを聞かせてほしい。」`, `The ${S.pro.club} director offers coffee. "Your deal ends this season. Tell me honestly, what are you thinking?"`),
    (S) => S.age >= 30 ? T(`契約は残り1シーズン。${S.age}歳、次の契約はもっと慎重に選ばないといけません。`, `One season left. At ${S.age}, the next contract needs careful thought.`) : T("契約は残り1シーズン。ファンがサインの代わりに「残って」と書いた紙を差し出してきます。", "One season left. Fans hold out signs that say \"Please stay\" instead of asking for autographs."),
  ],
  cupfinal: [
    (S, d) => T(`明日は${d.cup}決勝。ホテルの窓の外から${S.pro.club}の応援歌が聞こえてきます。`, `The ${d.cup} final is tomorrow. You can hear ${S.pro.club} songs outside the hotel window.`),
    (S, d) => T(`${d.cup}決勝の前日。監督が最後に、戦術ボードの${POS[S.pos].name}の位置をトントンとたたきました。`, `The night before the ${d.cup} final. The coach taps the ${POS[S.pos].name} spot on the board one last time.`),
  ],
};

EVENTS.push(
  /* ---------- 스타의 삶 6 ---------- */
  { id: "ballonweight", emoji: "🏅", title: T("バロンドールの重み", "The weight of the Ballon d'Or"), cd: 40,
    when: (S) => isPro(S) && S.career.ballon > 0,
    text: () => T("ゴールのない日は「本当にバロンドール受賞者？」と真っ先に言われます。求められるレベルが変わりました。", "On a quiet day, the first thing people ask is \"Didn't you win the Ballon d'Or?\" The bar has moved."),
    choices: [
      { label: T("🔥 また獲ると宣言する", "🔥 Promise another one"), hint: T("名声大きく↑ 監督の信頼↓", "Fame↑↑ Trust↓"), fx: (S) => joinFx(addFame(S, 15), tr(S, -5)) },
      { label: T("🧘 数日静かに過ごす", "🧘 Lie low for a few days"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 15), addFame(S, -5)) },
      { label: T("🏋️ 練習量を増やす", "🏋️ Train harder"), hint: T("次の練習1.5倍 コンディション↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -12)) },
    ] },
  { id: "docu", emoji: "🎥", title: T("ドキュメンタリー撮影の依頼", "A documentary offer"), cd: 40,
    when: (S) => isPro(S) && S.fame >= 150,
    text: (S) => T(`${S.name}の1シーズンをドキュメンタリーにしたいそうです。カメラはどこまで入れますか？`, `A crew wants to film a season in the life of ${S.name}. How close do the cameras get?`),
    choices: [
      { label: T("🚪 ロッカールームまで公開", "🚪 Open the dressing room"), hint: T("名声大きく↑ 💰↑ 監督の信頼↓", "Fame↑↑ 💰↑ Trust↓"), fx: (S) => joinFx(addFame(S, 18), payN(S, 2), tr(S, -7)) },
      { label: T("⚽ 練習シーンだけ", "⚽ Training only"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("🙅 断る", "🙅 Turn it down"), hint: T("調子↑ 名声↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
    ] },
  { id: "numberask", emoji: "👕", title: T("背番号を譲ってほしい後輩", "A kid wants your number"), cd: 35,
    when: (S) => inSeason(S) && S.age >= 24 && S.fame >= 60,
    text: (S) => T(`19歳の後輩がもじもじしながら言います。「いつか${S.look.number}番、僕に譲ってもらえませんか？」`, `A 19-year-old teammate mumbles, "Could I have your number ${S.look.number} someday?"`),
    choices: [
      { label: T("🤝 いつか必ず譲るよ", "🤝 One day, it's yours"), hint: T("監督の信頼↑ 調子↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("😏 実力で奪ってみな", "😏 Come and take it"), hint: T("次の練習1.4倍 監督の信頼↓", "Next training x1.4 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.4), tr(S, -3)) },
      { label: T("🏃 じゃあ一緒に練習しよう", "🏃 Then train with me"), hint: T("監督の信頼↑ 名声↑ コンディション↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 4), addFame(S, 3), addCond(S, -9)) },
    ] },
  { id: "statue", emoji: "🗿", title: T("スタジアム前の銅像", "A statue outside the ground"), once: true,
    when: (S) => isPro(S) && S.fame >= 400 && clubSeasons(S) >= 2 && canPay(S, 4),
    text: (S) => T(`${S.pro.club}のファンがお金を出し合って銅像を建ててくれるそうです。顔はちょっと似ていませんが。`, `${S.pro.club} fans raised money for a statue of you. The face isn't quite right, though.`),
    choices: [
      { label: T("🎤 除幕式であいさつする", "🎤 Speak at the unveiling"), hint: T("名声大きく↑ コンディション↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 20), addCond(S, -10)) },
      { label: T("⚽ 子ども用グラウンドを作ろう", "⚽ Build a youth pitch instead"), hint: T("💰↓ 監督の信頼↑ 名声↑", "💰↓ Trust↑ Fame↑"), fx: (S) => joinFx(payN(S, -4), tr(S, 5), addFame(S, 12)) },
      { label: T("🙏 引退してからにしてください", "🙏 Wait until I retire"), hint: T("調子↑ 名声↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -5)) },
    ] },
  { id: "paparazzi", emoji: "📸", title: T("家の前のパパラッチ", "Paparazzi at the door"), cd: 30,
    when: (S) => isPro(S) && S.fame >= 120 && canPay(S, 2),
    text: () => T("休みの日の朝、家の前にカメラが3台。ゴミ出しに行くのもひと苦労です。", "It's your day off, and there are three cameras outside. Even taking out the bin is a story."),
    choices: [
      { label: T("👋 笑顔でポーズ", "👋 Smile and pose"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("😠 やめてくれと抗議する", "😠 Tell them to stop"), hint: T("調子↑ 名声↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -7)) },
      { label: T("🏨 静かな宿に移る", "🏨 Move somewhere quiet"), hint: T("💰↓ コンディション大きく↑", "💰↓ Cond↑↑"), fx: (S) => joinFx(payN(S, -2), addCond(S, 16)) },
    ] },
  { id: "idol", emoji: "🌟", title: T("引退した憧れの選手と対面", "Meeting your childhood idol"), cd: 45,
    when: (S) => isPro(S) && S.fame >= 80,
    text: (S) => T(`子どものころ壁に貼っていたポスターの選手が目の前にいます。「最近、君の試合を見ているよ。」`, `The player from the poster on your childhood wall is right here. "I've been watching your games."`),
    choices: [
      { label: T("🌙 夜遅くまで助言を聞く", "🌙 Talk late into the night"), hint: T("得意能力の熟練度↑ コンディション↓", "Main mastery↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addCond(S, -12)) },
      { label: T("🤳 写真を撮って投稿する", "🤳 Post a photo together"), hint: T("名声↑ 監督の信頼↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, -3)) },
      { label: T("⚽ 一緒にボールを蹴ってもらう", "⚽ Ask for a kickabout"), hint: T("調子↑ コンディション↓", "Form↑ Cond↓"), fx: (S) => joinFx(addForm(S, 1), addCond(S, -7)) },
    ] },
  /* ---------- 라커룸 5 ---------- */
  { id: "newrival", emoji: "🥊", title: T("新たなポジション争い", "New competition"), cd: 30,
    when: (S) => inSeason(S, 1),
    text: (S) => T(`${POS[S.pos].name}に新しい選手が来ました。初練習から動きがキレキレです。`, `A new ${POS[S.pos].name} has arrived, and looks sharp from the first session.`),
    choices: [
      { label: T("💪 練習の強度を上げる", "💪 Step up your training"), hint: T("次の練習1.5倍 コンディション↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -10)) },
      { label: T("🤝 まずなじめるよう手伝う", "🤝 Help them settle in"), hint: T("監督の信頼↑ 調子↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("🎤「レギュラーは僕です」", "🎤 \"The spot is mine\""), hint: T("名声↑ 監督の信頼↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 7), tr(S, -4)) },
    ] },
  { id: "capcoach", emoji: "⚡", title: T("キャプテンと監督の対立", "Captain versus coach"), cd: 40,
    when: (S) => inSeason(S, 4),
    text: () => T("戦術をめぐって、キャプテンと監督が激しくぶつかりました。2人とも意見を求めてきます。", "The captain and the coach clash over tactics. Both ask what you think."),
    choices: [
      { label: T("🧢 キャプテンの側につく", "🧢 Back the captain"), hint: T("調子↑ 監督の信頼大きく↓", "Form↑ Trust↓↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -8)) },
      { label: T("📋 監督の側につく", "📋 Back the coach"), hint: T("監督の信頼大きく↑ 調子↓", "Trust↑↑ Form↓"), fx: (S) => joinFx(tr(S, 8), addForm(S, -1)) },
      { label: T("🕊️ 2人で話す場をつくる", "🕊️ Sit them down together"), hint: T("監督の信頼↑ 名声↑ コンディション↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 3), addFame(S, 4), addCond(S, -10)) },
    ] },
  { id: "foreignmate", emoji: "🌏", title: T("言葉が通じない新チームメイト", "A teammate lost in translation"), cd: 35,
    when: (S) => inSeason(S) && clubSeasons(S) >= 1 && canPay(S, 1),
    text: () => T("外国から来たチームメイトが、食堂のメニューの前でずっと立ち止まっています。知っている言葉はまだあいさつだけです。", "A teammate from abroad has been staring at the canteen menu for ages. Hello is the only word they know."),
    choices: [
      { label: T("🗣️ 通訳を買って出る", "🗣️ Be their interpreter"), hint: T("監督の信頼↑ コンディション↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -7)) },
      { label: T("🍲 家に招いてごちそうする", "🍲 Cook dinner at home"), hint: T("💰↓ 調子↑", "💰↓ Form↑"), fx: (S) => joinFx(payN(S, -1), addForm(S, 1)) },
      { label: T("📞 クラブスタッフに任せる", "📞 Leave it to the staff"), hint: T("コンディション↑ 監督の信頼↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 7), tr(S, -2)) },
    ] },
  { id: "tacticsay", emoji: "🧠", title: T("戦術会議で手を挙げる", "Speaking up in the tactics room"), cd: 28,
    when: (S) => inSeason(S),
    text: (S) => T(`監督の新戦術、${POS[S.pos].name}のところがどうも空いて見えます。会議室は静かです。`, `In the coach's new plan, the ${POS[S.pos].name} spot keeps looking exposed. The room is silent.`),
    choices: [
      { label: T("🙋 手を挙げて言う", "🙋 Raise your hand"), hint: T("賭け：監督の信頼大きく↑ または↓", "Gamble: Trust↑↑ or ↓"), fx: (S) => Math.random() < .55 ? T("監督がうなずきました。", "The coach nods. ") + tr(S, 9) : T("会議室が凍りつきました。", "The room goes cold. ") + tr(S, -7) },
      { label: T("📝 夜のうちにまとめて渡す", "📝 Write it up overnight"), hint: T("監督の信頼↑ コンディション↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -9)) },
      { label: T("⚽ ピッチで自分がカバーする", "⚽ Fix it yourself on the pitch"), hint: T("調子↑ 監督の信頼↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  { id: "kidmistake", emoji: "🧤", title: T("若手の痛恨のミス", "A young teammate's costly mistake"), cd: 32,
    when: (S) => inSeason(S) && S.age >= 22,
    text: () => T("最年少の選手のパスミスから失点しました。うつむく彼のもとへ記者が押し寄せます。", "The youngest player's stray pass cost a goal. Reporters close in as he hangs his head."),
    choices: [
      { label: T("🛡️「自分の責任です」", "🛡️ \"That one's on me\""), hint: T("監督の信頼大きく↑ 名声↓", "Trust↑↑ Fame↓"), fx: (S) => joinFx(tr(S, 8), addFame(S, -5)) },
      { label: T("🏃 居残りで一緒に練習する", "🏃 Stay late and practise"), hint: T("監督の信頼↑ コンディション↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -8)) },
      { label: T("🧊 プロなら乗り越えないと", "🧊 A pro has to handle it"), hint: T("次の練習1.3倍 監督の信頼↓", "Next training x1.3 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.3), tr(S, -4)) },
    ] },
  /* ---------- 경기 상황 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "penrow", emoji: "🥅", title: T("PKは誰が蹴る？", "Who takes the penalty?"), cd: 30,
    when: (S) => inSeason(S) && S.pos !== "df",
    text: () => T("前の試合のPKで、チームメイトとボールを取り合ってしまいました。監督がキッカーを決めようと言っています。", "You and a teammate both grabbed the ball for a penalty last game. The coach wants it settled."),
    choices: [
      { label: T("🎯 練習場で勝負する", "🎯 Settle it in training"), hint: T("賭け：調子↑ 名声↑ または調子↓", "Gamble: Form↑ Fame↑ or Form↓"), fx: (S) => Math.random() < .35 + S.stats.sho / 300 ? joinFx(T("5本すべて成功！", "Five out of five!"), addForm(S, 1), addFame(S, 5)) : joinFx(T("最後の1本がポストに当たりました", "The last one hit the post"), addForm(S, -1)) },
      { label: T("🤲 チームメイトに譲る", "🤲 Let them have it"), hint: T("監督の信頼↑ 名声↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -4)) },
      { label: T("🗣️ 自分が蹴ると譲らない", "🗣️ Insist it's yours"), hint: T("名声↑ 監督の信頼↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 8), tr(S, -6)) },
    ] },
  { id: "exclub", emoji: "🏚️", title: T("古巣との対戦", "Facing your old club"), cd: 12,
    when: (S) => { const o = nextOpp(S); return !!o && o !== S.pro.club && (S.career.clubs || []).includes(o); },
    text: (S) => T(`次の相手はかつて所属した${nextOpp(S)}。ファンは今でもあなたの応援歌を覚えているそうです。`, `Next up is your old club, ${nextOpp(S)}. The fans there still remember your song.`),
    choices: [
      { label: T("🙏 ゴールを決めても静かに", "🙏 No celebration if I score"), hint: T("名声↑ 監督の信頼↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 9), tr(S, -3)) },
      { label: T("🔥 手放したことを後悔させる", "🔥 Make them regret it"), hint: T("調子↑ 名声↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -6)) },
      { label: T("🍽️ 元チームメイトと夕食", "🍽️ Dinner with old teammates"), hint: T("コンディション↑ 監督の信頼↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 12), tr(S, -4)) },
    ] },
  { id: "awayboo", emoji: "📢", title: T("敵地のブーイング", "Booed on the road"), cd: 25,
    when: (S) => inSeason(S, 1) && S.fame >= 80 && !!S.pro.home && S.pro.home[S.pro.round] === false,
    text: (S) => T(`${nextOpp(S)}とのアウェー戦。バスを降りた瞬間、名指しのブーイングが降り注ぎました。有名になった証拠かも。`, `Away at ${nextOpp(S)}. The boos start as you step off the bus, with your name in them. Fame, apparently.`),
    choices: [
      { label: T("👂 耳に手を当ててみせる", "👂 Cup your ear"), hint: T("名声↑ 監督の信頼↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 10), tr(S, -5)) },
      { label: T("🎧 イヤホンで集中する", "🎧 Headphones on, focus"), hint: T("調子↑ 名声↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
      { label: T("👋 笑って手を振る", "👋 Wave with a smile"), hint: T("賭け：名声↑ または調子↓", "Gamble: Fame↑ or Form↓"), fx: (S) => Math.random() < .6 ? T("何人かが笑って手を振り返しました。", "A few of them laugh and wave back. ") + addFame(S, 9) : T("ブーイングが倍になりました。", "The boos double. ") + addForm(S, -1) },
    ] },
  /* ---------- 돈과 이적 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "investdinner", emoji: "🍷", title: T("投資家からの夕食の誘い", "Dinner with the investor"), cd: 35,
    when: (S) => inSeason(S, 1) && (S.fame >= 250 || !!(S.contract && S.contract.big)),
    text: (S) => T(`${S.pro.club}に大金を出した投資家が夕食に誘ってきました。「必要なものがあれば言ってください。」`, `The investor behind ${S.pro.club} invites you to dinner. "Tell me what you need."`),
    choices: [
      { label: T("🥂 投資イベントにも出る", "🥂 Appear at the investor's event"), hint: T("💰↑ 名声↑ コンディション↓ 監督の信頼↓", "💰↑ Fame↑ Cond↓ Trust↓"), fx: (S) => joinFx(payN(S, 2), addFame(S, 5), addCond(S, -10), tr(S, -3)) },
      { label: T("🏟️ 練習場の改修をお願いする", "🏟️ Ask for a better training ground"), hint: T("監督の信頼↑ 名声↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, -4)) },
      { label: T("🛌 丁重に断って休む", "🛌 Decline and rest"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -4)) },
    ] },
  { id: "agentplan", emoji: "🗂️", title: T("代理人の契約更新プラン", "Your agent's contract plan"), cd: 34,
    when: (S) => inSeason(S, 5) && G("agent") > 0 && !!S.contract && S.contract.club === S.pro.club && S.contract.years <= 2,
    text: (S) => T(`代理人が書類を広げます。「契約は残り${S.contract.years}年。今から作戦を立てましょう。」`, `Your agent spreads out the papers. "Years left on the deal: ${S.contract.years}. We should start planning now."`),
    choices: [
      { label: T("📰 移籍のうわさを流す", "📰 Leak a transfer rumour"), hint: T("移籍志願、監督の信頼↓", "Wants a move, Trust↓"), fx: (S) => { S.flags.wantMove = true; return joinFx(tr(S, -7), T("移籍市場でのオファーが少し増えます", "A few more offers next window")); } },
      { label: T("🏠 残りたい気持ちを先に伝える", "🏠 Tell the club you want to stay"), hint: T("契約更新に有利、名声↓", "Better renewal odds, Fame↓"), fx: (S) => { S.flags.renewWill = true; return joinFx(T("契約更新の交渉が少し有利になります", "Renewal talks get a little easier"), addFame(S, -5)); } },
      { label: T("⚽ 結果で価値を上げる", "⚽ Raise your price on the pitch"), hint: T("次の練習1.4倍 コンディション↓", "Next training x1.4 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.4), addCond(S, -9)) },
    ] },
  /* ---------- 이어지는 이야기 4: 몇 달 전 고른 답이 돌아와요 ---------- */
  { id: "st_junior", emoji: "🌱", title: T("あのときの後輩", "That young teammate"),
    when: (S) => memDue(S, "junior"),
    text: (S) => warm(S, "junior") ? T("数か月前に面倒を見た後輩がプロ初ゴールを決め、こちらを指さしました。試合後、ユニフォームを持って来てくれました。", "The young teammate you looked after months ago scored his first goal and pointed at you. Now he's here with the shirt.") : T("数か月前に冷たくした後輩が絶好調です。インタビューで「あの言葉が刺激になった」と話したそうです。", "The young teammate you were cold to months ago is flying. \"Those words drove me on,\" he told reporters."),
    choices: (S) => warm(S, "junior") ? [
      { label: T("🖼️ ユニフォームを部屋に飾る", "🖼️ Hang the shirt at home"), hint: T("調子大きく↑ 名声↓", "Form↑↑ Fame↓"), fx: (S) => joinFx(addForm(S, 2), addFame(S, -3)) },
      { label: T("📣 クラブ公式でほめる", "📣 Praise him on the club channel"), hint: T("名声大きく↑ 監督の信頼↑ コンディション↓", "Fame↑↑ Trust↑ Cond↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, 4), addCond(S, -5)) },
    ] : [
      { label: T("🙇 あのときはごめんと伝える", "🙇 Say sorry for back then"), hint: T("監督の信頼↑ 調子↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 6), addForm(S, -1)) },
      { label: T("🔥 こっちも負けられない", "🔥 I can't lose to him"), hint: T("次の練習1.5倍 監督の信頼↓", "Next training x1.5 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.5), tr(S, -4)) },
    ] },
  { id: "st_press", emoji: "🗞️", title: T("あのときの記者", "That reporter again"),
    when: (S) => memDue(S, "press"),
    text: (S) => warm(S, "press") ? T("数か月前に笑顔で迎えた記者から連絡です。「よくないうわさが出ています。先に話す機会を差し上げますよ。」", "The reporter you were kind to months ago calls. \"There's a nasty rumour going round. I'll let you speak first.\"") : T("数か月前に追い返した記者が「高慢なスター」という記事を出しました。コメントがどんどん増えています。", "The reporter you turned away months ago ran a piece titled \"The arrogant star\". The comments are piling up."),
    choices: (S) => warm(S, "press") ? [
      { label: T("🎙️ 正直にすべて話す", "🎙️ Tell the whole story"), hint: T("名声大きく↑ コンディション↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 15), addCond(S, -6)) },
      { label: T("🤫 静かに収めてもらう", "🤫 Ask to keep it quiet"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 14), addFame(S, -3)) },
    ] : [
      { label: T("☕ 直接会って話す", "☕ Meet and clear the air"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 5), addCond(S, -10)) },
      { label: T("🙉 読まずに練習する", "🙉 Don't read it, just train"), hint: T("次の練習1.4倍 名声↓", "Next training x1.4 Fame↓"), fx: (S) => joinFx(setBuff(S, 1.4), addFame(S, -10)) },
    ] },
  { id: "st_rival", emoji: "⚔️", title: T("ライバルが覚えていること", "What your rival remembers"),
    when: (S) => memDue(S, "rival"),
    text: (S) => warm(S, "rival") ? T(`${R(S)}からメッセージが来ました。「数か月前はありがとう。今度は俺が練習相手になるよ。」`, `A message from ${R(S)}: "Thanks for what you did months ago. My turn to be your training partner."`) : T(`${R(S)}のインタビューが出ました。「あのとき冷たくされたことは忘れていない。ピッチで返す。」`, `${R(S)} gave an interview: "I haven't forgotten being brushed off. I'll pay it back on the pitch."`),
    choices: (S) => warm(S, "rival") ? [
      { label: T("🏃 明け方まで勝負する", "🏃 Go at it until dawn"), hint: T("得意能力の熟練度↑ 関係↑ コンディション↓", "Main mastery↑ Rivalry↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addRel(S, 8), addCond(S, -14)) },
      { label: T("😄 気持ちだけもらっておく", "😄 I'll take the thought"), hint: T("コンディション↑ 関係↓", "Cond↑ Rivalry↓"), fx: (S) => joinFx(addCond(S, 10), addRel(S, -4)) },
    ] : [
      { label: T("🤝 先に謝る", "🤝 Apologise first"), hint: T("関係大きく↑ 調子↓", "Rivalry↑↑ Form↓"), fx: (S) => joinFx(addRel(S, 20), addForm(S, -1)) },
      { label: T("🔥「いつでも来い」", "🔥 \"Anytime\""), hint: T("名声↑ 調子↑ 関係大きく↓", "Fame↑ Form↑ Rivalry↓↓"), fx: (S) => joinFx(addFame(S, 6), addForm(S, 1), addRel(S, -18)) },
    ] },
  { id: "st_invest", emoji: "☕", title: T("カフェの友人が戻ってきた", "The cafe friend returns"),
    when: (S) => memDue(S, "invest") && canPay(S, 5),
    text: (S) => warm(S, "invest") ? T("数か月前に出資した友人が訪ねてきました。「信じてくれたこと、忘れてないよ。今度はサッカーカフェなんだ。」", "The friend you backed months ago is here. \"I never forgot that you believed in me. This time it's a football cafe.\"") : T("数か月前に断った友人が、別のところで資金を集めて店を出しました。開店祝いの招待状が届いています。", "The friend you turned down months ago found the money elsewhere. An invitation to the opening arrives."),
    choices: (S) => warm(S, "invest") ? [
      { label: T("💸 もう一度出資する", "💸 Invest once more"), hint: T("賭け：💰大きく↑ または↓", "Gamble: 💰↑↑ or ↓"), fx: (S) => Math.random() < .5 ? T("行列のできる店になりました。", "There's a queue out the door. ") + payN(S, 6) : T("3か月で閉店しました。", "It closed within three months. ") + payN(S, -5) },
      { label: T("🎁 お金の代わりにサイン入りユニフォーム", "🎁 Give a signed shirt instead"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -4)) },
    ] : [
      { label: T("💐 大きな花輪を持っていく", "💐 Turn up with a big bouquet"), hint: T("💰↓ 名声↑ 調子↑", "💰↓ Fame↑ Form↑"), fx: (S) => joinFx(payN(S, -2), addFame(S, 7), addForm(S, 1)) },
      { label: T("📱 お祝いメッセージだけ送る", "📱 Just send a message"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 8), addFame(S, -3)) },
    ] },
);

/* 상황에 딱 맞을 때 먼저 나오는 이벤트 (events.js의 PRI에 더해요) */
const PRI_MORE = ["st_junior", "st_press", "st_rival", "st_invest", "exclub", "ballonweight", "statue"];
/* 단순 반응이라 최근 8개 안에 나왔으면 쉬어도 되는 신호 이벤트.
 * 계약, 부상, 대표팀, 이적처럼 진행에 영향을 주는 신호는 그대로 떠요 */
const SIG_FLAVOR = new Set(["superb", "awful", "winning4", "losing3", "titlerace", "rivalhattrick", "hattrick", "winnergoal", "drought"]);

Object.assign(SIG_EVENTS, {
  winnergoal: { emoji: "🌅", title: T("決勝ゴールの翌日", "The morning after the winner"), text: (S, d) => T(`${d.opp}戦の決勝ゴールの映像が一晩中流れていました。朝から電話が鳴りやみません。`, `Clips of your winner against ${d.opp} ran all night. The phone hasn't stopped since breakfast.`),
    choices: [
      { label: T("📺 朝の番組に出る", "📺 Go on breakfast TV"), hint: T("名声↑ コンディション↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -8)) },
      { label: T("📵 電話を切って回復する", "📵 Phone off, recover"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -3)) },
      { label: T("🎞️ 外した場面から見直す", "🎞️ Rewatch the chances you missed"), hint: T("次の練習1.4倍 調子↓", "Next training x1.4 Form↓"), fx: (S) => joinFx(setBuff(S, 1.4), addForm(S, -1)) },
    ] },
  drought: { emoji: "🏜️", title: T("ゴール日照り", "Goal drought"), text: (S, d) => T(`${d.n}試合ゴールがありません。ゴールがどんどん小さく見えてきます。`, `No goal in ${d.n} games. The net looks smaller every week.`),
    choices: [
      { label: T("🎯 居残りでシュート数百本", "🎯 Hundreds of extra shots"), hint: T("シュートの熟練度↑ コンディション大きく↓", "Shooting mastery↑ Cond↓↓"), fx: (S) => joinFx(mastLine("sho", 5), addCond(S, -14)) },
      { label: T("🅰️ 味方を生かす", "🅰️ Play for your teammates"), hint: T("監督の信頼↑ 名声↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -5)) },
      { label: T("🏖️ 1日サッカーを忘れる", "🏖️ Forget football for a day"), hint: T("調子↑ 監督の信頼↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  bigfans: { emoji: "💌", title: T("大型オファーを断ったあと", "After turning down the money"), text: (S, d) => T(`${d.club}の大型オファーを断ったと知り、${S.pro.club}のファンが練習場の前に横断幕を掲げました。`, `Word is out that you turned down ${d.club}'s huge offer. ${S.pro.club} fans hang a banner at the training ground.`),
    choices: [
      { label: T("🎽「僕のチームはここです」", "🎽 \"This is my club\""), hint: T("名声大きく↑ 調子↓（プレッシャー）", "Fame↑↑ Form↓ (pressure)"), fx: (S) => joinFx(addFame(S, 14), addForm(S, -1)) },
      { label: T("🏆「優勝するために残りました」", "🏆 \"I stayed to win\""), hint: T("監督の信頼↑ コンディション↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 7), addCond(S, -8)) },
      { label: T("😏「オファーはまた来るでしょう」", "😏 \"There will be more offers\""), hint: T("調子↑ 監督の信頼↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -6)) },
    ] },
  bigfirst: { emoji: "💎", title: T("大型移籍後の初練習", "First session after the big move"), text: (S) => T(`${S.pro.club}の練習場はカメラだらけ。チームメイトが笑いながら言います。「その値段の働き、見せてもらおうか。」`, `Cameras line the ${S.pro.club} training ground. A teammate grins: "Let's see if you're worth it."`),
    choices: [
      { label: T("✨ 初日から全力で走る", "✨ Go flat out on day one"), hint: T("監督の信頼↑ 名声↑ コンディション大きく↓", "Trust↑ Fame↑ Cond↓↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, 5), addCond(S, -15)) },
      { label: T("🍖 全員にごちそうする", "🍖 Buy everyone dinner"), hint: T("💰↓ 調子↑ 監督の信頼↑", "💰↓ Form↑ Trust↑"), fx: (S) => joinFx(payN(S, -2), addForm(S, 1), tr(S, 3)) },
      { label: T("🧊 じっくり体を作る", "🧊 Ease into it"), hint: T("コンディション↑ 名声↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -6)) },
    ] },
});
