const fs=require("fs"),path=require("path"),{scan,HANGUL}=require("./tok.js");
const dir=process.argv[2];
for (const f of ["data.js","avatar.js","match.js","sound.js","minigames.js","events.js","stories.js","life.js","world.js","game.js","cloud.js","online.js","nav.js","ads.js"]) {
  let src=fs.readFileSync(path.join(dir,f),"utf8");
  const ts=scan(src); let out=src;
  for (const t of ts.slice().reverse()) out=out.slice(0,t.s)+'""'+out.slice(t.e);
  out=out.replace(/\/\*[\s\S]*?\*\//g,"").replace(/(^|[^:"'\\])\/\/.*$/gm,"$1");
  const left=[...out.matchAll(/[^\n]*[\uac00-\ud7a3][^\n]*/g)].map(m=>m[0].trim().slice(0,100));
  if (left.length) console.log(f, left.length, left.slice(0,4));
}
