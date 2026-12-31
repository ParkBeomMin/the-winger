/* 더 윙어 2 - 🔥 구단 더비와 라이벌 팀 이적 이야기 (v2.21.0). 네 언어판이 같이 써요 (world.js 다음, game.js 앞에 불러요)
 * 더비 짝은 구단 이름이 아니라 [리그 id, 처음 순서]로 묶어요 → 이름이 바뀌거나 언어가 달라도, 승강으로 부가 갈려도 그대로예요.
 * 저장: S.derby = { h: { 더비 번호: [앞 팀 승, 무, 뒤 팀 승, 마지막으로 만난 시즌] }, eve: 전야를 본 시즌,
 *                   jw: { from, to, tone, seen, cele, met, back } }  (jw: 라이벌 팀으로 옮긴 이야기)
 * 더비 골에는 발롱도르 가산점이 없어요. */
"use strict";

const DY_LANG = ["ko", "en", "ja", "zh"].indexOf(window.W2_LANG || "ko");
const dyL = (...a) => a[DY_LANG < 0 ? 0 : DY_LANG];
/* [번호(저장에 쓰니 바꾸지 않아요), 리그, 앞 팀, 뒤 팀, 이름 ko·en·ja·zh] */
const DERBIES = [
  ["es1", 4, 0, 1, "세기의 대결", "Clash of the Century", "世紀の対決", "世纪对决"],
  ["es2", 4, 3, 8, "태양의 더비", "Derby of the Sun", "太陽のダービー", "太阳德比"],
  ["en1", 5, 0, 1, "북부 더비", "Northern Derby", "北部ダービー", "北部德比"],
  ["en2", 5, 4, 5, "수도 더비", "Capital Derby", "首都ダービー", "首都德比"],
  ["it1", 13, 0, 2, "밀라노 더비", "Milano Derby", "ミラノ・ダービー", "米兰德比"],
  ["it2", 13, 5, 6, "로마 더비", "Roma Derby", "ローマ・ダービー", "罗马德比"],
  ["de1", 12, 0, 1, "독일 최강전", "German Summit", "ドイツ頂上決戦", "德国巅峰战"],
  ["de2", 12, 3, 7, "강변 더비", "Riverside Derby", "川辺のダービー", "河畔德比"],
  ["fr1", 14, 0, 1, "남북 대전", "North-South Clash", "南北決戦", "南北大战"],
  ["fr2", 14, 2, 6, "지중해 더비", "Mediterranean Derby", "地中海ダービー", "地中海德比"],
  ["pt1", 3, 0, 3, "리스보아 더비", "Lisboa Derby", "リスボア・ダービー", "里斯本德比"],
  ["pt2", 3, 1, 2, "포도밭 더비", "Vineyard Derby", "ぶどう畑ダービー", "葡萄园德比"],
  ["nl1", 2, 0, 1, "튤립 대전", "Tulip Clash", "チューリップ決戦", "郁金香大战"],
  ["nl2", 2, 4, 5, "남부 더비", "Southern Derby", "南部ダービー", "南部德比"],
  ["kr1", 0, 0, 1, "한강 더비", "Hangang Derby", "漢江ダービー", "汉江德比"],
  ["kr2", 0, 2, 5, "바닷바람 더비", "Sea Breeze Derby", "潮風ダービー", "海风德比"],
  ["jp1", 1, 0, 1, "만안 더비", "Bayside Derby", "湾岸ダービー", "湾岸德比"],
  ["gu1", 18, 0, 1, "사막 더비", "Desert Derby", "砂漠ダービー", "沙漠德比"],
  ["gu2", 18, 3, 4, "마천루 더비", "Skyscraper Derby", "摩天楼ダービー", "摩天楼德比"],
  ["kr3", 6, 0, 1, "청홍 더비", "Blue-Red Derby", "蒼紅ダービー", "蓝红德比"],
  ["jp2", 7, 1, 3, "내해 더비", "Inland Sea Derby", "内海ダービー", "内海德比"],
  ["nl3", 8, 0, 2, "북풍 더비", "North Wind Derby", "北風ダービー", "北风德比"],
  ["pt3", 9, 1, 4, "계곡 더비", "Valley Derby", "渓谷ダービー", "山谷德比"],
  ["es3", 10, 1, 2, "광산 더비", "Miners' Derby", "鉱山ダービー", "矿山德比"],
  ["en3", 11, 0, 1, "강과 숲 더비", "River and Forest Derby", "川と森のダービー", "河林德比"],
  ["de3", 15, 1, 3, "카니발 더비", "Carnival Derby", "カーニバル・ダービー", "狂欢节德比"],
  ["it3", 16, 1, 4, "섬 더비", "Islands Derby", "島のダービー", "岛屿德比"],
  ["fr3", 17, 2, 3, "해협 더비", "Channel Derby", "海峡ダービー", "海峡德比"],
].map(([id, lg, i, j, ...nm]) => ({ id, a: LG_ORIG[lg][i], b: LG_ORIG[lg][j], n: dyL(...nm) }));

const derbyOf = (x, y) => DERBIES.find((d) => (d.a === x && d.b === y) || (d.a === y && d.b === x)) || null;
const derbyFoe = (club) => { const d = DERBIES.find((x) => x.a === club || x.b === club); return d ? (d.a === club ? d.b : d.a) : null; };
function dySt() { if (!S.derby) S.derby = {}; if (!S.derby.h) S.derby.h = {}; return S.derby; }
/* 라이벌 팀으로 옮긴 뒤, 지금 그 팀에 있고 상대가 떠나온 팀일 때만 */
function dyJw(opp) { const j = S.derby && S.derby.jw; return j && S.pro && j.to === S.pro.club && j.from === opp ? j : null; }
function dyRecOf(d, club) { const h = S.derby && S.derby.h && S.derby.h[d.id]; if (!h) return null; return d.a === club ? [h[0], h[1], h[2]] : [h[2], h[1], h[0]]; }
const dyRecTxt = (r) => dyL(`${r[0]}승 ${r[1]}무 ${r[2]}패`, `${r[0]}W ${r[1]}D ${r[2]}L`, `${r[0]}勝${r[1]}分${r[2]}敗`, `${r[0]}胜${r[1]}平${r[2]}负`);

/* ---------- 경기 ---------- */
/* 리그 경기가 끝날 때마다 (world.js recordGame) */
function derbyRec(lgId, h, a, gh, ga) {
  const d = derbyOf(h, a); if (!d || !S.pro) return;
  const st = dySt().h, r = st[d.id] || (st[d.id] = [0, 0, 0, 0]);
  r[gh === ga ? 1 : (gh > ga ? h : a) === d.a ? 0 : 2]++; r[3] = S.pro.season || 1;
  if (lgId === S.pro.league && h !== S.pro.club && a !== S.pro.club) news(`🔥 ${d.n}: ${h} ${gh}:${ga} ${a}`);
}
/* 경기 전 배너 */
function derbyBanner(mine, opp) {
  if (!S.pro || S.phase !== "pro" || mine !== S.pro.club) return "";
  const d = derbyOf(mine, opp); if (!d) return "";
  const r = dyRecOf(d, mine), last = r ? S.derby.h[d.id][3] : 0, j = dyJw(opp);
  const back = last && S.pro.season - last >= 2;
  const sub = r ? `${dyL("리그 상대 전적", "League record", "リーグ対戦成績", "联赛交锋")} ${dyRecTxt(r)}` : dyL("상대 전적은 이 경기부터 기록해요", "The record starts with this match", "対戦成績はこの試合から記録します", "交锋纪录从本场开始");
  const jt = !j ? "" : !j.met ? dyL("💔 떠난 뒤 처음 만나는 친정팀이에요", "💔 First match against the club you left", "💔 移籍後、初めての古巣戦", "💔 离开后首次对阵旧主") : j.peace ? dyL("👏 옛 팬들의 야유가 잦아들었어요", "👏 The old fans have softened", "👏 昔のファンのブーイングは静まりました", "👏 旧球迷的嘘声平息了") : dyL("📢 옛 팬들의 야유가 쏟아져요", "📢 The old fans are booing you", "📢 昔のファンからブーイング", "📢 旧球迷嘘声四起");
  return `<div class="pre-dy"><b>🔥 ${esc(d.n)}</b>${back ? `<em>${dyL(`${S.pro.season - last}시즌 만에 돌아온 더비`, `Back after ${S.pro.season - last} seasons`, `${S.pro.season - last}シーズンぶりの復活`, `时隔${S.pro.season - last}个赛季重燃`)}</em>` : ""}<span>${sub}</span>${jt ? `<span class="jw">${jt}</span>` : ""}</div>`;
}
/* 경기 뒤: 결과 화면에 붙일 줄. 못 뛴 경기는 명성·신뢰가 그대로예요 */
function derbyAfter(r, opp) {
  const d = derbyOf(S.pro.club, opp); if (!d) return [];
  const out = [], j = dyJw(opp), me = S.name, sc = `${r.gf}:${r.ga}`, rec = dyRecOf(d, S.pro.club);
  out.push(`🔥 ${esc(d.n)}${rec ? ` · ${dyRecTxt(rec)}` : ""}`);
  if (!r.played) return out;
  let f = r.res === "W" ? 6 : r.res === "L" ? -4 : 0, line = "", nw = "";
  if (j && !j.met) {
    j.met = 1;
    if (r.goals && j.cele === "yes") {
      f = r.res === "W" ? 18 : 6;
      line = dyL("😈 옛 팬들 앞에서 예고한 세리머니를 했어요", "😈 You celebrated in front of the old fans, as promised", "😈 予告どおり、昔のファンの前でゴールパフォーマンス", "😈 你如约在旧球迷面前庆祝");
      nw = dyL(`😈 ${me}, 친정팀 ${opp} 상대로 골 넣고 세리머니 (${sc})`, `😈 ${me} scores against old club ${opp} and celebrates (${sc})`, `😈 ${me}、古巣${opp}からゴールを決めて派手に祝福 (${sc})`, `😈 ${me}攻破旧主${opp}球门并疯狂庆祝 (${sc})`);
    } else if (r.goals && j.cele === "no") {
      f = 10; j.peace = 1;
      line = dyL("🙏 골을 넣고 두 손을 들었어요. 옛 팬 몇몇이 박수를 보냈어요", "🙏 You scored and raised your hands. Some old fans applauded", "🙏 得点後に両手を上げました。昔のファンから拍手も", "🙏 你进球后举起双手，部分旧球迷鼓掌");
      nw = dyL(`🙏 ${me}, 친정팀 ${opp} 골문을 열고 세리머니는 사양 (${sc})`, `🙏 ${me} scores against old club ${opp}, refuses to celebrate (${sc})`, `🙏 ${me}、古巣${opp}からゴールも喜びは封印 (${sc})`, `🙏 ${me}攻破旧主${opp}球门，拒绝庆祝 (${sc})`);
    } else if (r.goals) {
      f = 12;
      line = dyL("⚽ 야유를 골로 잠재웠어요", "⚽ You silenced the boos with a goal", "⚽ ブーイングをゴールで黙らせました", "⚽ 你用进球平息了嘘声");
      nw = dyL(`⚽ ${me}, 친정팀 ${opp} 상대로 골 (${sc})`, `⚽ ${me} scores against old club ${opp} (${sc})`, `⚽ ${me}、古巣${opp}からゴール (${sc})`, `⚽ ${me}攻破旧主${opp}球门 (${sc})`);
    } else if (r.res === "L") {
      f = j.cele === "yes" ? -12 : -6;
      line = j.cele === "yes" ? dyL("🤡 세리머니는 없었어요. 옛 팬들의 조롱이 이어졌어요", "🤡 No celebration after all. The old fans mocked you", "🤡 パフォーマンスは不発。昔のファンに笑われました", "🤡 庆祝没能上演，旧球迷大肆嘲讽") : dyL("📢 야유 속에 고개를 숙였어요", "📢 You left with your head down amid the boos", "📢 ブーイングの中、うつむいて退場", "📢 你在嘘声中低头离场");
      nw = dyL(`📢 ${opp}, 떠난 ${me} 앞에서 승리 (${r.ga}:${r.gf})`, `📢 ${opp} beat their old player ${me} (${r.ga}:${r.gf})`, `📢 ${opp}、去った${me}の前で勝利 (${r.ga}:${r.gf})`, `📢 ${opp}在旧将${me}面前取胜 (${r.ga}:${r.gf})`);
    } else {
      line = dyL("💔 친정팀과의 첫 경기를 마쳤어요", "💔 The first match against your old club is over", "💔 古巣との初対戦を終えました", "💔 与旧主的首战结束了");
      nw = dyL(`💔 ${me}, 친정팀 ${josa(opp, "과/와")} 첫 맞대결 (${sc})`, `💔 ${me} faces old club ${opp} for the first time (${sc})`, `💔 ${me}、古巣${opp}と初対戦 (${sc})`, `💔 ${me}首次对阵旧主${opp} (${sc})`);
    }
  } else nw = r.res === "W" ? dyL(`🔥 ${S.pro.club}, ${d.n} 승리 (${sc})`, `🔥 ${S.pro.club} win the ${d.n} (${sc})`, `🔥 ${S.pro.club}、${d.n}を制す (${sc})`, `🔥 ${S.pro.club}赢下${d.n} (${sc})`)
    : r.res === "L" ? dyL(`🔥 ${S.pro.club}, ${d.n} 패배 (${sc})`, `🔥 ${S.pro.club} lose the ${d.n} (${sc})`, `🔥 ${S.pro.club}、${d.n}に敗れる (${sc})`, `🔥 ${S.pro.club}输掉${d.n} (${sc})`)
    : dyL(`🔥 ${d.n} 무승부 (${sc})`, `🔥 The ${d.n} ends level (${sc})`, `🔥 ${d.n}は引き分け (${sc})`, `🔥 ${d.n}战平 (${sc})`);
  if (line) out.push(line);
  news(nw);
  const fx = [f ? addFame(S, f) : "", r.res === "W" ? addTrust(3) : r.res === "L" ? addTrust(-3) : ""].filter(Boolean);
  if (fx.length) out.push(`🔥 ${fx.join(" · ")}`);
  return out;
}
/* 다음 경기가 더비면 전야 이벤트를 맨 앞에. 시즌 첫 더비는 꼭, 두 번째는 가끔 */
function derbyEve() {
  if (!isPro(S) || S.injured > 0 || S.ban > 0 || S.pro.round >= ROUNDS) return;
  const opp = nextOpp(S); if (!opp || !derbyOf(S.pro.club, opp)) return;
  const st = dySt(), j = dyJw(opp), q = S.sig || (S.sig = []);
  if (q.some((x) => ["betray", "dyback", "dyhome", "dyeve"].includes(x.k))) return;   // 이적 직후 이야기가 먼저예요
  if (j && !j.met) { if (!j.seen) { j.seen = 1; q.unshift({ k: "dyhome", d: { opp }, t: S.turn }); } return; }
  if (st.eve === S.pro.season && Math.random() > .4) return;
  st.eve = S.pro.season; q.unshift({ k: "dyeve", d: { opp, v: randi(0, 2) }, t: S.turn });
}

/* ---------- 이적 ---------- */
const DY_MOVE = -10;   // 라이벌 팀으로 옮길 때 명성 (보통 이적은 +5)
const derbyRel = (club) => S.phase === "pro" && S.pro && derbyOf(S.pro.club, club) ? .15 : 0;   // 구단이 라이벌에게는 덜 보내 줘요
function derbyCard(o) {
  const d = S.phase === "pro" && S.pro && derbyOf(S.pro.club, o.club); if (!d) return "";
  return `<span class="dy">🔥 ${dyL(`${esc(d.n)} 라이벌 팀! 옮기면 옛 팬들이 등을 돌려요`, `${esc(d.n)} rivals! Your fans will turn on you`, `${esc(d.n)}の宿敵！移籍すると今のファンを敵に回します`, `${esc(d.n)}死敌！加盟会让现在的球迷翻脸`)}</span>`;
}
/* 실력이 맞으면 가끔 라이벌 팀이 직접 제안해요 */
function derbyOffer(offers, score) {
  const foe = derbyFoe(S.pro.club), w = foe && W.c[foe];
  if (!w || offers.some((o) => o.club === foe)) return;
  const str = clubStr(w.l, foe), c = clubData(w.l, foe);
  if (!c || Math.abs(str - score) >= 7 || str < clubStr(S.pro.league, S.pro.club) - 5 || Math.random() >= .35) return;
  offers.push({ league: w.l, club: foe, str, kit: [c[2], c[3]] });
}
async function derbyAsk(o) {
  const d = derbyOf(S.pro.club, o.club); if (!d) return true;
  const v = await modal({ emoji: "🔥", title: dyL("라이벌 팀으로 갈까요?", "Join the rivals?", "宿敵へ移籍しますか？", "要加盟死敌吗？"),
    html: `<p>${dyL(`<b>${esc(o.club)}</b>${josa(o.club, "은/는").slice(o.club.length)} <b>${esc(S.pro.club)}</b>의 ${esc(d.n)} 상대예요.<br/>옛 팬들은 배신이라고 부를 거예요.`, `<b>${esc(o.club)}</b> are <b>${esc(S.pro.club)}</b>'s rivals in the ${esc(d.n)}.<br/>Your fans will call it betrayal.`, `<b>${esc(o.club)}</b>は<b>${esc(S.pro.club)}</b>の${esc(d.n)}の相手です。<br/>今のファンは裏切りと呼ぶでしょう。`, `<b>${esc(o.club)}</b>是<b>${esc(S.pro.club)}</b>在${esc(d.n)}中的对手。<br/>球迷会称之为背叛。`)}</p><p class="small">${dyL(`이적하면 명성 ${DY_MOVE} · 친정팀과의 첫 더비가 특별해져요`, `Fame ${DY_MOVE} if you move · your first derby against them becomes special`, `移籍すると名声 ${DY_MOVE} · 古巣との初ダービーが特別になります`, `转会后名声 ${DY_MOVE} · 与旧主的首场德比将格外特别`)}</p>`,
    buttons: [{ label: dyL("🔥 그래도 간다", "🔥 Go anyway", "🔥 それでも行く", "🔥 还是要去"), value: 1, cls: "btn-primary" }, { label: dyL("다시 생각한다", "Think again", "考え直す", "再想想"), value: 0 }] });
  return v === 1;
}
/* 이적이 끝난 뒤. 라이벌 팀으로 옮겼으면 true (평소의 '새 팀 적응' 대신 이쪽 이야기가 떠요) */
function derbyMove(from, to) {
  const d = derbyOf(from, to), st = dySt(), old = st.jw;
  if (!d) { if (old) delete st.jw; return false; }
  const back = !!old && old.from === to;
  st.jw = { from, to, tone: 0, back: back ? 1 : 0 };
  S.fame = Math.max(0, S.fame + DY_MOVE - 5);   // 이적 명성 +5를 되돌리고 더해요
  addLog(dyL(`🔥 ${d.n} 라이벌 팀으로 이적 · 명성 ${DY_MOVE}`, `🔥 Moved to the ${d.n} rivals · Fame ${DY_MOVE}`, `🔥 ${d.n}の宿敵へ移籍 · 名声 ${DY_MOVE}`, `🔥 转投${d.n}死敌 · 名声 ${DY_MOVE}`));
  news(back ? dyL(`🔥 ${S.name}, 라이벌을 거쳐 ${to} 복귀`, `🔥 ${S.name} returns to ${to} from their rivals`, `🔥 ${S.name}、宿敵から${to}へ復帰`, `🔥 ${S.name}从死敌回归${to}`) : dyL(`🔥 충격 이적! ${S.name}, ${from}의 라이벌 ${to} 유니폼을 입다`, `🔥 Shock move! ${S.name} joins ${to}, rivals of ${from}`, `🔥 衝撃の移籍！${S.name}、${from}の宿敵${to}へ`, `🔥 震惊转会！${S.name}加盟${from}的死敌${to}`));
  pushSig(back ? "dyback" : "betray", { from });
  return true;
}
/* 구단 화면 한 줄 */
function derbyLine(club) {
  const foe = derbyFoe(club); if (!foe) return "";
  const d = derbyOf(club, foe), r = dyRecOf(d, club);
  return `<p class="small dy-line">🔥 ${esc(d.n)} · ${dyL("라이벌", "Rivals", "宿敵", "死敌")} <b>${esc(foe)}</b>${r ? ` · ${dyRecTxt(r)}` : ""}</p>`;
}

/* ---------- 이벤트 ---------- */
const dyTone = (S, v) => { const j = S.derby && S.derby.jw; if (j) j.tone = v; return ""; };
const dyCele = (S, v) => { const j = S.derby && S.derby.jw; if (j) j.cele = v; return ""; };
const dyH = {
  ff: dyL("명성↑ 감독 신뢰↓", "Fame↑ Trust↓", "名声↑ 監督の信頼↓", "名声↑ 教练信任↓"),
  bf: dyL("다음 훈련 1.4배 명성↓", "Next training x1.4 Fame↓", "次の練習1.4倍 名声↓", "下次训练1.4倍 名声↓"),
  tf: dyL("감독 신뢰↑ 폼↓", "Trust↑ Form↓", "監督の信頼↑ 調子↓", "教练信任↑ 状态↓"),
};
Object.assign(SIG_EVENTS, {
  betray: { emoji: "💔", title: dyL("배신자라는 이름", "They call you a traitor", "裏切り者と呼ばれて", "叛徒之名"),
    text: (S, d) => dyL(`${d.from} 팬들이 내 유니폼을 태우는 영상이 퍼졌어요. ${S.pro.club} 입단식에서도 첫 질문은 그 얘기예요.`, `A video of ${d.from} fans burning your shirt is everywhere. It's the first question at your ${S.pro.club} unveiling too.`, `${d.from}のファンが自分のユニフォームを燃やす動画が広まりました。${S.pro.club}の入団会見でも最初の質問はその話です。`, `${d.from}球迷焚烧你球衣的视频传开了。在${S.pro.club}的亮相仪式上，第一个问题也是这个。`),
    choices: [
      { label: dyL("✉️ 옛 팬들에게 감사 편지를 쓴다", "✉️ Write a thank-you letter to the old fans", "✉️ 昔のファンに感謝の手紙を書く", "✉️ 给旧球迷写感谢信"), hint: dyH.ff, fx: (S) => joinFx(dyTone(S, 1), addFame(S, 7), tr(S, -3)) },
      { label: dyL("🤐 말없이 훈련장으로 간다", "🤐 Say nothing and go train", "🤐 何も言わず練習場へ", "🤐 一言不发去训练"), hint: dyH.bf, fx: (S) => joinFx(dyTone(S, 0), setBuffDy(S, 1.4), addFame(S, -4)) },
      { label: dyL("🔥 \"이제야 최고의 팀에 왔다\"", "🔥 \"I'm finally at the best club\"", "🔥 「やっと最高のチームに来た」", "🔥 “终于来到最好的球队”"), hint: dyH.tf, fx: (S) => joinFx(dyTone(S, -1), tr(S, 8), addForm(S, -1)) },
    ] },
  dyback: { emoji: "🚪", title: dyL("돌아온 친정팀", "Back where you left", "古巣への復帰", "重返旧主"),
    text: (S, d) => dyL(`${d.from}에서 돌아온 나를 보는 ${S.pro.club} 팬들의 마음이 둘로 갈렸어요. 환영 현수막 옆에 "잊지 않았다"가 걸려 있어요.`, `${S.pro.club} fans are split over your return from ${d.from}. Next to the welcome banner hangs another: "We haven't forgotten."`, `${d.from}から戻った自分に、${S.pro.club}のファンの心は二つに割れています。歓迎の横断幕の隣には「忘れていない」の文字。`, `从${d.from}归来的你让${S.pro.club}球迷分成两派。欢迎横幅旁边挂着“我们没有忘记”。`),
    choices: [
      { label: dyL("🙇 팬들 앞에서 사과한다", "🙇 Apologise to the fans", "🙇 ファンの前で謝る", "🙇 向球迷道歉"), hint: dyL("명성 크게↑ 폼↓", "Fame↑↑ Form↓", "名声↑↑ 調子↓", "名声↑↑ 状态↓"), fx: (S) => joinFx(addFame(S, 12), addForm(S, -1)) },
      { label: dyL("⚽ 경기력으로 갚겠다고 한다", "⚽ Promise to repay them on the pitch", "⚽ プレーで返すと誓う", "⚽ 承诺用表现回报"), hint: dyL("다음 훈련 1.5배 컨디션↓", "Next training x1.5 Cond↓", "次の練習1.5倍 コンディション↓", "下次训练1.5倍 体能↓"), fx: (S) => joinFx(setBuffDy(S, 1.5), addCond(S, -10)) },
    ] },
  dyhome: { emoji: "🏟️", title: dyL("친정팀을 만나기 전날", "The night before facing your old club", "古巣戦の前夜", "对阵旧主前夜"),
    text: (S, d) => { const t = ((S.derby && S.derby.jw) || {}).tone || 0;
      return t > 0 ? dyL(`내일 ${josa(d.opp, "을/를")} 만나요. 감사 편지를 기억하는 팬들도 있어서, 박수와 야유가 섞일 거래요.`, `You face ${d.opp} tomorrow. Some fans remember your letter, so expect applause mixed with boos.`, `明日は${d.opp}戦。感謝の手紙を覚えているファンもいて、拍手とブーイングが混ざりそうです。`, `明天对阵${d.opp}。有些球迷还记得你的感谢信，掌声和嘘声会混在一起。`)
        : t < 0 ? dyL(`내일 ${josa(d.opp, "을/를")} 만나요. "최고의 팀" 발언이 적힌 야유 현수막이 벌써 경기장에 걸렸대요.`, `You face ${d.opp} tomorrow. Banners mocking your "best club" quote are already up at the ground.`, `明日は${d.opp}戦。「最高のチーム」発言を皮肉る横断幕がもうスタジアムに掲げられたそうです。`, `明天对阵${d.opp}。嘲讽你“最好的球队”言论的横幅已经挂进球场。`)
        : dyL(`내일 ${josa(d.opp, "을/를")} 만나요. 옛 팬들은 내가 왜 떠났는지 아직 듣지 못했다며 야유를 준비한대요.`, `You face ${d.opp} tomorrow. The old fans say you never explained why you left, and they're ready to boo.`, `明日は${d.opp}戦。昔のファンは「なぜ去ったのか聞いていない」とブーイングを準備しているそうです。`, `明天对阵${d.opp}。旧球迷说从没听你解释为何离开，已准备好嘘声。`); },
    choices: [
      { label: dyL("🙏 골을 넣어도 세리머니는 안 한다", "🙏 Won't celebrate if I score", "🙏 決めても喜ばない", "🙏 进球也不庆祝"), hint: dyL("골 넣으면 옛 팬들과 화해 컨디션↑", "A goal makes peace with old fans · Cond↑", "得点すれば昔のファンと和解 コンディション↑", "进球可与旧球迷和解 体能↑"), fx: (S) => joinFx(dyCele(S, "no"), addCond(S, 6)) },
      { label: dyL("😈 골 넣고 옛 팬들 앞으로 달려간다", "😈 Score and run to the old fans", "😈 決めて昔のファンの前へ走る", "😈 进球后冲向旧球迷"), hint: dyL("폼↑ 골 넣고 이기면 명성 크게↑ 골 없이 지면 크게↓", "Form↑ · Score and win: Fame↑↑ · No goal and lose: Fame↓↓", "調子↑ 得点して勝てば名声↑↑ 無得点で負ければ↓↓", "状态↑ 进球获胜名声↑↑ 无进球且输球↓↓"), fx: (S) => joinFx(dyCele(S, "yes"), addForm(S, 1)) },
      { label: dyL("🎧 귀를 막고 경기에만 집중한다", "🎧 Block it out and focus", "🎧 耳をふさいで試合に集中", "🎧 屏蔽噪音专注比赛"), hint: dyL("감독 신뢰↑", "Trust↑", "監督の信頼↑", "教练信任↑"), fx: (S) => joinFx(dyCele(S, "focus"), tr(S, 4)) },
    ] },
  dyeve: { emoji: "🔥", title: dyL("더비 전날", "Derby eve", "ダービー前夜", "德比前夜"),
    text: (S, d) => { const D = derbyOf(S.pro.club, d.opp), n = D ? D.n : "";
      return [dyL(`내일은 ${n}. ${d.opp} 얘기로 온 도시가 시끄러워요. 훈련장 앞에도 팬들이 모였어요.`, `Tomorrow is the ${n}. The whole city is talking about ${d.opp}, and fans have gathered at the training ground.`, `明日は${n}。街中が${d.opp}の話題で持ちきりで、練習場の前にもファンが集まっています。`, `明天就是${n}。全城都在谈论${d.opp}，训练场外也聚满了球迷。`),
        dyL(`${josa(n, "을/를")} 앞두고 단골 식당 사장님이 말해요. "다른 경기는 져도 돼. ${d.opp}한테만은 안 돼."`, `Before the ${n}, the owner of your usual diner says: "Lose any other game. Just not to ${d.opp}."`, `${n}を前に、行きつけの店の主人が言います。「他は負けてもいい。${d.opp}にだけは負けるな」`, `${n}前，常去餐馆的老板说：“别的比赛输了没事，就是不能输给${d.opp}。”`),
        dyL(`${d.opp} 선수가 ${n} 인터뷰에서 "우리가 한 수 위"라고 했어요. 라커룸이 술렁여요.`, `A ${d.opp} player says "we're a level above" ahead of the ${n}. The dressing room is buzzing.`, `${d.opp}の選手が${n}の会見で「うちが一枚上」と発言。ロッカールームがざわついています。`, `${d.opp}球员在${n}采访中说“我们高出一筹”。更衣室议论纷纷。`)][d.v || 0]; },
    choices: [
      { label: dyL("📣 팬들 앞에서 승리를 약속한다", "📣 Promise the fans a win", "📣 ファンに勝利を約束する", "📣 向球迷承诺胜利"), hint: dyL("명성↑ 컨디션↓", "Fame↑ Cond↓", "名声↑ コンディション↓", "名声↑ 体能↓"), fx: (S) => joinFx(addFame(S, 7), addCond(S, -7)) },
      { label: dyL("📋 감독과 상대 약점을 파고든다", "📋 Study their weak spots with the coach", "📋 監督と相手の弱点を探る", "📋 与教练研究对手弱点"), hint: dyL("감독 신뢰↑ 컨디션↓", "Trust↑ Cond↓", "監督の信頼↑ コンディション↓", "教练信任↑ 体能↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -5)) },
      { label: dyL("😴 휴대폰을 끄고 일찍 잔다", "😴 Phone off, early night", "😴 携帯を切って早く寝る", "😴 关机早睡"), hint: dyL("컨디션↑ 명성↓", "Cond↑ Fame↓", "コンディション↑ 名声↓", "体能↑ 名声↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -3)) },
    ] },
});
function setBuffDy(S, v) { S.buff = Math.max(S.buff || 1, v); return dyL(`다음 훈련 ${v}배`, `Next training x${v}`, `次の練習${v}倍`, `下次训练${v}倍`); }
Object.assign(SIG_IMG, { betray: "night", dyback: "fan", dyhome: "night", dyeve: "fan" });
