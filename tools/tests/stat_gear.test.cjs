// 능력치 장비 (v2.18.0): 수비 밸런스 벨트, 패스 감각 훈련공, 컴프레션 웨어
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
const WANT = { boots: ["sho", "dri"], insole: ["spd"], guard: ["def"], passball: ["pas"], compress: ["sta"] };
for (const l of ["", "en/", "ja/", "zh/"]) {
  const src = fs.readFileSync(path.join(root, l + "life.js"), "utf8"), d = fs.readFileSync(path.join(root, l + "data.js"), "utf8");
  const nop = () => {};
  const cx = vm.createContext({ console, document: { getElementById: () => null, addEventListener: nop }, window: { W2_LANG: l.slice(0, 2), addEventListener: nop }, localStorage: { getItem: () => null, setItem: nop }, T: (k) => k, addLog: nop, news: nop, save: nop, Sfx: { good: nop }, fmtMoney: String, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
  vm.runInContext(d + "\nvar S = null;\n" + src, cx);
  const run = (c) => vm.runInContext(c, cx);
  const gear = run('SHOP2.filter((x) => x.cat === "gear")');
  assert.deepStrictEqual([...gear.slice(0, 5)].map((x) => x.id), Object.keys(WANT), "능력치 장비가 맨 위");
  // 옛 저장: 새 장비 키가 없는 gear
  const fresh = (v) => { cx.S = { stats: { sho: v, dri: v, spd: v, pas: v, sta: v, def: v }, gear: { boots: 1, insole: 1 }, flags: {}, money: 1e9, career: {}, traits: {}, pro: { season: 5 }, fame: 0 }; };
  for (const it of gear.slice(0, 5)) {
    assert(fs.existsSync(path.join(root, "assets/shop", it.id + ".webp")), "아이콘 " + it.id);
    if (l) assert(!/[가-힣]/.test(it.name + it.desc), l + it.id + " 한글");
    fresh(50); const lv0 = run(`G("${it.id}")`); assert.strictEqual(lv0, ["boots", "insole"].includes(it.id) ? 1 : 0);
    let n = 0; while (run(`shopBuy(SHOP2.find((x) => x.id === "${it.id}")).ok`)) assert(++n < 9);
    assert.strictEqual(lv0 + n, it.price.length, "최고 단계 " + it.id);
    for (const k of Object.keys(cx.S.stats)) assert.strictEqual(cx.S.stats[k], 50 + (WANT[it.id].includes(k) ? 2 * n : 0), `${it.id} ${k}`);
    assert.strictEqual(cx.S.money, 1e9 - [...it.price].slice(lv0).reduce((a, b) => a + b, 0));
    fresh(98.5); run(`shopBuy(SHOP2.find((x) => x.id === "${it.id}"))`);
    for (const k of WANT[it.id]) assert.strictEqual(cx.S.stats[k], run(`statCap("${k}")`), "상한 " + k);
    fresh(50); cx.S.money = 10; const b = JSON.stringify(cx.S.stats); assert(!run(`shopBuy(SHOP2.find((x) => x.id === "${it.id}")).ok`)); assert.strictEqual(JSON.stringify(cx.S.stats), b);
  }
  console.log("ok", l || "ko");
}
