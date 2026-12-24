/* 더 윙어 2 - 선택형 이벤트
 * when(S): 나올 수 있나 / once: 커리어에 한 번 / cd: 다시 나오기까지 턴 수
 * choices[].fx(S) → 결과 문장 (S를 직접 바꿔요) */
"use strict";

const R = (S) => S.rival.name;
const mainStat = (S) => Object.entries(POS[S.pos].w).sort((a, b) => b[1] - a[1])[0][0];
const addStat = (S, k, v) => { S.stats[k] = clamp(S.stats[k] + v, 1, typeof statCap === "function" ? statCap(k) : 99); return `${STAT_NAME[k]} ${v > 0 ? "+" : ""}${v}`; };
const addRel = (S, v) => { S.rival.rel = clamp(S.rival.rel + v, -100, 100); return `宿敌关系 ${v > 0 ? "+" : ""}${v}`; };
const addFame = (S, v) => { S.fame = Math.max(0, S.fame + v); return `名气 ${v > 0 ? "+" : ""}${v}`; };
const addCond = (S, v) => { S.cond = clamp(S.cond + v, 0, 100); return `状态 ${v > 0 ? "+" : ""}${v}`; };
const addForm = (S, v) => { S.form = clamp(S.form + v, -3, 3); return `手感 ${v > 0 ? "▲" : "▼"}`; };
const addMoney = (S, v) => { S.money = Math.max(0, S.money + v); return `💰 ${v > 0 ? "+" : ""}${v}万`; };
const isPro = (S) => S.phase === "pro";
/* 상황 도우미: 해외에서 뛰는 중인지 · 지금 팀에서 끝낸 시즌 수 */
const abroadNow = (S) => isPro(S) && LEAGUES[S.pro.league] && ORIGINS[S.origin] && LEAGUES[S.pro.league].nat !== (S.nat || ORIGINS[S.origin].nat);
const clubSeasons = (S) => { let n = 0; const ss = (S.career && S.career.seasons) || []; for (let i = ss.length - 1; i >= 0 && ss[i].club === S.pro.club; i--) n++; return n; };

const abroadCost = (S) => Math.round(Math.max(200, (S.contract && S.phase === "pro" ? S.contract.sal : 30) * 10));
const EVENTS = [
  { id: "xmascharity", emoji: "🎄", title: T("圣诞慈善赛", "Christmas Charity Match"), cd: 60,
    when: (S) => typeof sevOn === "function" && sevOn("xmas") && S.turn > 1,
    text: (S) => T("圣诞节到了，你受邀参加儿童医院慈善赛。戴着圣诞帽的孩子们在等你。", "You were invited to a children’s hospital charity match for Christmas. Kids in Santa hats are waiting for you."),
    choices: [
      { label: T("🎅 穿圣诞老人服上场", "🎅 Play in a Santa suit"), hint: T("名气大幅↑ 状态↓", "Fame↑↑ Condition↓"), fx: (S) => [addFame(S, 14), addCond(S, -8)].join(" · ") },
      { label: T("🎁 带上一大堆礼物", "🎁 Bring a pile of gifts"), hint: T("💰 · 名气↑ 手感↑", "💰 · Fame↑ Form↑"), fx: (S) => { const c = Math.round(Math.max(40, (S.contract && S.phase === "pro" ? S.contract.sal : 20) * 2)); return [addMoney(S, -c), addFame(S, 8), addForm(S, 1)].join(" · "); } },
      { label: T("🏡 和家人安静度过", "🏡 Spend it quietly with family"), hint: T("状态大幅↑", "Condition↑↑"), fx: (S) => addCond(S, 25) },
    ] },
  { id: "xmascard", emoji: "💌", title: T("宿敌的圣诞卡", "A Christmas Card from Your Rival"), cd: 60,
    when: (S) => typeof sevOn === "function" && sevOn("xmas") && S.turn > 1,
    text: (S) => T(`${R(S)}寄来了一张圣诞卡："今年也谢谢你。明年我一定赢。"`, `A Christmas card arrived from ${R(S)}: "Thanks for this year. Next year, I win."`),
    choices: [
      { label: T("💌 温暖地回信", "💌 Reply warmly"), hint: T("宿敌关系↑ 手感↑", "Rivalry↑ Form↑"), fx: (S) => [addRel(S, 12), addForm(S, 1)].join(" · ") },
      { label: T("🔥 回复\"明年还是我赢\"", "🔥 Reply: \"I’ll win again\""), hint: T("宿敌关系↓ 熟练度↑", "Rivalry↓ Mastery↑"), fx: (S) => [addRel(S, -6), mastLine(mainStat(S), 6)].join(" · ") },
    ] },
  { id: "abroad", emoji: "✈️", title: "海外短期集训邀请", cd: 22,
    when: (S) => S.turn > 8 && S.money >= abroadCost(S) && (S.phase === "youth" || S.age <= 24),
    text: (S) => `欧洲名门青训学院邀请你参加2周特别集训。费用${fmtMoney(abroadCost(S))}。说不定能唤醒沉睡的天赋。`,
    choices: [
      { label: "🧬 主力能力值集中集训", hint: "💰 · 主力熟练度 +12", fx: (S) => { S.money -= abroadCost(S); return mastLine(mainStat(S), 12); } },
      { label: "🔀 补强短板集训", hint: "💰 · 最低的主要能力值 +3 · 熟练度 +8", fx: (S) => { const k = Object.entries(POS[S.pos].w).filter(([, w]) => w >= .1).sort((a, b) => S.stats[a[0]] - S.stats[b[0]])[0][0]; S.money -= abroadCost(S); return [addStat(S, k, 3), mastLine(k, 8)].join(" · "); } },
      { label: "🙅 这次先不了", hint: "状态↑", fx: (S) => addCond(S, 6) },
    ] },
  { id: "taunt", emoji: "📱", title: "宿敌的挑衅", cd: 10,
    when: (S) => S.turn > 2,
    text: (S) => { const gap = (typeof OVR === "function" && typeof ROVR === "function") ? OVR() - ROVR() : 0, mate = isPro(S) && S.rival.club === S.pro.club;
      if (mate) return T(`${josa(R(S), "")} 一个人站在合照正中间发了条动态。\n"这支队的王牌是谁?哈"`, `${R(S)} posted a team photo, standing alone in the middle.\n"Guess who the ace is? lol"`);
      if (gap >= 4) return T(`${josa(R(S), "")} 在社交平台发了条动态。\n"最近有点起色?也就一个赛季的昙花一现吧 哈"`, `${R(S)} posted on social.\n"Doing well lately? Just a one-season wonder lol"`);
      return `${josa(R(S), "")} 在社交平台发了条动态。\n"${S.name}?想和我同台还差得远呢 哈"`; },
    choices: [
      { label: "🔥 回怼", hint: "名气↑ 手感↑ 关系↓", fx: (S) => [addFame(S, 6), addForm(S, 1), addRel(S, -15)].join(" · ") },
      { label: "🤐 用实力证明", hint: "下次训练1.6倍", fx: (S) => { S.buff = 1.6; return "下次训练效率1.6倍"; } },
      { label: "😄 一笑置之", hint: "关系↑", fx: (S) => [addRel(S, 12), addFame(S, 2)].join(" · ") },
    ] },
  { id: "night", emoji: "🌙", title: "偷偷夜训?", cd: 6,
    when: (S) => S.cond >= 25,
    text: (S) => `大家都睡了,训练场的灯还亮着。\n要不要再多练一会儿${STAT_NAME[mainStat(S)]}?`,
    choices: [
      { label: "💪 练", hint: "主力属性↑ 状态↓", fx: (S) => [addStat(S, mainStat(S), 3), addCond(S, -16)].join(" · ") },
      { label: "😴 好好睡觉", hint: "状态↑", fx: (S) => addCond(S, 12) },
    ] },
  { id: "coachpos", emoji: "🧑‍🏫", title: "教练的位置实验", once: true,
    when: (S) => S.phase === "youth" && S.pos !== "df" && S.turn > 4,
    text: () => `"今天的训练赛要不要去后防线踢踢?视野会变开阔的。"`,
    choices: [
      { label: "🙆 我试试", hint: "防守·体能↑", fx: (S) => [addStat(S, "def", 4), addStat(S, "sta", 2)].join(" · ") },
      { label: "🙅 我踢原来的位置", hint: "主力属性↑ 手感↓", fx: (S) => [addStat(S, mainStat(S), 2), addForm(S, -1)].join(" · ") },
    ] },
  { id: "party", emoji: "🎉", title: "队友的派对邀请", cd: 12,
    when: (S) => S.phase === "youth",
    text: (S) => `青训队友们说周末要办派对。听说${R(S)}也会来…`,
    choices: [
      { label: "🕺 去", hint: "手感↑ 关系↑ 状态↓", fx: (S) => [addForm(S, 1), addRel(S, 8), addCond(S, -10)].join(" · ") },
      { label: "🏠 休息", hint: "状态↑ 下次训练1.2倍", fx: (S) => { S.buff = Math.max(S.buff, 1.2); return addCond(S, 6) + " · 下次训练1.2倍"; } },
    ] },
  { id: "mom", emoji: "📞", title: "妈妈的电话", cd: 14,
    when: (S) => S.cond < 70,
    text: () => `"饭有好好吃吗?好久没见到你了…"`,
    choices: [
      { label: "🏡 回家看看", hint: "状态大幅↑ 手感↑", fx: (S) => [addCond(S, 25), addForm(S, 1)].join(" · ") },
      { label: "📱 只视频通话", hint: "状态↑", fx: (S) => addCond(S, 8) },
    ] },
  { id: "scout", emoji: "🕵️", title: "球探在观察你", cd: 8,
    when: (S) => S.phase === "youth" && S.year >= 2,
    text: () => `今天训练赛的看台上有海外球队的球探。`,
    choices: [
      { label: "✨ 个人技术秀", hint: "赌一把: 名气大幅↑ 或↓", fx: (S) => Math.random() < .5 + (S.stats.dri - 50) / 150 ? "大成功! " + addFame(S, 14) : "球被抢走了… " + addFame(S, -5) },
      { label: "🤝 团队配合", hint: "名气↑ 传球↑", fx: (S) => [addFame(S, 5), addStat(S, "pas", 2)].join(" · ") },
    ] },
  { id: "together", emoji: "🤝", title: "宿敌的提议", cd: 10,
    when: (S) => S.rival.rel >= 5,
    text: (S) => `${R(S)}: "…喂。今天结束后要不要一起练?跟你对练进步最快。"`,
    choices: [
      { label: "👊 好啊", hint: "两项弱势属性↑ 关系↑ (宿敌也会成长)", fx: (S) => {
        const low = STAT_KEYS.filter((k) => POS[S.pos].w[k] > 0).sort((a, b) => S.stats[a] - S.stats[b]).slice(0, 2);
        low.forEach((k) => { S.stats[k] = clamp(S.stats[k] + 3, 1, statCap(k)); });
        S.rival.stats[mainStatOf(S.rival.pos)] += 2;
        return `${low.map((k) => STAT_NAME[k]).join("·")} +3 · ` + addRel(S, 10);
      } },
      { label: "🙅 我自己练", hint: "下次训练1.4倍 关系↓", fx: (S) => { S.buff = 1.4; return "下次训练1.4倍 · " + addRel(S, -6); } },
    ] },
  { id: "knee", emoji: "🦵", title: "膝盖隐隐作痛", cd: 6,
    when: (S) => S.cond < 40,
    text: () => `训练中膝盖传来一阵刺痛。队医让你休息…`,
    choices: [
      { label: "🧊 休息", hint: "状态↑ 安全", fx: (S) => addCond(S, 22) },
      { label: "😤 忍痛上场", hint: "赌一把: 受伤风险", fx: (S) => {
        if (Math.random() < .45) { S.injured = 1; return "最终还是受伤了… 缺阵1回合"; }
        return "撑住了! " + addStat(S, mainStat(S), 2);
      } },
    ] },
  { id: "mentor", emoji: "🧓", title: "传奇球星的一对一指导", cd: 18,
    when: (S) => S.money >= 120,
    text: () => `一位退役的传奇前辈愿意给你私教课。课时费120万。`,
    choices: [
      { label: "🙇 接受 (120万)", hint: "主力属性大幅↑ 熟练度↑", fx: (S) => [addMoney(S, -120), addStat(S, mainStat(S), 5), mastLine(mainStat(S), 5)].join(" · ") },
      { label: "🙏 婉拒", hint: "", fx: () => "下次再说吧…" },
    ] },
  { id: "youtube", emoji: "🎬", title: "油管博主合作邀请", cd: 12,
    when: (S) => S.fame >= 20,
    text: () => `拥有80万订阅的足球油管博主想和你一起拍挑战视频。`,
    choices: [
      { label: "📸 拍", hint: "名气↑ 💰↑ 状态↓", fx: (S) => [addFame(S, 10), addMoney(S, 30), addCond(S, -8)].join(" · ") },
      { label: "⚽ 专注训练", hint: "下次训练1.3倍", fx: (S) => { S.buff = Math.max(S.buff, 1.3); return "下次训练1.3倍"; } },
    ] },
  { id: "agent", emoji: "💼", title: "经纪人来接触", once: true,
    when: (S) => isPro(S) || (S.year === 3 && S.month >= 6),
    text: () => `业内知名的经纪人递来了名片。\n"佣金是年薪的10%。作为回报,我会带来更好的报价。"`,
    choices: [
      { label: "✍️ 签约", hint: "转会邀约↑ 年薪谈判↑", fx: (S) => { S.gear.agent = Math.max(S.gear.agent || 0, 1); return "签下经纪人!转会邀约会变多"; } },
      { label: "🙅 自己来", hint: "", fx: () => "我的职业生涯我自己管" },
    ] },
  { id: "ad", emoji: "📺", title: "广告拍摄邀请", cd: 9,
    when: (S) => isPro(S) && S.fame >= 40,
    text: () => `收到了运动饮料广告的代言邀请。拍摄要花整整一天。`,
    choices: [
      { label: "🎥 拍", hint: "💰 大幅↑ 名气↑ 状态↓", fx: (S) => [addMoney(S, 60 * LEAGUES[S.pro.league].prestige), addFame(S, 8), addCond(S, -12)].join(" · ") },
      { label: "🙅 拒绝", hint: "手感↑", fx: (S) => addForm(S, 1) },
    ] },
  { id: "bench", emoji: "🪑", title: "出场时间问题", cd: 4,
    when: (S) => isPro(S) && S.pro.lastBench,
    text: () => `又是替补。你站在了教练办公室门前。`,
    choices: [
      { label: "🗣️ 理论一番", hint: "赌一把: 下场比赛首发 或 名气↓", fx: (S) => {
        if (Math.random() < .3 + ((S.trust ?? 50) - 50) / 100) { S.flags.forceStart = true; return "教练: \"好,下场比赛你首发。证明给我看。\""; }
        return "教练的脸色沉了下来… " + [addFame(S, -5), addForm(S, -1), addTrust(-8)].filter(Boolean).join(" · ");
      } },
      { label: "🏋️ 默默训练", hint: "下次训练1.4倍", fx: (S) => { S.buff = 1.4; return "下次训练1.4倍"; } },
    ] },
  { id: "interview", emoji: "🎤", title: "赛后采访", cd: 6,
    when: (S) => isPro(S) && S.pro.round > 0,
    text: (S) => { const st = (S.pro && S.pro.streak) || 0; if (st >= 3) return T(`记者: "球队已经${st}连胜了,秘诀是什么?也请谈谈和${R(S)}的对比。"`, `Reporter: "${st} wins in a row. What's the secret? And a word on comparisons with ${R(S)}?"`); if (st <= -2) return T(`记者: "球队已经${-st}连败了,气氛如何?${R(S)}可是风头正劲啊。"`, `Reporter: "${-st} straight defeats. How's the mood? ${R(S)} seems to be flying."`); return `记者: "你经常被拿来和${R(S)}比较,请说两句吧。"`; },
    choices: [
      { label: "🙇 谦虚应对", hint: "名气↑ 关系↑", fx: (S) => [addFame(S, 3), addRel(S, 6)].join(" · ") },
      { label: "😎 自信满满", hint: "名气↑ 手感↑", fx: (S) => [addFame(S, 6), addForm(S, 1)].join(" · ") },
      { label: "🔥 点名宿敌", hint: "名气大幅↑ 关系大幅↓", fx: (S) => [addFame(S, 12), addRel(S, -18)].join(" · ") },
    ] },
  { id: "rivalhurt_old", emoji: "🏥", title: "宿敌受伤的消息", cd: 30,
    when: () => false,
    text: (S) => `听说${josa(R(S), "")}比赛中脚踝受伤被抬下场,预计缺阵几周。`,
    choices: [
      { label: "💐 去探望", hint: "关系大幅↑", fx: (S) => { S.rival.hurt = 2; return addRel(S, 20); } },
      { label: "💬 只发消息", hint: "关系↑", fx: (S) => { S.rival.hurt = 2; return addRel(S, 8); } },
      { label: "😶 装作不知道", hint: "下次训练1.3倍 关系↓", fx: (S) => { S.rival.hurt = 2; S.buff = 1.3; return "下次训练1.3倍 · " + addRel(S, -8); } },
    ] },
  { id: "national_old", emoji: "🇰🇷", title: "国家队征召!", cd: 9,
    when: () => false,
    text: () => `国家队比赛周,你的名字出现在了国家队名单上!`,
    choices: [
      { label: "🫡 应召", hint: "名气大幅↑ 手感↑ 状态↓", fx: (S) => { S.career.caps = (S.career.caps || 0) + 1; return [addFame(S, 15), addForm(S, 1), addCond(S, -15)].join(" · ") + ` · 国家队比赛${S.career.caps}场`; } },
      { label: "🩹 专注俱乐部", hint: "状态↑", fx: (S) => addCond(S, 12) },
    ] },
  { id: "no10", emoji: "🔟", title: "10号球衣邀请", once: true,
    when: (S) => isPro(S) && S.fame >= 80 && S.look.number !== 10,
    text: () => `俱乐部希望你穿上象征意义的10号。期待与压力并存。`,
    choices: [
      { label: "🔟 接受", hint: "名气大幅↑", fx: (S) => { S.look.number = 10; return "现在你就是10号! " + addFame(S, 12); } },
      { label: "🙂 保持现在的号码", hint: "手感↑", fx: (S) => addForm(S, 1) },
    ] },
  { id: "boots", emoji: "👟", title: "赞助球鞋合同", once: true,
    when: (S) => isPro(S) && S.fame >= 30,
    text: () => `运动品牌提出赞助球鞋。你要选哪个系列?`,
    choices: [
      { label: "⚡ 速度系列", hint: "速度 +3", fx: (S) => addStat(S, "spd", 3) },
      { label: "💥 力量系列", hint: "射门 +3", fx: (S) => addStat(S, "sho", 3) },
      { label: "🎯 控球系列", hint: "传球·盘带 +2", fx: (S) => [addStat(S, "pas", 2), addStat(S, "dri", 2)].join(" · ") },
    ] },
  { id: "fan", emoji: "✉️", title: "小球迷的来信", cd: 15,
    when: (S) => S.fame >= 15,
    text: (S) => `"我想成为像${S.name}一样的球员!我也是${POS[S.pos].name}!"`,
    choices: [
      { label: "📹 回复视频", hint: "名气↑ 手感↑", fx: (S) => [addFame(S, 4), addForm(S, 1)].join(" · ") },
      { label: "✍️ 寄去签名球", hint: "手感↑", fx: (S) => addForm(S, 1) },
    ] },
  /* ---------- 상황 맞춤 이벤트 (v2.5): 나이 · 해외 생활 · 팀 순위 · 폼 · 감독 신뢰 · 다음 상대 · 돈 ---------- */
  { id: "homesick", emoji: "🏠", title: T("海外思乡病", "Homesick abroad"), cd: 16,
    when: (S) => abroadNow(S) && clubSeasons(S) <= 1 && S.pro.round >= 3 && S.flags.hsClub !== S.pro.club,   // 팀마다 한 번
    text: (S) => (S.flags.hsClub = S.pro.club, T(`在${LEAGUES[S.pro.league].flag}异乡生活已经几周了。每晚都想念家乡菜,一个人吃晚饭显得格外漫长。`, `A few weeks into life in ${LEAGUES[S.pro.league].flag}. You miss food from home, and dinners alone feel long.`)),
    choices: [
      { label: T("✈️ 邀请家人来", "✈️ Fly the family over"), hint: T("💰 · 状态↑ 手感↑", "💰 · Cond↑ Form↑"), fx: (S) => [addMoney(S, -Math.max(80, Math.round((S.contract ? S.contract.sal : 50) * 2))), addCond(S, 14), addForm(S, 1)].join(" · ") },
      { label: T("🍜 成为当地家乡菜馆的常客", "🍜 Find a local spot from home"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 8) },
      { label: T("📘 开始学当地语言", "📘 Start learning the language"), hint: T("教练信任↑", "Coach trust↑"), fx: (S) => tr(S, 6) },
    ] },
  { id: "language", emoji: "🗣️", title: T("没有翻译的战术会议", "Tactics meeting, no interpreter"), cd: 40,
    when: (S) => abroadNow(S) && clubSeasons(S) === 0 && S.pro.round >= 1 && S.pro.round <= 8 && S.flags.lgClub !== S.pro.club,
    text: (S) => (S.flags.lgClub = S.pro.club, T("教练飞快地指着战术板讲解。你听懂一半,另一半靠感觉…", "The coach races through the tactics board. You catch half of it and guess the rest…")),
    choices: [
      { label: T("🙋 会后单独去问", "🙋 Ask afterwards"), hint: T("教练信任↑", "Coach trust↑"), fx: (S) => tr(S, 5) },
      { label: T("👀 看队友的动作跟着做", "👀 Copy your teammates"), hint: T("手感↑", "Form↑"), fx: (S) => addForm(S, 1) },
      { label: T("😅 随便点点头", "😅 Just nod along"), hint: T("教练信任↓", "Coach trust↓"), fx: (S) => tr(S, -4) },
    ] },
  { id: "captain", emoji: "©️", title: T("队长袖标邀请", "The captain's armband"), once: true,
    when: (S) => isPro(S) && S.age >= 26 && (S.trust || 0) >= 75 && S.fame >= 120 && clubSeasons(S) >= 2,
    text: (S) => T(`${S.pro.club}教练找你谈话。"希望你从本赛季起担任队长。"`, `The ${S.pro.club} coach calls you in. "I want you to be captain from this season."`),
    choices: [
      { label: T("©️ 荣幸之至", "©️ It's an honour"), hint: T("名气大幅↑ 教练信任↑", "Fame↑↑ Trust↑"), fx: (S) => [addFame(S, 25), tr(S, 8)].join(" · ") },
      { label: T("🙏 现在还是先专注实力", "🙏 I'd rather focus on my game"), hint: T("下次训练1.6倍", "Next training x1.6"), fx: (S) => { S.buff = 1.6; return T("下次训练效率1.6倍", "Next training x1.6"); } },
    ] },
  { id: "veteran", emoji: "🧓", title: T("询问退役时间的记者", "When will you retire?"), cd: 20,
    when: (S) => isPro(S) && S.age >= 32,
    text: (S) => T(`记者: "您已经${S.age}岁了,考虑过什么时候退役吗?"`, `Reporter: "You're ${S.age} now. Have you thought about retiring?"`),
    choices: [
      { label: T("🔥 我还有很多可以展示", "🔥 I've got plenty left"), hint: T("手感↑ 名气↑", "Form↑ Fame↑"), fx: (S) => [addForm(S, 1), addFame(S, 5)].join(" · ") },
      { label: T("🙂 只要身体允许", "🙂 As long as my body allows"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 10) },
      { label: T("🌱 该给后辈让路了", "🌱 Time to make way for the kids"), hint: T("教练信任↑ 名气↑", "Trust↑ Fame↑"), fx: (S) => [tr(S, 5), addFame(S, 4)].join(" · ") },
    ] },
  { id: "rookie", emoji: "🐣", title: T("新人后辈的请求", "A rookie asks for help"), cd: 18,
    when: (S) => isPro(S) && S.age >= 27,
    text: (S) => T(`刚加入球队的十八岁新人走了过来。"我想像前辈一样擅长${STAT_NAME[mainStat(S)]}。训练结束后可以指导我吗?"`, `An 18-year-old rookie comes over. "I want to be as good at ${STAT_NAME[mainStat(S)]} as you. Could you help me after training?"`),
    choices: [
      { label: T("🤝 一起留下来训练", "🤝 Stay and train together"), hint: T("教练信任↑ 名气↑ 状态↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => [tr(S, 5), addFame(S, 4), addCond(S, -8)].join(" · ") },
      { label: T("🗒️ 简短讲几个要点", "🗒️ Give a few quick tips"), hint: T("教练信任↑", "Trust↑"), fx: (S) => tr(S, 2) },
      { label: T("🙅 我自己的训练也很忙", "🙅 I'm busy with my own"), hint: T("下次训练1.3倍", "Next training x1.3"), fx: (S) => { S.buff = 1.3; return T("下次训练效率1.3倍", "Next training x1.3"); } },
    ] },
  { id: "relegation", emoji: "😰", title: T("降级区危机", "Relegation scrap"), cd: 6,
    when: (S) => isPro(S) && S.pro.round >= 8 && myRank() >= sortedTable().length - 2,
    text: (S) => T(`${S.pro.club}目前联赛排名第${myRank()}。更衣室的气氛很沉重。球队的命运就系于剩下的比赛了。`, `${S.pro.club} sit ${myRank()}th. The dressing room is tense. The club's fate rides on the remaining games.`),
    choices: [
      { label: T("📣 召集队友们鼓励一番", "📣 Rally the squad"), hint: T("教练信任↑ 手感↑", "Trust↑ Form↑"), fx: (S) => [tr(S, 6), addForm(S, 1)].join(" · ") },
      { label: T("💪 少说多练", "💪 Let training do the talking"), hint: T("下次训练1.6倍", "Next training x1.6"), fx: (S) => { S.buff = 1.6; return T("下次训练效率1.6倍", "Next training x1.6"); } },
      { label: T("📞 向经纪人咨询转会", "📞 Ask your agent about a move"), hint: T("教练信任↓ 有转会意向", "Trust↓ Wants a move"), fx: (S) => { S.flags.wantMove = 1; return [tr(S, -8), T("转会市场上会多来一些报价", "A few more offers next window")].join(" · "); } },
    ] },
  { id: "derbyeve", emoji: "⚔️", title: T("对阵宿敌球队的前夜", "Eve of the rival showdown"), cd: 5,
    when: (S) => isPro(S) && S.rival.club !== S.pro.club && S.pro.schedule && S.pro.schedule[S.pro.round] === S.rival.club,
    text: (S) => T(`下一场的对手是${S.rival.club}。听说${josa(R(S), "")}在记者会上说"这次一定赢"。`, `Next up: ${S.rival.club}. ${R(S)} told the press, "This time we win for sure."`),
    choices: [
      { label: T("🎯 分析对手录像", "🎯 Study their tapes"), hint: T("手感↑ 教练信任↑", "Form↑ Trust↑"), fx: (S) => [addForm(S, 1), tr(S, 3)].join(" · ") },
      { label: T("🔥 在社交平台回怼", "🔥 Fire back on social"), hint: T("名气↑ 宿敌关系↓", "Fame↑ Rivalry↓"), fx: (S) => [addFame(S, 8), addRel(S, -12)].join(" · ") },
      { label: T("😴 像平时一样睡个好觉", "😴 Sleep like usual"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 12) },
    ] },
  { id: "slump", emoji: "📉", title: T("低迷期", "In a slump"), cd: 8,
    when: (S) => S.form <= -2 && S.turn > 4,
    text: () => T("最近比赛总是不顺。球控不住,总是想太多。", "Nothing's clicking lately. The ball won't stick, and you're overthinking everything."),
    choices: [
      { label: T("🎬 回看自己的比赛录像", "🎬 Rewatch your games"), hint: T("手感↑", "Form↑"), fx: (S) => addForm(S, 1) },
      { label: T("🧘 好好休息一天,放空大脑", "🧘 Take a full day off"), hint: T("状态↑ 手感↑", "Cond↑ Form↑"), fx: (S) => [addCond(S, 15), addForm(S, 1)].join(" · ") },
      { label: T("🏃 基本功训练加倍", "🏃 Double the basics"), hint: T("主力属性↑ 状态↓", "Main stat↑ Cond↓"), fx: (S) => [addStat(S, mainStat(S), 2), addCond(S, -12)].join(" · ") },
    ] },
  { id: "rumor", emoji: "📰", title: T("豪门转会传闻", "Big-club transfer rumours"), cd: 14,
    when: (S) => isPro(S) && S.form >= 2 && OVR() >= clubStr(S.pro.league, S.pro.club) + 6,
    text: (S) => T(`"${S.name}受豪门关注"的报道出现了。${S.pro.club}的球迷们躁动不安。`, `"${S.name} on big clubs' radar," says the headline. ${S.pro.club} fans are restless.`),
    choices: [
      { label: T("🏟️ \"我会专注现在的球队\"", "🏟️ \"I'm focused on this club\""), hint: T("教练信任↑ 名气↑", "Trust↑ Fame↑"), fx: (S) => [tr(S, 6), addFame(S, 4)].join(" · ") },
      { label: T("😏 \"有报价再考虑\"", "😏 \"We'll see if offers come\""), hint: T("有转会意向 · 教练信任↓", "Wants a move · Trust↓"), fx: (S) => { S.flags.wantMove = 1; return [tr(S, -5), T("转会市场上会多来一些报价", "A few more offers next window")].join(" · "); } },
      { label: T("🤐 无可奉告", "🤐 No comment"), hint: T("无变化", "No change"), fx: () => T("报道很快就平息了", "The story soon died down") },
    ] },
  { id: "lowtrust", emoji: "😶", title: T("与教练的距离", "Distance from the coach"), cd: 8,
    when: (S) => isPro(S) && (S.trust || 50) < 35,
    text: (S) => T(`最近${S.pro.club}教练都不太看你。训练中的指示也变短了。`, `The ${S.pro.club} coach barely looks at you lately. Instructions in training are short.`),
    choices: [
      { label: T("🚪 申请面谈", "🚪 Ask for a meeting"), hint: T("教练信任↑", "Trust↑"), fx: (S) => tr(S, 8) },
      { label: T("💪 第一个到训练场", "💪 Be first at training"), hint: T("教练信任↑ 状态↓", "Trust↑ Cond↓"), fx: (S) => [tr(S, 5), addCond(S, -8)].join(" · ") },
      { label: T("🙄 不放在心上", "🙄 Ignore it"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 6) },
    ] },
  { id: "fanboo", emoji: "📣", title: T("主场球迷喝倒彩", "Booed at home"), cd: 8,
    when: (S) => isPro(S) && (S.pro.streak || 0) <= -2,
    text: (S) => T(`${S.pro.club}连败中,主场看台嘘声一片。`, `${S.pro.club} keep losing, and the home crowd lets them hear it.`),
    choices: [
      { label: T("🙇 赛后向球迷道歉", "🙇 Apologise to the fans"), hint: T("名气↑", "Fame↑"), fx: (S) => addFame(S, 6) },
      { label: T("🔥 下场比赛用实力回应", "🔥 Answer on the pitch"), hint: T("手感↑ 状态↓", "Form↑ Cond↓"), fx: (S) => [addForm(S, 1), addCond(S, -6)].join(" · ") },
      { label: T("🎧 充耳不闻,专注比赛", "🎧 Tune it out"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 8) },
    ] },
  { id: "teammate", emoji: "😠", title: T("与队友争吵", "A row with a teammate"), cd: 16,
    when: (S) => isPro(S) && S.pro.round >= 2,
    text: () => T("训练中一次凶狠的抢断引发了争吵,大家都在看着你们。", "A rough tackle in training sparks a shouting match. Everyone's watching."),
    choices: [
      { label: T("🤝 主动伸手和解", "🤝 Offer a handshake"), hint: T("教练信任↑", "Trust↑"), fx: (S) => tr(S, 5) },
      { label: T("😤 绝不退让", "😤 Stand your ground"), hint: T("手感↑ 教练信任↓", "Form↑ Trust↓"), fx: (S) => [addForm(S, 1), tr(S, -5)].join(" · ") },
    ] },
  { id: "charity", emoji: "💝", title: T("慈善活动邀请", "Charity invitation"), cd: 20,
    when: (S) => S.money >= 3000 && S.fame >= 100,
    text: () => T("你受邀参加儿童病房的慈善比赛和捐款活动。", "You're invited to a charity match and fundraiser for a children's ward."),
    choices: [
      { label: T("💝 大额捐款并出席", "💝 Donate big and attend"), hint: T("💰 · 名气大幅↑", "💰 · Fame↑↑"), fx: (S) => [addMoney(S, -Math.round(S.money * .1)), addFame(S, 30)].join(" · ") },
      { label: T("⚽ 只参加比赛", "⚽ Just play the match"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 10), addCond(S, -6)].join(" · ") },
      { label: T("🙏 这次先婉拒", "🙏 Not this time"), hint: T("无变化", "No change"), fx: () => T("你答应了下次一定参加", "You promised to come next time") },
    ] },
  { id: "invest", emoji: "💸", title: T("朋友的投资提议", "A friend's investment pitch"), cd: 25,
    when: (S) => S.money >= 5000,
    text: () => T("儿时好友想让你投资他的咖啡店。成功了赚得多,但不保证。", "A childhood friend wants you to back his cafe. Big upside, no guarantees."),
    choices: [
      { label: T("💸 投资", "💸 Invest"), hint: T("💰 听天由命", "💰 Roll the dice"), fx: (S) => { const bet = Math.round(S.money * .15); if (Math.random() < .45) return addMoney(S, Math.round(bet * 1.8)) + T(" (大赚一笔!)", " (it paid off!)"); return addMoney(S, -bet) + T(" (咖啡店关门了)", " (the cafe closed)"); } },
      { label: T("🙅 礼貌拒绝", "🙅 Politely decline"), hint: T("无变化", "No change"), fx: () => T("朋友有些遗憾,但表示理解", "Your friend understood") },
    ] },
  { id: "exam", emoji: "📚", title: T("青训队学业考试", "Academy school exams"), cd: 10,
    when: (S) => S.phase === "youth" && (S.month === 5 || S.month === 11),
    text: () => T("下周就是期末考试。青训队成绩太低会限制出场。", "Exams are next week. The academy limits match time for very low grades."),
    choices: [
      { label: T("📖 通宵复习", "📖 Pull an all-nighter"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 3), addCond(S, -10)].join(" · ") },
      { label: T("⚖️ 学习和训练各一半", "⚖️ Split study and training"), hint: T("状态↓ 少许", "Cond↓ a bit"), fx: (S) => addCond(S, -4) },
      { label: T("⚽ 只踢球", "⚽ Only football"), hint: T("下次训练1.4倍 · 手感↓", "Next training x1.4 · Form↓"), fx: (S) => { S.buff = 1.4; return [T("下次训练效率1.4倍", "Next training x1.4"), addForm(S, -1)].join(" · "); } },
    ] },
  { id: "youthcap", emoji: "🎖️", title: T("青训队队长任命", "Academy captain"), once: true,
    when: (S) => S.phase === "youth" && S.year >= 2 && S.fame >= 10,
    text: () => T("青训队教练想让你本赛季担任队长。同期队友也点头赞同。", "The academy coach wants you as captain this season. Your teammates nod along."),
    choices: [
      { label: T("🎖️ 我来当", "🎖️ I'll do it"), hint: T("名气↑ 状态↓", "Fame↑ Cond↓"), fx: (S) => [addFame(S, 8), addCond(S, -5)].join(" · ") },
      { label: T("🙏 现在还有压力", "🙏 Not ready yet"), hint: T("状态↑", "Cond↑"), fx: (S) => addCond(S, 6) },
    ] },
  { id: "hometown", emoji: "🏫", title: T("回访母校足球班", "Visiting your old school"), cd: 30,
    when: (S) => isPro(S) && S.fame >= 60,
    text: () => T("你最初开始踢球的社区足球班请你去给孩子们讲讲话。", "Your first football school asks you to come talk to the kids."),
    choices: [
      { label: T("⚽ 和孩子们一起踢球", "⚽ Play with the kids"), hint: T("名气↑ 手感↑", "Fame↑ Form↑"), fx: (S) => [addFame(S, 8), addForm(S, 1)].join(" · ") },
      { label: T("🎁 赠送足球", "🎁 Gift footballs"), hint: T("💰 · 名气↑", "💰 · Fame↑"), fx: (S) => [addMoney(S, -50), addFame(S, 12)].join(" · ") },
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
const tr = (S, v) => addTrust(v) || "教练信任不变";
const SIG_EVENTS = {
  hattrick: { emoji: "🎩", title: "帽子戏法纪念球", text: (S, d) => `对阵${d.opp || "对手"}上演帽子戏法!主裁判把比赛用球递给了你。你打算怎么处理?`,
    choices: [
      { label: "👪 送给家人", hint: "手感↑ 状态↑", fx: (S) => [addForm(S, 1), addCond(S, 10)].join(" · ") },
      { label: "✍️ 作为球迷签售会奖品", hint: "名气大幅↑", fx: (S) => addFame(S, 20) },
      { label: "🏛️ 捐赠给俱乐部博物馆", hint: "教练信任↑ 名气↑", fx: (S) => [tr(S, 6), addFame(S, 8)].join(" · ") },
    ] },
  superb: { emoji: "📰", title: "媒体盛赞", text: (S, d) => `评分${d.r}!头条铺天盖地:"今日主角是${S.name}"`,
    choices: [
      { label: "🙇 都是球队的功劳", hint: "教练信任↑ 名气↑", fx: (S) => [tr(S, 4), addFame(S, 5)].join(" · ") },
      { label: "😎 这才刚刚开始", hint: "名气大幅↑ 手感↑", fx: (S) => [addFame(S, 12), addForm(S, 1)].join(" · ") },
    ] },
  awful: { emoji: "😞", title: "糟糕比赛之后", text: (S, d) => `评分${d.r}。教练在更衣室里一句话也没说。`,
    choices: [
      { label: "🙇 先道歉", hint: "教练信任↑", fx: (S) => tr(S, 5) },
      { label: "🎞️ 通宵看录像分析", hint: "下次训练1.5倍 状态↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "下次训练1.5倍 · " + addCond(S, -10); } },
      { label: "🧘 抛到脑后", hint: "手感↑", fx: (S) => addForm(S, 1) },
    ] },
  redcard: { emoji: "🟥", title: "红牌后续风波", text: () => `红牌的画面在集锦里不停回放。记者们追问你的态度。`,
    choices: [
      { label: "🙇 公开道歉", hint: "教练信任↑ 名气↑", fx: (S) => [tr(S, 5), addFame(S, 3)].join(" · ") },
      { label: "📢 抗议判罚", hint: "名气↑ 教练信任↓", fx: (S) => [addFame(S, 6), tr(S, -8)].join(" · ") },
      { label: "🤐 安静反省", hint: "下次训练1.3倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.3); return "下次训练1.3倍 · " + tr(S, 2); } },
    ] },
  matchinjury: { emoji: "🚑", title: "康复方案", text: (S) => `比赛中受伤,预计缺席${S.injured}场比赛。医疗组问你想怎么康复。`,
    choices: [
      { label: "🛌 彻底休息", hint: "状态大幅↑", fx: (S) => addCond(S, 20) },
      { label: "⚡ 提前复出", hint: "缺席 -1 · 30%复发", fx: (S) => { if (Math.random() < .3) { S.injured += 2; return "操之过急导致复发… 缺席 +2"; } S.injured = Math.max(0, S.injured - 1); return "提前复出成功!缺席 -1"; } },
      { label: "🏥 海外专科医院", hint: "💰 8场出场费 · 缺席 -1", fx: (S) => { const c = Math.round(payRef() * 8); if (S.money < c) return "钱不够,只能休息 · " + addCond(S, 10); S.money -= c; S.injured = Math.max(0, S.injured - 1); return `💰 -${fmtMoney(c)} · 缺席 -1`; } },
    ] },
  losing3: { emoji: "🌧️", title: "3连败,更衣室气氛糟透了", text: (S) => `${S.pro.club}已经连输3场。大家都垂头丧气。`,
    choices: [
      { label: "🗣️ 召开球员会议", hint: "教练信任↑ · 赌一把:手感", fx: (S) => [tr(S, 6), Math.random() < .55 ? "气氛扭转了! " + addForm(S, 1) : "话没说到点子上 " + addForm(S, -1)].join(" · ") },
      { label: "🏋️ 专注个人训练", hint: "下次训练1.4倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "下次训练1.4倍"; } },
      { label: "📵 暂时远离社交媒体", hint: "状态↑", fx: (S) => addCond(S, 8) },
    ] },
  winning4: { emoji: "🔥", title: "4连胜势头", text: (S) => `${S.pro.club}4连胜!队友们提议聚餐。`,
    choices: [
      { label: "🍖 参加聚餐", hint: "手感↑ 状态↓", fx: (S) => [addForm(S, 1), addCond(S, -8)].join(" · ") },
      { label: "🧊 保持冷静", hint: "教练信任↑", fx: (S) => tr(S, 4) },
    ] },
  newcoach: { emoji: "👔", title: "新教练上任", text: (S, d) => `${d.n}教练来到了${S.pro.club}。${d.f} · ${STYLES[d.s].name}足球。信任要从头积累。`,
    choices: [
      { label: "🤝 主动上门问候", hint: "教练信任大幅↑", fx: (S) => tr(S, 10) },
      { label: "📋 研究战术", hint: "教练信任↑ 传球↑", fx: (S) => [tr(S, 5), addStat(S, "pas", 1)].join(" · ") },
      { label: "⚽ 用实力证明", hint: "下次训练1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "下次训练1.5倍"; } },
    ] },
  newclub: { emoji: "🧳", title: "适应新球队", text: (S) => `在${S.pro.club}的第一周。陌生的更衣室,陌生的战术。`,
    choices: [
      { label: "🍻 参加球队聚餐", hint: "手感↑ 状态↓", fx: (S) => [addForm(S, 1), addCond(S, -8)].join(" · ") },
      { label: "📚 学习语言·战术", hint: "教练信任↑", fx: (S) => tr(S, 7) },
      { label: "📹 给主场球迷的问候视频", hint: "名气↑", fx: (S) => addFame(S, 10) },
    ] },
  cupfinal: { emoji: "🏆", title: "决赛前夜", text: (S, d) => `${S.pro.club}杀入${d.cup}决赛!大战在即,你有些睡不着。`,
    choices: [
      { label: "😴 早点睡", hint: "状态大幅↑", fx: (S) => addCond(S, 20) },
      { label: "🎞️ 分析对手录像", hint: "手感↑", fx: (S) => addForm(S, 1) },
      { label: "👪 邀请家人到球场", hint: "手感↑ 名气↑", fx: (S) => [addForm(S, 1), addFame(S, 5)].join(" · ") },
    ] },
  titlerace: { emoji: "🥇", title: "夺冠争夺战", text: (S, d) => `联赛排名第${d.rank},落后榜首${d.gap}分!剩下的每场都是决赛。`,
    choices: [
      { label: "🎤 用采访带动气氛", hint: "名气↑ 教练信任↑", fx: (S) => [addFame(S, 8), tr(S, 2)].join(" · ") },
      { label: "🧊 一场一场来", hint: "状态↑", fx: (S) => addCond(S, 12) },
    ] },
  rivalhurt: { emoji: "🏥", title: "宿敌受伤的消息", text: (S, d) => `听说${josa(R(S), "")}比赛中受伤被抬了下去。预计缺席${d.n}场比赛。`,
    choices: [
      { label: "💐 去探望", hint: "关系大幅↑", fx: (S) => addRel(S, 20) },
      { label: "💬 只发消息", hint: "关系↑", fx: (S) => addRel(S, 8) },
      { label: "😶 装作不知道", hint: "下次训练1.3倍 关系↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.3); return "下次训练1.3倍 · " + addRel(S, -8); } },
    ] },
  rivalmate: { emoji: "🤝", title: "与宿敌同队", text: (S) => `本赛季你和${josa(R(S), "")}穿上了同一件球衣。你们在训练场碰面了。`,
    choices: [
      { label: "🤝 主动伸手和解", hint: "关系大幅↑", fx: (S) => addRel(S, 15) },
      { label: "🔥 宣布争夺首发", hint: "下次训练1.4倍 关系↓", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "下次训练1.4倍 · " + addRel(S, -10); } },
    ] },
  rivalhattrick: { emoji: "😤", title: "宿敌的帽子戏法", text: (S, d) => `突发新闻:${R(S)}在${d.club}上演帽子戏法!集锦一直在刷屏。`,
    choices: [
      { label: "👏 发送祝贺", hint: "关系↑", fx: (S) => addRel(S, 8) },
      { label: "🔥 受刺激加练", hint: "下次训练1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "下次训练1.5倍"; } },
    ] },
  benched3: { emoji: "🪑", title: "连续第3场坐板凳", text: () => `已经连续三场坐板凳。这样下去成长也会停滞。`,
    choices: [
      { label: "🗣️ 和教练面谈", hint: "根据信任度决定下场是否首发", fx: (S) => { if (Math.random() < .35 + ((S.trust ?? 50) - 50) / 80) { S.flags.forceStart = true; return "教练:\"下场比赛给你机会。\" · " + tr(S, 2); } return "教练:\"现在还不行。\" · " + tr(S, -3); } },
      { label: "📤 申请转会", hint: "赛季末报价↑ · 教练信任大幅↓", fx: (S) => { S.flags.wantMove = true; return "经纪人已经开始行动 · " + tr(S, -12); } },
      { label: "🏋️ 默默训练", hint: "下次训练1.4倍 · 信任↑", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.4); return "下次训练1.4倍 · " + tr(S, 3); } },
    ] },
  contractlast: { emoji: "✍️", title: "合同最后一个赛季", text: (S) => `你与${S.pro.club}的合同本赛季到期。俱乐部在试探你的想法。`,
    choices: [
      { label: "🤝 表示想留下", hint: "教练信任↑ · 利于续约", fx: (S) => { S.flags.renewWill = true; return tr(S, 5); } },
      { label: "🌍 试探市场反应", hint: "赛季末报价↑ · 信任↓", fx: (S) => { S.flags.wantMove = true; return "经纪人联系了其他俱乐部 · " + tr(S, -5); } },
    ] },
  national: { get emoji() { return NATIONS[myNat()].flag; }, title: "国家队比赛征召!", text: (S, d) => `你入选了${NATIONS[myNat()].name}国家队名单!(${d.xi ? "首发" : "替补名单"})对手是${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}。`,
    choices: [
      { label: "🫡 应召", hint: "出战国家队比赛 · 名气↑ · 状态↓", fx: (S) => aMatch(S, S._d) },
      { label: "🩹 因伤病管理而婉拒", hint: "状态↑ · 教练信任↑", fx: (S) => [addCond(S, 10), tr(S, 2)].join(" · ") },
    ] },
  wcdropped: { emoji: "📋", title: "落选世界杯名单", text: () => `世界杯最终名单里没有你的名字。距离下一届还有4年。`,
    choices: [
      { label: "😤 咬紧牙关", hint: "下次训练1.5倍", fx: (S) => { S.buff = Math.max(S.buff || 1, 1.5); return "下次训练1.5倍"; } },
      { label: "🏟️ 专注效力球队", hint: "教练信任↑", fx: (S) => tr(S, 4) },
    ] },
  transferblocked: { emoji: "⛔", title: "俱乐部拒绝放人", text: (S, d) => `你接受了${d.club}的报价,但${S.pro.club}拒绝了这笔转会。`,
    choices: [
      { label: "🤝 接受", hint: "教练信任↑", fx: (S) => tr(S, 5) },
      { label: "📢 公开表达不满", hint: "名气↑ 信任大幅↓ · 下次放人概率↑", fx: (S) => { S.flags.wantMove = true; return [addFame(S, 5), tr(S, -15)].join(" · "); } },
    ] },
};
function pushSig(k, d = {}) {
  if (!S.sig) S.sig = [];
  if (S.sig.some((x) => x.k === k)) return;
  S.sig.push({ k, d, t: S.turn });
  if (S.sig.length > 4) S.sig.shift();
}
