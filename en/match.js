/* 더 윙어 2 - 2D 경기 시뮬레이션 + 승부처 미니게임 + 리플레이 */
"use strict";

/* ---------- 효과음 (WebAudio, 외부 파일 없음) ---------- */
const Sfx = (() => {
  let ac = null, muted = localStorage.getItem("w2-mute") === "1";
  function ctx() {
    if (muted || W2Reward.audioPaused) return null;
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }
  function tone(f, d, type = "sine", vol = .15, slide = 0) {
    const a = ctx(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, a.currentTime);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, a.currentTime + d);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d);
    o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + d);
  }
  function noise(d, vol = .2, freq = 900, q = .7, swell = false) {
    const a = ctx(); if (!a) return;
    const len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q;
    const g = a.createGain();
    if (swell) { g.gain.setValueAtTime(.001, a.currentTime); g.gain.linearRampToValueAtTime(vol, a.currentTime + d * .35); g.gain.linearRampToValueAtTime(.001, a.currentTime + d); }
    else { g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(.001, a.currentTime + d); }
    src.connect(f); f.connect(g); g.connect(a.destination); src.start();
  }
  return {
    get muted() { return muted; },
    toggle() { muted = !muted; localStorage.setItem("w2-mute", muted ? "1" : "0"); return muted; },
    whistle(long) { tone(2900, long ? .7 : .28, "sine", .08, 0); setTimeout(() => tone(3100, long ? .5 : .2, "sine", .06), long ? 120 : 60); },
    kick() { noise(.08, .35, 300, 1.5); },
    goal() { noise(2.2, .22, 700, .5, true); tone(523, .15, "triangle", .12); setTimeout(() => tone(659, .15, "triangle", .12), 130); setTimeout(() => tone(784, .3, "triangle", .14), 260); },
    miss() { noise(1, .12, 400, .6, true); tone(300, .35, "sawtooth", .05, -120); },
    tap() { tone(880, .06, "square", .05); },
    good() { tone(660, .1, "triangle", .1); setTimeout(() => tone(990, .16, "triangle", .1), 90); },
    bad() { tone(220, .25, "sawtooth", .06, -60); },
  };
})();

/* ---------- 유틸 ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
function poisson(lam) { let L = Math.exp(-lam), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }

/* 잔디색과 비슷한 유니폼은 보조색으로 칠해요 */
function nearGrass(c) { const n = parseInt(c.slice(1), 16); return Math.hypot((n >> 16) - 42, ((n >> 8) & 255) - 127, (n & 255) - 68) < 70; }

/* 4-3-3, 홈이 오른쪽으로 공격 */
const FORMATION = [[.05, .5], [.22, .14], [.2, .38], [.2, .62], [.22, .86], [.42, .3], [.38, .5], [.42, .7], [.64, .18], [.68, .5], [.64, .82]];
const SLOT_BY_POS = { fw: 9, wg: 10, mf: 6, df: 2 };

const MINI_LABEL = {
  shot: { title: "⚽ Shot chance!", hint: "Tap an open spot in the goal! The keeper dives" },
  pass: { title: "🎯 Killer pass on!", hint: "Quickly tap the unmarked teammate" },
  dribble: { title: "🏃 1v1 take-on!", hint: "Tap when the bar hits the green zone" },
  tackle: { title: "🛡️ Counterattack!", hint: "Read which way they'll go and tap" },
};

/* ---------- 경기 ----------
 * cfg = { title, home:{name,kit,str}, away:{name,kit,str}, me:{name,look,pos,stats,form,cond,ovr,starter},
 *         rival:{name,look,ovr,side:"away"|"home"}|null, auto:bool }
 * 결과 Promise → { gf, ga, res, goals, assists, saves, moments:[{type,ok}], rating, mom, events:[] } */
function playMatch(root, cfg) {
  return new Promise((resolve, reject) => {
    const me = cfg.me;
    // v5: 경기를 화면과 함께 실제로 진행해요 (액션 시뮬). 화면의 공은 시뮬에서 공을 가진 선수를 따라가요
    const SM = cfg.live && typeof newSim === "function" ? newSim(cfg.live.H, cfg.live.A, { moments: true, rec: true }) : null;
    if (!SM) { reject(new Error("no sim")); return; }   // 바깥(game.js)에서 결과만 보기로 이어가요
    cfg.m = { H: SM.H, A: SM.A, evs: [], inc: SM.inc, sim: SM };
    const mySide = cfg.mySide || "home";
    const myT0 = mySide === "home" ? cfg.m.H : cfg.m.A, opT0 = mySide === "home" ? cfg.m.A : cfg.m.H;
    const roster = { home: [...myT0.xi], away: [...opT0.xi] };          // 화면 슬롯 순서 = 포메이션 자리 순서
    let auto = !!cfg.auto, speed = 1, skipping = false;

    root.innerHTML = `
      <div class="m-board">
        <div class="m-team home">${crestId(cfg.home.name) ? crestHTML(cfg.home.name, 20) : `<i style="background:${cfg.home.kit[0]}"></i>`}${esc(cfg.home.name)}</div>
        <div class="m-score"><b id="m-gf">0</b><span>:</span><b id="m-ga">0</b><small id="m-min">0'</small></div>
        <div class="m-team away">${esc(cfg.away.name)}${crestId(cfg.away.name) ? crestHTML(cfg.away.name, 20) : `<i style="background:${cfg.away.kit[0]}"></i>`}</div>
      </div>
      <div class="m-pitch-wrap"><canvas class="m-pitch"></canvas><div class="m-overlay" hidden></div><div class="m-flash" hidden></div></div>
      <div class="m-ctrl">
        <button class="auto-sw ${auto ? "on" : ""}" id="m-auto" role="switch" aria-checked="${auto}"><span class="sw"><i></i></span><span class="sw-txt"><b>Key moment</b><em>${auto ? "🤖 Auto" : "🎮 Manual"}</em></span></button>
        <div class="m-spd"><button data-s="1" class="on">1x</button><button data-s="2">2x</button><button data-s="4">4x</button><button id="m-skip">⏭️ Result</button></div>
      </div>
      <div class="m-feed" id="m-feed"></div>
      <div class="m-result" id="m-result" hidden></div>`;
    const cv = root.querySelector(".m-pitch"), wrap = root.querySelector(".m-pitch-wrap");
    const overlay = root.querySelector(".m-overlay"), flash = root.querySelector(".m-flash");
    const feedEl = root.querySelector("#m-feed");
    const ctx = cv.getContext("2d");
    let W = 0, H = 0;
    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = wrap.clientWidth || 360; H = Math.round(W * 0.6);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    const autoBtn = root.querySelector("#m-auto");
    const paintAuto = () => { autoBtn.classList.toggle("on", auto); autoBtn.setAttribute("aria-checked", auto); autoBtn.querySelector("em").textContent = auto ? "🤖 Auto" : "🎮 Manual"; };
    autoBtn.onclick = () => { auto = !auto; paintAuto(); Sfx.tap(); cfg.onAutoChange && cfg.onAutoChange(auto); };
    root.querySelectorAll(".m-spd [data-s]").forEach((b) => b.onclick = () => {
      speed = +b.dataset.s; root.querySelectorAll(".m-spd [data-s]").forEach((x) => x.classList.toggle("on", x === b));
    });
    root.querySelector("#m-skip").onclick = () => { skipping = RP.skip = true; auto = true; speed = 40; paintAuto(); };

    /* 선수와 공의 움직임은 replay.js가 맡아요. 여기는 그리기, 중계, 승부처, 진행 순서만 */
    const SAY = { cross: () => T("크로스", "Cross"), through: () => T("스루패스", "Through ball"), switch: () => T("측면 전환", "Switch"), throw: () => T("스로인", "Throw-in"), corner: () => T("코너킥", "Corner"), goalkick: () => T("골킥", "Goal kick"), fk: () => T("프리킥", "Free kick"), catch: () => T("키퍼 캐치", "Keeper claims") };
    let tag = null;
    const RP = makeReplay({
      roster, mySide, starter: me.starter,
      spd: (p) => { try { return p.id === "me" ? me.stats.spd : eff(p, "spd"); } catch { return 70; } },
      say: (k) => { if (SAY[k]) tag = { t: SAY[k](), until: performance.now() + 1100 }; },
      sfx: (k) => { if (Sfx[k]) Sfx[k](); },
    });
    const teams = RP.teams, active = RP.active, isMeP = RP.isMe, vis = RP.vis;
    const VIS = 1.9;   // 화면 1초 = 경기 1.9초
    const rvSide = cfg.rival ? cfg.rival.side || "away" : null;
    const subMin = me.starter ? 0 : (me.subMin ?? 999);
    let minute = 0, live = false, zoom = 1, zoomTarget = 1, focus = null, spent = 0;
    let trail = [], replayMode = false, banner = null, rec = [], playback = null;
    let gf = 0, ga = 0;
    const st = { goals: 0, assists: 0, saves: 0, moments: [], events: [], ge: [] };
    const numOf = (side, i) => { const p = roster[side][i]; if (!p) return ""; return p.id === "me" ? (me.look && me.look.number) || "" : p.id === "rv" ? (cfg.rival && cfg.rival.number) || "" : p.no || ""; };
    const shortN = (n) => { const s = String(n || ""); return s.includes(" ") ? s.split(" ").slice(-1)[0] : s; };

    /* --- 그리기 --- */
    let flip = false;   // 후반: 진영 교체 (그릴 때만 180도 돌려요)
    function px(x) { return 12 + (flip ? 1 - x : x) * (W - 24); }
    function py(y) { return 10 + (flip ? 1 - y : y) * (H - 20); }
    function drawPitch() {
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? "#2f8a4a" : "#2a7f44"; ctx.fillRect((W / 10) * i, 0, W / 10 + 1, H); }
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(px(0), py(0), px(1) - px(0), py(1) - py(0));
      ctx.beginPath(); ctx.moveTo(px(.5), py(0)); ctx.lineTo(px(.5), py(1)); ctx.stroke();
      ctx.beginPath(); ctx.arc(px(.5), py(.5), H * .14, 0, Math.PI * 2); ctx.stroke();
      const bw = (px(1) - px(0)) * .15, sw = (px(1) - px(0)) * .05;
      ctx.strokeRect(Math.min(px(0), px(.15)), Math.min(py(.22), py(.78)), bw, Math.abs(py(.78) - py(.22)));
      ctx.strokeRect(Math.min(px(.85), px(1)), Math.min(py(.22), py(.78)), bw, Math.abs(py(.78) - py(.22)));
      ctx.strokeRect(Math.min(px(0), px(.05)), Math.min(py(.38), py(.62)), sw, Math.abs(py(.62) - py(.38)));
      ctx.strokeRect(Math.min(px(.95), px(1)), Math.min(py(.38), py(.62)), sw, Math.abs(py(.62) - py(.38)));
      ctx.fillStyle = "rgba(255,255,255,.8)"; ctx.beginPath(); ctx.arc(px(.11), py(.5), 1.6, 0, Math.PI * 2); ctx.arc(px(.89), py(.5), 1.6, 0, Math.PI * 2); ctx.fill();
      // 골대(그물)
      ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.strokeStyle = "rgba(255,255,255,.9)"; ctx.lineWidth = 1.5;
      for (const gx of [0, 1]) { const x0 = px(gx), w = (gx === 0) !== flip ? -7 : 7, y0 = Math.min(py(.43), py(.57)), h = Math.abs(py(.57) - py(.43)); ctx.fillRect(Math.min(x0, x0 + w), y0, 7, h); ctx.strokeRect(Math.min(x0, x0 + w), y0, 7, h); }
    }
    function drawPlayer(p, pos, kit, highlight, label, ring) {
      const x = px(pos.x), y = py(pos.y), r = highlight ? 8 : 6.5;
      const sp = Math.hypot(p.vx * 1.6, p.vy), bob = sp > .03 ? Math.sin(performance.now() / 70 + p.ph) * .6 : 0;
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x + 1.5, y + r * .8, r * .9, r * .35, 0, 0, Math.PI * 2); ctx.fill();
      if (highlight) { ctx.fillStyle = "rgba(255,230,90,.28)"; ctx.beginPath(); ctx.arc(x, y, r + 7 + Math.sin(performance.now() / 160) * 1.5, 0, Math.PI * 2); ctx.fill(); }
      if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.stroke(); }
      const grassy = nearGrass(kit[0]);
      ctx.fillStyle = p.i === 0 ? "#222" : grassy ? kit[1] : kit[0];
      ctx.beginPath();
      if (p.dive > 0) ctx.ellipse(x, y, r * .8, r * 1.7, 0, 0, Math.PI * 2);   // 키퍼 다이빙
      else ctx.arc(x, y - bob, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = grassy ? kit[0] : kit[1]; ctx.lineWidth = 1.5; ctx.stroke();
      // 달리는 방향 표시
      if (sp > .03 && p.dive <= 0) { const a = Math.atan2(py(p.y + p.vy) - py(p.y), px(p.x + p.vx) - px(p.x)); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.arc(x + Math.cos(a) * (r + 1.5), y - bob + Math.sin(a) * (r + 1.5), 1.6, 0, Math.PI * 2); ctx.fill(); }
      if (p.lunge > 0) { ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - r, y + r); ctx.lineTo(x + r, y + r); ctx.stroke(); }
      const no = numOf(p.side, p.i);
      if (no !== "") { ctx.font = `bold ${highlight ? 8 : 7}px Jua, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = p.i === 0 ? "#fff" : grassy ? kit[0] : kit[1]; ctx.fillText(no, x, y - bob + .5); ctx.textBaseline = "alphabetic"; }
      if (!label && p === RP.carrier && roster[p.side][p.i]) {
        const nmx = shortN(roster[p.side][p.i].n); ctx.font = "9px Jua, sans-serif"; ctx.textAlign = "center";
        const w = ctx.measureText(nmx).width + 6; ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(x - w / 2, y - r - 14, w, 11);
        ctx.fillStyle = "#fff"; ctx.fillText(nmx, x, y - r - 5.5);
      }
      if (label) {
        ctx.font = "bold 10px Jua, sans-serif"; ctx.textAlign = "center";
        const w = ctx.measureText(label).width + 8;
        ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(x - w / 2, y - r - 17, w, 13);
        ctx.fillStyle = highlight ? "#ffe45a" : "#ff9a9a"; ctx.fillText(label, x, y - r - 7);
      }
    }
    function render() {
      const ball = RP.ball, fade = RP.fade;
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      zoom += (zoomTarget - zoom) * .12;
      if (zoom > 1.01 && focus) {
        const fx = px(focus.x), fy = py(focus.y);
        ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom);
        ctx.translate(-clamp(fx, W / 2 / zoom, W - W / 2 / zoom), -clamp(fy, H / 2 / zoom, H - H / 2 / zoom));
      }
      drawPitch();
      ctx.globalAlpha = fade;   // 장면이 바뀔 때 잠깐 흐려져요
      for (const side of ["home", "away"]) for (const p of teams[side]) {
        if (!active(p)) continue;
        const kit = p.side === "home" ? cfg.home.kit : cfg.away.kit;
        const isMe = isMeP(p);
        const isRival = rvSide && p.side === rvSide && roster[p.side][p.i] && roster[p.side][p.i].id === "rv";
        drawPlayer(p, p, kit, isMe, isMe ? me.name : isRival ? cfg.rival.name : null, isRival ? "#ff5a5a" : null);
      }
      if (trail.length > 1) {
        ctx.strokeStyle = replayMode ? "rgba(255,230,90,.85)" : "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
        ctx.beginPath(); trail.forEach((t, k) => k ? ctx.lineTo(px(t.x), py(t.y) - t.z * 26) : ctx.moveTo(px(t.x), py(t.y) - t.z * 26)); ctx.stroke();
      }
      // 공: 땅 그림자 + 높이만큼 위로, 조금 크게
      const bxp = px(ball.x), byp = py(ball.y), bz = ball.z || 0;
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(bxp + 1, byp + 2, 3.4 - bz, 1.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(bxp, byp - bz * 26, 3.6 + bz * 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1; ctx.stroke();
      if (tag && performance.now() < tag.until && !replayMode) {
        ctx.font = "bold 10px Jua, sans-serif"; ctx.textAlign = "center";
        const w = ctx.measureText(tag.t).width + 10, tx = clamp(bxp, w / 2 + 4, W - w / 2 - 4), ty = clamp(byp - 22, 14, H - 6);
        ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(tx - w / 2, ty - 10, w, 14); ctx.fillStyle = "#fff"; ctx.fillText(tag.t, tx, ty + 1);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (replayMode) {
        ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, W, 24);
        ctx.fillStyle = "#ffe45a"; ctx.font = "bold 13px Jua, sans-serif"; ctx.textAlign = "left";
        ctx.fillText("● REPLAY  " + (banner || ""), 10, 16);
      }
    }

    /* --- 루프 --- */
    let last = performance.now(), alive = true, clockTo = null;
    function snap() { return { b: { ...RP.ball }, ps: ["home", "away"].map((s) => teams[s].map((p) => [p.x, p.y, p.vx, p.vy, p.dive, p.diveY])) }; }
    function loadSnap(f) { RP.ball = { ...f.b }; ["home", "away"].forEach((s, k) => teams[s].forEach((p, i) => { const q = f.ps[k][i]; if (q) { p.x = q[0]; p.y = q[1]; p.vx = q[2]; p.vy = q[3]; p.dive = q[4]; p.diveY = q[5]; } })); }
    /* 보여 주지 않는 시간은 시계만 빨리 가요 */
    const rollClock = (m) => new Promise((res) => { if (skipping || m <= minute + .02) { minute = Math.max(minute, m); return res(); } clockTo = { m, v: Math.max(9, (m - minute) / .45), res }; });
    function loop(now) {
      if (!alive) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (playback) {
        playback.i += dt * 60 * playback.rate;
        const f = playback.frames[Math.min(playback.frames.length - 1, Math.floor(playback.i))];
        if (f) { loadSnap(f); trail.push({ ...RP.ball }); if (trail.length > 60) trail.shift(); focus = { x: RP.ball.x, y: RP.ball.y }; }
        if (playback.i >= playback.frames.length - 1) { const d = playback.done; playback = null; d(); }
      } else {
        const sp = Math.min(speed, 4);
        if (clockTo) { minute = Math.min(clockTo.m, minute + dt * clockTo.v * sp); if (skipping || minute >= clockTo.m) { const c = clockTo; minute = c.m; clockTo = null; c.res(); } }
        root.querySelector("#m-min").textContent = (flip ? "2H " : "1H ") + Math.floor(flip ? minute : Math.min(45, minute)) + "'";
        /* 멈춰 있을 때(승부처, 문구)는 천천히. 골 뒤풀이는 제 속도로 */
        if (live) spent += dt * sp;
        RP.step(dt * VIS * (live ? sp * RP.slow : RP.party ? 1 : .35), live);
        if (skipping) RP.flush(0);
        const b = RP.ball;
        if (live) { rec.push(snap()); if (rec.length > 420) rec.shift(); }
        if (RP.flight) { trail.push({ x: b.x, y: b.y, z: b.z }); if (trail.length > 24) trail.shift(); } else if (trail.length) trail.shift();
        if (zoomTarget > 1 && live) focus = { x: b.x, y: b.y };
      }
      render();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    async function flashText(txt, cls = "", ms = 1100) {
      flash.textContent = txt; flash.className = "m-flash " + cls; flash.hidden = false;
      await sleepMs(skipping ? 150 : ms); flash.hidden = true;
    }
    let evMin = null;
    function feed(text, cls = "") {
      const d = document.createElement("div");
      const mn = evMin != null ? evMin : Math.floor(minute);   // 사건을 보여 주는 중이면 그 사건의 분(결과표와 같은 값)을 써요 (issue-hub #20)
      d.className = "fl " + cls; d.innerHTML = `<span>${mn}'</span>${text}`;
      feedEl.prepend(d);
      st.events.push(`${mn}' ${text.replace(/<[^>]+>/g, "")}`);
    }
    function updScore() { root.querySelector("#m-gf").textContent = gf; root.querySelector("#m-ga").textContent = ga; }

    /* --- 승부처 미니게임: 난이도는 엔진 확률에서 나와요 --- */
    /* --- 승부처 미니게임 (minigames.js). 자동이면 AI와 같은 확률 --- */
    async function mini(ev) {
      if (auto) return autoMoment(ev);
      overlay.hidden = false;
      const ms = me.stats, d = cfg.diffShot || 1;
      let r;
      if (ev.mom === "shot" || ev.mom === "pk") {
        const gkDef = eff(ev.gk, "def");
        const smart = ev.mom === "pk" ? clamp(.36 / d, .22, .5) : clamp((.5 - (ms.sho - gkDef) / 220) / d, .22, .72);
        const x = await MG.shot(overlay, { sho: ms.sho, gk: gkDef, smart, pk: ev.mom === "pk" });
        r = { ok: x.ok, out: x.out, why: x.why };
      } else if (ev.mom === "pass") {
        const x = await MG.pass(overlay, { pas: ms.pas, def: eff(ev.df, "def") });
        r = x.ok ? { ok: true, out: rollShot(ev, .12, true), why: x.why } : { ok: false, out: "block", why: x.why };
      } else if (ev.mom === "dribble") {
        const x = await MG.dribble(overlay, { dri: ms.dri, def: eff(ev.df, "def") });
        r = x.ok ? { ok: true, out: rollShot(ev, .15, true), why: x.why } : { ok: false, out: "block", why: x.why };
      } else {
        const x = await MG.tackle(overlay, { def: ms.def, dri: eff(ev.sh, "dri"), name: ev.sh.n });
        r = x.ok ? { ok: true, out: "block", why: x.why } : { ok: false, out: rollShot(ev, 0, true), why: x.why, foul: x.foul };
      }
      overlay.hidden = true; overlay.innerHTML = "";
      return r;
    }

    /* --- 사건 연출 --- */
    const nm = (p) => !p ? "" : p.id === "me" ? `<b>${esc(me.name)}</b>` : p.id === "rv" ? `<b class="rvn">${esc(p.n)}⚔️</b>` : esc(p.n);
    const swapIn = (side, out, inn) => { const i = roster[side].indexOf(out); if (i < 0) return; roster[side][i] = inn; if (RP.carrier === teams[side][i]) RP.carrier = null; };   // 공 가진 선수가 바뀌면 공은 놓고 나가요
    function zoomOn(p) { if (p) focus = p; zoomTarget = skipping ? 1 : 1.7; }
    function unzoom() { zoomTarget = 1; }
    async function replayGoal() {
      if (skipping || rec.length < 10) return;
      const frames = rec; rec = [];
      replayMode = true; banner = `${me.name}'s goal`; trail = [];
      zoomTarget = 1.6;
      await new Promise((done) => { playback = { frames, i: Math.max(0, frames.length - 260), rate: .45, done }; });
      await sleepMs(450);
      replayMode = false; unzoom(); trail = [];
    }

    /* 사건(골·슈팅·카드)을 보여 주는 동안 중계 기록은 그 사건의 분을 써요: 결과표와 같은 값 (issue-hub #20) */
    const withMin = (fn) => async (x, y) => { evMin = x && typeof x.min === "number" ? Math.min(90, Math.max(1, Math.round(x.min))) : null; try { return await fn(x, y); } finally { evMin = null; } };
    const showEv = withMin(showEv0), showInc = withMin(showInc0), askMoment = withMin(askMoment0), callPen = withMin(callPen0);
    async function callPen0(ev) {
      const mine = vis(ev.side) === "home"; live = false;
      feed(`⚠️ Penalty given! Taker: ${nm(ev.sh)}`, mine ? "goal" : "bad"); await flashText("PK!", mine ? "goal" : "bad", 700);
    }
    /* 승부처: 공이 엔진이 정한 자리에 온 순간 멈추고, 미니게임(또는 자동 판정)으로 결과를 정해요 */
    async function askMoment0(ev, a) {
      live = false;
      feed(ev.mom === "tackle" ? `🔥 Key moment! Stop ${nm(ev.sh)}'s run` : ev.mom === "pk" ? `🔥 <b>${esc(me.name)}</b> steps up to take the penalty` : `🔥 Key moment! The ball's with <b>${esc(me.name)}</b>`, "me");
      zoomOn(ev.mom === "tackle" ? RP.spr(ev.sh, ev.side) : RP.me());
      await sleepMs(skipping ? 0 : 600);
      const r = await mini(ev); ev.res = r; ev.out = r.out;
      SM.resolve(a, r);
      st.moments.push({ type: ev.mom, ok: r.ok });
      if (r.why && !auto) feed(`💬 ${r.why}`, "me");
      if (r.foul) {
        // 무리한 태클 → 경고 (이미 경고가 있으면 주심이 한 번 봐줘요)
        const inc = cfg.m.inc || (cfg.m.inc = []);
        if (!inc.some((i) => i.p === ev.df && i.kind === "yc")) { inc.push({ min: ev.min, side: ev.side === "home" ? "away" : "home", p: ev.df, kind: "yc" }); feed(`🟨 Yellow card: <b>${esc(me.name)}</b>`, "bad"); }
      }
      unzoom(); live = true;
    }
    async function showEv0(ev, a) {
      const mine = vis(ev.side) === "home";
      if (!skipping) { zoomTarget = 1.35; focus = { x: RP.ball.x, y: RP.ball.y }; }
      await RP.shot(a, 0, ev); live = false;
      if (ev.out === "goal") {
        const fromMe = ev.sh.id === "me";
        RP.party = !skipping;
        mine ? gf++ : ga++; updScore(); mine ? Sfx.goal() : Sfx.miss(); if (typeof Bgm !== "undefined") Bgm.roar(mine);
        feed(`⚽ ${ev.pen ? "Penalty goal" : "Goal"} by ${nm(ev.sh)}!${ev.as ? ` (assist: ${nm(ev.as)})` : ""}`, (fromMe || (ev.as && ev.as.id === "me")) ? "me goal" : ev.rv ? "rival" : mine ? "goal" : "bad");
        await flashText(mine ? "GOAL!!" : "Conceded…", mine ? "goal" : "bad", mine ? 1100 : 800);
        if (fromMe) await replayGoal();
        RP.party = false; unzoom();
      } else {
        const txt = ev.pen ? (ev.out === "save" ? `🧤 ${nm(ev.gk)} saves the penalty!` : `💨 ${nm(ev.sh)} misses the penalty`) : ev.out === "save" ? `🧤 Save by ${nm(ev.gk)}! (shot from ${nm(ev.sh)})` : ev.out === "block" ? `🛡️ ${nm(ev.df)} defends (blocks ${nm(ev.sh)})` : `💨 ${nm(ev.sh)}'s shot goes wide`;
        feed(txt, ev.mom ? "me" : ev.rv ? "rival" : "");
        unzoom();
        if (!skipping) await sleepMs(120);
      }
    }

    async function showInc0(i) {
      const mine = vis(i.side) === "home", isMe = i.p.id === "me";
      const t = i.kind === "yc" ? `🟨 Yellow card: ${nm(i.p)}` : i.kind === "yc2" ? `🟨🟥 ${nm(i.p)} sent off for a second yellow!` : i.kind === "rc" ? `🟥 ${nm(i.p)} red card, sent off!`
        : `🚑 ${nm(i.p)} injured${i.sub ? ` → ${nm(i.sub)} comes on` : " (no subs left, down to 10 men)"}`;
      feed(t + (mine ? "" : ` <small>(${esc(cfg.away.name)})</small>`), isMe ? "me" : i.kind === "yc" ? "" : "bad");
      if (Sfx.card) Sfx.card();
      if (i.kind !== "yc") { if (!mine) Sfx.good(); else Sfx.bad(); }
      const sd = vis(i.side), idx = roster[sd].indexOf(i.p);
      if (i.kind !== "yc" && idx >= 0) { if (RP.carrier === teams[sd][idx]) RP.carrier = null; if (i.kind === "inj" && i.sub) { roster[sd][idx] = i.sub; if (i.sub.id === "me") RP.onPitch = true; } else teams[sd][idx].gone = true; }
      if (isMe && i.kind !== "yc") { RP.onPitch = false; await flashText(i.kind === "inj" ? "Injury…" : "Sent off…", "bad", 900); }
      else if (i.kind === "rc" || i.kind === "yc2") await flashText("🟥", mine ? "bad" : "goal", 600);
    }

    /* --- 진행 --- */
    (async () => {
      feed(`🏟️ ${esc(cfg.home.name)} vs ${esc(cfg.away.name)} kick-off!`);
      if (cfg.rival) feed(cfg.rival.side === "away" ? `⚔️ Rival <b>${esc(josa(cfg.rival.name, "이/가"))}</b> plays for the opponent` : `🤝 Playing alongside Rival <b>${esc(josa(cfg.rival.name, "과/와"))}</b>`, "rival");
      if (!me.starter) feed(subMin < 99 ? `🪑 ${josa(me.name, "은/는")} starts on the bench` : `🪑 ${josa(me.name, "은/는")} won't play today`);
      Sfx.whistle();
      await sleepMs(400);
      /* 교체와 카드는 엔진이 미리 정한 시각에, 플레이는 엔진 기록 순서대로 */
      const q = [...SM.inc.map((i) => ({ min: i.min, inc: i })),
        ...myT0.subs.filter((s) => !s.inj).map((s) => ({ min: s.min, sub: s, side: "home" })),
        ...opT0.subs.filter((s) => !s.inj).map((s) => ({ min: s.min, sub: s, side: "away", quiet: true }))].sort((a, b) => a.min - b.min);
      let qi = 0;
      const flushQ = async (upto) => {
        while (qi < q.length && q[qi].min <= upto) {
          const it = q[qi++]; live = false; await rollClock(it.min);
          if (it.sub && it.sub.in.id === "me") { swapIn("home", it.sub.out, it.sub.in); RP.onPitch = true; feed(`🔁 ${me.name} comes on!`, "me"); }
          else if (it.sub) { swapIn(it.side, it.sub.out, it.sub.in); if (!it.quiet) feed(`🔁 Sub: ${nm(it.sub.in)} IN · ${nm(it.sub.out)} OUT`); }
          else await showInc(it.inc);
          if (!skipping) await sleepMs(80);
        }
      };
      /* 대기열: 슈팅, 승부처, 하프타임, 종료가 나올 때까지 엔진을 돌려서 순서대로 모아요. 덮어쓰지 않아요 */
      let cur = 0, guard = 0;
      const pump = () => {
        const from = cur;
        while (!SM.done && guard++ < 6000) {
          if (!SM.step()) break;
          const nw = SM.acts.slice(cur); cur = SM.acts.length;
          if (nw.some((x) => x.pending || x.k === "shot" || x.k === "half" || x.k === "end")) break;
        }
        cur = SM.acts.length; return [from, SM.acts.slice(from)];
      };
      const more = (buf) => { if (SM.acts.length > cur) { buf.push(...SM.acts.slice(cur)); cur = SM.acts.length; } };   // 승부처 답 뒤에 붙은 기록(하프타임, 종료)
      const LEN = { head: 5, body: 118 };   // 1배속 경기 길이를 예전과 비슷하게 맞추는 기준(초)
      let shown = -9, first = true, over = false;
      while (!over) {
        const [from, buf] = pump(); if (!buf.length) break;
        const show = replayPick(buf, first, spent - LEN.head - LEN.body * Math.min(90, minute) / 90); first = false;
        for (let i = 0; i < buf.length; i++) {
          const a = buf[i], n = from + i, ev = a.ev;
          if (a.k === "end") { over = true; break; }
          if (a.k === "half") {
            live = false; await flushQ(45); await rollClock(45);   // 하프타임 전엔 전반 사건만 (issue-hub #19)
            Sfx.whistle(); feed(`⏸️ Half time ${gf} : ${ga}`); root.querySelector("#m-min").textContent = "HT";
            if (!skipping) await flashText("HALF TIME", "", 1000);
            flip = true; minute = 45; RP.carrier = null; unzoom(); trail = []; first = true;
            if (!skipping) await sleepMs(500);
            Sfx.whistle(); feed("▶️ Second half! Teams switched ends");
            continue;
          }
          /* 시계는 엔진 분 표기(결과표)와 같은 기준: 0~59초 = 1분. 그래서 t/60 + 1 (issue-hub #20). 전반 추가시간 플레이는 하프타임 전에 나와요 */
          const am = Math.min(90, a.t / 60 + 1);
          await flushQ(flip ? am : Math.min(am, 45.99));
          if (!show[i] && a.k !== "shot" && !a.pending) { a.pos = null; continue; }
          if (ev && ev.pen) await callPen(ev);
          live = true;
          const cornerX = i > 0 && buf[i - 1].k === "corner";
          if (shown !== n - 1 || !(await RP.ready(a, n))) { trail = []; rec = []; await RP.cut(a, n, a.k === "corner" || cornerX, async () => { live = false; await rollClock(am); live = true; }); }
          minute = Math.max(minute, am);
          /* 내 킬패스 승부처는 패스를 차기 전에 물어봐요 */
          const z = buf[buf.length - 1];
          if (z.pending && z.ev.mom === "pass" && i === replayAssist(buf)) { cfg.m.evs.push(z.ev); await askMoment(z.ev, z); more(buf); }
          if (a.pending && a.k === "shot") { cfg.m.evs.push(ev); await askMoment(ev, a); more(buf); }
          else if (a.pending) {   // 내 수비 승부처: 상대 돌파를 막아라
            live = false;
            feed(`🔥 Key moment! Stop ${nm(ev.sh)}'s run`, "me"); zoomOn(RP.spr(ev.sh, a.s));
            await sleepMs(skipping ? 0 : 500);
            let r;
            if (auto) r = { ok: Math.random() >= (a.ps ?? .5) };
            else { overlay.hidden = false; const x = await MG.tackle(overlay, { def: me.stats.def, dri: eff(ev.sh, "dri"), name: ev.sh.n }); overlay.hidden = true; overlay.innerHTML = ""; r = { ok: x.ok, why: x.why }; }
            ev.res = { ok: r.ok, out: r.ok ? "block" : "goal" }; ev.mom = "tackle";
            SM.resolve(a, { ok: r.ok }); more(buf);
            st.moments.push({ type: "tackle", ok: r.ok });
            feed(r.ok ? `🛡️ <b>${esc(me.name)}</b> wins the tackle!` : `💨 ${nm(ev.sh)} got past you`, "me");
            if (r.why && !auto) feed(`💬 ${r.why}`, "me");
            unzoom(); live = true;
          }
          if (a.k === "shot") { if (!cfg.m.evs.includes(ev)) cfg.m.evs.push(ev); await showEv(ev, a); }
          else await RP.play(a, n, buf[i + 1], buf[i + 2], cornerX);
          shown = n; a.pos = null;
        }
      }
      live = false; await flushQ(91); await rollClock(90);
      if (Sfx.fulltime) Sfx.fulltime(); else Sfx.whistle(true);
      feed("🔔 Full time!");
      alive = false;
      resolve(simToMatch(SM));
    })().catch((e) => { alive = false; reject(e); });
  });
}

/* 결과만 보기 — 내 승부처를 AI와 같은 확률로 풀어요 */
function resolveAuto(m) {
  for (const ev of m.evs) if (ev.mom) { const r = autoMoment(ev); ev.res = r; ev.out = r.out; }
  return m;
}
