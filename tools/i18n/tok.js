// JS 소스에서 한글이 든 최상위 문자열·템플릿·정규식 리터럴을 [start,end) 위치와 함께 뽑아요
const HANGUL = /[\uac00-\ud7a3\u3131-\u318e]/;
function scan(src) {
  const out = []; let i = 0, n = src.length;
  let lastSig = ""; // 마지막 의미 있는 문자 (정규식 판별용)
  const isRegexStart = () => !lastSig || /[(,=:\[!&|?{};+\-*%<>~^]/.test(lastSig) || /\b(return|typeof|case|do|else|in|of|new|delete|void|throw)$/.test(src.slice(Math.max(0, i - 8), i).trimEnd());
  function skipString(q) { // i at opening quote
    i++; while (i < n) { const c = src[i]; if (c === "\\") { i += 2; continue; } if (c === q) { i++; return; } i++; } }
  function skipTemplate() { // i at backtick
    i++; while (i < n) { const c = src[i];
      if (c === "\\") { i += 2; continue; }
      if (c === "`") { i++; return; }
      if (c === "$" && src[i + 1] === "{") { i += 2; skipCode("}"); continue; }
      i++; } }
  function skipRegex() { i++; let cls = false; while (i < n) { const c = src[i]; if (c === "\\") { i += 2; continue; } if (c === "[") cls = true; else if (c === "]") cls = false; else if (c === "/" && !cls) { i++; while (/[a-z]/i.test(src[i] || "")) i++; return; } i++; } }
  function skipCode(end) { // inside ${ } — balance braces, skip nested literals
    let depth = 0;
    while (i < n) { const c = src[i];
      if (c === "'" || c === '"') { skipString(c); lastSig = "a"; continue; }
      if (c === "`") { skipTemplate(); lastSig = "a"; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 2; continue; }
      if (c === "/" && isRegexStart()) { skipRegex(); lastSig = "a"; continue; }
      if (c === "{") depth++;
      if (c === "}") { if (depth === 0 && end === "}") { i++; return; } depth--; }
      if (!/\s/.test(c)) lastSig = c;
      i++; } }
  while (i < n) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { i = src.indexOf("*/", i + 2) + 2; continue; }
    if (c === "'" || c === '"' || c === "`" || (c === "/" && isRegexStart())) {
      const s = i;
      if (c === "`") skipTemplate(); else if (c === "/") skipRegex(); else skipString(c);
      const raw = src.slice(s, i);
      if (HANGUL.test(raw)) out.push({ s, e: i, raw, kind: c === "/" ? "re" : c === "`" ? "tpl" : "str" });
      lastSig = "a"; continue;
    }
    if (!/\s/.test(c)) lastSig = c;
    i++;
  }
  return out;
}
module.exports = { scan, HANGUL };
