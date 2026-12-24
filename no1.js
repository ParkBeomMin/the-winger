/* 더 윙어 2 - 🥇 세계 랭킹 1위 칭호 (worldno1, v2.14.0). 네 언어판이 같이 써요 (ach.js 다음에 불러요)
 * 세계 명예의 전당 "전체" 1위 기록의 주인 한 명만 가져요. 1위가 바뀌면 새 1위에게 넘어가요.
 * 영구 칭호 목록(TITLE_KEY)에 넣지 않고, 마지막 확인 결과(1위 기록의 id, uid)와 확인 시각만 기기에 둬요.
 *   own: 마지막 확인 때 내 것이었음, lost: 빼앗겼는데 아직 못 알림, eq: 새로 얻었는데 아직 못 달아 줌 */
"use strict";

const NO1_KEY = "w2-no1", NO1_FRESH = 5 * 60e3, NO1_KEEP = 24 * 3600e3;
const NO1_L = {
  ko: ["세계 랭킹 1위", "세계 명예의 전당 전체 1위인 동안만 (1위가 바뀌면 새 1위에게 넘어가요)", "칭호 획득", "🥇 세계 랭킹 1위가 바뀌어서 칭호가 새 1위에게 넘어갔어요."],
  en: ["World No. 1", "Only while you are #1 overall in the World Hall of Fame (passes to the new #1)", "New title", "🥇 There is a new world No. 1, so the title has moved to them."],
  ja: ["世界ランキング1位", "世界殿堂の総合1位でいる間だけ (1位が入れ替わると新しい1位へ)", "称号獲得", "🥇 世界ランキング1位が入れ替わり、称号は新しい1位に移りました。"],
  zh: ["世界排名第一", "仅在世界名人堂总榜第一期间拥有（易主后归新的第一名）", "获得称号", "🥇 世界排名第一已易主，称号已归新的第一名。"],
}[["en", "ja", "zh"].includes(window.W2_LANG) ? window.W2_LANG : "ko"];

TITLES.push(["worldno1", "🥇", [NO1_L[0], NO1_L[0]], [NO1_L[1], NO1_L[1]], () => no1Mine()]);
TITLE_FX.worldno1 = { tr: allTr(.1), fame: .3, mast: .3 };
TITLE_TIER.worldno1 = 4;

const no1St = () => { const o = rdj(NO1_KEY); return o && typeof o === "object" && Number.isFinite(o.at) ? o : null; };
const no1In = (o, ms) => !!o && Math.abs(Date.now() - o.at) < ms;
/* 내 것인지: 이 기기에서 등록한 기록이거나, 지금 로그인한 계정의 기록 */
const no1Is = (o) => !!(o && o.id) && ((rdj(HOF_SENT) || []).includes(o.id) || (!!o.uid && o.uid === fbStore().uid));
function no1Mine() { const o = no1St(); return no1In(o, NO1_KEEP) && no1Is(o); }
/* 명예의 전당: 지금 1위인 기록에만 붙이는 표시 (기록에는 저장하지 않아요) */
function no1Tag(e) { const o = no1St(); return e && e.id && no1In(o, NO1_KEEP) && o.id === e.id ? `<i class="ttl ttl-lg">🥇 ${NO1_L[0]}</i> ` : ""; }

/* 2026-11-21 이전 기록은 난이도 배율(최대 1.2)을 따로 곱해요 → 배율을 곱해도 1위를 못 넘는 점수가 나올 때까지 봐요 */
async function no1Fetch() {
  let best = null, cur = null;
  for (let n = 10; ; n = HOF_PAGE) {
    const page = await hofQ({ orderBy: byDesc("score"), limit: n, ...(cur ? { startAt: curAt(cur, "score") } : {}) });
    best = [...(best ? [best] : []), ...page].sort(hofOrd)[0] || null;
    cur = page[page.length - 1];
    if (page.length < n || cur.score * 1.2 + 1 < best.sc) return best;
  }
}
function no1Set(e) {
  const old = no1St(), o = { id: e ? e.id : "", uid: (e && e.uid) || "", at: Date.now() };
  o.own = no1Is(o) ? 1 : 0; o.eq = o.own && old && old.eq ? 1 : 0;
  o.lost = !o.own && old && (old.own || old.lost) ? 1 : 0;
  wrj(NO1_KEY, o);
  if (!o.own || (old && old.own)) return;
  localStorage.setItem(TITLE_NEW, "1");
  wrj(NO1_KEY, { ...o, eq: 1 });   // 장착은 no1Apply에서 (시작 화면이면 선수를 불러온 뒤에)
  toast(`🎖️ ${NO1_L[2]}: 🥇 ${NO1_L[0]}`, 5000);
  if (typeof track === "function") track("title", { id: "worldno1" });
}
/* 1위가 아니라고 확인됐으면 떼고 한 번 알려요. 확인이 오래됐을 뿐이면(오프라인) 떼지 않고 효과와 표시만 꺼져요 */
function no1Apply() {
  const o = no1St(); if (!S || !S.career || !o) return;
  if (no1Is(o)) {   // 새로 얻었고 달고 있는 칭호가 없으면 한 번만 달아 줘요
    if (!o.eq || S.phase === "retired") return;
    wrj(NO1_KEY, { ...o, eq: 0 }); if (!S.title) { S.title = "worldno1"; save(); }
    return;
  }
  const on = S.title === "worldno1"; if (!on && !o.lost) return;
  if (o.lost) wrj(NO1_KEY, { ...o, lost: 0 });
  if (on) S.title = null;
  addLog(NO1_L[3]); save(); toast(NO1_L[3], 5000);
}
let no1Job = null;
/* 5분 안에는 서버에 다시 묻지 않아요 (force: 은퇴 기록을 막 등록했을 때). 돌려주는 값: 보유나 장착이 바뀌었으면 true */
async function no1Check(force) {
  const was = no1Mine(), ttl = S && S.title;
  try {
    if (no1Job) await no1Job.catch(() => {});
    if (force === true || !no1In(no1St(), NO1_FRESH)) { no1Job = no1Fetch().then(no1Set); await no1Job; }
  } catch { /* 연결 실패: 마지막 확인 결과를 24시간까지만 써요 */ } finally { no1Job = null; }
  let ch = false;
  try {
    no1Apply();
    ch = was !== no1Mine() || ttl !== (S && S.title);
    if (ch) { _tfxC.id = null; if (S && document.getElementById("scr-main").classList.contains("active")) renderMain(); }
  } catch (e) { console.warn("no1", e); }
  return ch;
}
/* 세계 랭킹 화면의 맨 위와 칭호 주인을 맞춰요. true: 목록이 더 오래됐으니 새로 불러야 해요 */
function no1Sync(top, listAt) {
  const o = no1St(); if (o && o.id === (top ? top.id : "")) return false;
  if (o && listAt < o.at) return true;
  no1Set(top); no1Apply(); _tfxC.id = null; return false;
}
setTimeout(no1Check, 1500);   // 게임 시작
