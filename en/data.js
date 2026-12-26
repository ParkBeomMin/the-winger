/* 번역 도우미는 share.js가 정의하지만, 먼저 불리는 파일(events.js 등)에서도 쓸 수 있게 미리 만들어 둬요 */
if (typeof window.T !== "function") window.T = (ko, en) => (window.W2_LANG === "en" ? en : ko);
/* 더 윙어 2 : 라이벌 - 데이터 */
"use strict";

/* 버전 표시: index.html의 data.js?v= 값을 그대로 써요 (배포 때 ?v=만 올리면 메뉴·오류 기록·랭킹 기록이 같이 바뀌어요) */
const VERSION = "v" + (((document.currentScript && document.currentScript.src) || "").match(/[?&]v=([\d.]+)/) || [0, "2.12.1"])[1];

const STATS = [
  { key: "sho", name: "Shooting", emoji: "⚽", desc: "Finishing & composure" },
  { key: "pas", name: "Passing", emoji: "🎯", desc: "Vision & link-up" },
  { key: "dri", name: "Dribbling", emoji: "🏃", desc: "Take-ons & skills" },
  { key: "def", name: "Defense", emoji: "🛡️", desc: "Tackling & positioning" },
  { key: "sta", name: "Stamina", emoji: "🫀", desc: "Endurance & recovery" },
  { key: "spd", name: "Speed", emoji: "⚡", desc: "Acceleration & burst" },
];
const STAT_KEYS = STATS.map((s) => s.key);
const STAT_NAME = Object.fromEntries(STATS.map((s) => [s.key, s.name]));

const POS = {
  fw: { name: "Forward", short: "FW", emoji: "⚽", w: { sho: .36, spd: .2, dri: .2, pas: .1, sta: .1, def: .04 },
        moments: ["shot", "shot", "dribble", "pass", "shot", "dribble"], desc: "The front line that talks with goals" },
  wg: { name: "Winger", short: "WG", emoji: "🏃", w: { dri: .3, spd: .28, sho: .17, pas: .15, sta: .1, def: 0 },
        moments: ["dribble", "dribble", "shot", "pass", "shot"], desc: "Breaking down the flanks" },
  mf: { name: "Midfielder", short: "MF", emoji: "🎯", w: { pas: .36, sta: .2, dri: .15, def: .14, sho: .1, spd: .05 },
        moments: ["pass", "pass", "shot", "tackle", "dribble"], desc: "Running the game from midfield" },
  df: { name: "Defender", short: "DF", emoji: "🛡️", w: { def: .45, sta: .2, spd: .15, pas: .15, sho: 0, dri: .05 },
        moments: ["tackle", "tackle", "tackle", "pass", "shot"], desc: "The shield guarding the goal" },
};

/* 유스 출신 — 스탯별 훈련 배수, 시작 보너스, 유스팀 유니폼 */
const ORIGINS = {
  kr: { name: "K League Youth", flag: "🇰🇷", tag: "Steady growth", mul: { sho: 1, pas: 1.05, dri: 1, def: 1.1, sta: 1.15, spd: 1 },
        nat: "kr", fame: 0.9, kit: ["#d93a3a", "#ffffff"], team: "Hangang Youth", desc: "Stamina and grit. Few injuries, grows steadily" , injury: 0.7 },
  br: { name: "Brazil Youth", flag: "🇧🇷", tag: "Samba skills", mul: { sho: 1.05, pas: 1, dri: 1.3, def: .85, sta: .95, spd: 1.1 },
        nat: "br", fame: 1.2, kit: ["#f6d23a", "#1f7a3c"], team: "Rio Youth", desc: "Dribbling shoots up. Flashy play earns Fame fast", injury: 1 },
  en: { name: "England Academy", flag: "🇬🇧", tag: "Physique and speed", mul: { sho: 1.1, pas: .95, dri: .95, def: 1, sta: 1.15, spd: 1.25 },
        nat: "en", fame: 1.1, kit: ["#f2f2f2", "#1b2a6b"], team: "Northport Academy", desc: "Fast and strong. But rough in physical duels", injury: 1.2 },
  es: { name: "Spain Youth", flag: "🇪🇸", tag: "Passing football", mul: { sho: 1, pas: 1.3, dri: 1.1, def: 1, sta: .95, spd: .95 },
        nat: "es", fame: 1.0, kit: ["#7b1f3a", "#f2c14e"], team: "Marea Youth", desc: "Passing and vision. The best school for midfielders", injury: 1 },
  jp: { name: "Japan Youth", flag: "🇯🇵", tag: "Fundamentals and graft", mul: { sho: .95, pas: 1.15, dri: 1.05, def: .9, sta: 1.1, spd: 1.15 },
        nat: "jp", fame: 0.95, kit: ["#1f3f9a", "#ffffff"], team: "Shiokaze Youth", desc: "Passing and speed. Steady growth, few knocks", injury: 0.8 },
  de: { name: "Germany Academy", flag: "🇩🇪", tag: "Power shots and stamina", mul: { sho: 1.2, pas: 1.05, dri: .9, def: 1.05, sta: 1.15, spd: 1 },
        nat: "de", fame: 1.0, kit: ["#e8e8e8", "#222222"], team: "Rheintal Academy", desc: "Shooting and stamina. A scorer who never tires", injury: 0.9 },
  it: { name: "Italy Youth", flag: "🇮🇹", tag: "Home of defending", mul: { sho: 1, pas: 1.1, dri: .95, def: 1.3, sta: 1.05, spd: .9 },
        nat: "it", fame: 1.0, kit: ["#2c6fd6", "#ffffff"], team: "Belmonte Youth", desc: "The best defensive school. A little slow, though", injury: 0.9 },
  fr: { name: "France Academy", flag: "🇫🇷", tag: "Explosive pace", mul: { sho: 1.15, pas: .95, dri: 1.1, def: .95, sta: .95, spd: 1.2 },
        nat: "fr", fame: 1.1, kit: ["#23408f", "#e23b3b"], team: "Soleil Academy", desc: "Burst in and shoot. Great for attackers", injury: 1 },
  nl: { name: "Netherlands Youth", flag: "🇳🇱", tag: "Attacking football", mul: { sho: 1.15, pas: 1.2, dri: 1.05, def: .95, sta: .95, spd: 1 },
        nat: "nl", fame: 1.05, kit: ["#ff8c3a", "#1b2a4a"], team: "Blauwhaven Youth", desc: "Grows passing and shooting. Weak at the back", injury: 1 },
  ar: { name: "Argentina Youth", flag: "🇦🇷", tag: "Street football", mul: { sho: 1.15, pas: 1.1, dri: 1.25, def: .85, sta: .95, spd: 1 },
        nat: "ar", fame: 1.15, kit: ["#8fc4ff", "#ffffff"], team: "Pampero Youth", desc: "Dribbling and shooting. Rough play, more injuries", injury: 1.1 },
  cn: { name: "China Youth", flag: "🇨🇳", tag: "Solid stamina and defending", mul: { sho: 1.05, pas: .95, dri: .9, def: 1.2, sta: 1.2, spd: 1 },
        nat: "cn", fame: 1.0, kit: ["#d7262e", "#ffd84a"], team: "Canglong Youth", desc: "Defending and stamina. Rarely injured, but dribbling grows slowly", injury: 0.9 },
};

/* 리그 — 전부 가상 클럽. mix: 그 리그 선수들의 국적 비율 */
const LEAGUES = [
  { id: 0, name: "K League 1", flag: "🇰🇷", nat: "kr", tier: 1, pay: 30, prestige: 1, mix: [["kr", 86], ["br", 6], ["jp", 3], ["pt", 2], ["ar", 3], ["cn", 2]],
    clubs: [["Seoul Redstorm", 68, "#c62f3a", "#111"], ["Hangang United", 66, "#2a62c9", "#fff"], ["Busan Sea Breeze FC", 64, "#1c8fb5", "#fff"],
            ["Incheon Marines", 62, "#14325c", "#59b4ff"], ["Daegu Sky", 61, "#69b8f0", "#123"], ["Ulsan Whales FC", 65, "#1a4ea0", "#ffd23f"],
            ["Gwangju Thunder", 58, "#f2c21b", "#222"], ["Jeonju Green", 67, "#16733a", "#fff"], ["Jeju Oreum FC", 59, "#ef7a1a", "#fff"], ["Gangwon Ridge FC", 57, "#ff8c3a", "#16325c"]] },
  { id: 1, name: "J.League", flag: "🇯🇵", nat: "jp", tier: 1, pay: 34, prestige: 1, mix: [["jp", 85], ["br", 8], ["kr", 4], ["es", 3], ["cn", 2]],
    clubs: [["Yokohama Blue Wind", 69, "#1c3f94", "#fff"], ["Kawasaki Frontiers", 68, "#2c9fd6", "#111"], ["Osaka Cherry FC", 65, "#e05a8a", "#fff"],
            ["Nagoya Grampustone", 64, "#d6202a", "#ffd23f"], ["Kashima Antlers", 66, "#8a1c2b", "#fff"], ["Urawa Red Diamonds", 67, "#c8102e", "#111"],
            ["Sapporo Snow", 60, "#222", "#e03030"], ["Fukuoka Wave", 61, "#1a4ea0", "#c0c0c0"], ["Sendai Gold", 58, "#f2c21b", "#1c3f94"], ["Kyoto Purple Sanga", 62, "#5a2a82", "#fff"]] },
  { id: 2, name: "Dutch League", flag: "🇳🇱", nat: "nl", tier: 2, pay: 80, prestige: 2, mix: [["nl", 55], ["br", 8], ["de", 8], ["fr", 6], ["kr", 4], ["jp", 5], ["ar", 4], ["es", 4], ["en", 6], ["us", 2], ["mx", 1], ["ma", 4], ["ng", 2], ["cn", 1]],
    clubs: [["Eind FC", 77, "#d6202a", "#fff"], ["Haarlem Star", 75, "#ffffff", "#c22"], ["Zwolle United", 70, "#2457b7", "#fff"],
            ["Leiden SV", 69, "#1f8a4c", "#fff"], ["Breda Kings", 68, "#f6d23a", "#222"], ["Tilburg FC", 66, "#5a2a82", "#fff"],
            ["Arnhem Rovers", 67, "#111", "#ffd23f"], ["Maastricht VV", 64, "#e4572e", "#fff"], ["Utrecht SC", 72, "#c8102e", "#fff"], ["Delft 09", 63, "#0e6e8c", "#fff"]] },
  { id: 3, name: "Portuguese League", flag: "🇵🇹", nat: "pt", tier: 2, pay: 85, prestige: 2, mix: [["pt", 50], ["br", 22], ["ar", 8], ["es", 6], ["fr", 5], ["jp", 3], ["kr", 3], ["nl", 3], ["mx", 1], ["ma", 2], ["ng", 2], ["cn", 1]],
    clubs: [["Lisboa Eagles", 78, "#c8102e", "#fff"], ["Porto Dragons", 77, "#1c3f94", "#fff"], ["Braga Warriors", 72, "#e03030", "#fff"],
            ["Lisboa Lions", 75, "#16733a", "#fff"], ["Guimarães FC", 68, "#fff", "#111"], ["Coimbra Académica", 64, "#111", "#fff"],
            ["Faro Ocean", 62, "#2c9fd6", "#fff"], ["Madeira SC", 63, "#1f8a4c", "#ffd23f"], ["Aveiro FC", 65, "#1a4ea0", "#ffd23f"], ["Setúbal Vitória", 66, "#222", "#1f8a4c"]] },
  { id: 4, name: "Spanish Liga", flag: "🇪🇸", nat: "es", tier: 3, pay: 210, prestige: 3, mix: [["es", 48], ["ar", 10], ["br", 10], ["fr", 9], ["pt", 5], ["de", 4], ["en", 4], ["nl", 4], ["kr", 3], ["jp", 3], ["mx", 3], ["us", 1], ["ma", 2], ["ng", 1]],
    clubs: [["Madrid Royal", 86, "#ffffff", "#d4af37"], ["Barcelo Blau", 85, "#1c3f94", "#a50044"], ["Madrid Atlético", 81, "#c8102e", "#fff"],
            ["Sevilla Estrella", 77, "#fff", "#d6202a"], ["Valencia Orange", 75, "#111", "#ff8c3a"], ["Bilbao Leones", 76, "#e03030", "#fff"],
            ["Villa Yellow", 74, "#f6d23a", "#1c3f94"], ["Sociedad Blue", 75, "#2c9fd6", "#fff"], ["Bética Verde", 74, "#1f8a4c", "#fff"], ["Celta Sky", 71, "#9fd3ff", "#c8102e"]] },
  { id: 5, name: "Premier Division", flag: "🇬🇧", nat: "en", tier: 3, pay: 220, prestige: 3, mix: [["en", 40], ["fr", 9], ["br", 8], ["es", 7], ["pt", 6], ["ar", 6], ["nl", 6], ["de", 6], ["kr", 4], ["jp", 3], ["it", 5], ["us", 3], ["mx", 1], ["ma", 1], ["ng", 3]],
    clubs: [["Kingsbridge United", 86, "#c8102e", "#fff"], ["Northport City", 85, "#7fc4ee", "#123"], ["Milburn Rovers", 82, "#1b3f94", "#fff"],
            ["Harbour City FC", 80, "#1c1c1c", "#ffd23f"], ["Stonegate", 78, "#6a0d34", "#9ed0f0"], ["Redmill FC", 77, "#e03030", "#111"],
            ["Ashfield", 75, "#f5f5f5", "#122"], ["Brightwater", 74, "#2d7ad6", "#fff"], ["Westholm", 73, "#7a2b4a", "#9fd3ff"], ["Crown Park", 71, "#0b5b3a", "#fff"]] },
  // ---------- 2부 리그 (나라마다 10팀, 시즌 끝나면 1부 하위 2팀 ↔ 2부 상위 2팀 승강) ----------
  { id: 6, name: "K League 2", flag: "🇰🇷", nat: "kr", tier: .5, pay: 14, prestige: .6, up: 0, mix: [["kr", 92], ["br", 5], ["jp", 3], ["cn", 3]],
    clubs: [["Suwon Bluehawk", 57, "#1c3f94", "#fff"], ["Anyang Red Fox", 56, "#d6202a", "#fff"], ["Seongnam Silver", 55, "#9aa3ad", "#111"],
            ["Cheongju Fire", 54, "#e4572e", "#111"], ["Cheonan Stars", 53, "#2c9fd6", "#ffd23f"], ["Gimpo River FC", 52, "#0e6e8c", "#fff"],
            ["Asan Sunrise", 51, "#f2c21b", "#c62f3a"], ["Pohang Iron", 56, "#222", "#e03030"], ["Changwon Marine", 50, "#14325c", "#fff"], ["Yeosu Dragonhill", 49, "#1f8a4c", "#ffd23f"]] },
  { id: 7, name: "J2 League", flag: "🇯🇵", nat: "jp", tier: .5, pay: 16, prestige: .6, up: 1, mix: [["jp", 90], ["br", 6], ["kr", 4], ["cn", 3]],
    clubs: [["Shimizu Orange Pulse", 58, "#ff8c3a", "#fff"], ["Kobe Harbor", 57, "#8a1c2b", "#fff"], ["Niigata White Swan", 56, "#ffffff", "#ff8c3a"],
            ["Hiroshima Purple Wing", 55, "#5a2a82", "#fff"], ["Okayama Red Bridge", 54, "#c8102e", "#fff"], ["Tokushima Blue Soul", 53, "#1a4ea0", "#fff"],
            ["Yamagata Monte", 52, "#14325c", "#c0c0c0"], ["Nagasaki Sailor", 54, "#2c9fd6", "#ff8c3a"], ["Kanazawa Gold", 51, "#d4af37", "#111"], ["Oita Trinity", 50, "#1c3f94", "#f2c21b"]] },
  { id: 8, name: "Dutch 2nd Division", flag: "🇳🇱", nat: "nl", tier: 1.5, pay: 36, prestige: 1.2, up: 2, mix: [["nl", 70], ["br", 5], ["de", 6], ["en", 5], ["fr", 5], ["jp", 4], ["kr", 5], ["ma", 4], ["ng", 2]],
    clubs: [["Groning FC", 62, "#1f8a4c", "#fff"], ["Alkmaar CS", 61, "#c8102e", "#fff"], ["Heeren SC", 60, "#1c3f94", "#fff"],
            ["Nijmegen City", 59, "#c8102e", "#111"], ["Katwijk Star", 57, "#f6d23a", "#1c3f94"], ["Enschede Red", 58, "#e03030", "#fff"],
            ["Den Bosch Dragons", 56, "#ffffff", "#c8102e"], ["Roosendaal FC", 55, "#5a2a82", "#fff"], ["Deventer Blue", 57, "#2457b7", "#fff"], ["Volendam Orange", 54, "#ff8c3a", "#111"]] },
  { id: 9, name: "Portugal 2nd Division", flag: "🇵🇹", nat: "pt", tier: 1.5, pay: 38, prestige: 1.2, up: 3, mix: [["pt", 62], ["br", 20], ["ar", 6], ["es", 5], ["fr", 4], ["kr", 3], ["mx", 2], ["ma", 1], ["ng", 3]],
    clubs: [["Portimao Wave", 61, "#111", "#fff"], ["Vizela Redwing", 60, "#c8102e", "#fff"], ["Chaves Spring", 59, "#2c9fd6", "#c8102e"],
            ["Torres FC", 58, "#1f8a4c", "#fff"], ["Penafiel Green", 57, "#16733a", "#ffd23f"], ["Mafra Marine", 56, "#14325c", "#ffd23f"],
            ["Leiria Castle", 57, "#ffffff", "#111"], ["Oliveira United", 55, "#1c3f94", "#e03030"], ["Viseu Academy", 54, "#111", "#ffd23f"], ["Ourem FC", 53, "#e4572e", "#fff"]] },
  { id: 10, name: "Spain Segunda", flag: "🇪🇸", nat: "es", tier: 2.5, pay: 90, prestige: 1.8, up: 4, mix: [["es", 62], ["ar", 9], ["br", 7], ["fr", 6], ["pt", 5], ["kr", 4], ["jp", 3], ["nl", 4], ["mx", 3], ["ma", 2]],
    clubs: [["Zaragoza Leo", 69, "#1c3f94", "#fff"], ["Gijon Marinero", 68, "#c8102e", "#fff"], ["Oviedo Blue", 67, "#1a4ea0", "#fff"],
            ["Malaga Costa", 68, "#2c9fd6", "#fff"], ["Coruna Atlantico", 66, "#1c3f94", "#ffffff"], ["Santander Cantabria", 65, "#1f8a4c", "#fff"],
            ["Elche Palm", 65, "#16733a", "#fff"], ["Almeria Sol", 64, "#e03030", "#fff"], ["Burgos Castilla", 63, "#111", "#fff"], ["Cadiz Amarillo", 62, "#f6d23a", "#1c3f94"]] },
  { id: 11, name: "Championship Division", flag: "🇬🇧", nat: "en", tier: 2.5, pay: 100, prestige: 1.8, up: 5, mix: [["en", 52], ["fr", 7], ["br", 6], ["es", 6], ["pt", 5], ["ar", 5], ["nl", 6], ["de", 6], ["kr", 4], ["jp", 3], ["us", 3], ["ng", 4]],
    clubs: [["Riverton FC", 70, "#c8102e", "#fff"], ["Oakfield United", 69, "#1c3f94", "#fff"], ["Abbeygate", 68, "#5a2a82", "#ffd23f"],
            ["Silverdale", 67, "#9aa3ad", "#111"], ["Brookside City", 66, "#2c9fd6", "#fff"], ["Highland Rangers", 65, "#16733a", "#fff"],
            ["Portwick Town", 64, "#e4572e", "#111"], ["Northgate", 65, "#111", "#ffd23f"], ["Blackstone Vale", 63, "#222", "#c0c0c0"], ["Eastmall FC", 62, "#c8102e", "#1c3f94"]] },
  // ---------- 빅5 완성 (v2.13.0): 독일·이탈리아·프랑스 1부와 2부 ----------
  { id: 12, name: "German Liga", flag: "🇩🇪", nat: "de", tier: 3, pay: 190, prestige: 2.8, mix: [["de", 50], ["fr", 7], ["nl", 5], ["br", 6], ["es", 4], ["en", 5], ["it", 3], ["pt", 3], ["ar", 3], ["kr", 4], ["jp", 5], ["us", 3], ["mx", 2], ["ma", 2], ["ng", 2]],
    clubs: [["Munich Rotstein", 84, "#c8102e", "#fff"], ["Dort Gelbblitz", 82, "#f6d23a", "#111"], ["Leip Krone", 79, "#fff", "#d6202a"],
            ["Leverku Blitz", 78, "#e03030", "#111"], ["Frank Adlers", 76, "#111", "#c8102e"], ["Stutt Heide", 75, "#fff", "#c8102e"],
            ["Wolf Grünwald", 74, "#1f8a4c", "#fff"], ["Mönchen Rheinfalken", 72, "#16733a", "#fff"], ["Bremen Hafen", 71, "#2a9d5c", "#fff"],
            ["Frei Schwarz", 70, "#c8102e", "#111"]] },
  { id: 13, name: "Italian Liga", flag: "🇮🇹", nat: "it", tier: 3, pay: 175, prestige: 2.7, mix: [["it", 50], ["ar", 9], ["br", 8], ["fr", 7], ["es", 5], ["pt", 4], ["de", 4], ["nl", 3], ["en", 2], ["kr", 3], ["jp", 3], ["us", 1], ["mx", 1], ["ma", 1], ["ng", 2]],
    clubs: [["Milano Stella", 83, "#c8102e", "#111"], ["Torino Mole", 82, "#fff", "#111"], ["Milano Azzurra", 81, "#1c3f94", "#111"],
            ["Napoli Mare", 79, "#2c9fd6", "#fff"], ["Bergamo Nera", 76, "#1c3f94", "#111"], ["Roma Colosseo", 77, "#8a1c2b", "#f6d23a"],
            ["Roma Tevere", 75, "#9fd3ff", "#fff"], ["Firenze Giglio", 73, "#5a2a82", "#fff"], ["Bologna Torre", 71, "#c8102e", "#1c3f94"],
            ["Genova Porto", 70, "#14325c", "#c8102e"]] },
  { id: 14, name: "French League", flag: "🇫🇷", nat: "fr", tier: 2.5, pay: 140, prestige: 2.4, mix: [["fr", 55], ["br", 8], ["pt", 6], ["es", 5], ["ar", 5], ["it", 3], ["de", 3], ["nl", 3], ["en", 3], ["kr", 3], ["jp", 3], ["us", 2], ["mx", 1], ["ma", 5], ["ng", 3]],
    clubs: [["Paris Lumière", 82, "#1c3f94", "#c8102e"], ["Marsei Phocée", 77, "#9fd3ff", "#fff"], ["Mona Rocher", 76, "#c8102e", "#fff"],
            ["Lyon Rhône", 75, "#fff", "#1c3f94"], ["Lille Flandre", 74, "#c8102e", "#14325c"], ["Rennes Bretagne", 72, "#c8102e", "#111"],
            ["Nice Azur", 71, "#111", "#c8102e"], ["Lens Mineur", 70, "#f6d23a", "#c8102e"], ["Nantes Loire", 68, "#f6d23a", "#1f8a4c"],
            ["Bordeaux Vigne", 67, "#14325c", "#fff"]] },
  { id: 15, name: "German 2nd Division", flag: "🇩🇪", nat: "de", tier: 2, pay: 70, prestige: 1.5, up: 12, mix: [["de", 72], ["nl", 4], ["fr", 4], ["br", 4], ["en", 3], ["kr", 4], ["jp", 5], ["us", 2], ["mx", 2], ["ma", 2], ["ng", 2]],
    clubs: [["Hambur Hansa", 67, "#1c3f94", "#fff"], ["Köln Dom", 66, "#fff", "#c8102e"], ["Hannover Leo", 64, "#1f8a4c", "#111"],
            ["Düssel Rhein", 63, "#c8102e", "#fff"], ["Nürn Burg", 63, "#8a1c2b", "#fff"], ["Kaiser Pfalz", 62, "#c8102e", "#111"],
            ["Karls Baden", 61, "#1c3f94", "#fff"], ["Braun Löwe", 61, "#f6d23a", "#1c3f94"], ["Rosto Ostsee", 60, "#2c9fd6", "#fff"],
            ["Biele Alm", 60, "#111", "#fff"]] },
  { id: 16, name: "Italian 2nd Division", flag: "🇮🇹", nat: "it", tier: 2, pay: 65, prestige: 1.5, up: 13, mix: [["it", 74], ["ar", 6], ["br", 6], ["fr", 4], ["es", 3], ["kr", 2], ["jp", 3], ["mx", 2], ["ma", 2], ["ng", 3]],
    clubs: [["Parma Croce", 66, "#f6d23a", "#1c3f94"], ["Palermo Rosa", 64, "#e05a8a", "#111"], ["Bari Galletto", 63, "#fff", "#c8102e"],
            ["Venezia Laguna", 63, "#ff8c3a", "#1f8a4c"], ["Cagliari Isola", 62, "#c8102e", "#1c3f94"], ["Brescia Alpi", 61, "#1c3f94", "#fff"],
            ["Modena Emilia", 61, "#f6d23a", "#14325c"], ["Perugia Umbria", 60, "#c8102e", "#fff"], ["Cesena Romagna", 60, "#fff", "#111"],
            ["Trieste Bora", 59, "#8a1c2b", "#fff"]] },
  { id: 17, name: "French 2nd Division", flag: "🇫🇷", nat: "fr", tier: 1.5, pay: 45, prestige: 1.2, up: 14, mix: [["fr", 76], ["br", 5], ["pt", 4], ["es", 3], ["it", 3], ["kr", 3], ["jp", 3], ["us", 2], ["mx", 1], ["ma", 5], ["ng", 3]],
    clubs: [["Saint-Étienne Mine", 62, "#1f8a4c", "#fff"], ["Metz Lorraine", 60, "#8a1c2b", "#fff"], ["Caen Normandie", 59, "#1c3f94", "#c8102e"],
            ["Le Havre Marine", 58, "#2c9fd6", "#1c3f94"], ["Sochaux Jura", 58, "#f6d23a", "#1c3f94"], ["Grenoble Alpes", 57, "#14325c", "#fff"],
            ["Ajaccio Corse", 57, "#c8102e", "#fff"], ["Amiens Somme", 56, "#fff", "#111"], ["Dijon Bourgogne", 56, "#c8102e", "#f6d23a"],
            ["Nîmes Gard", 55, "#e4572e", "#fff"]] },
  // ---------- 걸프 스타 리그 (v2.13.0): 연봉은 최고, 수준은 낮아요. 2부 없음, 29세 이상 OVR 75 이상만 제안 ----------
  { id: 18, name: "Gulf Star League", flag: "🇸🇦", nat: "sa", tier: 1.5, pay: 400, prestige: 0.8, gulf: true, mix: [["sa", 45], ["br", 12], ["fr", 7], ["pt", 7], ["es", 6], ["ar", 6], ["en", 4], ["de", 4], ["it", 3], ["nl", 2], ["mx", 2], ["kr", 1], ["jp", 1], ["ma", 4], ["ng", 2], ["cn", 4]],
    clubs: [["Riyadh Falcons", 72, "#1c3f94", "#fff"], ["Jeddah Oasis", 71, "#f6d23a", "#111"], ["Doha Pearl", 70, "#8a1c2b", "#fff"],
            ["Dubai Skyline", 70, "#c8102e", "#d4af37"], ["Abu Dhabi Sandstorm", 68, "#d4af37", "#111"], ["Dammam Gulf FC", 66, "#1f8a4c", "#fff"],
            ["Medina Palms", 65, "#16733a", "#f6d23a"], ["Muscat Coast", 64, "#2457b7", "#fff"], ["Kuwait Towers", 63, "#2c9fd6", "#fff"],
            ["Manama Dunes", 62, "#ff8c3a", "#111"]] },
];
const TIER_OF = (lgId) => LEAGUES[lgId].tier;
LEAGUES.forEach((l) => { l.div = l.up != null ? 2 : 1; if (l.up != null) LEAGUES[l.up].down = l.id; });
const TOP_LEAGUES = LEAGUES.filter((l) => l.div === 1);

/* 대륙컵 — 지난 시즌 순위 상위 팀이 나가요. at: 그 리그 라운드가 끝난 뒤 열리는 단계 */
const CUPS = {
  // 챔피언스 컵 8팀: 스페인 2, 잉글랜드 2, 독일·이탈리아·프랑스 1, 마지막 1자리는 네덜란드(짝수 시즌)·포르투갈(홀수 시즌)이 번갈아 (v2.13.0)
  eu: { name: "Champions Cup", emoji: "🏆", leagues: [4, 5, 12, 13, 14, [2, 3]], spots: [2, 2, 1, 1, 1, 1], at: [6, 12, 17], prize: [150, 300, 800], weight: 3 },
  // 아시아 컵 4팀: 한국 1, 일본 1, 걸프 2 (v2.13.0)
  as: { name: "Asian Champions Cup", emoji: "🌏", leagues: [0, 1, 18], spots: [1, 1, 2], at: [8, 16], prize: [60, 150], weight: 1.5 },
};
/* 대륙컵 출전 리그: [a, b]는 시즌마다 번갈아 (짝수 시즌 a, 홀수 시즌 b) */
const cupLg = (x, season) => Array.isArray(x) ? x[(season || 1) % 2 === 0 ? 0 : 1] : x;
const CUP_STAGE = { 8: "Quarter-final", 4: "Semi-final", 2: "Final" };

/* 국적 — 이름은 그 나라 말맛을 살린 가상 조합이에요 */
const NATIONS = {
  kr: { name: "South Korea", flag: "🇰🇷" }, jp: { name: "Japan", flag: "🇯🇵" }, br: { name: "Brazil", flag: "🇧🇷" }, ar: { name: "Argentina", flag: "🇦🇷" },
  es: { name: "Spain", flag: "🇪🇸" }, pt: { name: "Portugal", flag: "🇵🇹" }, en: { name: "England", flag: "🏴" }, fr: { name: "France", flag: "🇫🇷" },
  de: { name: "Germany", flag: "🇩🇪" }, nl: { name: "Netherlands", flag: "🇳🇱" }, it: { name: "Italy", flag: "🇮🇹" },
  us: { name: "United States", flag: "🇺🇸" }, mx: { name: "Mexico", flag: "🇲🇽" }, sa: { name: "Saudi Arabia", flag: "🇸🇦" },
  ma: { name: "Morocco", flag: "🇲🇦" }, ng: { name: "Nigeria", flag: "🇳🇬" }, cn: { name: "China", flag: "🇨🇳" },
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
  cn: [["Zihan", "Mingze", "Ruifeng", "Kaiwen", "Jingxuan", "Zeyu", "Yichen", "Haoyu", "Junxi", "Zimo", "Xinghe", "Tianle"], ["Wang", "Li", "Tang", "Chen", "Zhao", "Zhou", "Xu", "Sun", "Lin", "Gao", "Guo", "He"]],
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
  { id: "genius", name: "Arrogant Genius", quote: "You? I'll remember you. As the backdrop to my highlights.", mood: "😏" },
  { id: "grinder", name: "Relentless Grinder", quote: "Talent? Never heard of it. I just run one more time than you.", mood: "😤" },
  { id: "showman", name: "Born Showman", quote: "The cameras always follow me. You'll see soon enough.", mood: "😎" },
];

/* 아바타 팔레트 */
const SKINS = ["#f6d7b8", "#eac09a", "#d39a6a", "#a8693f", "#7a4a2a"];
const HAIR_COLORS = ["#1b1b1b", "#4a2e1a", "#8a5a2b", "#d9b25a", "#c0392b", "#e8e8e8", "#3a6bd6"];
const HAIR_STYLES = ["Short hair", "Two-block", "Curly", "Long hair", "Mohawk", "Buzz cut"];

/* 상점 */

const CAREER_GRADES = [
  [0, "🌱 A short but shining career"], [140, "👟 A Dedicated Pro"], [260, "🧢 A reliable regular starter"], [360, "🔑 Key Player"],
  [460, "💪 One of the league's finest"], [580, "🎖️ League Legend"], [700, "🌟 A star who defined an era"], [850, "🌐 World Class"],
  [1000, "👑 Recognized by the whole world"], [1200, "🏅 Ballon d'Or Winner"], [1400, "🐐 A legend for the history books"], [1650, "♾️ Immortal Legend"],
  [1900, "🌍 The one who rewrote football history"], [2400, "✨ The GOAT"],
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
