/* 더 윙어 2 - 선택지 이벤트 추가분 (v2.15.0)
 * 새 이벤트 24개 · 자주 나오는 이벤트의 다른 문구 · 최근 이벤트 기록 · 앞선 답을 기억하는 이야기
 * 선택지마다 얻는 것과 잃는 것을 함께 둬요. 저장에는 evr(최근 8개), evc(본 횟수), mem(기억)만 더해요 */
"use strict";

/* 수당 n경기치 돈 */
const payN = (S, n) => { const v = Math.round(payRef() * Math.abs(n)); S.money = Math.max(0, S.money + (n < 0 ? -v : v)); return `💰 ${n < 0 ? "-" : "+"}${fmtMoney(v)}`; };
const canPay = (S, n) => S.money >= payRef() * n;
const setBuff = (S, v) => { S.buff = Math.max(S.buff || 1, v); return T(`다음 훈련 ${v}배`, `Next training x${v}`); };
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
    (S, d) => T(`평점 ${d.r}. 해설자가 "지금 리그 최고의 ${POS[S.pos].name}"라고 치켜세웠어요. 방송국마다 한마디를 부탁해요.`, `Rated ${d.r}. The pundit called you "the best ${POS[S.pos].name} in the league right now". Every station wants a word.`),
    (S, d) => S.age >= 30 ? T(`평점 ${d.r}! "${S.age}세에 전성기가 다시 왔다"는 기사가 1면에 실렸어요.`, `Rated ${d.r}! "A second prime at ${S.age}," reads the front page.`) : T(`평점 ${d.r}! "${S.age}세가 경기를 지배했다"는 기사가 1면에 실렸어요.`, `Rated ${d.r}! "At ${S.age}, running the whole show," reads the front page.`),
  ],
  winning4: [
    (S) => T(`4연승에 순위도 ${myRank()}위. 라커룸 스피커 소리가 점점 커지고, 누군가 고깃집을 예약했대요.`, `Four in a row and ${myRank()}th in the table. The dressing-room speaker keeps getting louder, and someone booked a grill house.`),
    (S) => S.age >= 28 ? T(`4연승! 어린 동료들이 "선배님이 쏘시는 거죠?" 하며 눈을 반짝여요.`, `Four straight wins! The young lads look at you: "Dinner's on you, right?"`) : T(`4연승! 고참들이 "막내야, 오늘은 빠지면 안 된다" 하며 어깨를 둘러요.`, `Four straight wins! The veterans throw an arm around you: "No skipping tonight, kid."`),
  ],
  national: [
    (S, d) => T(`대표팀 감독이 직접 전화했어요. "${POS[S.pos].name} 자리에 네가 필요하다." (${d.xi ? "주전" : "교체 명단"}) 상대는 ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}.`, `The national coach called in person: "I need you at ${POS[S.pos].name}." (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}.`),
    (S, d) => T(`소속팀 일정이 빡빡한데 대표팀 소집 명단이 나왔어요. (${d.xi ? "주전" : "교체 명단"}) 상대는 ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}, 지금까지 A매치 ${S.career.caps || 0}경기.`, `The club schedule is packed, and the national squad is out. (${d.xi ? "Starter" : "Bench"}) Opponent: ${NATIONS[d.opp].flag} ${NATIONS[d.opp].name}. Your caps so far: ${S.career.caps || 0}.`),
  ],
  awful: [
    (S, d) => T(`평점 ${d.r}. 버스 안이 조용해요. 휴대폰을 켜니 "${POS[S.pos].name} 자리가 구멍"이라는 댓글이 먼저 보여요.`, `Rated ${d.r}. The bus is silent. You open your phone: "${POS[S.pos].name} was the weak link."`),
    (S, d) => S.age >= 30 ? T(`평점 ${d.r}. 기자석에서 "이제 나이 탓을 해야 하나"라는 말이 들려왔어요.`, `Rated ${d.r}. From the press box: "Is age catching up?"`) : T(`평점 ${d.r}. 코치가 말없이 교체 표지판을 정리해요. 오늘 경기가 머릿속에서 계속 돌아요.`, `Rated ${d.r}. The assistant quietly packs away the sub board. The match keeps replaying in your head.`),
  ],
  titlerace: [
    (S, d) => T(`지금 ${d.rank}위, 승점 차는 ${d.gap}. 훈련장 벽에 누가 남은 경기 수를 크게 적어 놨어요.`, `You're ${d.rank}th, ${d.gap} points in it. Someone wrote the games left in big numbers on the training-ground wall.`),
    (S, d) => T(`${S.pro.club} 팬들이 새벽부터 훈련장 앞에 모였어요. ${d.rank}위, 승점 차 ${d.gap}. 다들 우승 이야기뿐이에요.`, `${S.pro.club} fans gather at the training ground before dawn. ${d.rank}th, ${d.gap} points in it. All they talk about is the title.`),
  ],
  newclub: [
    (S) => T(`${S.pro.club} 라커룸 문을 열자 다들 돌아봐요. ${POS[S.pos].name} 자리의 옷걸이에 내 이름이 붙어 있어요.`, `Every head turns as you open the ${S.pro.club} dressing room. Your name is on a peg among the other ${POS[S.pos].name} options.`),
    (S) => S.age >= 28 ? T(`${S.pro.club}에서의 첫 주. ${S.age}세 베테랑에게 거는 기대가 커서인지 다들 말을 아껴요.`, `First week at ${S.pro.club}. They expect a lot from a ${S.age}-year-old veteran, and nobody says much.`) : T(`${S.pro.club}에서의 첫 주. 길을 헤매다 훈련장에 겨우 제시간에 도착했어요.`, `First week at ${S.pro.club}. You got lost and barely made training on time.`),
  ],
  losing3: [
    (S) => T(`3연패로 ${myRank()}위. 주장이 문을 닫고 "오늘은 다들 솔직하게 말하자"고 해요.`, `Three losses in a row, ${myRank()}th now. The captain shuts the door: "Let's all be honest today."`),
    () => T("3연패. 식당에서 아무도 농담을 하지 않아요. 감독실 불은 밤늦게까지 켜져 있어요.", "Three losses in a row. Nobody jokes at lunch, and the coach's light stays on late."),
  ],
  homesick: [
    (S) => (S.flags.hsClub = S.pro.club, T("영상통화를 끊고 나니 집이 유난히 조용해요. 냉장고에는 물과 달걀뿐이에요.", "The video call ends and the flat feels too quiet. There's only water and eggs in the fridge.")),
    (S) => (S.flags.hsClub = S.pro.club, S.age <= 23 ? T(`${S.age}세, 낯선 도시. 쉬는 날에 연락할 사람이 아직 없어요.`, `${S.age} years old in a strange city, and nobody to call on a day off yet.`) : T("고향 친구들 단체 사진이 올라왔어요. 나만 빠진 자리가 자꾸 눈에 들어와요.", "Friends back home posted a group photo. You keep noticing the gap where you'd be.")),
  ],
  contractlast: [
    (S) => T(`${S.pro.club} 단장이 커피를 권해요. "계약이 이번 시즌까지인 건 알지? 솔직한 마음이 궁금하네."`, `The ${S.pro.club} director offers coffee. "Your deal ends this season. Tell me honestly, what are you thinking?"`),
    (S) => S.age >= 30 ? T(`남은 계약은 한 시즌. ${S.age}세라 다음 계약은 더 신중하게 골라야 해요.`, `One season left. At ${S.age}, the next contract needs careful thought.`) : T("남은 계약은 한 시즌. 팬들이 사인 대신 \"남아 줘요\"라고 적힌 종이를 내밀어요.", "One season left. Fans hold out signs that say \"Please stay\" instead of asking for autographs."),
  ],
  cupfinal: [
    (S, d) => T(`내일은 ${d.cup} 결승. 호텔 창밖으로 ${S.pro.club} 응원가가 들려와요.`, `The ${d.cup} final is tomorrow. You can hear ${S.pro.club} songs outside the hotel window.`),
    (S, d) => T(`${d.cup} 결승 전날. 감독이 마지막으로 전술판의 ${POS[S.pos].name} 자리를 톡톡 두드렸어요.`, `The night before the ${d.cup} final. The coach taps the ${POS[S.pos].name} spot on the board one last time.`),
  ],
};

EVENTS.push(
  /* ---------- 스타의 삶 6 ---------- */
  { id: "ballonweight", emoji: "🏅", title: T("발롱도르의 무게", "The weight of the Ballon d'Or"), cd: 40,
    when: (S) => isPro(S) && S.career.ballon > 0,
    text: () => T("골이 없는 날이면 \"발롱 받은 선수 맞나\"라는 말부터 나와요. 눈높이가 달라졌어요.", "On a quiet day, the first thing people ask is \"Didn't you win the Ballon d'Or?\" The bar has moved."),
    choices: [
      { label: T("🔥 또 받겠다고 선언한다", "🔥 Promise another one"), hint: T("명성 크게↑ 감독 신뢰↓", "Fame↑↑ Trust↓"), fx: (S) => joinFx(addFame(S, 15), tr(S, -5)) },
      { label: T("🧘 며칠 조용히 지낸다", "🧘 Lie low for a few days"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 15), addFame(S, -5)) },
      { label: T("🏋️ 훈련량을 늘린다", "🏋️ Train harder"), hint: T("다음 훈련 1.5배 컨디션↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -12)) },
    ] },
  { id: "docu", emoji: "🎥", title: T("다큐멘터리 촬영 제안", "A documentary offer"), cd: 40,
    when: (S) => isPro(S) && S.fame >= 150,
    text: (S) => T(`제작진이 ${S.name}의 한 시즌을 다큐로 담고 싶대요. 카메라가 어디까지 따라오게 할까요?`, `A crew wants to film a season in the life of ${S.name}. How close do the cameras get?`),
    choices: [
      { label: T("🚪 라커룸까지 공개", "🚪 Open the dressing room"), hint: T("명성 크게↑ 💰↑ 감독 신뢰↓", "Fame↑↑ 💰↑ Trust↓"), fx: (S) => joinFx(addFame(S, 18), payN(S, 2), tr(S, -7)) },
      { label: T("⚽ 훈련 장면만", "⚽ Training only"), hint: T("명성↑ 컨디션↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("🙅 거절한다", "🙅 Turn it down"), hint: T("폼↑ 명성↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
    ] },
  { id: "numberask", emoji: "👕", title: T("등번호를 물려 달라는 후배", "A kid wants your number"), cd: 35,
    when: (S) => inSeason(S) && S.age >= 24 && S.fame >= 60,
    text: (S) => T(`열아홉 살 후배가 우물쭈물 말해요. "언젠가 ${S.look.number}번, 저한테 물려주시면 안 돼요?"`, `A 19-year-old teammate mumbles, "Could I have your number ${S.look.number} someday?"`),
    choices: [
      { label: T("🤝 언젠가 꼭 물려줄게", "🤝 One day, it's yours"), hint: T("감독 신뢰↑ 폼↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("😏 실력으로 가져가 봐", "😏 Come and take it"), hint: T("다음 훈련 1.4배 감독 신뢰↓", "Next training x1.4 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.4), tr(S, -3)) },
      { label: T("🏃 그럼 같이 훈련하자", "🏃 Then train with me"), hint: T("감독 신뢰↑ 명성↑ 컨디션↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 4), addFame(S, 3), addCond(S, -9)) },
    ] },
  { id: "statue", emoji: "🗿", title: T("경기장 앞 동상 제막", "A statue outside the ground"), once: true,
    when: (S) => isPro(S) && S.fame >= 400 && clubSeasons(S) >= 2 && canPay(S, 4),
    text: (S) => T(`${S.pro.club} 팬들이 돈을 모아 내 동상을 세우겠대요. 얼굴이 조금 덜 닮긴 했어요.`, `${S.pro.club} fans raised money for a statue of you. The face isn't quite right, though.`),
    choices: [
      { label: T("🎤 제막식에서 인사한다", "🎤 Speak at the unveiling"), hint: T("명성 크게↑ 컨디션↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 20), addCond(S, -10)) },
      { label: T("⚽ 유소년 운동장을 짓자", "⚽ Build a youth pitch instead"), hint: T("💰↓ 감독 신뢰↑ 명성↑", "💰↓ Trust↑ Fame↑"), fx: (S) => joinFx(payN(S, -4), tr(S, 5), addFame(S, 12)) },
      { label: T("🙏 은퇴한 뒤에 해 주세요", "🙏 Wait until I retire"), hint: T("폼↑ 명성↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -5)) },
    ] },
  { id: "paparazzi", emoji: "📸", title: T("집 앞의 파파라치", "Paparazzi at the door"), cd: 30,
    when: (S) => isPro(S) && S.fame >= 120 && canPay(S, 2),
    text: () => T("쉬는 날 아침, 집 앞에 카메라가 세 대. 쓰레기를 버리러 나가기도 쉽지 않아요.", "It's your day off, and there are three cameras outside. Even taking out the bin is a story."),
    choices: [
      { label: T("👋 웃으며 포즈를 잡아 준다", "👋 Smile and pose"), hint: T("명성↑ 컨디션↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 8), addCond(S, -6)) },
      { label: T("😠 그만하라고 따진다", "😠 Tell them to stop"), hint: T("폼↑ 명성↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -7)) },
      { label: T("🏨 조용한 숙소로 옮긴다", "🏨 Move somewhere quiet"), hint: T("💰↓ 컨디션 크게↑", "💰↓ Cond↑↑"), fx: (S) => joinFx(payN(S, -2), addCond(S, 16)) },
    ] },
  { id: "idol", emoji: "🌟", title: T("은퇴한 우상과의 만남", "Meeting your childhood idol"), cd: 45,
    when: (S) => isPro(S) && S.fame >= 80,
    text: (S) => T(`어릴 때 벽에 붙여 둔 포스터 속 선수가 눈앞에 있어요. "네 경기, 요즘 챙겨 본다."`, `The player from the poster on your childhood wall is right here. "I've been watching your games."`),
    choices: [
      { label: T("🌙 밤늦도록 조언을 듣는다", "🌙 Talk late into the night"), hint: T("주력 숙련↑ 컨디션↓", "Main mastery↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addCond(S, -12)) },
      { label: T("🤳 사진을 찍어 올린다", "🤳 Post a photo together"), hint: T("명성↑ 감독 신뢰↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, -3)) },
      { label: T("⚽ 공 한번 같이 차 달라고 한다", "⚽ Ask for a kickabout"), hint: T("폼↑ 컨디션↓", "Form↑ Cond↓"), fx: (S) => joinFx(addForm(S, 1), addCond(S, -7)) },
    ] },
  /* ---------- 라커룸 5 ---------- */
  { id: "newrival", emoji: "🥊", title: T("새 주전 경쟁자", "New competition"), cd: 30,
    when: (S) => inSeason(S, 1),
    text: (S) => T(`${POS[S.pos].name} 자리에 새 선수가 왔어요. 첫 훈련부터 몸놀림이 심상치 않아요.`, `A new ${POS[S.pos].name} has arrived, and looks sharp from the first session.`),
    choices: [
      { label: T("💪 훈련 강도를 올린다", "💪 Step up your training"), hint: T("다음 훈련 1.5배 컨디션↓", "Next training x1.5 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.5), addCond(S, -10)) },
      { label: T("🤝 먼저 적응을 돕는다", "🤝 Help them settle in"), hint: T("감독 신뢰↑ 폼↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 7), addForm(S, -1)) },
      { label: T("🎤 \"주전은 저예요\"", "🎤 \"The spot is mine\""), hint: T("명성↑ 감독 신뢰↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 7), tr(S, -4)) },
    ] },
  { id: "capcoach", emoji: "⚡", title: T("주장과 감독의 갈등", "Captain versus coach"), cd: 40,
    when: (S) => inSeason(S, 4),
    text: () => T("전술 문제로 주장과 감독이 크게 부딪쳤어요. 둘 다 내 생각을 물어요.", "The captain and the coach clash over tactics. Both ask what you think."),
    choices: [
      { label: T("🧢 주장 편에 선다", "🧢 Back the captain"), hint: T("폼↑ 감독 신뢰 크게↓", "Form↑ Trust↓↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -8)) },
      { label: T("📋 감독 편에 선다", "📋 Back the coach"), hint: T("감독 신뢰 크게↑ 폼↓", "Trust↑↑ Form↓"), fx: (S) => joinFx(tr(S, 8), addForm(S, -1)) },
      { label: T("🕊️ 둘을 한자리에 앉힌다", "🕊️ Sit them down together"), hint: T("감독 신뢰↑ 명성↑ 컨디션↓", "Trust↑ Fame↑ Cond↓"), fx: (S) => joinFx(tr(S, 3), addFame(S, 4), addCond(S, -10)) },
    ] },
  { id: "foreignmate", emoji: "🌏", title: T("말이 안 통하는 새 동료", "A teammate lost in translation"), cd: 35,
    when: (S) => inSeason(S) && clubSeasons(S) >= 1 && canPay(S, 1),
    text: () => T("외국에서 온 동료가 식당 메뉴판 앞에서 한참을 서 있어요. 아직 아는 말이 인사뿐이에요.", "A teammate from abroad has been staring at the canteen menu for ages. Hello is the only word they know."),
    choices: [
      { label: T("🗣️ 통역을 자처한다", "🗣️ Be their interpreter"), hint: T("감독 신뢰↑ 컨디션↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -7)) },
      { label: T("🍲 집으로 불러 밥을 먹인다", "🍲 Cook dinner at home"), hint: T("💰↓ 폼↑", "💰↓ Form↑"), fx: (S) => joinFx(payN(S, -1), addForm(S, 1)) },
      { label: T("📞 구단 직원에게 맡긴다", "📞 Leave it to the staff"), hint: T("컨디션↑ 감독 신뢰↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 7), tr(S, -2)) },
    ] },
  { id: "tacticsay", emoji: "🧠", title: T("전술 회의에서 손들기", "Speaking up in the tactics room"), cd: 28,
    when: (S) => inSeason(S),
    text: (S) => T(`감독의 새 전술, ${POS[S.pos].name} 자리가 자꾸 비어 보여요. 회의실은 조용해요.`, `In the coach's new plan, the ${POS[S.pos].name} spot keeps looking exposed. The room is silent.`),
    choices: [
      { label: T("🙋 손들고 말한다", "🙋 Raise your hand"), hint: T("도박: 감독 신뢰 크게↑ 또는↓", "Gamble: Trust↑↑ or ↓"), fx: (S) => Math.random() < .55 ? T("감독이 고개를 끄덕였어요. ", "The coach nods. ") + tr(S, 9) : T("회의실이 얼어붙었어요. ", "The room goes cold. ") + tr(S, -7) },
      { label: T("📝 밤에 정리해서 전한다", "📝 Write it up overnight"), hint: T("감독 신뢰↑ 컨디션↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -9)) },
      { label: T("⚽ 경기장에서 알아서 메운다", "⚽ Fix it yourself on the pitch"), hint: T("폼↑ 감독 신뢰↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  { id: "kidmistake", emoji: "🧤", title: T("어린 동료의 치명적인 실수", "A young teammate's costly mistake"), cd: 32,
    when: (S) => inSeason(S) && S.age >= 22,
    text: () => T("막내의 패스 실수로 실점했어요. 고개를 숙인 막내 앞으로 기자들이 몰려가요.", "The youngest player's stray pass cost a goal. Reporters close in as he hangs his head."),
    choices: [
      { label: T("🛡️ \"제 책임입니다\"", "🛡️ \"That one's on me\""), hint: T("감독 신뢰 크게↑ 명성↓", "Trust↑↑ Fame↓"), fx: (S) => joinFx(tr(S, 8), addFame(S, -5)) },
      { label: T("🏃 따로 남아 같이 연습한다", "🏃 Stay late and practise"), hint: T("감독 신뢰↑ 컨디션↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 5), addCond(S, -8)) },
      { label: T("🧊 프로라면 이겨 내야지", "🧊 A pro has to handle it"), hint: T("다음 훈련 1.3배 감독 신뢰↓", "Next training x1.3 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.3), tr(S, -4)) },
    ] },
  /* ---------- 경기 상황 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "penrow", emoji: "🥅", title: T("페널티킥은 누가 찰까", "Who takes the penalty?"), cd: 30,
    when: (S) => inSeason(S) && S.pos !== "df",
    text: () => T("지난 경기 페널티킥 앞에서 동료와 공을 붙잡고 실랑이를 했어요. 감독이 키커를 정하재요.", "You and a teammate both grabbed the ball for a penalty last game. The coach wants it settled."),
    choices: [
      { label: T("🎯 연습장에서 승부를 낸다", "🎯 Settle it in training"), hint: T("도박: 폼↑ 명성↑ 또는 폼↓", "Gamble: Form↑ Fame↑ or Form↓"), fx: (S) => Math.random() < .35 + S.stats.sho / 300 ? joinFx(T("다섯 개 모두 성공!", "Five out of five!"), addForm(S, 1), addFame(S, 5)) : joinFx(T("마지막 공이 골대를 맞았어요", "The last one hit the post"), addForm(S, -1)) },
      { label: T("🤲 동료에게 양보한다", "🤲 Let them have it"), hint: T("감독 신뢰↑ 명성↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -4)) },
      { label: T("🗣️ 내가 찬다고 버틴다", "🗣️ Insist it's yours"), hint: T("명성↑ 감독 신뢰↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 8), tr(S, -6)) },
    ] },
  { id: "exclub", emoji: "🏚️", title: T("친정팀과의 경기", "Facing your old club"), cd: 12,
    when: (S) => { const o = nextOpp(S); return !!o && o !== S.pro.club && (S.career.clubs || []).includes(o); },
    text: (S) => T(`다음 상대는 예전에 뛰던 ${nextOpp(S)}. 그때 팬들이 아직 내 응원가를 기억한대요.`, `Next up is your old club, ${nextOpp(S)}. The fans there still remember your song.`),
    choices: [
      { label: T("🙏 골을 넣어도 조용히", "🙏 No celebration if I score"), hint: T("명성↑ 감독 신뢰↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 9), tr(S, -3)) },
      { label: T("🔥 떠난 걸 후회하게 해 준다", "🔥 Make them regret it"), hint: T("폼↑ 명성↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -6)) },
      { label: T("🍽️ 옛 동료들과 저녁을 먹는다", "🍽️ Dinner with old teammates"), hint: T("컨디션↑ 감독 신뢰↓", "Cond↑ Trust↓"), fx: (S) => joinFx(addCond(S, 12), tr(S, -4)) },
    ] },
  { id: "awayboo", emoji: "📢", title: T("원정 팬들의 야유", "Booed on the road"), cd: 25,
    when: (S) => inSeason(S, 1) && S.fame >= 80 && !!S.pro.home && S.pro.home[S.pro.round] === false,
    text: (S) => T(`${nextOpp(S)} 원정. 버스에서 내리자마자 내 이름을 넣은 야유가 쏟아져요. 유명해지긴 했나 봐요.`, `Away at ${nextOpp(S)}. The boos start as you step off the bus, with your name in them. Fame, apparently.`),
    choices: [
      { label: T("👂 귀에 손을 대 보인다", "👂 Cup your ear"), hint: T("명성↑ 감독 신뢰↓", "Fame↑ Trust↓"), fx: (S) => joinFx(addFame(S, 10), tr(S, -5)) },
      { label: T("🎧 이어폰을 끼고 집중한다", "🎧 Headphones on, focus"), hint: T("폼↑ 명성↓", "Form↑ Fame↓"), fx: (S) => joinFx(addForm(S, 1), addFame(S, -4)) },
      { label: T("👋 웃으며 손을 흔든다", "👋 Wave with a smile"), hint: T("도박: 명성↑ 또는 폼↓", "Gamble: Fame↑ or Form↓"), fx: (S) => Math.random() < .6 ? T("몇 명이 웃으며 손을 흔들었어요. ", "A few of them laugh and wave back. ") + addFame(S, 9) : T("야유가 두 배로 커졌어요. ", "The boos double. ") + addForm(S, -1) },
    ] },
  /* ---------- 돈과 이적 (나머지 둘은 아래 신호 이벤트) ---------- */
  { id: "investdinner", emoji: "🍷", title: T("투자자의 식사 초대", "Dinner with the investor"), cd: 35,
    when: (S) => inSeason(S, 1) && (S.fame >= 250 || !!(S.contract && S.contract.big)),
    text: (S) => T(`${S.pro.club}에 큰돈을 댄 투자자가 저녁을 먹재요. "필요한 게 있으면 말해 봐요."`, `The investor behind ${S.pro.club} invites you to dinner. "Tell me what you need."`),
    choices: [
      { label: T("🥂 투자 행사에도 함께 선다", "🥂 Appear at the investor's event"), hint: T("💰↑ 명성↑ 컨디션↓ 감독 신뢰↓", "💰↑ Fame↑ Cond↓ Trust↓"), fx: (S) => joinFx(payN(S, 2), addFame(S, 5), addCond(S, -10), tr(S, -3)) },
      { label: T("🏟️ 훈련장을 고쳐 달라고 한다", "🏟️ Ask for a better training ground"), hint: T("감독 신뢰↑ 명성↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, -4)) },
      { label: T("🛌 정중히 사양하고 쉰다", "🛌 Decline and rest"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -4)) },
    ] },
  { id: "agentplan", emoji: "🗂️", title: T("에이전트의 재계약 전략", "Your agent's contract plan"), cd: 34,
    when: (S) => inSeason(S, 5) && G("agent") > 0 && !!S.contract && S.contract.club === S.pro.club && S.contract.years <= 2,
    text: (S) => T(`에이전트가 서류를 펼쳐요. "계약이 ${S.contract.years}년 남았습니다. 지금부터 판을 짜야 해요."`, `Your agent spreads out the papers. "Years left on the deal: ${S.contract.years}. We should start planning now."`),
    choices: [
      { label: T("📰 이적설을 슬쩍 흘린다", "📰 Leak a transfer rumour"), hint: T("이적 의향, 감독 신뢰↓", "Wants a move, Trust↓"), fx: (S) => { S.flags.wantMove = true; return joinFx(tr(S, -7), T("이적 시장에서 제안이 조금 더 와요", "A few more offers next window")); } },
      { label: T("🏠 남겠다는 뜻을 먼저 전한다", "🏠 Tell the club you want to stay"), hint: T("재계약 유리, 명성↓", "Better renewal odds, Fame↓"), fx: (S) => { S.flags.renewWill = true; return joinFx(T("재계약 협상이 조금 유리해져요", "Renewal talks get a little easier"), addFame(S, -5)); } },
      { label: T("⚽ 성적으로 값을 올린다", "⚽ Raise your price on the pitch"), hint: T("다음 훈련 1.4배 컨디션↓", "Next training x1.4 Cond↓"), fx: (S) => joinFx(setBuff(S, 1.4), addCond(S, -9)) },
    ] },
  /* ---------- 이어지는 이야기 4: 몇 달 전 고른 답이 돌아와요 ---------- */
  { id: "st_junior", emoji: "🌱", title: T("그때 그 후배", "That young teammate"),
    when: (S) => memDue(S, "junior"),
    text: (S) => warm(S, "junior") ? T("몇 달 전 챙겨 줬던 후배가 데뷔골을 넣고 나를 가리켰어요. 경기 뒤 유니폼을 들고 찾아왔어요.", "The young teammate you looked after months ago scored his first goal and pointed at you. Now he's here with the shirt.") : T("몇 달 전 차갑게 대했던 후배가 요즘 펄펄 날아요. 인터뷰에서 \"그때 말이 자극이 됐다\"고 했대요.", "The young teammate you were cold to months ago is flying. \"Those words drove me on,\" he told reporters."),
    choices: (S) => warm(S, "junior") ? [
      { label: T("🖼️ 유니폼을 받아 걸어 둔다", "🖼️ Hang the shirt at home"), hint: T("폼 크게↑ 명성↓", "Form↑↑ Fame↓"), fx: (S) => joinFx(addForm(S, 2), addFame(S, -3)) },
      { label: T("📣 구단 채널에서 칭찬한다", "📣 Praise him on the club channel"), hint: T("명성 크게↑ 감독 신뢰↑ 컨디션↓", "Fame↑↑ Trust↑ Cond↓"), fx: (S) => joinFx(addFame(S, 12), tr(S, 4), addCond(S, -5)) },
    ] : [
      { label: T("🙇 그땐 미안했다고 말한다", "🙇 Say sorry for back then"), hint: T("감독 신뢰↑ 폼↓", "Trust↑ Form↓"), fx: (S) => joinFx(tr(S, 6), addForm(S, -1)) },
      { label: T("🔥 나도 질 수 없지", "🔥 I can't lose to him"), hint: T("다음 훈련 1.5배 감독 신뢰↓", "Next training x1.5 Trust↓"), fx: (S) => joinFx(setBuff(S, 1.5), tr(S, -4)) },
    ] },
  { id: "st_press", emoji: "🗞️", title: T("그때 그 기자", "That reporter again"),
    when: (S) => memDue(S, "press"),
    text: (S) => warm(S, "press") ? T("몇 달 전 웃으며 맞아 준 기자가 연락했어요. \"안 좋은 소문이 도는데, 먼저 말할 기회를 드릴게요.\"", "The reporter you were kind to months ago calls. \"There's a nasty rumour going round. I'll let you speak first.\"") : T("몇 달 전 문전박대한 기자가 \"거만한 스타\"라는 기사를 냈어요. 댓글이 빠르게 늘어요.", "The reporter you turned away months ago ran a piece titled \"The arrogant star\". The comments are piling up."),
    choices: (S) => warm(S, "press") ? [
      { label: T("🎙️ 솔직하게 털어놓는다", "🎙️ Tell the whole story"), hint: T("명성 크게↑ 컨디션↓", "Fame↑↑ Cond↓"), fx: (S) => joinFx(addFame(S, 15), addCond(S, -6)) },
      { label: T("🤫 조용히 덮어 달라고 한다", "🤫 Ask to keep it quiet"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 14), addFame(S, -3)) },
    ] : [
      { label: T("☕ 직접 만나서 푼다", "☕ Meet and clear the air"), hint: T("명성↑ 컨디션↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 5), addCond(S, -10)) },
      { label: T("🙉 읽지 않고 훈련한다", "🙉 Don't read it, just train"), hint: T("다음 훈련 1.4배 명성↓", "Next training x1.4 Fame↓"), fx: (S) => joinFx(setBuff(S, 1.4), addFame(S, -10)) },
    ] },
  { id: "st_rival", emoji: "⚔️", title: T("라이벌이 기억하는 것", "What your rival remembers"),
    when: (S) => memDue(S, "rival"),
    text: (S) => warm(S, "rival") ? T(`${R(S)}에게서 메시지가 왔어요. "몇 달 전에 고마웠다. 이번엔 내가 훈련 상대 해 줄게."`, `A message from ${R(S)}: "Thanks for what you did months ago. My turn to be your training partner."`) : T(`${R(S)}의 인터뷰가 떴어요. "그때 외면당한 걸 잊지 않았다. 경기장에서 갚겠다."`, `${R(S)} gave an interview: "I haven't forgotten being brushed off. I'll pay it back on the pitch."`),
    choices: (S) => warm(S, "rival") ? [
      { label: T("🏃 새벽까지 맞붙는다", "🏃 Go at it until dawn"), hint: T("주력 숙련↑ 관계↑ 컨디션↓", "Main mastery↑ Rivalry↑ Cond↓"), fx: (S) => joinFx(mastLine(mainStat(S), 5), addRel(S, 8), addCond(S, -14)) },
      { label: T("😄 마음만 받을게", "😄 I'll take the thought"), hint: T("컨디션↑ 관계↓", "Cond↑ Rivalry↓"), fx: (S) => joinFx(addCond(S, 10), addRel(S, -4)) },
    ] : [
      { label: T("🤝 먼저 사과한다", "🤝 Apologise first"), hint: T("관계 크게↑ 폼↓", "Rivalry↑↑ Form↓"), fx: (S) => joinFx(addRel(S, 20), addForm(S, -1)) },
      { label: T("🔥 \"언제든지 와\"", "🔥 \"Anytime\""), hint: T("명성↑ 폼↑ 관계 크게↓", "Fame↑ Form↑ Rivalry↓↓"), fx: (S) => joinFx(addFame(S, 6), addForm(S, 1), addRel(S, -18)) },
    ] },
  { id: "st_invest", emoji: "☕", title: T("카페 친구가 돌아왔다", "The cafe friend returns"),
    when: (S) => memDue(S, "invest") && canPay(S, 5),
    text: (S) => warm(S, "invest") ? T("몇 달 전 투자해 준 친구가 찾아왔어요. \"그때 믿어 준 거 안 잊었어. 이번엔 축구 카페야.\"", "The friend you backed months ago is here. \"I never forgot that you believed in me. This time it's a football cafe.\"") : T("몇 달 전 거절했던 친구가 다른 데서 돈을 구해 가게를 냈어요. 개업식 초대장이 왔어요.", "The friend you turned down months ago found the money elsewhere. An invitation to the opening arrives."),
    choices: (S) => warm(S, "invest") ? [
      { label: T("💸 한 번 더 투자한다", "💸 Invest once more"), hint: T("도박: 💰 크게↑ 또는↓", "Gamble: 💰↑↑ or ↓"), fx: (S) => Math.random() < .5 ? T("줄 서는 가게가 됐어요. ", "There's a queue out the door. ") + payN(S, 6) : T("석 달 만에 문을 닫았어요. ", "It closed within three months. ") + payN(S, -5) },
      { label: T("🎁 돈 대신 사인 유니폼을 준다", "🎁 Give a signed shirt instead"), hint: T("명성↑ 컨디션↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -4)) },
    ] : [
      { label: T("💐 큰 화환을 들고 간다", "💐 Turn up with a big bouquet"), hint: T("💰↓ 명성↑ 폼↑", "💰↓ Fame↑ Form↑"), fx: (S) => joinFx(payN(S, -2), addFame(S, 7), addForm(S, 1)) },
      { label: T("📱 축하 메시지만 보낸다", "📱 Just send a message"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 8), addFame(S, -3)) },
    ] },
);

/* 상황에 딱 맞을 때 먼저 나오는 이벤트 (events.js의 PRI에 더해요) */
const PRI_MORE = ["st_junior", "st_press", "st_rival", "st_invest", "exclub", "ballonweight", "statue"];
/* 단순 반응이라 최근 8개 안에 나왔으면 쉬어도 되는 신호 이벤트.
 * 계약, 부상, 대표팀, 이적처럼 진행에 영향을 주는 신호는 그대로 떠요 */
const SIG_FLAVOR = new Set(["superb", "awful", "winning4", "losing3", "titlerace", "rivalhattrick", "hattrick", "winnergoal", "drought"]);

Object.assign(SIG_EVENTS, {
  winnergoal: { emoji: "🌅", title: T("결승골 다음 날", "The morning after the winner"), text: (S, d) => T(`${d.opp}전 결승골 영상이 밤새 돌았어요. 아침부터 전화가 쉬지 않고 울려요.`, `Clips of your winner against ${d.opp} ran all night. The phone hasn't stopped since breakfast.`),
    choices: [
      { label: T("📺 아침 방송에 나간다", "📺 Go on breakfast TV"), hint: T("명성↑ 컨디션↓", "Fame↑ Cond↓"), fx: (S) => joinFx(addFame(S, 9), addCond(S, -8)) },
      { label: T("📵 전화를 끄고 회복한다", "📵 Phone off, recover"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -3)) },
      { label: T("🎞️ 못 넣은 장면부터 다시 본다", "🎞️ Rewatch the chances you missed"), hint: T("다음 훈련 1.4배 폼↓", "Next training x1.4 Form↓"), fx: (S) => joinFx(setBuff(S, 1.4), addForm(S, -1)) },
    ] },
  drought: { emoji: "🏜️", title: T("골 가뭄", "Goal drought"), text: (S, d) => T(`${d.n}경기째 골이 없어요. 골대가 점점 작아 보여요.`, `No goal in ${d.n} games. The net looks smaller every week.`),
    choices: [
      { label: T("🎯 남아서 슛만 수백 개", "🎯 Hundreds of extra shots"), hint: T("슛 숙련↑ 컨디션 크게↓", "Shooting mastery↑ Cond↓↓"), fx: (S) => joinFx(mastLine("sho", 5), addCond(S, -14)) },
      { label: T("🅰️ 골 대신 동료를 살린다", "🅰️ Play for your teammates"), hint: T("감독 신뢰↑ 명성↓", "Trust↑ Fame↓"), fx: (S) => joinFx(tr(S, 6), addFame(S, -5)) },
      { label: T("🏖️ 하루 축구를 잊는다", "🏖️ Forget football for a day"), hint: T("폼↑ 감독 신뢰↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -4)) },
    ] },
  bigfans: { emoji: "💌", title: T("거액 제안을 거절한 뒤", "After turning down the money"), text: (S, d) => T(`${d.club}의 거액 제안을 뿌리쳤다는 소식에 ${S.pro.club} 팬들이 훈련장 앞에 현수막을 걸었어요.`, `Word is out that you turned down ${d.club}'s huge offer. ${S.pro.club} fans hang a banner at the training ground.`),
    choices: [
      { label: T("🎽 \"제 팀은 여기예요\"", "🎽 \"This is my club\""), hint: T("명성 크게↑ 폼↓ (부담)", "Fame↑↑ Form↓ (pressure)"), fx: (S) => joinFx(addFame(S, 14), addForm(S, -1)) },
      { label: T("🏆 \"우승하려고 남았습니다\"", "🏆 \"I stayed to win\""), hint: T("감독 신뢰↑ 컨디션↓", "Trust↑ Cond↓"), fx: (S) => joinFx(tr(S, 7), addCond(S, -8)) },
      { label: T("😏 \"제안은 또 오겠죠\"", "😏 \"There will be more offers\""), hint: T("폼↑ 감독 신뢰↓", "Form↑ Trust↓"), fx: (S) => joinFx(addForm(S, 1), tr(S, -6)) },
    ] },
  bigfirst: { emoji: "💎", title: T("거액 이적 뒤 첫 훈련", "First session after the big move"), text: (S) => T(`${S.pro.club} 훈련장에 카메라가 가득해요. 동료 하나가 웃으며 말해요. "몸값 하는지 좀 보자."`, `Cameras line the ${S.pro.club} training ground. A teammate grins: "Let's see if you're worth it."`),
    choices: [
      { label: T("✨ 첫날부터 전력으로 뛴다", "✨ Go flat out on day one"), hint: T("감독 신뢰↑ 명성↑ 컨디션 크게↓", "Trust↑ Fame↑ Cond↓↓"), fx: (S) => joinFx(tr(S, 7), addFame(S, 5), addCond(S, -15)) },
      { label: T("🍖 모두에게 밥을 산다", "🍖 Buy everyone dinner"), hint: T("💰↓ 폼↑ 감독 신뢰↑", "💰↓ Form↑ Trust↑"), fx: (S) => joinFx(payN(S, -2), addForm(S, 1), tr(S, 3)) },
      { label: T("🧊 천천히 몸을 만든다", "🧊 Ease into it"), hint: T("컨디션↑ 명성↓", "Cond↑ Fame↓"), fx: (S) => joinFx(addCond(S, 12), addFame(S, -6)) },
    ] },
});
