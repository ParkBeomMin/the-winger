const fs=require("fs");
const task=JSON.parse(fs.readFileSync(process.argv[2])), out=JSON.parse(fs.readFileSync(process.argv[3]));
const errs=[]; const H=/[\uac00-\ud7a3]/;
for (const t of task) {
  const v=out[t.id];
  if (typeof v!=="string") { errs.push(`${t.id}: missing`); continue; }
  if (/\u2014/.test(v)) errs.push(`${t.id}: em dash`);
  if (t.kind==="html") { if (H.test(v)) errs.push(`${t.id}: still Korean`); continue; }
  if (v[0]!==t.raw[0]) errs.push(`${t.id}: delimiter changed`);
  try { new Function("return "+v); } catch(e) { errs.push(`${t.id}: syntax ${e.message}`); continue; }
  if (t.kind==="re") continue;
  if (t.kind==="tpl") { const c=(s)=>(s.match(/\$\{/g)||[]).length; if (c(v) < c(t.raw)) errs.push(`${t.id}: lost \${} (${c(t.raw)}→${c(v)})`); }
  const stripped=v.replace(/josa\([^)]*\)/g,"").replace(/\/(?:[^/\n\\]|\\.)+\/[a-z]*\.test/g,"");
  if (H.test(stripped)) errs.push(`${t.id}: still has Korean: ${stripped.match(/.{0,20}[\uac00-\ud7a3].{0,20}/)[0]}`);
}
console.log(errs.length?errs.slice(0,80).join("\n")+`\n${errs.length} errors`:"OK");
