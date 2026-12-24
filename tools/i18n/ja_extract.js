
const fs=require("fs"),path=require("path"),{scan}=require("./tok.js");
const F=["data.js","match.js","minigames.js","events.js","stories.js","life.js","world.js","game.js","cloud.js","online.js","nav.js","ads.js","share.js","ach.js"];
const en=Object.assign(JSON.parse(fs.readFileSync("tools/i18n/map_js.json")),JSON.parse(fs.readFileSync("tools/i18n/manual.json")));
// 이미 번역된 것(ja/map_ja_*.json)은 빼고 새 문자열만 뽑아요
const rd=(n)=>{try{return JSON.parse(fs.readFileSync(__dirname+"/ja/"+n))}catch{return {}}};const done=Object.assign(rd("map_ja_js.json"),rd("map_ja_html.json"));
const seen=new Map(Object.keys(done).map(k=>[k,1]));const items=[];
for(const f of F){const s=fs.readFileSync(f,"utf8");for(const t of scan(s)){if(seen.has(t.raw))continue;seen.set(t.raw,1);
 // en ref: if inside T(...) the en is the second arg; try map
 items.push({id:"j"+items.length,kind:t.kind,file:f,raw:t.raw,en:en[t.raw]||null});}}
const htmlMap=Object.assign(JSON.parse(fs.readFileSync("tools/i18n/map_html.json")),JSON.parse(fs.readFileSync("tools/i18n/manual_html.json")));
for(const [k,v] of Object.entries(htmlMap)) if(!seen.has(k)) items.push({id:"j"+items.length,kind:"html",file:"index.html",raw:k,en:v});
fs.mkdirSync("tools/i18n/ja",{recursive:true});
fs.writeFileSync("tools/i18n/ja/items.json",JSON.stringify(items,null,1));
console.log(items.length, items.filter(i=>i.en).length);
const byFile={};items.forEach(i=>byFile[i.file]=(byFile[i.file]||0)+1);console.log(JSON.stringify(byFile));
