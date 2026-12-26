// 전면 광고가 여닫힐 때 생기는 주소 기록 변화를 뒤로가기로 받지 않는지, 유스 대회 끝 광고가 없는지 (4개 언어)
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.join(__dirname, '../..');
const src = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function boot(dir, startHash = '') {
  const stack = [{ state: null, hash: startHash }]; let at = 0, pop;
  const log = { modal: 0, title: 0, toast: 0 }, screen = { id: 'scr-main' };
  const location = { get hash() { return stack[at].hash; } };
  const history = {
    get state() { return stack[at].state; },
    pushState(s) { stack.splice(at + 1); stack.push({ state: s, hash: stack[at].hash }); at++; },
    replaceState(s) { stack[at].state = s; },
    back() { if (at > 0) { at--; pop(); } },
  };
  const window = { history };
  const cx = vm.createContext({ window, history, location, Date, busy: false, W2Reward: { audioPaused: false },
    document: { getElementById: () => ({ hidden: true }), querySelector: (s) => s === '.screen.active' ? screen : null },
    addEventListener: (n, f) => { if (n === 'popstate') pop = f; },
    toast: () => log.toast++, initTitle: () => log.title++, modal: async () => { log.modal++; return false; } });
  vm.runInContext(src(dir + 'nav.js'), cx);
  return { log, history, screen, openAd(h) { stack.splice(at + 1); stack.push({ state: null, hash: h }); at++; pop(); } };
}
(async () => {
  for (const dir of ['', 'en/', 'ja/', 'zh/']) {
    for (const h of ['#google_vignette', '#goog_fullscreen_ad', '#goog_rewarded']) {
      const g = boot(dir);
      for (let n = 0; n < 2; n++) {
        g.openAd(h); await flush(); assert.equal(g.log.modal, 0, `${dir}${h} 열 때 알림 없음`);
        g.history.back(); await flush(); assert.equal(g.log.modal, 0, `${dir}${h} 닫을 때 알림 없음`);
      }
      g.history.back(); await flush(); assert.equal(g.log.modal, 1, `${dir} 광고 뒤 진짜 뒤로가기는 물어봄`);
      g.history.back(); await flush(); assert.equal(g.log.modal, 2, `${dir} 다음 뒤로가기도 물어봄`);
    }
    // 광고 주소가 붙은 채 새로고침해도 뒤로가기는 살아 있어야 한다
    const r = boot(dir, '#google_vignette'); r.history.back(); await flush(); assert.equal(r.log.modal, 1, `${dir} 새로고침 뒤`);
    // 타이틀에서 광고를 닫아도 "한 번 더 누르면 나가요"가 뜨지 않는다
    const t = boot(dir); t.screen.id = 'scr-title'; t.openAd('#google_vignette'); t.history.back(); await flush(); assert.equal(t.log.toast, 0);
    t.history.back(); await flush(); assert.equal(t.log.toast, 1);
    assert.ok(!src(dir + 'game.js').includes('youth_cup'), `${dir} 유스 대회 끝 광고 없음`);
    assert.ok(src(dir + 'game.js').includes('adNext("season_end")'), `${dir} 시즌 결산 광고 유지`);
  }
  console.log('nav_ad ok');
})().catch((e) => { console.error(e.message); process.exit(1); });
