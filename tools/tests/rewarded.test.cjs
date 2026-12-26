const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = file => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');
const code = source('rewarded.js');
const fakeState = () => ({ phase: 'youth', pending: null, look: { face: 'p01', number: 11 }, stats: { sho: 42 }, cond: 80, money: 0, turn: 4, career: { apps: 3 } });
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function fixture(url, {lang='ko', armed=false, embedded=false, ua='Browser', muted=false, beforeInert=false, shared = new Map(), lockState = {held:false}, time = {now:Date.parse('2026-12-14T14:59:00Z')}, noLocks=false, failSave=false}={}) {
  const timers = new Map(), config = [], ad = [], toasts = [];
  let nextTimer = 0, saves = 0, refreshes = 0;
  const screen = { active:true, classList: { contains: () => screen.active } };
  const app = { inert: beforeInert };
  const modal = {
    hidden:true, firstElementChild:null, querySelector: s => modal.firstElementChild?.buttons[s.includes('"1"') ? 1 : 0],
    querySelectorAll: () => modal.firstElementChild.faces, replaceChildren() { this.firstElementChild = null; },
  };
  const els = {modal, app, 'scr-main':screen, 'hud-av':{replaceChildren() {}}};
  const document = { hidden: false, documentElement: {lang} };
  const window = { W2_LANG:lang }; window.self = window; window.top = embedded ? {} : window;
  class Clock extends Date { static now() { return time.now; } }
  const locks = { async request(k, opts, cb) { if (lockState.held) return cb(null); lockState.held=true; try { return await cb({name:k}); } finally { lockState.held=false; } } };
  const storage = {getItem:k=>shared.get(k) ?? null, setItem(k,v){if(failSave && k==='career-save') throw Error('quota');shared.set(k,v);},removeItem:k=>shared.delete(k)};
  const cx = vm.createContext({ window, document, navigator:{userAgent:ua,locks:noLocks?undefined:locks}, location:new URL(url), URLSearchParams, Date:Clock, localStorage:storage, SAVE_KEY:'career-save', renderMain(){}, STAT_KEYS:['sho','pas','dri'], STAT_NAME:{sho:'슛',pas:'패스',dri:'드리블'}, statCap:()=>99, esc:x=>x,
    S:fakeState(), busy:false, $:id=>els[id], FACE_IDS:['p01','p02','p03'], myKit:()=>[], avatarCanvas:()=>null,
    Sfx:{muted}, Bgm:{refresh:()=>refreshes++}, save:()=>saves++, toast:text=>toasts.push(text),
    adBreak:p=>ad.push(p), adConfig:p=>config.push(p.sound), setTimeout:(fn,ms)=>{timers.set(++nextTimer,{fn,ms});return nextTimer;}, clearTimeout:id=>timers.delete(id),
    modal: options=>new Promise(resolve=>{
      modal.firstElementChild = { options,
        buttons: options.buttons.map(b=>({ onclick:()=>{ modal.hidden=true;modal.replaceChildren();resolve(b.value); }, click(){this.onclick();} })),
        faces:[...options.html.matchAll(/data-reward-face="([^"]+)"/g)].map(m=>({dataset:{rewardFace:m[1]},appendChild(){}})),
      }; modal.hidden=false;
    }),
  });
  const base = code.replace(/PROD_REWARD_READY = (true|false)/, 'PROD_REWARD_READY = false');
  vm.runInContext(armed ? base.replace('PROD_REWARD_READY = false','PROD_REWARD_READY = true') : base, cx);
  const run = c=>vm.runInContext(c,cx), tick = ms=>{for (const [id,t] of [...timers]) if (t.ms===ms) {timers.delete(id);t.fn();}};
  return {window,document,cx,screen,run,modal,app,ad,config,tick,toasts,get refreshes(){return refreshes;},get saves(){return saves;}};
}
const root='http://localhost:8767/';
const prod='https://parkbeommin.github.io/the-winger/';
const match = (value,re) => assert.match(value,re);
const clean = f => assert.equal(f.run('busy || W2Reward.audioPaused') || f.app.inert || !f.modal.hidden,false);
const available = f => f.run('W2Reward.button().length');
const notices = f => f.run('W2Reward.notice');
const click = (f,n) => f.modal.firstElementChild.buttons[n].click();
async function localFlow() {
  const labels = {ko:[/광고로 선수/,/웹 선택형/],en:[/Watch an ad/,/Optional ad rewards/],zh:[/观看广告更换/,/网页版可选/]};
  for (const [lang,[entry,notice]] of Object.entries(labels)) {
    const f=fixture(`${root}?rewardtest=duplicate`,{lang});
    match(f.run('W2Reward.button()[0].label'),entry); match(notices(f).title,notice);
    const pending=f.run('W2Reward.open()'); assert.equal(f.ad.length,0); assert.equal(f.saves,0);
    f.run('W2Reward.open()'); click(f,0); assert.equal(f.run('busy && W2Reward.audioPaused'),true); assert.equal(f.app.inert,true);
    f.tick(650); await pending; assert.equal(f.saves,1);
    assert.equal(f.cx.S.rewardPortrait,'ready'); assert.equal(f.cx.S.rewardAdCount,1); assert.equal(f.cx.S.look.face,'p01'); assert.equal(f.refreshes,2);
    click(f,0); assert.equal(f.cx.S.rewardPortrait,'ready');
    const reopened=fixture(root+'?noads=1',{lang}); reopened.cx.S=structuredClone(f.cx.S);
    assert.equal(available(reopened),1); await reopened.run('W2Reward.open()');
    const tile = reopened.modal.firstElementChild.faces[0]; tile.onclick(); tile.onclick();
    assert.deepEqual(reopened.cx.S,{...fakeState(),look:{face:'p02',number:11},rewardPortrait:'used',rewardAdCount:1,_ts:f.cx.S._ts});
    assert.equal(reopened.saves,1); assert.equal(available(reopened),0); clean(reopened);
    console.log('PASS locale/optional click/duplicate/persistent credit/one cosmetic change/no-ads redemption',lang);
  }
  for (const mode of ['cancel','dismissed','nofill','timeout','error']) {
    const f=fixture(root+'?rewardtest='+(mode==='cancel'?'viewed':mode)); const p=f.run('W2Reward.open()');
    if (mode==='cancel') click(f,1);
    if (mode==='dismissed') {click(f,0);f.tick(650);}
    if (mode==='timeout') f.tick(2000);
    await p; clean(f); assert.equal(f.saves,0); assert.deepEqual(f.cx.S,fakeState());
    console.log('PASS game state/audio restored with no reward',mode);
  }
}
async function gateAndSdk() {
  for(const [url,opts] of [[prod,{}],[root,{}],[root+'?rewardtest=viewed&noads=1',{}],[root+'?rec=1&rewardtest=viewed',{}],
    [root+'?portal=1&rewardtest=viewed',{}],[root+'?rewardtest=viewed',{embedded:true}],['http://127.0.0.2/?rewardtest=viewed',{}],
    [prod+'?rewardtest=viewed',{armed:true}],[prod+'?adtest=1',{armed:true}],[prod,{armed:true,embedded:true}],
    [prod,{armed:true,ua:'Android 13; wv) AppleWebKit'}],['http://parkbeommin.github.io/the-winger/',{armed:true}],
    ['https://parkbeommin.github.io/other/',{armed:true}],['https://parkbeommin.github.io:4433/the-winger/',{armed:true}],
    ['https://mirror.example/the-winger/',{armed:true}],['https://parkbeommin.github.io/the-winger/admin.html',{armed:true}]]) {
    const f=fixture(url,opts); assert.equal(available(f),0,url); assert.equal(notices(f),null); await f.run('W2Reward.open()'); assert.equal(f.ad.length,0);
  }
  for(const route of ['', 'en/', 'zh/index.html']) assert.equal(available(fixture(prod+route,{armed:true})),1);
  assert.equal(available(fixture('http://[::1]/?rewardtest=viewed')),1);
  assert.equal(available(fixture('http://127.0.0.1/?rewardtest=viewed')),1);
  const matchFlow=fixture(prod,{armed:true});
  matchFlow.cx.S.pending='match'; assert.equal(available(matchFlow),0);
  matchFlow.cx.S.pending=null;matchFlow.screen.active=false;assert.equal(available(matchFlow),0);
  console.log('PASS 16 blocked routes and exact first-party/loopback allowlist, no in-match slot');
  for (const outcome of ['viewed','dismissed','status-only','no-fill','late','swap','blocked-callback']) {
    const f=fixture(prod,{armed:true,muted:true}); const wait=f.run('W2Reward.open()');
    assert.equal(f.ad.length,1);assert.equal(f.ad[0].type,'reward');
    const p=f.ad[0];
    if (outcome==='blocked-callback') {f.tick(2000);p.beforeReward(()=>assert.fail('late offer must be ignored'));}
    else if (outcome==='no-fill') p.adBreakDone({breakStatus:'notReady'});
    else {
      let shows=0; p.beforeReward(()=>{shows++;p.beforeAd();}); assert.equal(shows,0); click(f,0); assert.equal(shows,1);
      if (outcome==='dismissed') {p.adDismissed();p.adViewed();}
      if (outcome==='viewed' || outcome==='swap' || outcome==='late') {p.adViewed();p.adViewed();}
      if (outcome==='swap') f.cx.S=fakeState();
      if (outcome==='late') f.tick(60000);
      p.afterAd();p.adBreakDone({breakStatus:outcome==='dismissed'?'dismissed':'viewed'});p.adBreakDone({breakStatus:'viewed'});
    }
    await wait; assert.equal(f.cx.Sfx.muted,true); assert.deepEqual(f.config,['off','on']);
    if (outcome==='viewed') { assert.equal(f.cx.S.rewardPortrait,'ready'); assert.equal(f.saves,1); click(f,0); }
    else { assert.deepEqual(f.cx.S,fakeState()); assert.equal(f.saves,0); }
    clean(f);
    console.log('PASS Google SDK contract with zero network',outcome);
  }
}
function integration() {
  for (const locale of ['', 'en/', 'zh/']) {
    const page=source(locale+'index.html'), game=source(locale+'game.js'), online=source(locale+'online.js');
    match(page,/<script src="rewarded\.js\?v=[0-9][0-9A-Za-z.-]*"><\/script>/);
    match(game,/h === "menu"[^\n]+W2Reward\.button\(\)/); match(game,/h === "reward-portrait"\) W2Reward\.open\(\)/); match(game,/h === "reward-cash"\) W2Reward\.openCash\(\)/); match(game,/W2Reward\.trainingButton\(\)/); match(game,/b-h5-extra-training.*W2Reward\.openTraining\(\)/);
    match(game,/FACE_IDS\.map\(\(id\) => `<button class="face-pick/);
    const f=fixture(root+'?rewardtest=viewed',{lang:locale.slice(0,-1)||'ko'});
    const old=[{id:'old',title:'Cached notice',title_en:'Cached English',body:'Preserved',at:123,pin:true}];
    const storage = new Map([['w2-notices',old]]);
    Object.assign(f.cx,{rdj:k=>storage.get(k),wrj:(k,v)=>storage.set(k,v),esc:x=>x,noticeBadge:()=>{}, modal:({html})=>{f.cx.html=html;}});
    const fragment=online.slice(online.indexOf('const NOTICE_KEY'),online.indexOf('const HOF_SENT')).replace(/function noticeBadge\(\) \{[\s\S]+?\n\}/,'');
    f.run(fragment);assert.equal(f.run('noticeUnread()'),2);f.run('openNotices()');
    match(f.cx.html,/Cached (notice|English)/);assert.equal(f.run('noticeUnread()'),0);assert.equal(storage.get('w2-notices'),old);
    assert.equal((f.cx.html.match(/class="notice"/g)||[]).length,2);
  }
  console.log('PASS 3 HTML/menu integrations, free creation picker, prior notices retained and unread state correct');
}
async function cashFlow(){
  const common={shared:new Map(),lockState:{held:false},time:{now:Date.parse('2026-12-14T14:59:00Z')}};
  const ledger='w2-h5-pro-cash-last-kst-day-v1';
  const setPro=(f,apps=1)=>Object.assign(f.cx.S,{phase:'pro',career:{apps:0},pro:{s:{apps},cup:{ap:0}},money:100});
  const has=f=>f.run('W2Reward.button().some(item=>item.value==="reward-cash")');
  const f=fixture(root+'?rewardtest=duplicate',common);assert.equal(has(f),false);
  setPro(f,0);assert.equal(has(f),false);await f.run('W2Reward.openCash()');assert.equal(f.saves,0);
  f.cx.S.pro.cup.ap=1;assert.equal(has(f),true);f.cx.S.pro.cup.ap=0;f.cx.S.career.apps=2;assert.equal(has(f),true);
  const against=fixture(root+'?rewardtest=viewed',common);setPro(against);const done=f.run('W2Reward.openCash()');await against.run('W2Reward.openCash()');assert.equal(against.modal.hidden,true);assert.equal(against.saves,0);
  assert.match(f.modal.firstElementChild.options.html,/500만 원/);click(f,0);f.tick(650);await done;
  assert.equal(f.saves,1);assert.equal(f.cx.S.money,600);assert.equal(f.cx.S.rewardAdCount,1);assert.equal(JSON.parse(common.shared.get('career-save')).money,600);assert.equal(has(f),false);assert.equal(has(against),false);assert.equal(common.shared.get(ledger),'2026-12-14');
  common.time.now+=120000;assert.equal(has(f),true);const next=f.run('W2Reward.openCash()');click(f,0);f.tick(650);await next;assert.equal(f.cx.S.money,1100);assert.equal(common.shared.get(ledger),'2026-12-15');
  common.time.now-=120000;assert.equal(has(f),false);clean(f);
  const otherBrowser=fixture(root+'?rewardtest=viewed',{time:{now:Date.parse('2026-12-15T00:00:00Z')}});otherBrowser.cx.S=JSON.parse(common.shared.get('career-save'));assert.equal(has(otherBrowser),false);
  const unverified=fixture(prod);setPro(unverified);assert.equal(has(unverified),false);
  const noLock=fixture(root+'?rewardtest=viewed',{noLocks:true});setPro(noLock);assert.equal(has(noLock),false);
  for(const m of ['cancel','dismissed','nofill','timeout','error','failure','switch']){
    const store=new Map();const q=fixture(root+'?rewardtest='+(['cancel','failure','switch'].includes(m)?'viewed':m),{shared:store,failSave:m==='failure'});setPro(q);let x=q.run('W2Reward.openCash()');
    if(m==='cancel')click(q,1);
    if(['dismissed','failure','switch'].includes(m)){click(q,0);if(m==='switch'){q.cx.S=fakeState();setPro(q);}q.tick(650);}
    if(m==='timeout')q.tick(2000);
    await x;assert.equal(q.cx.S.money,100,m);assert.equal(q.saves,0,m);assert.equal(store.has(ledger),false,m);clean(q);
  }
  console.log('PASS cash: real pro appearance, exactly +500 persisted, concurrent tabs, KST midnight, save import, closed flag, dismiss/no fill/timeout/cancel/save failure, no clock rewind grant');
}
async function trainingFlow(){
 const time={now:Date.parse('2026-12-14T14:59:00Z')},shared=new Map(),lockState={held:false}, ledger='w2-h5-pro-training-kst-v1';
 const common={time,shared,lockState};
 const ready=(f,round=0)=>Object.assign(f.cx.S,{name:'T',phase:'pro',pending:'match',career:{apps:1},pro:{season:2,round,s:{apps:0},cup:{ap:0}},stats:{sho:98,pas:45,dri:98.5},money:100});
 const mark=f=>f.run('W2Reward.trainingButton()');
 const f=fixture(root+'?rewardtest=duplicate',common); assert.equal(mark(f),''); ready(f);assert.match(mark(f),/5\/5/);
 f.cx.S.career.apps=0;assert.equal(mark(f),'');f.cx.S.career.apps=1;f.cx.S.pending=null;assert.equal(mark(f),'');f.cx.S.pending='match';
 const duel=fixture(root+'?rewardtest=viewed',common);ready(duel); const run=f.run('W2Reward.openTraining()');await duel.run('W2Reward.openTraining()');assert.equal(duel.modal.hidden,true);
 assert.deepEqual(Array.from(f.modal.firstElementChild.options.buttons,x=>x.value),['sho','pas',null]);click(f,0);await flush();assert.match(f.modal.firstElementChild.options.html,/영구적으로 \+1/);click(f,0);f.tick(650);await run;
 assert.equal(f.cx.S.stats.sho,99);assert.equal(f.cx.S.stats.pas,45);assert.equal(f.cx.S.money,100);assert.equal(f.cx.S.pending,'match');assert.equal(mark(f),'');assert.equal(mark(duel),''); assert.equal(f.saves,1);
 const same=fixture(root+'?rewardtest=viewed',common);same.cx.S=JSON.parse(shared.get('career-save'));assert.equal(mark(same),'');
 for(let i=1;i<5;i++){f.cx.S.pro.round=i;assert.match(mark(f),new RegExp((5-i)+'/5'));const p=f.run('W2Reward.openTraining()');assert.deepEqual(Array.from(f.modal.firstElementChild.options.buttons,x=>x.value),['pas',null]);click(f,0);await flush();click(f,0);f.tick(650);await p;}
 assert.equal(f.cx.S.stats.pas,53);assert.equal(f.cx.S.rewardAdCount,5);assert.equal(f.saves,5);assert.deepEqual(JSON.parse(shared.get(ledger)),{day:'2026-12-14',used:5});assert.equal(shared.has('w2-h5-pro-cash-last-kst-day-v1'),false);
 f.cx.S.pro.round=5;assert.equal(mark(f),'');await f.run('W2Reward.openTraining()');assert.equal(f.saves,5);
 time.now+=120000;assert.match(mark(f),/5\/5/);const next=f.run('W2Reward.openTraining()');click(f,0);await flush();click(f,0);f.tick(650);await next;assert.equal(f.cx.S.stats.pas,55);
 // 화면 표시값 80이 경계: 79 → +2, 79.6(표시 80)·80 → +1. 문구·지급·완료 알림이 네 언어에서 모두 같은 값
 for(const lang of ['ko','en','zh','ja'])for(const [from,n] of [[45,2],[79,2],[79.4,2],[79.6,1],[80,1],[97,1]]){
  const g=fixture(root+'?rewardtest=viewed',{shared:new Map(),lang});ready(g);g.cx.S.stats={sho:from};const toasts=[];g.cx.toast=x=>toasts.push(x);
  const q=g.run('W2Reward.openTraining()');assert.match(g.modal.firstElementChild.options.buttons[0].label,new RegExp('\\+'+n+'$'));click(g,0);await flush();
  const html=g.modal.firstElementChild.options.html;assert.ok(!html.includes('{n}'));assert.match(html,new RegExp(lang==='en'?'permanently by '+n:lang==='zh'?'永久提升'+n+'点':'\\+'+n));
  click(g,0);g.tick(650);await q;assert.ok(Math.abs(g.cx.S.stats.sho-(from+n))<1e-9,lang+from);assert.ok(!toasts.join().includes('{n}'));assert.match(toasts.join(),new RegExp(String(n)));clean(g);
 }
 const locked=fixture(prod);ready(locked);assert.equal(mark(locked),'');
 for(const why of ['cancel','dismissed','nofill','timeout','error','savefail','kickoff','newcareer']){
  const store=new Map();const f2=fixture(root+'?rewardtest='+(['cancel','savefail','kickoff','newcareer'].includes(why)?'viewed':why),{shared:store,failSave:why==='savefail'});ready(f2);
  const p=f2.run('W2Reward.openTraining()');click(f2,0);await flush();
  if(why==='cancel')click(f2,1);
  if(['dismissed','savefail','kickoff','newcareer'].includes(why)){click(f2,0);if(why==='kickoff')f2.cx.S.pro.round++;if (why==='newcareer'){f2.cx.S=fakeState();ready(f2);}f2.tick(650);}
  if(why==='timeout')f2.tick(2000);
  await p;assert.equal(f2.cx.S.stats.sho,98,why);assert.equal(f2.cx.S.rewardAdCount,undefined,why);assert.equal(f2.saves,0,why);assert.equal(store.has(ledger),false,why);clean(f2);
 }
 console.log('PASS training: pre-match only, +2 below 80 / +1 from 80 permanent, caps, one per match, five per KST day, persisted reload, concurrency and reward cancellation');
}
async function sponsorTitleFlow(){
  for(const [lang,file,expected] of [['ko','ach.js','후원 파트너'],['en','ach.js','Sponsorship Partner'],['zh','zh/ach.js','赞助伙伴']]){
    const f=fixture(root+'?rewardtest=duplicate',{lang});
    const saved=new Map(); const tracked=[]; const names={};
    Object.assign(f.cx,{ACH_PFX:'test-',T:(ko,en)=>lang==='en'?en:ko,kstDay:()=> '2026-12-14',achRd:(k,fallback)=>saved.get(k)||fallback,achWr:(k,v)=>saved.set(k,v),track:(e,p)=>tracked.push([e,p]),STAT_NAME:names});
    f.document.addEventListener=()=>{};
    delete f.cx.STAT_NAME; f.run(source('data.js'));   // 칭호가 NATIONS, LEAGUES, STAT_KEYS를 써요
    f.run(source(file).slice(source(file).indexOf('const TITLE_KEY =')));
    f.cx.S.title='maker';f.cx.S.rewardAdCount=99;
    assert.equal(f.run('titleCheck({ only:"h5partner" }).length'),0);
    assert.equal(f.run('TITLE_PROG.h5partner()[0]'),99);
    assert.equal(f.run('titleName("h5partner").includes('+JSON.stringify(expected)+')'),true);
    const p=f.run('W2Reward.open()');click(f,0);f.tick(650);await p;
    assert.equal(f.cx.S.rewardAdCount,100);assert.equal(f.cx.S.title,'maker');
    assert.equal(saved.get('test-titles').h5partner,'2026-12-14');assert.equal(tracked.filter(e=>e[0]==='title'&&e[1].id==='h5partner').length,1);
    click(f,0);assert.equal(f.cx.S.rewardAdCount,100);
    f.cx.S.title='h5partner';assert.equal(f.run('tfx("money")'),.1);
    f.cx.S.title=null;assert.equal(f.run('tfx("money")'),0);
    assert.equal(f.run('titleCheck({ only:"h5partner" }).length'),0);
    const disabled=fixture(prod);assert.equal(disabled.run('W2Reward.sponsorVisible()'),false);
    console.log('PASS 99→100 title unlock exactly once; no unequipped effect; +10% when equipped',lang);
  }
}
(async()=>{await localFlow();await gateAndSdk();await cashFlow();await trainingFlow();await sponsorTitleFlow();integration();await flush();})().catch(e=>{console.error(e);process.exitCode=1;});
