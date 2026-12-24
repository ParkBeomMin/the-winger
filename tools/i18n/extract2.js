const fs = require("fs"), path = require("path"), { scan } = require("./tok.js");
const dir = process.argv[2];
const files = ["data.js","avatar.js","match.js","sound.js","minigames.js","events.js","stories.js","life.js","world.js","game.js","cloud.js","online.js","nav.js","ads.js","share.js"];
const all = []; const seen = new Map();
for (const f of files) {
  const src = fs.readFileSync(path.join(dir, f), "utf8");
  for (const t of scan(src)) {
    if (!seen.has(t.raw)) { seen.set(t.raw, all.length); all.push({ id: all.length, kind: t.kind, raw: t.raw, files: [f] }); }
    else { const x = all[seen.get(t.raw)]; if (!x.files.includes(f)) x.files.push(f); }
  }
}
fs.writeFileSync("strings_now.json", JSON.stringify(all, null, 0));
const chars = all.reduce((s, x) => s + x.raw.length, 0);
console.log("unique", all.length, "chars", chars, "by kind", JSON.stringify(all.reduce((m, x) => (m[x.kind] = (m[x.kind] || 0) + 1, m), {})));
const byFile = {}; for (const x of all) byFile[x.files[0]] = (byFile[x.files[0]] || 0) + 1; console.log(JSON.stringify(byFile));
