/* 전반이나 경기가 끝나는 순간의 코너킥 슛이 화면과 점수에 모두 들어가는지 (v2.18.1)
 *  · 크로스가 날아가는 동안 시간이 끝나게 END1, END2만 당겨요. 확률과 나머지 엔진 코드는 그대로예요
 * 사용: node tools/tests/corner_end.test.cjs [게임 폴더] */
const path = require("node:path"), assert = require("node:assert/strict");
const { load } = require("./watch_harness.cjs");
const root = path.resolve(process.argv[2] || path.join(__dirname, "../.."));
let F = null;
globalThis.CORNER_ = (o) => { if (F) F(o); };
const once = (s, a, b) => { assert.equal(s.split(a).length, 2, "엔진에서 자리를 못 찾음: " + a); return s.replace(a, () => b); };
const h = load(root, (f, s) => {
  if (f !== "engine.js") return s;
  s = once(s, "const END1 = 45 * 60", "let END1 = 45 * 60");
  const a = "x1: box.x, y1: box.y, d: 2, ok: true });\n";
  return once(s, a, a + "        CORNER_({ t, half, a: a1, me: tgt.p.id === \"me\", moment: canMom(tgt.p), cut: () => { half === 1 ? END1 = t + 1 : END2 = t + 1; } });\n");
});
h.run("globalThis.setMG_ = (m) => { Object.assign(MG, m); }");

/* half: 몇 번째 하프에서 끊을지, meOnly: 내 승부처가 될 코너킥만 */
async function game(seed, half, meOnly, auto, skip = true) {
  let hit = null; const asked = [];
  F = (o) => { if (hit || o.half !== half || o.t < (half === 1 ? 2 : 50) * 60 || (meOnly ? !o.moment : o.me)) return; hit = o.a; o.cut(); };
  const mg = (k, r) => async () => { asked.push({ k, hidden: ROOT_.querySelector(".m-overlay").hidden }); return r; };
  setMG_({ shot: mg("shot", { ok: true, out: "goal" }), pass: mg("pass", { ok: false }), dribble: mg("dribble", { ok: false }), tackle: mg("tackle", { ok: true }) });
  const away = seed % 2 === 0, r = await h.play({ seed, pos: "fw", away, skip, extra: { auto } });
  F = null; if (!hit) return null;
  const A = r.sim.acts, i = A.indexOf(hit);
  return { r, A, i, asked, shown: r.shown.map(Number), score: away ? [r.score[1], r.score[0]] : r.score };
}
function common(g, seed, end) {
  const { A, i } = g, name = `${end} 씨앗 ${seed}`;
  assert.equal(A[i + 1].k, "shot", `${name}: 크로스 바로 다음은 슛 (지금 ${A[i + 1].k})`);
  assert.equal(A[i + 2].k, end, `${name}: 슛이 끝난 뒤에 ${end}`);
  assert.equal(A.filter((a) => a.k === "end").length, 1, `${name}: 종료 기록은 한 번`);
  assert.equal(A[A.length - 1].k, "end", `${name}: 종료 뒤에 남은 플레이 없음`);
  assert.deepEqual(g.shown, g.score, `${name}: 화면 점수 = 최종 점수`);
}
async function many(want, half, meOnly, auto, check) {
  let n = 0, goals = 0;
  for (let seed = 1; seed <= 1500 && n < want; seed++) { let g = await game(seed, half, meOnly, auto); if (!g) continue;
    if (!auto) { g = await game(seed, half, meOnly, auto, false); if (!g) continue; }   // 결과 버튼은 승부처를 자동으로 바꿔서, 선택 화면은 끝까지 보면서 확인해요
    n++; if (g.A[g.i + 1].out === "goal") goals++; check(g, seed); }
  assert.equal(n, want, "상황이 충분히 안 나옴"); return goals;
}
const tests = {
  "전반 끝 코너킥: 슛은 전반에, 후반 킥오프는 상대 팀": async () => {
    const goals = await many(60, 1, false, true, (g, seed) => {
      common(g, seed, "half"); const k = g.A[g.i + 3];
      assert.equal(k.k, "kickoff", `씨앗 ${seed}: 후반은 킥오프로 시작`);
      assert.notEqual(k.s, g.A[0].s, `씨앗 ${seed}: 후반 킥오프는 전반에 시작하지 않은 팀`);
      assert.equal(k.t, 45 * 60 + 64, `씨앗 ${seed}: 후반 시작 시각은 평소와 같음 (45분 + 재개 64초)`);
    });
    assert.ok(goals > 0, "골이 난 경우도 봐야 해요"); return `60경기, 그중 골 ${goals}`;
  },
  "종료 직전 코너킥: 골이 화면 점수에 들어감": async () => {
    const goals = await many(60, 2, false, true, (g, seed) => common(g, seed, "end"));
    assert.ok(goals > 0, "골이 난 경우도 봐야 해요"); return `60경기, 그중 골 ${goals}`;
  },
};
for (const [half, end, label] of [[1, "half", "전반 끝"], [2, "end", "종료 직전"]]) tests[`${label} 코너킥이 내 승부처: 선택 화면이 나오고 결과가 점수에 들어감`] = async () => {
  await many(4, half, true, false, (g, seed) => {
    const s = g.A[g.i + 1], k = g.asked.filter((x) => x.k === "shot");
    assert.ok(s.ev && s.ev.mom === "shot" && s.ev.sh.id === "me", `씨앗 ${seed}: 내 승부처`);
    assert.ok(s.ev.res && k.length, `씨앗 ${seed}: 선택 화면이 나와야 해요`);
    assert.ok(k.every((x) => x.hidden === false), `씨앗 ${seed}: 선택 화면이 보여야 해요`);
    assert.equal(s.pending, false); assert.equal(s.out, "goal", `씨앗 ${seed}: 고른 결과(골)`);
    assert.equal(g.r.sim.goals.filter((x) => x.sh.id === "me").length, g.A.filter((a) => a.k === "shot" && a.p.id === "me" && a.out === "goal").length);
    common(g, seed, end);
  }); return "4경기";
};
(async () => {
  let bad = 0;
  for (const [name, f] of Object.entries(tests)) try { console.log("통과:", name, "|", await f()); } catch (e) { bad++; console.log("실패:", name, "|", String(e.message).split("\n")[0]); }
  process.exit(bad ? 1 : 0);
})();
