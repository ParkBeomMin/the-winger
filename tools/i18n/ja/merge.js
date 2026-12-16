const fs=require("fs"),path=require("path");
const items=JSON.parse(fs.readFileSync(path.join(__dirname,"items.json")));
// 이미 있는 맵은 지키고, out_*.json(items.json의 id 기준)으로 채워요
const rd=(n)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,n)))}catch{return {}}};
const js=rd("map_ja_js.json"),html=rd("map_ja_html.json");let miss=0;
const outs={};for(const f of fs.readdirSync(__dirname))if(/^out_\d+\.json$/.test(f))Object.assign(outs,JSON.parse(fs.readFileSync(path.join(__dirname,f))));
for(const it of items){const v=outs[it.id];if(v==null){if((it.kind==="html"?html:js)[it.raw]!=null)continue;miss++;console.log("missing",it.id,it.raw.slice(0,40));continue;}(it.kind==="html"?html:js)[it.raw]=v;}
fs.writeFileSync(path.join(__dirname,"map_ja_js.json"),JSON.stringify(js,null,1));
fs.writeFileSync(path.join(__dirname,"map_ja_html.json"),JSON.stringify(html,null,1));
console.log("js",Object.keys(js).length,"html",Object.keys(html).length,"missing",miss);
