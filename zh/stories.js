/* 더 윙어 2 - 선택지 이벤트 추가분 (v2.15.0)
 * 새 이벤트 24개 · 자주 나오는 이벤트의 다른 문구 · 최근 이벤트 기록 · 앞선 답을 기억하는 이야기
 * 선택지마다 얻는 것과 잃는 것을 함께 둬요. 저장에는 evr(최근 8개), evc(본 횟수), mem(기억)만 더해요 */
"use strict";

/* 수당 n경기치 돈 */
const payN = (S, n) => { const v = Math.round(payRef() * Math.abs(n)); S.money = Math.max(0, S.money + (n < 0 ? -v : v)); return `💰 ${n < 0 ? "-" : "+"}${fmtMoney(v)}`; };
const canPay = (S, n) => S.money >= payRef() * n;
const setBuff = (S, v) => { S.buff = Math.max(S.buff || 1, v); return T(`下次训练${v}倍`, `Next training x${v}`); };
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
    (S, d) => T(`评分${d.r}。解说员盛赞你是“目前联赛最好的${POS[S.pos].name}”。各家电视台都想采访你。`, `Rated ${d.r}. The pundit called you "the best ${POS[S.pos].name} in the league right now". Every station wants a word.`),
    (S, d) => S.age >= 30 ? T(`评分${d.r}！“${S.age}岁重回巅峰”登上了头版。`, `Rated ${d.r}! "A second prime at ${S.age}," reads the front page.`) : T(`评分${d.r}！“${S.age}岁主宰比赛”登上了头版。`, `Rated ${d.r}! "At ${S.age}, running the whole show," reads the front page.`),
  ],
  winning4: [
    (S) => T(`四连胜，排名第${myRank()}。更衣室的音乐越放越响，听说有人已经订好了烤肉店。`, `Four in a row and ${myRank()}th in the table. The dressing-room speaker keeps getting louder, and someone booked a grill house.`),
    (S) => S.age >= 28 ? T(`四连胜！年轻队友们两眼放光：“前辈请客，对吧？”`, `Four straight wins! The young lads look at you: "Dinner's on you, right?"`) : T(`四连胜！老将们搂住你的肩膀：“小子，今天可不许溜。”`, `Four straight wins! The veterans throw an arm around you: "No skipping tonight, kid."`),
  ],
  national: [
    (S, d) => T(`国家队主教练亲自打来电话：“${POS[S.pos].name}这个位置需要你。”（${d.xi ? "首发" : "替补名单"}）对手是${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}。`, `The national coach called in person: "I need you at ${POS[S.pos].name}." (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}.`),
    (S, d) => T(`俱乐部赛程正紧，国家队名单公布了。（${d.xi ? "首发" : "替补名单"}）对手是${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}，你至今为国家队出场${S.career.caps || 0}次。`, `The club schedule is packed, and the national squad is out. (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}. Your caps so far: ${S.career.caps || 0}.`),
  ],
  awful: [
    (S, d) => T(`评分${d.r}。大巴里一片安静。打开手机，最先看到的评论是“${POS[S.pos].name}是漏洞”。`, `Rated ${d.r}. The bus is silent. You open your phone: "${POS[S.pos].name} was the weak link."`),
    (S, d) => S.age >= 30 ? T(`评分${d.r}。记者席传来一句：“是不是年纪到了？”`, `Rated ${d.r}. From the press box: "Is age catching up?"`) : T(`评分${d.r}。助教默默收起换人牌。今天的比赛在脑海里一遍遍重播。`, `Rated ${d.r}. The assistant quietly packs away the sub board. The match keeps replaying in your head.`),
  ],
  titlerace: [
    (S, d) => T(`目前第${d.rank}，分差${d.gap}分。有人在训练场墙上用大字写下了剩余场次。`, `You're ${d.rank}th, ${d.gap} points in it. Someone wrote the games left in big numbers on the training-ground wall.`),
    (S, d) => T(`${S.pro.club}的球迷一大早就聚在训练场外。第${d.rank}，分差${d.gap}分。大家聊的全是夺冠。`, `${S.pro.club} fans gather at the training ground before dawn. ${d.rank}th, ${d.gap} points in it. All they talk about is the title.`),
  ],
  newclub: [
    (S) => T(`推开${S.pro.club}更衣室的门，所有人都看了过来。${POS[S.pos].name}那排衣架上贴着你的名字。`, `Every head turns as you open the ${S.pro.club} dressing room. Your name is on a peg among the other ${POS[S.pos].name} options.`),
    (S) => S.age >= 28 ? T(`来到${S.pro.club}的第一周。也许是对${S.age}岁老将期待太高，大家都不太说话。`, `First week at ${S.pro.club}. They expect a lot from a ${S.age}-year-old veteran, and nobody says much.`) : T(`来到${S.pro.club}的第一周。你迷了路，差点没赶上训练。`, `First week at ${S.pro.club}. You got lost and barely made training on time.`),
  ],
  losing3: [
    (S) => T(`三连败，排名第${myRank()}。队长关上门说：“今天大家都说实话吧。”`, `Three losses in a row, ${myRank()}th now. The captain shuts the door: "Let's all be honest today."`),
    () => T("三连败。食堂里没人开玩笑，教练办公室的灯亮到深夜。", "Three losses in a row. Nobody jokes at lunch, and the coach's light stays on late."),
  ],
  homesick: [
    (S) => (S.flags.hsClub = S.pro.club, T("挂断视频电话，屋里格外安静。冰箱里只有水和鸡蛋。", "The video call ends and the flat feels too quiet. There's only water and eggs in the fridge.")),
    (S) => (S.flags.hsClub = S.pro.club, S.age <= 23 ? T(`${S.age}岁，陌生的城市。休息日还没有可以联系的人。`, `${S.age} years old in a strange city, and nobody to call on a day off yet.`) : T("老家的朋友们发了合照。你总忍不住去看那个缺了自己的位置。", "Friends back home posted a group photo. You keep noticing the gap where you'd be.")),
  ],
  contractlast: [
    (S) => T(`${S.pro.club}的总监请你喝咖啡：“合同到本赛季为止，你知道吧？想听听你的真心话。”`, `The ${S.pro.club} director offers coffee. "Your deal ends this season. Tell me honestly, what are you thinking?"`),
    (S) => S.age >= 30 ? T(`合同只剩一个赛季。你已经${S.age}岁，下一份合同得更慎重。`, `One season left. At ${S.age}, the next contract needs careful thought.`) : T("合同只剩一个赛季。球迷递来的不是签名本，而是写着“留下来吧”的纸。", "One season left. Fans hold out signs that say \"Please stay\" instead of asking for autographs."),
  ],
  cupfinal: [
    (S, d) => T(`明天就是${d.cup}决赛。酒店窗外传来${S.pro.club}的助威歌。`, `The ${d.cup} final is tomorrow. You can hear ${S.pro.club} songs outside the hotel window.`),
    (S, d) => T(`${d.cup}决赛前一天。教练最后敲了敲战术板上${POS[S.pos].name}的位置。`, `The night before the ${d.cup} final. The coach taps the ${POS[S.pos].name} spot on the board one last time.`),
  ],
};

EVENTS.push(
  /* ---------- 스타의 삶 6 ---------- */
  { id: "ballonweight", emoji: "🏅", title: T("金球奖的重量", "The weight of the Ballon d'Or"), cd: 40,
    when: (S) => isPro(S) && S.career.ballon > 0,
    text: () => T("只要没进球，就会有人说“这真是金球奖得主？”大家的标准变高了。", "On a quiet day, the first thing people ask is \"Didn't you win the Ballon d'Or?\" The bar has moved."),
    choices: [
      { label: T("🔥 宣布还要再拿一次", "🔥 Promise another one"), hint: T("名气大幅↑ 教练信任↓", "Fame↑↑ Trust↓"), fx: (S) => joinFx(addFame(S, 15), tr(S, -5)) },
      { label: T("🧘 低调几天", "🧘 Lie low for a few days"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 15), addFame(S, -5)) },
      { label: T("🏋️ 加大训练量", "🏋️ Train harder"), hint: T("下次训练1.5倍 状态↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -12)) },
    ] },
  { id: "docu", emoji: "🎥", title: T("纪录片拍摄邀请", "A documentary offer"), cd: 40,
    when: (S) => isPro(S) && S.fame >= 150,
    text: (S) => T(`制作团队想拍下${S.name}的一个赛季。让镜头跟到哪一步？`, `A crew wants to film a season in the life of ${S.name}. How close do the cameras get?`),
    choices: [
      { label: T("🚪 连更衣室也公开", "🚪 Open the dressing room"), hint: T("名气大幅↑ 💰↑ 教练信任↓", "Fame↑↑ 💰↑ Trust↓"), fx: (S) => joinFx(addFame(S, 18), payN(S, 2), tr(S, -7)) },
      { label: T("⚽ 只拍训练", "⚽ Training only"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("🙅 拒绝", "🙅 Turn it down"), hint: T("手感↑ 名气↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
    ] },
  { id: "numberask", emoji: "👕", title: T("想继承你号码的后辈", "A kid wants your number"), cd: 35,
    when: (S) => inSeason(S) && S.age >= 24 && S.fame >= 60,
    text: (S) => T(`19岁的后辈支支吾吾地说：“以后${S.look.number}号能传给我吗？”`, `A 19-year-old teammate mumbles, "Could I have your number ${S.look.number} someday?"`),
    choices: [
      { label: T("🤝 总有一天会传给你", "🤝 One day, it's yours"), hint: T("教练信任↑ 手感↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("😏 凭实力来拿", "😏 Come and take it"), hint: T("下次训练1.4倍 教练信任↓", "Next training x1.4 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.4), tr(S, -3)) },
      { label: T("🏃 那就一起训练吧", "🏃 Then train with me"), hint: T("教练信任↑ 名气↑ 状态↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 4), addFame(S, 3), addCond(S, -9)) },
    ] },
  { id: "statue", emoji: "🗿", title: T("球场前的雕像", "A statue outside the ground"), once: true,
    when: (S) => isPro(S) && S.fame >= 400 && clubSeasons(S) >= 2 && canPay(S, 4),
    text: (S) => T(`${S.pro.club}的球迷凑钱要给你立雕像。就是脸不太像。`, `${S.pro.club} fans raised money for a statue of you. The face isn't quite right, though.`),
    choices: [
      { label: T("🎤 在揭幕仪式上致辞", "🎤 Speak at the unveiling"), hint: T("名气大幅↑ 状态↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 20), addCond(S, -10)) },
      { label: T("⚽ 改建一座青少年球场", "⚽ Build a youth pitch instead"), hint: T("💰↓ 教练信任↑ 名气↑", "💰↓ Trust↑ Fame↑"), fx: (S) => joinFx(payN(S, -4), tr(S, 5), addFame(S, 12)) },
      { label: T("🙏 等我退役再说吧", "🙏 Wait until I retire"), hint: T("手感↑ 名气↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -5)) },
    ] },
  { id: "paparazzi", emoji: "📸", title: T("家门口的狗仔", "Paparazzi at the door"), cd: 30,
    when: (S) => isPro(S) && S.fame >= 120 && canPay(S, 2),
    text: () => T("休息日的早晨，家门口架着三台相机。连出门倒垃圾都不容易。", "It's your day off, and there are three cameras outside. Even taking out the bin is a story."),
    choices: [
      { label: T("👋 微笑摆个姿势", "👋 Smile and pose"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("😠 要求他们停止", "😠 Tell them to stop"), hint: T("手感↑ 名气↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -7)) },
      { label: T("🏨 搬去安静的住处", "🏨 Move somewhere quiet"), hint: T("💰↓ 状态大幅↑", "💰↓ Cond↑↑"), fx: (S) => joinFx(payN(S, -2), addCond(S, 16)) },
    ] },
  { id: "idol", emoji: "🌟", title: T("与退役偶像见面", "Meeting your childhood idol"), cd: 45,
    when: (S) => isPro(S) && S.fame >= 80,
    text: (S) => T(`小时候贴在墙上的海报球星就在眼前。“你最近的比赛，我都在看。”`, `The player from the poster on your childhood wall is right here. "I've been watching your games."`),
    choices: [
      { label: T("🌙 听他指点到深夜", "🌙 Talk late into the night"), hint: T("主力熟练度↑ 状态↓", "Main mastery↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addCond(S, -12)) },
      { label: T("🤳 拍张合照发出去", "🤳 Post a photo together"), hint: T("名气↑ 教练信任↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, -3)) },
      { label: T("⚽ 请他一起踢两脚", "⚽ Ask for a kickabout"), hint: T("手感↑ 状态↓", "Form↑ Cond↓"), fx: (S) => joinFx(addForm(S, 1), addCond(S, -7)) },
    ] },
  /* ---------- 라커룸 5 ---------- */
  { id: "newrival", emoji: "🥊", title: T("新的位置竞争者", "New competition"), cd: 30,
    when: (S) => inSeason(S, 1),
    text: (S) => T(`${POS[S.pos].name}位置来了新人。第一堂训练课就身手不凡。`, `A new ${POS[S.pos].name} has arrived, and looks sharp from the first session.`),
    choices: [
      { label: T("💪 提高训练强度", "💪 Step up your training"), hint: T("下次训练1.5倍 状态↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -10)) },
      { label: T("🤝 先帮他适应", "🤝 Help them settle in"), hint: T("教练信任↑ 手感↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("🎤 “首发是我的”", "🎤 \"The spot is mine\""), hint: T("名气↑ 教练信任↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 7), tr(S, -4)) },
    ] },
  { id: "capcoach", emoji: "⚡", title: T("队长与教练的矛盾", "Captain versus coach"), cd: 40,
    when: (S) => inSeason(S, 4),
    text: () => T("队长和教练因为战术大吵一架。两个人都来问你的看法。", "The captain and the coach clash over tactics. Both ask what you think."),
    choices: [
      { label: T("🧢 站在队长一边", "🧢 Back the captain"), hint: T("手感↑ 教练信任大幅↓", "Form↑ Trust↓↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -8)) },
      { label: T("📋 站在教练一边", "📋 Back the coach"), hint: T("教练信任大幅↑ 手感↓", "Trust↑↑ Form↓"), fx: (S) => joinFx(tr(S, 8), addForm(S, -1)) },
      { label: T("🕊️ 让两人坐下来谈", "🕊️ Sit them down together"), hint: T("教练信任↑ 名气↑ 状态↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 3), addFame(S, 4), addCond(S, -10)) },
    ] },
  { id: "foreignmate", emoji: "🌏", title: T("语言不通的新队友", "A teammate lost in translation"), cd: 35,
    when: (S) => inSeason(S) && clubSeasons(S) >= 1 && canPay(S, 1),
    text: () => T("外国来的队友在食堂菜单前站了好久。他目前只会打招呼。", "A teammate from abroad has been staring at the canteen menu for ages. Hello is the only word they know."),
    choices: [
      { label: T("🗣️ 主动当翻译", "🗣️ Be their interpreter"), hint: T("教练信任↑ 状态↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -7)) },
      { label: T("🍲 请他来家里吃饭", "🍲 Cook dinner at home"), hint: T("💰↓ 手感↑", "💰↓ Form↑"), fx: (S) => joinFx(payN(S, -1), addForm(S, 1)) },
      { label: T("📞 交给俱乐部员工", "📞 Leave it to the staff"), hint: T("状态↑ 教练信任↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 7), tr(S, -2)) },
    ] },
  { id: "tacticsay", emoji: "🧠", title: T("在战术会上举手", "Speaking up in the tactics room"), cd: 28,
    when: (S) => inSeason(S),
    text: (S) => T(`教练的新战术里，${POS[S.pos].name}的位置总像是空着。会议室一片安静。`, `In the coach's new plan, the ${POS[S.pos].name} spot keeps looking exposed. The room is silent.`),
    choices: [
      { label: T("🙋 举手发言", "🙋 Raise your hand"), hint: T("赌一把：教练信任大幅↑ 或↓", "Gamble: Trust↑↑ or ↓"), fx: (S) => Math.random() < .55 ? T("教练点了点头。", "The coach nods. ") + tr(S, 9) : T("会议室的空气凝固了。", "The room goes cold. ") + tr(S, -7) },
      { label: T("📝 连夜整理好交上去", "📝 Write it up overnight"), hint: T("教练信任↑ 状态↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -9)) },
      { label: T("⚽ 在场上自己补位", "⚽ Fix it yourself on the pitch"), hint: T("手感↑ 教练信任↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  { id: "kidmistake", emoji: "🧤", title: T("年轻队友的致命失误", "A young teammate's costly mistake"), cd: 32,
    when: (S) => inSeason(S) && S.age >= 22,
    text: () => T("队里最小的球员传球失误导致丢球。记者们涌向低着头的他。", "The youngest player's stray pass cost a goal. Reporters close in as he hangs his head."),
    choices: [
      { label: T("🛡️ “责任在我”", "🛡️ \"That one's on me\""), hint: T("教练信任大幅↑ 名气↓", "Trust↑↑ Fame↓"), fx: (S) => joinFx(tr(S, 8), addFame(S, -5)) },
      { label: T("🏃 留下来陪他加练", "🏃 Stay late and practise"), hint: T("教练信任↑ 状态↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -8)) },
      { label: T("🧊 职业球员就得自己扛", "🧊 A pro has to handle it"), hint: T("下次训练1.3倍 教练信任↓", "Next training x1.3 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.3), tr(S, -4)) },
    ] },
  /* ---------- 경기 상황 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "penrow", emoji: "🥅", title: T("点球谁来罚", "Who takes the penalty?"), cd: 30,
    when: (S) => inSeason(S) && S.pos !== "df",
    text: () => T("上一场的点球，你和队友抢着抱球争执起来。教练说要定下主罚人选。", "You and a teammate both grabbed the ball for a penalty last game. The coach wants it settled."),
    choices: [
      { label: T("🎯 训练场上见分晓", "🎯 Settle it in training"), hint: T("赌一把：手感↑ 名气↑ 或手感↓", "Gamble: Form↑ Fame↑ or Form↓"), fx: (S) => Math.random() < .35 + S.stats.sho / 300 ? joinFx(T("五罚全中！", "Five out of five!"), addForm(S, 1), addFame(S, 5)) : joinFx(T("最后一球打在了门柱上", "The last one hit the post"), addForm(S, -1)) },
      { label: T("🤲 让给队友", "🤲 Let them have it"), hint: T("教练信任↑ 名气↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -4)) },
      { label: T("🗣️ 坚持自己来罚", "🗣️ Insist it's yours"), hint: T("名气↑ 教练信任↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 8), tr(S, -6)) },
    ] },
  { id: "exclub", emoji: "🏚️", title: T("对阵老东家", "Facing your old club"), cd: 12,
    when: (S) => { const o = nextOpp(S); return !!o && o !== S.pro.club && (S.career.clubs || []).includes(o); },
    text: (S) => T(`下一个对手是你曾效力的${nextOpp(S)}。听说那里的球迷还记得你的助威歌。`, `Next up is your old club, ${nextOpp(S)}. The fans there still remember your song.`),
    choices: [
      { label: T("🙏 进球也不庆祝", "🙏 No celebration if I score"), hint: T("名气↑ 教练信任↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 9), tr(S, -3)) },
      { label: T("🔥 让他们后悔放走我", "🔥 Make them regret it"), hint: T("手感↑ 名气↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -6)) },
      { label: T("🍽️ 和老队友吃晚饭", "🍽️ Dinner with old teammates"), hint: T("状态↑ 教练信任↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 12), tr(S, -4)) },
    ] },
  { id: "awayboo", emoji: "📢", title: T("客场球迷的嘘声", "Booed on the road"), cd: 25,
    when: (S) => inSeason(S, 1) && S.fame >= 80 && !!S.pro.home && S.pro.home[S.pro.round] === false,
    text: (S) => T(`客场对阵${nextOpp(S)}。刚下大巴，点名的嘘声就扑面而来。看来你真的出名了。`, `Away at ${nextOpp(S)}. The boos start as you step off the bus, with your name in them. Fame, apparently.`),
    choices: [
      { label: T("👂 把手放在耳边", "👂 Cup your ear"), hint: T("名气↑ 教练信任↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 10), tr(S, -5)) },
      { label: T("🎧 戴上耳机专注", "🎧 Headphones on, focus"), hint: T("手感↑ 名气↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
      { label: T("👋 笑着挥挥手", "👋 Wave with a smile"), hint: T("赌一把：名气↑ 或手感↓", "Gamble: Fame↑ or Form↓"), fx: (S) => Math.random() < .6 ? T("有几个人笑着挥手回应。", "A few of them laugh and wave back. ") + addFame(S, 9) : T("嘘声翻了一倍。", "The boos double. ") + addForm(S, -1) },
    ] },
  /* ---------- 돈과 이적 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "investdinner", emoji: "🍷", title: T("投资人的晚餐邀请", "Dinner with the investor"), cd: 35,
    when: (S) => inSeason(S, 1) && (S.fame >= 250 || !!(S.contract && S.contract.big)),
    text: (S) => T(`给${S.pro.club}投了大钱的投资人请你吃晚饭：“需要什么尽管说。”`, `The investor behind ${S.pro.club} invites you to dinner. "Tell me what you need."`),
    choices: [
      { label: T("🥂 一起出席投资活动", "🥂 Appear at the investor's event"), hint: T("💰↑ 名气↑ 状态↓ 教练信任↓", "💰↑ Fame↑ Cond↓ Trust↓"), fx: (S) => joinFx(payN(S, 2), addFame(S, 5), addCond(S, -10), tr(S, -3)) },
      { label: T("🏟️ 请他翻修训练场", "🏟️ Ask for a better training ground"), hint: T("教练信任↑ 名气↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, -4)) },
      { label: T("🛌 婉拒并休息", "🛌 Decline and rest"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -4)) },
    ] },
  { id: "agentplan", emoji: "🗂️", title: T("经纪人的续约策略", "Your agent's contract plan"), cd: 34,
    when: (S) => inSeason(S, 5) && G("agent") > 0 && !!S.contract && S.contract.club === S.pro.club && S.contract.years <= 2,
    text: (S) => T(`经纪人摊开文件：“合同还剩${S.contract.years}年。现在就得开始布局。”`, `Your agent spreads out the papers. "Years left on the deal: ${S.contract.years}. We should start planning now."`),
    choices: [
      { label: T("📰 悄悄放出转会传闻", "📰 Leak a transfer rumour"), hint: T("有转会意向，教练信任↓", "Wants a move, Trust↓"), fx: (S) => { S.flags.wantMove = true; return joinFx(tr(S, -7), T("转会市场上会多来一些报价", "A few more offers next window")); } },
      { label: T("🏠 先表明留队意愿", "🏠 Tell the club you want to stay"), hint: T("续约更有利，名气↓", "Better renewal odds, Fame↓"), fx: (S) => { S.flags.renewWill = true; return joinFx(T("续约谈判会稍微有利一些", "Renewal talks get a little easier"), addFame(S, -5)); } },
      { label: T("⚽ 用成绩抬高身价", "⚽ Raise your price on the pitch"), hint: T("下次训练1.4倍 状态↓", "Next training x1.4 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.4), addCond(S, -9)) },
    ] },
  /* ---------- 이어지는 이야기 4: 몇 달 전 고른 답이 돌아와요 ---------- */
  { id: "st_junior", emoji: "🌱", title: T("当年的那个后辈", "That young teammate"),
    when: (S) => memDue(S, "junior"),
    text: (S) => warm(S, "junior") ? T("几个月前你照顾过的后辈打进首球，还指向了你。赛后他拿着球衣来找你。", "The young teammate you looked after months ago scored his first goal and pointed at you. Now he's here with the shirt.") : T("几个月前你冷落过的后辈如今状态火热。他在采访里说：“那句话激励了我。”", "The young teammate you were cold to months ago is flying. \"Those words drove me on,\" he told reporters."),
    choices: (S) => warm(S, "junior") ? [
      { label: T("🖼️ 收下球衣挂起来", "🖼️ Hang the shirt at home"), hint: T("手感大幅↑ 名气↓", "Form↑↑ Fame↓"), fx: (S) => joinFx(addForm(S, 2), addFame(S, -3)) },
      { label: T("📣 在俱乐部频道夸他", "📣 Praise him on the club channel"), hint: T("名气大幅↑ 教练信任↑ 状态↓", "Fame↑↑ Trust↑ Cond↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, 4), addCond(S, -5)) },
    ] : [
      { label: T("🙇 为当时的事道歉", "🙇 Say sorry for back then"), hint: T("教练信任↑ 手感↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 6), addForm(S, -1)) },
      { label: T("🔥 我也不能输", "🔥 I can't lose to him"), hint: T("下次训练1.5倍 教练信任↓", "Next training x1.5 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.5), tr(S, -4)) },
    ] },
  { id: "st_press", emoji: "🗞️", title: T("当年的那个记者", "That reporter again"),
    when: (S) => memDue(S, "press"),
    text: (S) => warm(S, "press") ? T("几个月前你笑脸相迎的记者打来电话：“有些不好的传闻，我先给你一个说明的机会。”", "The reporter you were kind to months ago calls. \"There's a nasty rumour going round. I'll let you speak first.\"") : T("几个月前被你拒之门外的记者发了一篇《傲慢的球星》。评论涨得飞快。", "The reporter you turned away months ago ran a piece titled \"The arrogant star\". The comments are piling up."),
    choices: (S) => warm(S, "press") ? [
      { label: T("🎙️ 坦白说出一切", "🎙️ Tell the whole story"), hint: T("名气大幅↑ 状态↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 15), addCond(S, -6)) },
      { label: T("🤫 请他低调处理", "🤫 Ask to keep it quiet"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 14), addFame(S, -3)) },
    ] : [
      { label: T("☕ 当面聊开", "☕ Meet and clear the air"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 5), addCond(S, -10)) },
      { label: T("🙉 不看，只管训练", "🙉 Don't read it, just train"), hint: T("下次训练1.4倍 名气↓", "Next training x1.4 Fame↓"), fx: (S) => joinFx(setBuff(S, 1.4), addFame(S, -10)) },
    ] },
  { id: "st_rival", emoji: "⚔️", title: T("宿敌记得的事", "What your rival remembers"),
    when: (S) => memDue(S, "rival"),
    text: (S) => warm(S, "rival") ? T(`${R(S)}发来消息：“几个月前谢了。这次换我陪你练。”`, `A message from ${R(S)}: "Thanks for what you did months ago. My turn to be your training partner."`) : T(`${R(S)}的采访出来了：“当时被冷落的事我没忘。球场上还给你。”`, `${R(S)} gave an interview: "I haven't forgotten being brushed off. I'll pay it back on the pitch."`),
    choices: (S) => warm(S, "rival") ? [
      { label: T("🏃 较量到天亮", "🏃 Go at it until dawn"), hint: T("主力熟练度↑ 关系↑ 状态↓", "Main mastery↑ Rivalry↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addRel(S, 8), addCond(S, -14)) },
      { label: T("😄 心意我领了", "😄 I'll take the thought"), hint: T("状态↑ 关系↓", "Cond↑ Rivalry↓"), fx: (S) => joinFx(addCond(S, 10), addRel(S, -4)) },
    ] : [
      { label: T("🤝 先道歉", "🤝 Apologise first"), hint: T("关系大幅↑ 手感↓", "Rivalry↑↑ Form↓"), fx: (S) => joinFx(addRel(S, 20), addForm(S, -1)) },
      { label: T("🔥 “随时奉陪”", "🔥 \"Anytime\""), hint: T("名气↑ 手感↑ 关系大幅↓", "Fame↑ Form↑ Rivalry↓↓"), fx: (S) => joinFx(addFame(S, 6), addForm(S, 1), addRel(S, -18)) },
    ] },
  { id: "st_invest", emoji: "☕", title: T("开咖啡馆的朋友回来了", "The cafe friend returns"),
    when: (S) => memDue(S, "invest") && canPay(S, 5),
    text: (S) => warm(S, "invest") ? T("几个月前你投资过的朋友来了：“你当时信我，我没忘。这次是足球咖啡馆。”", "The friend you backed months ago is here. \"I never forgot that you believed in me. This time it's a football cafe.\"") : T("几个月前被你拒绝的朋友从别处筹到钱开了店。你收到了开业请柬。", "The friend you turned down months ago found the money elsewhere. An invitation to the opening arrives."),
    choices: (S) => warm(S, "invest") ? [
      { label: T("💸 再投一次", "💸 Invest once more"), hint: T("赌一把：💰 大幅↑ 或↓", "Gamble: 💰↑↑ or ↓"), fx: (S) => Math.random() < .5 ? T("成了排队名店。", "There's a queue out the door. ") + payN(S, 6) : T("三个月就关门了。", "It closed within three months. ") + payN(S, -5) },
      { label: T("🎁 不给钱，送签名球衣", "🎁 Give a signed shirt instead"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -4)) },
    ] : [
      { label: T("💐 带上大花篮", "💐 Turn up with a big bouquet"), hint: T("💰↓ 名气↑ 手感↑", "💰↓ Fame↑ Form↑"), fx: (S) => joinFx(payN(S, -2), addFame(S, 7), addForm(S, 1)) },
      { label: T("📱 只发条祝贺消息", "📱 Just send a message"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 8), addFame(S, -3)) },
    ] },
);

/* 상황에 딱 맞을 때 먼저 나오는 이벤트 (events.js의 PRI에 더해요) */
const PRI_MORE = ["st_junior", "st_press", "st_rival", "st_invest", "exclub", "ballonweight", "statue"];
/* 단순 반응이라 최근 8개 안에 나왔으면 쉬어도 되는 신호 이벤트.
 * 계약, 부상, 대표팀, 이적처럼 진행에 영향을 주는 신호는 그대로 떠요 */
const SIG_FLAVOR = new Set(["superb", "awful", "winning4", "losing3", "titlerace", "rivalhattrick", "hattrick", "winnergoal", "drought"]);

Object.assign(SIG_EVENTS, {
  winnergoal: { emoji: "🌅", title: T("制胜球的第二天", "The morning after the winner"), text: (S, d) => T(`对阵${d.opp}的制胜球视频刷了一整夜。从早上起电话就响个不停。`, `Clips of your winner against ${d.opp} ran all night. The phone hasn't stopped since breakfast.`),
    choices: [
      { label: T("📺 上早间节目", "📺 Go on breakfast TV"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -8)) },
      { label: T("📵 关掉手机恢复体力", "📵 Phone off, recover"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -3)) },
      { label: T("🎞️ 先回看没进的机会", "🎞️ Rewatch the chances you missed"), hint: T("下次训练1.4倍 手感↓", "Next training x1.4 Form↓"), fx: (S) => joinFx(setBuff(S, 1.4), addForm(S, -1)) },
    ] },
  drought: { emoji: "🏜️", title: T("进球荒", "Goal drought"), text: (S, d) => T(`已经${d.n}场没进球了。球门看起来越来越小。`, `No goal in ${d.n} games. The net looks smaller every week.`),
    choices: [
      { label: T("🎯 留下来加练几百脚射门", "🎯 Hundreds of extra shots"), hint: T("射门熟练度↑ 状态大幅↓", "Shooting mastery↑ Cond↓↓"), fx: (S) => joinFx(mastLine("sho", 5), addCond(S, -14)) },
      { label: T("🅰️ 为队友做球", "🅰️ Play for your teammates"), hint: T("教练信任↑ 名气↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -5)) },
      { label: T("🏖️ 一天不想足球", "🏖️ Forget football for a day"), hint: T("手感↑ 教练信任↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  bigfans: { emoji: "💌", title: T("拒绝天价报价之后", "After turning down the money"), text: (S, d) => T(`听说你拒绝了${d.club}的天价报价，${S.pro.club}的球迷在训练场外挂起了横幅。`, `Word is out that you turned down ${d.club}'s huge offer. ${S.pro.club} fans hang a banner at the training ground.`),
    choices: [
      { label: T("🎽 “这里才是我的球队”", "🎽 \"This is my club\""), hint: T("名气大幅↑ 手感↓（压力）", "Fame↑↑ Form↓ (pressure)"), fx: (S) => joinFx(addFame(S, 14), addForm(S, -1)) },
      { label: T("🏆 “我留下是为了夺冠”", "🏆 \"I stayed to win\""), hint: T("教练信任↑ 状态↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 7), addCond(S, -8)) },
      { label: T("😏 “报价还会再来的”", "😏 \"There will be more offers\""), hint: T("手感↑ 教练信任↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -6)) },
    ] },
  bigfirst: { emoji: "💎", title: T("天价转会后的首次训练", "First session after the big move"), text: (S) => T(`${S.pro.club}的训练场挤满了镜头。一位队友笑着说：“看看你值不值这个价。”`, `Cameras line the ${S.pro.club} training ground. A teammate grins: "Let's see if you're worth it."`),
    choices: [
      { label: T("✨ 第一天就全力以赴", "✨ Go flat out on day one"), hint: T("教练信任↑ 名气↑ 状态大幅↓", "Trust↑ Fame↑ Cond↓↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, 5), addCond(S, -15)) },
      { label: T("🍖 请全队吃饭", "🍖 Buy everyone dinner"), hint: T("💰↓ 手感↑ 教练信任↑", "💰↓ Form↑ Trust↑"), fx: (S) => joinFx(payN(S, -2), addForm(S, 1), tr(S, 3)) },
      { label: T("🧊 慢慢调整身体", "🧊 Ease into it"), hint: T("状态↑ 名气↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -6)) },
    ] },
});
