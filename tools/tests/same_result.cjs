/* 같은 난수로 돌린 경기 결과(점수, 플레이, 슈팅, 선수 기록)의 지문을 찍어요. 두 폴더의 결과 파일을 비교하면 경기가 바뀌었는지 알 수 있어요
 * 사용: node tools/tests/same_result.cjs <게임 폴더> <경기 수> <결과 JSON 파일> [비교할 JSON 파일] */
const fs = require("node:fs"), crypto = require("node:crypto");
const [, , DIR_, N_, OUT, CMP] = process.argv;
const { load } = require("./watch_harness.cjs");
const h = load(DIR_);
(async () => {
  const hash = {}, rec = { acts: 0, pos: 0, nb: 0 }; let bad = 0;
  for (let g = 1; g <= +N_; g++) {
    const r = await h.play({ seed: g, pos: ["fw", "wg", "mf", "df"][g % 4], away: g % 3 === 0, bench: g % 5 === 0 });
    hash[g] = crypto.createHash("md5").update(r.key).digest("hex");
    const want = g % 3 === 0 ? [r.score[1], r.score[0]] : r.score;
    if (want.join() !== r.shown.map(Number).join()) { bad++; console.log("화면 점수가 다름", g, r.score, r.shown); }
    for (const a of r.sim.acts) { if (a.k === "half" || a.k === "end") continue; rec.acts++; if (a.pos) rec.pos++; if (a.nb) rec.nb++; }
  }
  /* 화면 없이 도는 자동 경기: 결과와 걸린 시간 (기록이 꺼져 있어야 해요). 화면이 난수를 몇 번 썼는지와 상관없게 씨앗을 새로 심어요 */
  RND.scr = RND.eng = h.mul(4242);
  const auto = h.run(`(() => { const lg = 5, C_ = LEAGUES[lg].clubs, out = []; let pos = 0; const t0 = process.hrtime.bigint();
    for (let i = 0; i < 300; i++) { const m = runSim(teamFor(C_[i % C_.length][0], { home: true }), teamFor(C_[(i * 3 + 1) % C_.length === i % C_.length ? (i + 2) % C_.length : (i * 3 + 1) % C_.length][0]), {}); pos += m.acts.filter((a) => a.pos || a.nb).length; out.push([m.sim.hg, m.sim.ag, m.acts.length]); }
    return JSON.stringify({ out, pos, ms: Number(process.hrtime.bigint() - t0) / 1e6 / 300 }); })()`);
  const A = JSON.parse(auto); hash.auto = crypto.createHash("md5").update(JSON.stringify(A.out)).digest("hex");
  console.log("보기 경기", N_, "화면 점수 다름", bad, "| 플레이", rec.acts, "위치 기록", rec.pos, "끝 기록", rec.nb, "| 자동 300경기: 기록", A.pos, "경기당", A.ms.toFixed(2) + "ms");
  fs.writeFileSync(OUT, JSON.stringify(hash));
  if (CMP) { const c = JSON.parse(fs.readFileSync(CMP)), ks = Object.keys(c), same = ks.filter((k) => c[k] === hash[k]); console.log("같은 결과", same.length + "/" + ks.length, same.length === ks.length ? "OK" : "다름: " + ks.filter((k) => c[k] !== hash[k])); process.exit(same.length === ks.length && !bad ? 0 : 1); }
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
