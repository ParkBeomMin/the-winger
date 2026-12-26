// 이벤트 띠 설명: en, ja, zh는 영어 설명이 있으면 영어, 없으면 원문. 한국어판은 항상 원문
const fs = require("fs"), path = require("path"), vm = require("vm"), assert = require("assert");
const root = path.join(__dirname, "../..");
for (const l of ["", "en", "ja", "zh"]) {
  const src = fs.readFileSync(path.join(root, l, "online.js"), "utf8");
  const a = src.indexOf("const FEVER_CAP"), b = src.indexOf("function feverNorm"), c = src.indexOf("\n}", b) + 2;
  assert(a >= 0 && b > a && c > b);
  const cx = vm.createContext({ window: { W2_LANG: l || "ko" }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)) });
  vm.runInContext(src.slice(a, c), cx);
  const now = Date.now(), base = { id: "x", title: "제목", note: "원문", from: now - 1e6, to: now + 1e6, eff: { train: .5 } };
  const note = (o) => { cx.o = { ...base, ...o }; const r = vm.runInContext("feverNorm(o)", cx); assert(r, "feverNorm"); return r.note; };
  assert.strictEqual(note({ note_en: "English" }), l ? "English" : "원문", l + " 영어 설명 있음");
  assert.strictEqual(note({ note_en: "" }), "원문", l + " 빈 영어 설명");
  assert.strictEqual(note({}), "원문", l + " 영어 설명 없음");
  assert.strictEqual(note({ note: "" }), "", l + " 설명 없음");
  console.log("ok", l || "ko");
}
