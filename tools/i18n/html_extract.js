const fs=require("fs");
const html=fs.readFileSync(process.argv[2],"utf8");
const H=/[\uac00-\ud7a3]/;
// strip scripts/styles for scanning but keep positions
const masked=html.replace(/<(script|style)[\s\S]*?<\/\1>/g,(m)=>" ".repeat(m.length));
const items=new Set();
for (const m of masked.matchAll(/>([^<]+)</g)) { const t=m[1].trim(); if (H.test(t)) items.add(t); }
for (const m of masked.matchAll(/\s(?:content|title|alt|placeholder|aria-label)="([^"]*)"/g)) if (H.test(m[1])) items.add(m[1]);
fs.writeFileSync("html_strings.json", JSON.stringify([...items].map((raw,i)=>({id:"h"+i,kind:"html",raw})),null,0));
console.log("html items", items.size);
