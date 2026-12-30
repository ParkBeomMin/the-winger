/* 번역 도우미는 share.js가 정의하지만, 먼저 불리는 파일(events.js 등)에서도 쓸 수 있게 미리 만들어 둬요 */
if (typeof window.T !== "function") window.T = (ko, en) => (window.W2_LANG === "en" ? en : ko);
/* 더 윙어 2 : 라이벌 - 데이터 */
"use strict";

/* 버전 표시: index.html의 data.js?v= 값을 그대로 써요 (배포 때 ?v=만 올리면 메뉴·오류 기록·랭킹 기록이 같이 바뀌어요) */
const VERSION = "v" + (((document.currentScript && document.currentScript.src) || "").match(/[?&]v=([\d.]+)/) || [0, "2.12.1"])[1];

const STATS = [
  { key: "sho", name: "射门", emoji: "⚽", desc: "决定力·临门一脚" },
  { key: "pas", name: "传球", emoji: "🎯", desc: "视野·串联" },
  { key: "dri", name: "盘带", emoji: "🏃", desc: "突破·个人技巧" },
  { key: "def", name: "防守", emoji: "🛡️", desc: "抢断·站位" },
  { key: "sta", name: "体能", emoji: "🫀", desc: "耐力·恢复" },
  { key: "spd", name: "速度", emoji: "⚡", desc: "加速·爆发速度" },
];
const STAT_KEYS = STATS.map((s) => s.key);
const STAT_NAME = Object.fromEntries(STATS.map((s) => [s.key, s.name]));

const POS = {
  fw: { name: "前锋", short: "FW", emoji: "⚽", w: { sho: .36, spd: .2, dri: .2, pas: .1, sta: .1, def: .04 },
        moments: ["shot", "shot", "dribble", "pass", "shot", "dribble"], desc: "用进球说话的最前线" },
  wg: { name: "边锋", short: "WG", emoji: "🏃", w: { dri: .3, spd: .28, sho: .17, pas: .15, sta: .1, def: 0 },
        moments: ["dribble", "dribble", "shot", "pass", "shot"], desc: "撕破边路的突破" },
  mf: { name: "中场", short: "MF", emoji: "🎯", w: { pas: .36, sta: .2, dri: .15, def: .14, sho: .1, spd: .05 },
        moments: ["pass", "pass", "shot", "tackle", "dribble"], desc: "指挥比赛的中路" },
  df: { name: "后卫", short: "DF", emoji: "🛡️", w: { def: .45, sta: .2, spd: .15, pas: .15, sho: 0, dri: .05 },
        moments: ["tackle", "tackle", "tackle", "pass", "shot"], desc: "守护球门的盾牌" },
};

/* 유스 출신 — 스탯별 훈련 배수, 시작 보너스, 유스팀 유니폼 */
const ORIGINS = {
  kr: { name: "K联赛青训", flag: "🇰🇷", tag: "稳定成长", mul: { sho: 1, pas: 1.05, dri: 1, def: 1.1, sta: 1.15, spd: 1 },
        nat: "kr", fame: 0.9, kit: ["#d93a3a", "#ffffff"], team: "汉江青训", desc: "体能和踏实。伤病少,稳步成长" , injury: 0.7 },
  br: { name: "巴西青训", flag: "🇧🇷", tag: "桑巴个人技巧", mul: { sho: 1.05, pas: 1, dri: 1.3, def: .85, sta: .95, spd: 1.1 },
        nat: "br", fame: 1.2, kit: ["#f6d23a", "#1f7a3c"], team: "里约青训", desc: "盘带飞速提升。踢法华丽,名气涨得快", injury: 1 },
  en: { name: "英格兰青训营", flag: "🇬🇧", tag: "身体与速度", mul: { sho: 1.1, pas: .95, dri: .95, def: 1, sta: 1.15, spd: 1.25 },
        nat: "en", fame: 1.1, kit: ["#f2f2f2", "#1b2a6b"], team: "诺斯波特青训营", desc: "又快又强。不过对抗比较凶", injury: 1.2 },
  es: { name: "西班牙青训", flag: "🇪🇸", tag: "传控足球", mul: { sho: 1, pas: 1.3, dri: 1.1, def: 1, sta: .95, spd: .95 },
        nat: "es", fame: 1.0, kit: ["#7b1f3a", "#f2c14e"], team: "马雷亚青训", desc: "传球与视野。中场球员的最佳学校", injury: 1 },
  jp: { name: "日本青训", flag: "🇯🇵", tag: "基本功与勤奋", mul: { sho: .95, pas: 1.15, dri: 1.05, def: .9, sta: 1.1, spd: 1.15 },
        nat: "jp", fame: 0.95, kit: ["#1f3f9a", "#ffffff"], team: "潮风青训", desc: "传球与速度。小伤少，稳步成长", injury: 0.8 },
  de: { name: "德国青训营", flag: "🇩🇪", tag: "重炮与体能", mul: { sho: 1.2, pas: 1.05, dri: .9, def: 1.05, sta: 1.15, spd: 1 },
        nat: "de", fame: 1.0, kit: ["#e8e8e8", "#222222"], team: "莱茵塔尔青训营", desc: "射门与体能。培养不知疲倦的射手", injury: 0.9 },
  it: { name: "意大利青训", flag: "🇮🇹", tag: "防守之国", mul: { sho: 1, pas: 1.1, dri: .95, def: 1.3, sta: 1.05, spd: .9 },
        nat: "it", fame: 1.0, kit: ["#2c6fd6", "#ffffff"], team: "贝尔蒙特青训", desc: "防守学得最好。不过速度稍慢", injury: 0.9 },
  fr: { name: "法国青训营", flag: "🇫🇷", tag: "爆发速度", mul: { sho: 1.15, pas: .95, dri: 1.1, def: .95, sta: .95, spd: 1.2 },
        nat: "fr", fame: 1.1, kit: ["#23408f", "#e23b3b"], team: "索莱伊青训营", desc: "快速突入直接射门。适合进攻球员", injury: 1 },
  nl: { name: "荷兰青训", flag: "🇳🇱", tag: "攻势足球", mul: { sho: 1.15, pas: 1.2, dri: 1.05, def: .95, sta: .95, spd: 1 },
        nat: "nl", fame: 1.05, kit: ["#ff8c3a", "#1b2a4a"], team: "布劳哈芬青训", desc: "传球和射门一起成长。防守较弱", injury: 1 },
  ar: { name: "阿根廷青训", flag: "🇦🇷", tag: "街头足球", mul: { sho: 1.15, pas: 1.1, dri: 1.25, def: .85, sta: .95, spd: 1 },
        nat: "ar", fame: 1.15, kit: ["#8fc4ff", "#ffffff"], team: "潘佩罗青训", desc: "盘带与射门。对抗凶狠，伤病偏多", injury: 1.1 },
  cn: { name: "中国青训", flag: "🇨🇳", tag: "扎实的体能与防守", mul: { sho: 1.05, pas: .95, dri: .9, def: 1.2, sta: 1.2, spd: 1 },
        nat: "cn", fame: 1.0, kit: ["#d7262e", "#ffd84a"], team: "苍龙青训", desc: "防守与体能。不易受伤，但盘带成长较慢", injury: 0.9 },
};

/* 구단 이름을 바꿨을 때: 옛 저장과 은퇴 기록에는 이름이 글자 그대로 들어 있어서 읽을 때 새 이름으로 바꿔요 (v2.19.4) */
const CLUB_RENAME = [["马德里竞技", "马德里红白"], ["马德里皇家", "马德里王冠"]];
const clubFix = (s) => typeof s === "string" ? CLUB_RENAME.reduce((t, [a, b]) => t.split(a).join(b), s) : s;
/* 리그 — 전부 가상 클럽. mix: 그 리그 선수들의 국적 비율 */
const LEAGUES = [
  { id: 0, name: "K联赛1", flag: "🇰🇷", nat: "kr", tier: 1, pay: 30, prestige: 1, mix: [["kr", 86], ["br", 6], ["jp", 3], ["pt", 2], ["ar", 3], ["cn", 2]],
    clubs: [["首尔红风暴", 68, "#c62f3a", "#111"], ["汉江联", 66, "#2a62c9", "#fff"], ["釜山海风FC", 64, "#1c8fb5", "#fff"],
            ["仁川海军陆战队", 62, "#14325c", "#59b4ff"], ["大邱天空", 61, "#69b8f0", "#123"], ["蔚山鲸鱼FC", 65, "#1a4ea0", "#ffd23f"],
            ["光州雷霆", 58, "#f2c21b", "#222"], ["全州绿", 67, "#16733a", "#fff"], ["济州岳FC", 59, "#ef7a1a", "#fff"], ["江原山脉FC", 57, "#ff8c3a", "#16325c"]] },
  { id: 1, name: "J联赛", flag: "🇯🇵", nat: "jp", tier: 1, pay: 34, prestige: 1, mix: [["jp", 85], ["br", 8], ["kr", 4], ["es", 3], ["cn", 2]],
    clubs: [["横滨蓝风", 69, "#1c3f94", "#fff"], ["川崎先锋", 68, "#2c9fd6", "#111"], ["大阪樱花FC", 65, "#e05a8a", "#fff"],
            ["名古屋鲸石", 64, "#d6202a", "#ffd23f"], ["鹿岛鹿角", 66, "#8a1c2b", "#fff"], ["浦和红钻", 67, "#c8102e", "#111"],
            ["札幌白雪", 60, "#222", "#e03030"], ["福冈海浪", 61, "#1a4ea0", "#c0c0c0"], ["仙台金", 58, "#f2c21b", "#1c3f94"], ["京都紫曦", 62, "#5a2a82", "#fff"]] },
  { id: 2, name: "荷兰联赛", flag: "🇳🇱", nat: "nl", tier: 2, pay: 80, prestige: 2, mix: [["nl", 55], ["br", 8], ["de", 8], ["fr", 6], ["kr", 4], ["jp", 5], ["ar", 4], ["es", 4], ["en", 6], ["us", 2], ["mx", 1], ["ma", 4], ["ng", 2], ["cn", 1]],
    clubs: [["艾恩德FC", 77, "#d6202a", "#fff"], ["哈勒姆之星", 75, "#ffffff", "#c22"], ["兹沃勒联", 70, "#2457b7", "#fff"],
            ["莱顿SV", 69, "#1f8a4c", "#fff"], ["布雷达国王", 68, "#f6d23a", "#222"], ["蒂尔堡FC", 66, "#5a2a82", "#fff"],
            ["阿纳姆流浪者", 67, "#111", "#ffd23f"], ["马斯特里赫特VV", 64, "#e4572e", "#fff"], ["乌得勒支SC", 72, "#c8102e", "#fff"], ["代尔夫特09", 63, "#0e6e8c", "#fff"]] },
  { id: 3, name: "葡萄牙联赛", flag: "🇵🇹", nat: "pt", tier: 2, pay: 85, prestige: 2, mix: [["pt", 50], ["br", 22], ["ar", 8], ["es", 6], ["fr", 5], ["jp", 3], ["kr", 3], ["nl", 3], ["mx", 1], ["ma", 2], ["ng", 2], ["cn", 1]],
    clubs: [["里斯本之鹰", 78, "#c8102e", "#fff"], ["波尔图之龙", 77, "#1c3f94", "#fff"], ["布拉加勇士", 72, "#e03030", "#fff"],
            ["里斯本之狮", 75, "#16733a", "#fff"], ["吉马良斯FC", 68, "#fff", "#111"], ["科英布拉学院", 64, "#111", "#fff"],
            ["法鲁海洋", 62, "#2c9fd6", "#fff"], ["马德拉SC", 63, "#1f8a4c", "#ffd23f"], ["阿威罗FC", 65, "#1a4ea0", "#ffd23f"], ["塞图巴尔胜利", 66, "#222", "#1f8a4c"]] },
  { id: 4, name: "西班牙联赛", flag: "🇪🇸", nat: "es", tier: 3, pay: 210, prestige: 3, mix: [["es", 48], ["ar", 10], ["br", 10], ["fr", 9], ["pt", 5], ["de", 4], ["en", 4], ["nl", 4], ["kr", 3], ["jp", 3], ["mx", 3], ["us", 1], ["ma", 2], ["ng", 1]],
    clubs: [["马德里王冠", 86, "#ffffff", "#d4af37"], ["巴塞罗蓝红", 85, "#1c3f94", "#a50044"], ["马德里红白", 81, "#c8102e", "#fff"],
            ["塞维利亚之星", 77, "#fff", "#d6202a"], ["瓦伦西亚橙", 75, "#111", "#ff8c3a"], ["毕尔巴鄂雄狮", 76, "#e03030", "#fff"],
            ["比利亚黄", 74, "#f6d23a", "#1c3f94"], ["索西埃达蓝", 75, "#2c9fd6", "#fff"], ["贝蒂卡绿", 74, "#1f8a4c", "#fff"], ["塞尔塔天空", 71, "#9fd3ff", "#c8102e"]] },
  { id: 5, name: "超级组", flag: "🇬🇧", nat: "en", tier: 3, pay: 220, prestige: 3, mix: [["en", 40], ["fr", 9], ["br", 8], ["es", 7], ["pt", 6], ["ar", 6], ["nl", 6], ["de", 6], ["kr", 4], ["jp", 3], ["it", 5], ["us", 3], ["mx", 1], ["ma", 1], ["ng", 3]],
    clubs: [["金斯布里奇联", 86, "#c8102e", "#fff"], ["诺斯波特城", 85, "#7fc4ee", "#123"], ["米尔本流浪者", 82, "#1b3f94", "#fff"],
            ["港城FC", 80, "#1c1c1c", "#ffd23f"], ["石门", 78, "#6a0d34", "#9ed0f0"], ["红磨坊FC", 77, "#e03030", "#111"],
            ["灰烬原", 75, "#f5f5f5", "#122"], ["明水", 74, "#2d7ad6", "#fff"], ["西霍尔姆", 73, "#7a2b4a", "#9fd3ff"], ["皇冠公园", 71, "#0b5b3a", "#fff"]] },
  // ---------- 2부 리그 (나라마다 10팀, 시즌 끝나면 1부 하위 2팀 ↔ 2부 상위 2팀 승강) ----------
  { id: 6, name: "K联赛2", flag: "🇰🇷", nat: "kr", tier: .5, pay: 14, prestige: .6, up: 0, mix: [["kr", 92], ["br", 5], ["jp", 3], ["cn", 3]],
    clubs: [["水原蓝鹰", 57, "#1c3f94", "#fff"], ["安养红狐", 56, "#d6202a", "#fff"], ["城南银", 55, "#9aa3ad", "#111"],
            ["清州烈火", 54, "#e4572e", "#111"], ["天安之星", 53, "#2c9fd6", "#ffd23f"], ["金浦河FC", 52, "#0e6e8c", "#fff"],
            ["牙山朝阳", 51, "#f2c21b", "#c62f3a"], ["浦项钢铁", 56, "#222", "#e03030"], ["昌原海军", 50, "#14325c", "#fff"], ["丽水龙丘", 49, "#1f8a4c", "#ffd23f"]] },
  { id: 7, name: "J2联赛", flag: "🇯🇵", nat: "jp", tier: .5, pay: 16, prestige: .6, up: 1, mix: [["jp", 90], ["br", 6], ["kr", 4], ["cn", 3]],
    clubs: [["清水橙脉", 58, "#ff8c3a", "#fff"], ["神户海港", 57, "#8a1c2b", "#fff"], ["新潟白天鹅", 56, "#ffffff", "#ff8c3a"],
            ["广岛紫翼", 55, "#5a2a82", "#fff"], ["冈山红桥", 54, "#c8102e", "#fff"], ["德岛蓝魂", 53, "#1a4ea0", "#fff"],
            ["山形蒙特", 52, "#14325c", "#c0c0c0"], ["长崎水手", 54, "#2c9fd6", "#ff8c3a"], ["金泽金", 51, "#d4af37", "#111"], ["大分三位一体", 50, "#1c3f94", "#f2c21b"]] },
  { id: 8, name: "荷兰乙级", flag: "🇳🇱", nat: "nl", tier: 1.5, pay: 36, prestige: 1.2, up: 2, mix: [["nl", 70], ["br", 5], ["de", 6], ["en", 5], ["fr", 5], ["jp", 4], ["kr", 5], ["ma", 4], ["ng", 2]],
    clubs: [["赫罗宁FC", 62, "#1f8a4c", "#fff"], ["阿尔克马尔CS", 61, "#c8102e", "#fff"], ["海伦SC", 60, "#1c3f94", "#fff"],
            ["奈梅亨城", 59, "#c8102e", "#111"], ["卡特韦克之星", 57, "#f6d23a", "#1c3f94"], ["恩斯赫德红", 58, "#e03030", "#fff"],
            ["登博斯之龙", 56, "#ffffff", "#c8102e"], ["罗森达尔FC", 55, "#5a2a82", "#fff"], ["德芬特蓝", 57, "#2457b7", "#fff"], ["福伦丹橙", 54, "#ff8c3a", "#111"]] },
  { id: 9, name: "葡萄牙乙级", flag: "🇵🇹", nat: "pt", tier: 1.5, pay: 38, prestige: 1.2, up: 3, mix: [["pt", 62], ["br", 20], ["ar", 6], ["es", 5], ["fr", 4], ["kr", 3], ["mx", 2], ["ma", 1], ["ng", 3]],
    clubs: [["波尔蒂芒海浪", 61, "#111", "#fff"], ["维泽拉红翼", 60, "#c8102e", "#fff"], ["沙维什之泉", 59, "#2c9fd6", "#c8102e"],
            ["托雷斯FC", 58, "#1f8a4c", "#fff"], ["佩纳菲尔绿", 57, "#16733a", "#ffd23f"], ["马夫拉海军", 56, "#14325c", "#ffd23f"],
            ["莱里亚城堡", 57, "#ffffff", "#111"], ["奥利维拉联", 55, "#1c3f94", "#e03030"], ["维塞乌学院", 54, "#111", "#ffd23f"], ["奥雷FC", 53, "#e4572e", "#fff"]] },
  { id: 10, name: "西班牙乙级", flag: "🇪🇸", nat: "es", tier: 2.5, pay: 90, prestige: 1.8, up: 4, mix: [["es", 62], ["ar", 9], ["br", 7], ["fr", 6], ["pt", 5], ["kr", 4], ["jp", 3], ["nl", 4], ["mx", 3], ["ma", 2]],
    clubs: [["萨拉戈萨雄狮", 69, "#1c3f94", "#fff"], ["希洪水手", 68, "#c8102e", "#fff"], ["奥维耶多蓝", 67, "#1a4ea0", "#fff"],
            ["马拉加海岸", 68, "#2c9fd6", "#fff"], ["拉科鲁尼亚大西洋", 66, "#1c3f94", "#ffffff"], ["桑坦德坎塔布里亚", 65, "#1f8a4c", "#fff"],
            ["埃尔切棕榈", 65, "#16733a", "#fff"], ["阿尔梅里亚太阳", 64, "#e03030", "#fff"], ["布尔戈斯卡斯蒂利亚", 63, "#111", "#fff"], ["加的斯黄", 62, "#f6d23a", "#1c3f94"]] },
  { id: 11, name: "冠军组", flag: "🇬🇧", nat: "en", tier: 2.5, pay: 100, prestige: 1.8, up: 5, mix: [["en", 52], ["fr", 7], ["br", 6], ["es", 6], ["pt", 5], ["ar", 5], ["nl", 6], ["de", 6], ["kr", 4], ["jp", 3], ["us", 3], ["ng", 4]],
    clubs: [["里弗顿FC", 70, "#c8102e", "#fff"], ["奥克菲尔德联", 69, "#1c3f94", "#fff"], ["修道院门", 68, "#5a2a82", "#ffd23f"],
            ["银谷", 67, "#9aa3ad", "#111"], ["溪畔城", 66, "#2c9fd6", "#fff"], ["高地游骑兵", 65, "#16733a", "#fff"],
            ["波特威克镇", 64, "#e4572e", "#111"], ["北门", 65, "#111", "#ffd23f"], ["黑石谷", 63, "#222", "#c0c0c0"], ["东购物中心FC", 62, "#c8102e", "#1c3f94"]] },
  // ---------- 五大联赛补全 (v2.13.0): 德国、意大利、法国的甲级和乙级 ----------
  { id: 12, name: "德国联赛", flag: "🇩🇪", nat: "de", tier: 3, pay: 190, prestige: 2.8, mix: [["de", 50], ["fr", 7], ["nl", 5], ["br", 6], ["es", 4], ["en", 5], ["it", 3], ["pt", 3], ["ar", 3], ["kr", 4], ["jp", 5], ["us", 3], ["mx", 2], ["ma", 2], ["ng", 2]],
    clubs: [["慕尼黑红石", 84, "#c8102e", "#fff"], ["多特黄闪电", 82, "#f6d23a", "#111"], ["莱比皇冠", 79, "#fff", "#d6202a"],
            ["勒沃库闪电", 78, "#e03030", "#111"], ["法兰克雄鹰", 76, "#111", "#c8102e"], ["斯图特荒原", 75, "#fff", "#c8102e"],
            ["沃尔夫绿林", 74, "#1f8a4c", "#fff"], ["门兴莱茵之隼", 72, "#16733a", "#fff"], ["不来梅海港", 71, "#2a9d5c", "#fff"],
            ["弗莱黑衫", 70, "#c8102e", "#111"]] },
  { id: 13, name: "意大利联赛", flag: "🇮🇹", nat: "it", tier: 3, pay: 175, prestige: 2.7, mix: [["it", 50], ["ar", 9], ["br", 8], ["fr", 7], ["es", 5], ["pt", 4], ["de", 4], ["nl", 3], ["en", 2], ["kr", 3], ["jp", 3], ["us", 1], ["mx", 1], ["ma", 1], ["ng", 2]],
    clubs: [["米兰之星", 83, "#c8102e", "#111"], ["都灵尖塔", 82, "#fff", "#111"], ["米兰蔚蓝", 81, "#1c3f94", "#111"],
            ["那不勒斯之海", 79, "#2c9fd6", "#fff"], ["贝尔加莫黑", 76, "#1c3f94", "#111"], ["罗马斗兽场", 77, "#8a1c2b", "#f6d23a"],
            ["罗马台伯河", 75, "#9fd3ff", "#fff"], ["佛罗伦萨百合", 73, "#5a2a82", "#fff"], ["博洛尼亚塔楼", 71, "#c8102e", "#1c3f94"],
            ["热那亚港湾", 70, "#14325c", "#c8102e"]] },
  { id: 14, name: "法国联赛", flag: "🇫🇷", nat: "fr", tier: 2.5, pay: 140, prestige: 2.4, mix: [["fr", 55], ["br", 8], ["pt", 6], ["es", 5], ["ar", 5], ["it", 3], ["de", 3], ["nl", 3], ["en", 3], ["kr", 3], ["jp", 3], ["us", 2], ["mx", 1], ["ma", 5], ["ng", 3]],
    clubs: [["巴黎之光", 82, "#1c3f94", "#c8102e"], ["马赛福西", 77, "#9fd3ff", "#fff"], ["摩纳岩石", 76, "#c8102e", "#fff"],
            ["里昂罗讷", 75, "#fff", "#1c3f94"], ["里尔佛兰德", 74, "#c8102e", "#14325c"], ["雷恩布列塔尼", 72, "#c8102e", "#111"],
            ["尼斯蔚蓝", 71, "#111", "#c8102e"], ["朗斯矿工", 70, "#f6d23a", "#c8102e"], ["南特卢瓦尔", 68, "#f6d23a", "#1f8a4c"],
            ["波尔多葡萄园", 67, "#14325c", "#fff"]] },
  { id: 15, name: "德国乙级", flag: "🇩🇪", nat: "de", tier: 2, pay: 70, prestige: 1.5, up: 12, mix: [["de", 72], ["nl", 4], ["fr", 4], ["br", 4], ["en", 3], ["kr", 4], ["jp", 5], ["us", 2], ["mx", 2], ["ma", 2], ["ng", 2]],
    clubs: [["汉布汉萨", 67, "#1c3f94", "#fff"], ["科隆穹顶", 66, "#fff", "#c8102e"], ["汉诺威雄狮", 64, "#1f8a4c", "#111"],
            ["杜塞尔莱茵", 63, "#c8102e", "#fff"], ["纽伦城堡", 63, "#8a1c2b", "#fff"], ["凯泽普法尔茨", 62, "#c8102e", "#111"],
            ["卡尔斯巴登", 61, "#1c3f94", "#fff"], ["布劳恩之狮", 61, "#f6d23a", "#1c3f94"], ["罗斯托波罗的海", 60, "#2c9fd6", "#fff"],
            ["比勒阿尔姆", 60, "#111", "#fff"]] },
  { id: 16, name: "意大利乙级", flag: "🇮🇹", nat: "it", tier: 2, pay: 65, prestige: 1.5, up: 13, mix: [["it", 74], ["ar", 6], ["br", 6], ["fr", 4], ["es", 3], ["kr", 2], ["jp", 3], ["mx", 2], ["ma", 2], ["ng", 3]],
    clubs: [["帕尔马十字", 66, "#f6d23a", "#1c3f94"], ["巴勒莫玫瑰", 64, "#e05a8a", "#111"], ["巴里小公鸡", 63, "#fff", "#c8102e"],
            ["威尼斯泻湖", 63, "#ff8c3a", "#1f8a4c"], ["卡利亚里之岛", 62, "#c8102e", "#1c3f94"], ["布雷西亚山峰", 61, "#1c3f94", "#fff"],
            ["摩德纳艾米利亚", 61, "#f6d23a", "#14325c"], ["佩鲁贾翁布里亚", 60, "#c8102e", "#fff"], ["切塞纳罗马涅", 60, "#fff", "#111"],
            ["的里雅斯特布拉风", 59, "#8a1c2b", "#fff"]] },
  { id: 17, name: "法国乙级", flag: "🇫🇷", nat: "fr", tier: 1.5, pay: 45, prestige: 1.2, up: 14, mix: [["fr", 76], ["br", 5], ["pt", 4], ["es", 3], ["it", 3], ["kr", 3], ["jp", 3], ["us", 2], ["mx", 1], ["ma", 5], ["ng", 3]],
    clubs: [["圣埃蒂安矿山", 62, "#1f8a4c", "#fff"], ["梅斯洛林", 60, "#8a1c2b", "#fff"], ["卡昂诺曼底", 59, "#1c3f94", "#c8102e"],
            ["勒阿弗尔海军", 58, "#2c9fd6", "#1c3f94"], ["索肖汝拉", 58, "#f6d23a", "#1c3f94"], ["格勒诺布尔阿尔卑斯", 57, "#14325c", "#fff"],
            ["阿雅克肖科西嘉", 57, "#c8102e", "#fff"], ["亚眠索姆", 56, "#fff", "#111"], ["第戎勃艮第", 56, "#c8102e", "#f6d23a"],
            ["尼姆加尔", 55, "#e4572e", "#fff"]] },
  // ---------- 海湾之星联赛 (v2.13.0): 年薪最高，水平较低。无乙级，只向29岁以上、OVR 75以上的球员报价 ----------
  { id: 18, name: "海湾之星联赛", flag: "🇸🇦", nat: "sa", tier: 1.5, pay: 400, prestige: 0.8, gulf: true, mix: [["sa", 45], ["br", 12], ["fr", 7], ["pt", 7], ["es", 6], ["ar", 6], ["en", 4], ["de", 4], ["it", 3], ["nl", 2], ["mx", 2], ["kr", 1], ["jp", 1], ["ma", 4], ["ng", 2], ["cn", 4]],
    clubs: [["利雅得猎鹰", 72, "#1c3f94", "#fff"], ["吉达绿洲", 71, "#f6d23a", "#111"], ["多哈珍珠", 70, "#8a1c2b", "#fff"],
            ["迪拜天际线", 70, "#c8102e", "#d4af37"], ["阿布扎比沙暴", 68, "#d4af37", "#111"], ["达曼海湾FC", 66, "#1f8a4c", "#fff"],
            ["麦地那棕榈", 65, "#16733a", "#f6d23a"], ["马斯喀特海岸", 64, "#2457b7", "#fff"], ["科威特塔楼", 63, "#2c9fd6", "#fff"],
            ["麦纳麦沙丘", 62, "#ff8c3a", "#111"]] },
];
const TIER_OF = (lgId) => LEAGUES[lgId].tier;
LEAGUES.forEach((l) => { l.div = l.up != null ? 2 : 1; if (l.up != null) LEAGUES[l.up].down = l.id; });
const TOP_LEAGUES = LEAGUES.filter((l) => l.div === 1);

/* 대륙컵 — 지난 시즌 순위 상위 팀이 나가요. at: 그 리그 라운드가 끝난 뒤 열리는 단계 */
const CUPS = {
  // 冠军杯8队: 西班牙2、英格兰2、德国、意大利、法国各1，最后1个名额由荷兰(偶数赛季)和葡萄牙(奇数赛季)轮流 (v2.13.0)
  eu: { name: "冠军杯", emoji: "🏆", leagues: [4, 5, 12, 13, 14, [2, 3]], spots: [2, 2, 1, 1, 1, 1], at: [6, 12, 17], prize: [150, 300, 800], weight: 3 },
  // 亚洲杯4队: 韩国1、日本1、海湾2 (v2.13.0)
  as: { name: "亚洲冠军杯", emoji: "🌏", leagues: [0, 1, 18], spots: [1, 1, 2], at: [8, 16], prize: [60, 150], weight: 1.5 },
};
/* 洲际杯参赛联赛: [a, b] 每赛季轮换 (偶数赛季 a，奇数赛季 b) */
const cupLg = (x, season) => Array.isArray(x) ? x[(season || 1) % 2 === 0 ? 0 : 1] : x;
const CUP_STAGE = { 8: "8强", 4: "4强", 2: "决赛" };

/* 국적 — 이름은 그 나라 말맛을 살린 가상 조합이에요 */
const NATIONS = {
  kr: { name: "韩国", flag: "🇰🇷" }, jp: { name: "日本", flag: "🇯🇵" }, br: { name: "巴西", flag: "🇧🇷" }, ar: { name: "阿根廷", flag: "🇦🇷" },
  es: { name: "西班牙", flag: "🇪🇸" }, pt: { name: "葡萄牙", flag: "🇵🇹" }, en: { name: "英格兰", flag: "🏴" }, fr: { name: "法国", flag: "🇫🇷" },
  de: { name: "德国", flag: "🇩🇪" }, nl: { name: "荷兰", flag: "🇳🇱" }, it: { name: "意大利", flag: "🇮🇹" },
  us: { name: "美国", flag: "🇺🇸" }, mx: { name: "墨西哥", flag: "🇲🇽" }, sa: { name: "沙特阿拉伯", flag: "🇸🇦" },
  ma: { name: "摩洛哥", flag: "🇲🇦" }, ng: { name: "尼日利亚", flag: "🇳🇬" }, cn: { name: "中国", flag: "🇨🇳" },
};
/* 내 선수 국적 (v2.13.0). 값이 없는 옛 저장은 한국이에요 */
const isNat = (n) => typeof n === "string" && Object.prototype.hasOwnProperty.call(NATIONS, n);
const myNat = () => S && isNat(S.nat) ? S.nat : "kr";
const natTag = (n) => `${NATIONS[n].flag} ${NATIONS[n].name}`;
NATIONS.en.flag = "🇬🇧";
const NAME_POOL = {
  jp: [["Haruto", "Sota", "Yuto", "Ren", "Daiki", "Kaito", "Hiro", "Ryo", "Shinji", "Kento", "Aoi", "Takumi", "Yuma", "Kota"], ["Sato", "Suzuki", "Takahashi", "Tanaka", "Watanabe", "Ito", "Yamamoto", "Nakamura", "Kobayashi", "Kato", "Yoshida", "Mori", "Ishikawa", "Maeda"]],
  br: [["Gabriel", "Lucas", "Matheus", "Rafael", "Tiago", "Felipe", "Bruno", "Diego", "Everton", "Raul", "Vini", "Caio", "Danilo", "Júnior"], ["Silva", "Santos", "Oliveira", "Souza", "Ferreira", "Costa", "Rodrigues", "Almeida", "Lima", "Carvalho", "Gomes", "Menezes"]],
  ar: [["Matías", "Nicolás", "Ezequiel", "Gonzalo", "Facundo", "Enzo", "Rodrigo", "Mauro", "Leandro", "Julián", "Agustín"], ["Fernández", "González", "Rodríguez", "López", "Díaz", "Martínez", "Pérez", "Álvarez", "Romero", "Suárez"]],
  es: [["Alejandro", "Pablo", "Daniel", "Adrián", "Javier", "Sergio", "Iker", "Marcos", "Unai", "Álvaro", "Pedro", "Mikel"], ["García", "López", "Sánchez", "Romero", "Navarro", "Torres", "Ruiz", "Moreno", "Jiménez", "Molina", "Castillo", "Ortiz"]],
  pt: [["João", "Tiago", "Diogo", "Rúben", "Nuno", "Gonçalo", "Rafael", "André", "Bernardo", "Rafa", "Miguel"], ["Ferreira", "Correia", "Pires", "Marques", "Nunes", "Mendes", "Carvalho", "Soares", "Moreira", "Rocha"]],
  en: [["Jack", "Harry", "Oliver", "Charlie", "Mason", "George", "Thomas", "William", "James", "Declan", "Reece", "Connor"], ["Smith", "Jones", "Taylor", "Brown", "Walker", "Wright", "Green", "Hall", "Wood", "Clarke", "Hughes", "Baker"]],
  fr: [["Antoine", "Théo", "Kylian", "Hugo", "Lucas", "Mathis", "Rafael", "Olivier", "Adrien", "Nolan", "Baptiste"], ["Martin", "Bernard", "Dubois", "Leroux", "Moreau", "Laurent", "Girard", "Bonnet", "Lefebvre", "Fontaine", "Durand"]],
  de: [["Lucas", "Leon", "Finn", "Jonas", "Niklas", "Tim", "Julian", "Kai", "Maxi", "Florian", "Yannick"], ["Müller", "Schmidt", "Schneider", "Fischer", "Weber", "Meyer", "Wagner", "Becker", "Hoffmann", "Schulz", "Koch"]],
  nl: [["Daan", "Sem", "Luca", "Memphis", "Frenkie", "Matthijs", "Steven", "Denny", "Jasper", "Timmy"], ["De Jong", "Jansen", "De Vries", "Van der Berg", "Bakker", "Visser", "Smit", "Meijer", "De Baar", "Bos"]],
  it: [["Marco", "Lorenzo", "Federico", "Alessandro", "Niccolò", "Davide", "Matteo", "Gianluca", "Andrea"], ["Rossi", "Russo", "Ferrari", "Esposito", "Bianchi", "Romano", "Colombo", "Ricci", "Marino", "Greco"]],
  us: [["Tyler", "Christian", "Weston", "Josh", "Brandon", "Ryan", "Kevin", "Michael", "Jordan", "Austin", "Kyle", "Bryce"], ["Johnson", "Miller", "Davis", "Wilson", "Anderson", "Moore", "Jackson", "White", "Harris", "Thompson", "Young", "Allen"]],
  mx: [["Santiago", "Hernán", "Raúl", "Irving", "Edson", "Jesús", "Orlando", "Uriel", "César", "Luis", "Diego"], ["Hernández", "Ramírez", "Guzmán", "Chávez", "Flores", "Reyes", "Montes", "Vega", "Salazar", "Castro", "Mendoza"]],
  sa: [["Salem", "Fahad", "Abdullah", "Nawaf", "Yasser", "Mohammed", "Sultan", "Saud", "Hattan", "Ali", "Turki"], ["Al-Qahtani", "Al-Shahrani", "Al-Ghanamdi", "Al-Harbi", "Al-Ameri", "Al-Zahrani", "Al-Otaibi", "Al-Mutairi", "Al-Mahdi", "Al-Saqri"]],
  ma: [["Youssef", "Ayoub", "Bilal", "Hamza", "Ilias", "Anas", "Zakaria", "Ismail", "Karim", "Mehdi", "Omar", "Rachid"], ["El Amrani", "Bensalah", "El Haddad", "Benyoussef", "El Fassi", "Tazi", "El Idrissi", "Bouaziz", "Cherkaoui", "Berrada", "El Mansouri", "Rahmouni"]],
  ng: [["Chidi", "Emeka", "Ifeanyi", "Kelechi", "Obi", "Tunde", "Segun", "Uche", "Godwin", "Samson", "Ade", "Nnamdi"], ["Okafor", "Nwosu", "Okonkwo", "Olatunji", "Eken", "Akin", "Adebayo", "Ibe", "Musa", "Obinna", "Bala", "Ezebilo"]],
  cn: [["子涵", "明泽", "瑞峰", "凯文", "景轩", "泽宇", "逸辰", "浩宇", "俊熙", "子墨", "星河", "天乐"], ["王", "李", "唐", "陈", "赵", "周", "徐", "孙", "林", "高", "郭", "何"]],
};
/* 중국 이름은 성이 먼저예요: 왕쯔한. 영어판은 다른 나라처럼 이름 뒤에 성 */
const cnJoin = (g, s) => window.W2_LANG === "en" ? g + " " + s : s + g;
const cnName = () => cnJoin(pick(NAME_POOL.cn[0]), pick(NAME_POOL.cn[1]));
NAME_POOL.nl[0][1] = "Sem";
/* 세계 스타 (발롱도르 경쟁자) — 가상 인물 */
const WORLD_STARS = [
  ["Matteo Caldera", 91, 27], ["Luca Vander", 89, 29], ["Enzo Moretti", 88, 25], ["Kai Lindblom", 88, 31],
  ["Nico Delgado", 87, 24], ["Timo Reiner", 86, 28], ["Gian Forte", 86, 30], ["Dani Soler", 85, 23],
];

const KR_SUR = ["Kim", "Lee", "Park", "Choi", "Jung", "Kang", "Jo", "Yoon", "Jang", "Lim", "Han", "Oh", "Seo", "Shin", "Kwon"];
const KR_GIVEN = ["Dohyun", "Siwoo", "Juwon", "Hajun", "Eunwoo", "Seojun", "Minjun", "Jiho", "Yejun", "Sunwoo", "Taeo", "Gunwoo", "Rowoon", "Ian", "Yuchan", "Junhyuk"];
const EU_FIRST = ["Rio", "Kai", "Matteo", "Luca", "Nico", "Timo", "Enzo", "Dani", "Alex", "Pablo", "Miro", "Eric"];
const EU_LAST = ["Silva", "Werner", "Forte", "Castillo", "Moreno", "Vander", "Reiner", "Delgado", "Grey", "Harlow", "Soler", "Adan"];

/* 라이벌 성격 */
const RIVAL_TYPES = [
  { id: "genius", name: "傲慢天才", quote: "你？我会记住的。当作我集锦的背景。", mood: "😏" },
  { id: "grinder", name: "拼命三郎", quote: "天赋？我不懂那个。我只是比你多跑一次。", mood: "😤" },
  { id: "showman", name: "天生的表演家", quote: "镜头总是追着我。你很快就会明白。", mood: "😎" },
];

/* 아바타 팔레트 */
const SKINS = ["#f6d7b8", "#eac09a", "#d39a6a", "#a8693f", "#7a4a2a"];
const HAIR_COLORS = ["#1b1b1b", "#4a2e1a", "#8a5a2b", "#d9b25a", "#c0392b", "#e8e8e8", "#3a6bd6"];
const HAIR_STYLES = ["短发", "两边铲青", "卷发", "长发", "莫西干", "光头"];

/* 상점 */

const CAREER_GRADES = [
  [0, "🌱 短暂却闪耀的职业生涯"], [140, "👟 勤勉的职业球员"], [260, "🧢 稳定的主力"], [360, "🔑 球队核心"],
  [460, "💪 联赛代表球员"], [580, "🎖️ 联赛传奇"], [700, "🌟 风靡一个时代的球员"], [850, "🌐 世界级"],
  [1000, "👑 世界公认的球员"], [1200, "🏅 金球奖得主"], [1400, "🐐 足球史上的传奇"], [1650, "♾️ 不朽传说"],
  [1900, "🌍 改写足球史的球员"], [2400, "✨ 史上最强，GOAT"],
];

/* 받침에 맞는 조사 — josa("마테오", "이/가") → "마테오가" */
function josa(w, pair) {
  if (window.W2_LANG) return String(w);   // 영어·일본어·중국어판은 조사를 붙이지 않아요
  const c = String(w).charCodeAt(String(w).length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  const [a, b] = pair.split("/");
  return w + (has ? a : b);
}

/* Muse 엠블럼이 준비된 구단 (assets/crests/) */
const CREST_READY = new Set(["crest_0_0","crest_0_1","crest_0_2","crest_0_3","crest_0_4","crest_0_5","crest_0_6","crest_0_7","crest_0_8","crest_0_9","crest_1_0","crest_1_1","crest_1_2","crest_1_3","crest_1_4","crest_1_5","crest_1_6","crest_1_7","crest_1_8","crest_1_9","crest_2_0","crest_2_1","crest_2_2","crest_2_3","crest_2_4","crest_2_5","crest_2_6","crest_2_7","crest_2_8","crest_2_9","crest_3_0","crest_3_1","crest_3_2","crest_3_3","crest_3_4","crest_3_5","crest_3_6","crest_3_7","crest_3_8","crest_3_9","crest_4_0","crest_4_1","crest_4_2","crest_4_3","crest_4_4","crest_4_5","crest_4_6","crest_4_7","crest_4_8","crest_4_9","crest_5_0","crest_5_1","crest_5_2","crest_5_3","crest_5_4","crest_5_5","crest_5_6","crest_5_7","crest_5_8","crest_5_9","crest_6_0","crest_6_1","crest_6_2","crest_6_3","crest_6_4","crest_6_5","crest_6_6","crest_6_7","crest_6_8","crest_6_9","crest_7_0","crest_7_1","crest_7_2","crest_7_3","crest_7_4","crest_7_5","crest_7_6","crest_7_7","crest_7_8","crest_7_9","crest_8_0","crest_8_1","crest_8_2","crest_8_3","crest_8_4","crest_8_5","crest_8_6","crest_8_7","crest_8_8","crest_8_9","crest_9_0","crest_9_1","crest_9_2","crest_9_3","crest_9_4","crest_9_5","crest_9_6","crest_9_7","crest_9_8","crest_9_9","crest_10_0","crest_10_1","crest_10_2","crest_10_3","crest_10_4","crest_10_5","crest_10_6","crest_10_7","crest_10_8","crest_10_9","crest_11_0","crest_11_1","crest_11_2","crest_11_3","crest_11_4","crest_11_5","crest_11_6","crest_11_7","crest_11_8","crest_11_9","crest_12_0","crest_12_1","crest_12_2","crest_12_3","crest_12_4","crest_12_5","crest_12_6","crest_12_7","crest_12_8","crest_12_9","crest_13_0","crest_13_1","crest_13_2","crest_13_3","crest_13_4","crest_13_5","crest_13_6","crest_13_7","crest_13_8","crest_13_9","crest_14_0","crest_14_1","crest_14_2","crest_14_3","crest_14_4","crest_14_5","crest_14_6","crest_14_7","crest_14_8","crest_14_9","crest_15_0","crest_15_1","crest_15_2","crest_15_3","crest_15_4","crest_15_5","crest_15_6","crest_15_7","crest_15_8","crest_15_9","crest_16_0","crest_16_1","crest_16_2","crest_16_3","crest_16_4","crest_16_5","crest_16_6","crest_16_7","crest_16_8","crest_16_9","crest_17_0","crest_17_1","crest_17_2","crest_17_3","crest_17_4","crest_17_5","crest_17_6","crest_17_7","crest_17_8","crest_17_9","crest_18_0","crest_18_1","crest_18_2","crest_18_3","crest_18_4","crest_18_5","crest_18_6","crest_18_7","crest_18_8","crest_18_9"]);
