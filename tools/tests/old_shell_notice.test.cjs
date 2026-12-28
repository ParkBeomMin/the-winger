// 옛 화면 저장본(v2.9.x)에는 rewarded.js가 없는데 online.js만 새것일 수 있어요: 공지 표시가 오류 없이 돌아요 (v2.19.3)
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
for (const l of ["", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(root, l, "online.js"), "utf8"), a = src.indexOf("const notices = "), b = src.indexOf("function noticeBadge()");
  assert(a > 0 && b > a, l + " 위치");
  const rest = src.slice(b, src.indexOf("\n}", src.indexOf("function openNotices()")) + 2);
  const mk = (pre) => { const cx = { store: {}, shown: null, document: { getElementById: () => null, querySelector: () => null }, window: {}, console };
    vm.createContext(cx);
    vm.runInContext(`const NOTICE_KEY = "n", NOTICE_SEEN = "s", rdj = (k) => store[k] ?? null, wrj = (k, v) => { store[k] = v; }, esc = String, T = (x) => x, modal = (o) => { shown = o; };${pre}\n` + src.slice(a, b) + rest, cx); return cx; };
  const old = mk(""); assert.strictEqual(vm.runInContext("noticeUnread()", old), 0, l); vm.runInContext("openNotices()", old); assert(old.shown, l + " 공지 창");
  const now = mk(`const W2Reward = { notice: { title: "보상안내", body: "b", at: 1 } };`); assert.strictEqual(vm.runInContext("noticeUnread()", now), 1, l);
  vm.runInContext("openNotices()", now); assert(now.shown.html.includes("보상안내"), l); assert.strictEqual(vm.runInContext("noticeUnread()", now), 0, l + " 읽음");
}
console.log("old_shell_notice ok");
