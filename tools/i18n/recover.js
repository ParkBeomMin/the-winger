// 커밋된 en/·ja/ 결과물에서 번역 사전에 빠진 항목을 되살려요. 결과물만 손으로 고쳐 사전에 빠졌을 때, 다시 빌드하면 한국어로 돌아가는 걸 막아요
// 사용: node tools/i18n/recover.js <git ref, 예: origin/main>   (레포 루트에서)
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const tok = fs.readFileSync(path.join(__dirname, "tok.js"), "utf8").replace("if (HANGUL.test(raw)) out.push", "out.push");
const m = { exports: {} }; new Function("module", tok)(m); const { scan, HANGUL } = m.exports;
const ref = process.argv[2] || "origin/main", show = (p) => { try { return execFileSync("git", ["show", `${ref}:${p}`], { encoding: "utf8", maxBuffer: 1 << 26 }); } catch { return null; } };
const FILES = ["data.js", "match.js", "minigames.js", "events.js", "stories.js", "life.js", "world.js", "game.js", "cloud.js", "online.js", "nav.js", "ads.js", "share.js", "ach.js"];
const key = (src) => { const seen = {}, out = new Map(); let line = 1, at = 0; for (const t of scan(src)) { for (; at < t.s; at++) if (src[at] === "\n") line++; const i = seen[line] = (seen[line] || 0) + 1; out.set(`${line}:${i}`, t); } return out; };
for (const [lang, file] of [["en", "manual.json"], ["ja", "ja/map_ja_js.json"]]) {
  const P = path.join(__dirname, file), map = JSON.parse(fs.readFileSync(P)), known = lang === "en" ? { ...JSON.parse(fs.readFileSync(path.join(__dirname, "map_js.json"))), ...map } : map;
  let add = 0; const bad = [];
  for (const f of FILES) {
    const ko = show(f), tr = show(`${lang}/${f}`); if (!ko || !tr) continue;
    const A = key(ko), B = key(tr), same = ko.split("\n").length === tr.split("\n").length;
    for (const [k, t] of A) {
      if (!HANGUL.test(t.raw) || (known[t.raw] != null && known[t.raw] !== `""`) || (lang === "en" && /T\($/.test(ko.slice(Math.max(0, t.s - 3), t.s)))) continue;
      const u = B.get(k), left = u && u.raw.replace(/josa\([^)]*\)/g, "").replace(lang === "en" ? /T\((["`])(?:(?!\1).)*\1/g : /$^/, "");
      if (!same || !u || u.kind !== t.kind || u.raw === t.raw || (t.kind !== "re" && lang === "ja" && HANGUL.test(left))) { bad.push(`${f} ${k} ${t.raw.slice(0, 60)}`); continue; }
      map[t.raw] = known[t.raw] = u.raw; add++;
    }
  }
  fs.writeFileSync(P, JSON.stringify(map, null, 1)); console.log(lang, "되살림", add, "못 살림", bad.length); bad.slice(0, 20).forEach((b) => console.log("  ", b));
}
