// 월드컵 출전국: 자동 출전 + 전력순 + 하위 3개국이 마지막 2자리 추첨 (v2.18.0)
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
for (const l of ["", "en/", "ja/", "zh/"]) {
  const w = fs.readFileSync(path.join(root, l + "world.js"), "utf8"), d = fs.readFileSync(path.join(root, l + "data.js"), "utf8");
  const a = w.indexOf("const WC_N = "), z = w.indexOf("function wcDraw("); assert(a >= 0 && z > a);
  const cx = vm.createContext({ console, document: {}, window: { W2_LANG: l.slice(0, 2) }, localStorage: { getItem() {} }, T: (k) => k });
  vm.runInContext(d + "\nvar S = {}, sq = {}, NAT_MIN = 16; function ensureNats() {} function nationSquads() { return sq; }\n" + w.slice(a, z), cx);
  const nats = vm.runInContext("Object.keys(NATIONS)", cx); assert.strictEqual(nats.length, 17);
  // 전력: 중국 꼴찌, 그 위로 사우디, 멕시코
  const order = [...nats.filter((n) => !["mx", "sa", "cn"].includes(n)), "mx", "sa", "cn"];
  cx.sq = Object.fromEntries(order.map((nat, i) => [nat, { nat, str: 90 - i }]));
  for (const me of nats) {
    cx.S = { nat: me }; assert.strictEqual(vm.runInContext("myNat()", cx), me);
    const auto = [...new Set(["kr", "jp", me])], low = order.filter((n) => !auto.includes(n)).slice(-3), N = 600, out = {};
    for (let i = 0; i < N; i++) {
      const f = [...vm.runInContext("wcField().field", cx)];
      assert.strictEqual(f.length, 16); assert.strictEqual(new Set(f).size, 16);
      assert(auto.every((n) => f.includes(n)), "자동 출전 " + me);
      const miss = nats.filter((n) => !f.includes(n));
      assert(miss.length === 1 && low.includes(miss[0]), "하위 3개국 중 1개국만 탈락 " + miss);
      out[miss[0]] = (out[miss[0]] || 0) + 1;
    }
    for (const n of low) assert(out[n] / N > 0.2 && out[n] / N < 0.47, `${me}: ${n} 탈락 ${out[n]}/${N}`);
    if (me === "cn") assert(!out.cn); else assert(out.cn > 0 && out.cn < N, "중국이 나올 때와 빠질 때");
  }
  console.log("ok", l || "ko");
}
