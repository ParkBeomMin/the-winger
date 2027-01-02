// 복주머니 잡기 공유 (v2.22.1): 점수 카드 그림을 같이 보내고, 안 되면 링크로
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../../luckybag.js"), "utf8");
let done = false; process.on("exit", () => { if (!done) process.exitCode = 1; });
function boot(lang, nav, blob = {}) {
  const x = new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {}, width: 1 }), set: (o, k, v) => (o[k] = v, true) });
  const cx = { console, URLSearchParams, Date, Math, JSON, setTimeout() {}, clearTimeout() {}, addEventListener() {}, requestAnimationFrame() {}, cancelAnimationFrame() {}, navigator: nav,
    File: class { constructor(p, n, o) { this.name = n; this.type = o.type; } }, Image: class { constructor() { this.complete = true; this.naturalWidth = this.naturalHeight = this.width = this.height = 10; } },
    location: { hostname: "localhost", search: "?evdate=2027-01-02" }, localStorage: { getItem: () => null, setItem() {} },
    document: { readyState: "complete", querySelector: () => null, getElementById: () => null, createElement: () => ({ style: {}, getContext: () => x, toBlob: (f) => f(blob) }), head: { appendChild() {} }, body: {} },
    TITLES: [], TITLE_FX: {}, TITLE_PROG: {}, TITLE_KEY: "k", achRd: (k, v) => v, LEAGUES: [{ pay: 50 }], toast() {}, S: null };
  cx.window = { W2_LANG: lang || undefined }; vm.createContext(cx); vm.runInContext(src + "\nthis.K = W2Lucky;", cx); return cx.K._t.share;
}
const err = (name) => Object.assign(new Error(name), { name });
(async () => {
  for (const l of ["", "en", "zh", "ja"]) {
    const sent = [], share = async (d) => { sent.push(d); };
    await boot(l, { share, canShare: () => true })();
    assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0].files[0].type, "image/png"); assert(sent[0].text.includes("luckybag.html"), "글에 링크"); if (l) assert(!/[가-힣]/.test(sent[0].text), l);
    sent.length = 0; await boot(l, { share, canShare: () => false })(); assert(sent.length === 1 && !sent[0].files && sent[0].url, "그림을 못 보내면 링크");
    sent.length = 0; await boot(l, { share, canShare: () => true }, null)(); assert(sent.length === 1 && sent[0].url, "카드를 못 만들면 링크");
    let n = 0; await boot(l, { share: async () => { n++; throw err("AbortError"); }, canShare: () => true })(); assert.strictEqual(n, 1, "취소하면 다시 안 띄워요");
    n = 0; await boot(l, { share: async () => { n++; if (n === 1) throw err("DataError"); }, canShare: () => true })(); assert.strictEqual(n, 2, "그림 공유 실패면 링크");
    console.log("ok", l || "ko");
  }
  done = true;
})();
