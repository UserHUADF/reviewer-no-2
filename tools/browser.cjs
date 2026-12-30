'use strict';

// 可选的端到端测试。仅用于本项目的本地构建，浏览器在隔离的空配置下启动。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const E = require('../src/engine');
const S = require('../src/storage');
const { byId } = require('../src/papers');
const { routes, tour, middleRoutes } = require('../tests/driver.cjs');

const target = process.argv[2] || 'index.html';
const url = target.startsWith('https://') || target.startsWith('http://') ? target : pathToFileURL(path.resolve(target)).href;
const get = async p => p.evaluate(k => JSON.parse(localStorage.getItem(k)), S.KEY);
const button = (p, name, key) => p.locator('[data-do="' + name + '"]' + (key ? '[data-key="' + key + '"]' : '')).first();
const press = (p, name, key) => button(p,name,key).click();
const checkWidth = async p => {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, '页面横向溢出 ' + overflow);
};
const errors = [];
function listen(page) {
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => {
    if (!r.failure()?.errorText?.includes('ABORTED')) errors.push(r.url().slice(0,90) + ' ' + r.failure()?.errorText);
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url().slice(0,120));
  });
}
async function load(browser, width, height) {
  const p = await browser.newPage({ viewport:{width,height}, reducedMotion:'reduce', hasTouch:width<768 });
  listen(p);
  await p.goto(url,{waitUntil:'load',timeout:45000});
  await button(p,'start').waitFor();
  await p.evaluate(() => document.fonts.ready);
  assert.equal(await p.locator('.hero img').evaluate(el => el.naturalWidth),1254);
  assert.ok(await p.evaluate(() => document.fonts.check('900 30px Journal','审稿人二号')));
  await checkWidth(p);
  return p;
}

async function playUI(browser, route, expected, w, h) {
  const page = await load(browser,w,h);
  try {
    await press(page,'sound');
    await press(page,'start');
    const issue = route.issue || 1;
    for (let i = 1; i < issue; i++) {
      await press(page,'settings');
      await page.locator('dialog [data-do="new"]').click();
      await press(page,'confirm-new');
    }
    const { actions, state } = tour(route);
    const history = [];
    let revisited = false;
    for (const step of actions) {
      const before = E.play(issue,history);
      if (step.type === 'submit') {
        assert.equal(await page.locator('h1').textContent(),byId[before.id].title);
        assert.equal(await button(page,'submit').isDisabled(),true);
        if (before.phase === 'revision' && !revisited) {
          await press(page,'original');
          assert.match(await page.locator('dialog').textContent(),/初稿对照/);
          await page.keyboard.press('Escape');
          revisited = true;
        }
        for (const comment of step.comments) await press(page,'comment',comment);
        await press(page,'decide',step.decision);
        assert.ok(await button(page,'submit').isEnabled());
        await press(page,'submit');
        if (before.stats.work + E.cost(before,step) >= 100) {
          await press(page,'confirm-submit');
        }
      } else if (step.type === 'rest') {
        await press(page,'rest'); await press(page,'confirm-rest',step.kind || 'coffee');
      } else if (step.type === 'choose') {
        assert.equal(await page.locator('.scene-copy h1').textContent(),before.event.title);
        assert.equal(await page.locator('.choices button').count(),3);
        await press(page,'choose',step.option);
        const result = E.eventPreview(before,step.option);
        assert.equal(await page.locator('.payoff p').textContent(),result.reply);
        if (before.seen === 1) {
          await page.reload();
          assert.equal(await page.locator('.payoff p').textContent(),result.reply);
        }
      } else await press(page,step.type);
      history.push(step);
      const after = E.play(issue,history);
      const saved = await get(page);
      assert.deepEqual(saved.actions,history);
      assert.equal(saved.muted,true);
      assert.deepEqual(saved.discoveries,after.events.map(e=>e.id + '/' + e.option));
      if (await page.locator('#app .measure.mood').count()) {
        assert.equal(await page.locator('#app .measure.mood b').textContent(), String(after.stats.mood));
      }
      await checkWidth(page);
      if (after.phase === 'receipt') {
        assert.equal(await page.locator('.receipt-body h1').textContent(),after.reports.at(-1).title);
      }
    }
    assert.equal(state.ending,expected);
    assert.equal(await page.locator('.ending h1').textContent(), E.endings[expected].title);
    await page.reload();
    assert.equal(await page.locator('.ending h1').textContent(), E.endings[expected].title);
    assert.deepEqual((await get(page)).unlocked,[expected]);
    await press(page,'card');
    const preview = page.locator('.card-preview img');
    await preview.waitFor();
    const size = await preview.evaluate(async img => {
      await img.decode();
      return [img.naturalWidth,img.naturalHeight];
    });
    assert.deepEqual(size,[1080,1440]);
    assert.ok((await page.locator('.card-preview a').getAttribute('download')).endsWith('.png'));
    await page.keyboard.press('Escape');
    await press(page,'album');
    await press(page,'detail',expected);
    assert.equal(await page.locator('dialog h3').textContent(), E.endings[expected].title);
    await page.keyboard.press('Escape');
    await press(page,'new');
    const fresh = await get(page);
    assert.equal(fresh.issue,issue+1);
    assert.deepEqual(fresh.discoveries,state.events.map(e=>e.id + '/' + e.option));
    assert.equal(fresh.actions.length,0);
    assert.deepEqual(fresh.unlocked,[expected]);
    console.log('✓',w+'x'+h,expected,history.length,'commands');
  } finally { await page.close(); }
}

async function interactions(browser) {
  const p = await load(browser,390,844);
  try {
    const old = await p.locator('#news').textContent();
    await press(p,'news');
    assert.notEqual(await p.locator('#news').textContent(),old);
    await press(p,'cat');
    assert.ok(await p.locator('.bubble').isVisible());
    await press(p,'guide');
    assert.ok(await p.locator('dialog').isVisible());
    await p.keyboard.press('Escape');
    await press(p,'collection');
    assert.equal(await p.locator('.story-cells button').count(),21);
    await press(p,'memory','kitten');
    assert.match(await p.locator('.memory .hint').textContent(),/投稿箱/);
    await p.keyboard.press('Escape');
    await press(p,'start');
    await press(p,'moods');
    assert.equal(await p.locator('.mood-detail h3').textContent(),'平静 · 60');
    await p.keyboard.press('Escape');
    assert.ok(await button(p,'rest').isDisabled());
    await press(p,'read');
    await press(p,'comment','key');
    await press(p,'comment','detail');
    await press(p,'comment','self');
    assert.equal(await p.locator('.comments [aria-pressed=true]').count(),2);
    await press(p,'comment','detail');
    await press(p,'decide','major');
    const note = '手写批注：“大修”\n</textarea><img data-fake="1">& 只在本机。';
    await p.locator('.note summary').click();
    await p.locator('#note').fill(note);
    await press(p,'rest');
    await press(p,'confirm-rest','coffee');
    await p.reload();
    assert.equal(await p.locator('#note').inputValue(),note);
    assert.equal(await p.locator('[data-fake]').count(),0);
    assert.equal(await p.locator('.work b').textContent(),'0');
    assert.ok(await button(p,'rest').isDisabled());
    await press(p,'cover');
    await press(p,'start');
    await press(p,'submit');
    await press(p,'journal');
    assert.ok((await p.locator('dialog .extra-note').textContent()).includes(note));
    assert.equal(await p.locator('[data-fake]').count(),0);
    await p.keyboard.press('Escape');
    await press(p,'next');
    await p.keyboard.press('2');
    assert.equal(await p.locator('.payoff strong').textContent(),'请收发室帮忙贴招领启事');
    await press(p,'collection');
    await press(p,'memory','kitten');
    assert.match(await p.locator('.memory').textContent(),/三栋楼/);
    await p.keyboard.press('Escape');
    await press(p,'next');
    assert.match(await p.locator('.pocket').textContent(),/调档券/);
    await p.keyboard.press('1');
    await p.keyboard.press('d');
    assert.ok(await button(p,'submit').isEnabled());
    await p.keyboard.press('Enter');
    await p.locator('.receipt').waitFor();
    await p.keyboard.press('Enter');
    await p.locator('.reply-letter').waitFor();
    assert.ok((await p.locator('.reply-letter .extra-note').textContent()).includes(note));
    await press(p,'settings');
    await p.locator('dialog [data-do="new"]').click();
    await p.keyboard.press('Escape');
    assert.equal((await get(p)).issue,1);
    await press(p,'settings');
    await p.locator('dialog [data-do="new"]').click();
    await press(p,'confirm-new');
    assert.equal((await get(p)).issue,2);
    assert.equal(await p.locator('#note').inputValue(),'');
    assert.deepEqual((await get(p)).discoveries,['kitten/poster']);
    await press(p,'read');
    await press(p,'rest');
    await press(p,'confirm-rest','nap');
    assert.equal(await p.locator('#app .mood b').textContent(),'84');
    await press(p,'moods');
    assert.equal(await p.locator('.mood-chart circle:not(.cursor-dot)').count(),3);
    const slider = p.locator('#mood-position');
    assert.match(await p.locator('.mood-chart output').textContent(),/心情 84/);
    await slider.press('Home');
    assert.match(await p.locator('.mood-chart output').textContent(),/开始值班/);
    await slider.press('ArrowRight');
    assert.match(await p.locator('.mood-chart output').textContent(),/调阅附件/);
    await slider.press('End');
    assert.match(await p.locator('.mood-chart output').textContent(),/心情 84/);
    await p.keyboard.press('Escape');
    console.log('✓ 草稿、批注、快捷键、咖啡、小睡、遭遇册、换稿确认与续玩');
  } finally { await p.close(); }
}

async function replay(browser) {
  const p = await load(browser,360,740);
  try {
    const {actions,state} = tour(routes.kitten);
    const data = {...S.defaults(), muted:true, started:true, cover:false, actions};
    S.remember(data,state);
    await p.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)),[S.KEY,data]);
    await p.reload();
    await press(p,'journal');
    const e = state.timeline.find(e=>e.type==='choose' && e.index===2);
    const target = button(p,'rewind',String(e.step));
    await target.locator('xpath=ancestor::details').locator('summary').click();
    await target.click();
    await press(p,'confirm-rewind');
    assert.equal(await p.locator('.scene-copy h1').textContent(),'橘工今天转正吗？');
    await press(p,'choose','family');
    await p.reload();
    const changed = await get(p);
    assert.deepEqual(changed.unlocked,['kitten']);
    assert.ok(changed.discoveries.includes('badge/adopt'));
    assert.ok(changed.discoveries.includes('badge/family'));
    assert.equal(changed.actions.length, e.step+1);
    console.log('✓ 通关后回到第五篇遭遇改选，保留原有收藏');
  } finally { await p.close(); }
}

async function migrate(browser) {
  const p = await load(browser,1024,768);
  try {
    const old = {issue:1, started:true, cover:false, muted:true, unlocked:['yes'],
      actions:[{type:'submit',decision:'major',comments:['key'],note:''},{type:'next'}],
      draft:{decision:'minor',comments:['detail'],note:'第一版的备忘'}};
    await p.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)),[S.OLD_KEY,old]);
    await p.reload();
    assert.equal((await get(p)).legacySteps,2);
    assert.equal(await p.locator('.mood b').textContent(),'60');
    assert.equal(await p.locator('#note').inputValue(),old.draft.note);
    await press(p,'submit');
    await press(p,'next');
    assert.ok(await p.locator('.reply-letter').isVisible());
    assert.deepEqual(await p.evaluate(k => JSON.parse(localStorage.getItem(k)), S.OLD_KEY),old);
    assert.deepEqual((await get(p)).unlocked,old.unlocked);
    console.log('✓ 旧版本的草稿、已解锁结局和返修队列可接续');
  } finally { await p.close(); }
}

async function allEncounters(browser) {
  const p = await load(browser,375,812);
  const conditions = Object.values(middleRoutes).map(route=>[3,route]);
  for (let issue=1;issue<=6;issue++) conditions.push([1,{issue}],[5,{issue}]);
  const seen = new Set();
  try {
    for (const [n,route] of conditions) {
      const part = tour({...route,stopAt:s=>s.phase==='encounter' && s.seen===n});
      const scene = part.state.event;
      for (const choice of scene.choices) {
        const data = {...S.defaults(),started:true,muted:true,cover:false,issue:part.state.issue,
          actions:part.actions,discoveries:[...seen]};
        await p.evaluate(([k,v]) => localStorage.setItem(k,JSON.stringify(v)),[S.KEY,data]);
        await p.reload();
        assert.equal(await p.locator('.scene-copy h1').textContent(),scene.title);
        await press(p,'choose',choice.id);
        assert.equal(await p.locator('.payoff p').textContent(),choice.reply);
        const key = scene.id + '/' + choice.id;
        const current = await get(p);
        assert.ok(current.discoveries.includes(key));
        const result = E.play(current.issue,current.actions);
        for (const stat of Object.keys(E.STATS)) {
          assert.equal(await p.locator('.measure.'+stat+' b').textContent(),String(result.stats[stat]));
        }
        seen.add(key);
        await checkWidth(p);
      }
    }
    assert.equal(seen.size,63);
    await press(p,'collection');
    assert.equal(await p.locator('.story-cells .found').count(),21);
    assert.match(await p.locator('dialog .subtle').textContent(),/63 \/ 63/);
    await press(p,'memory','dinner');
    assert.equal(await p.locator('.memory details').count(),3);
    await p.locator('.memory [data-do=collection]').click();
    assert.ok(await p.locator('dialog .dialog-body').evaluate(el=>el.scrollTop>0));
    console.log('✓ 实际选择全部 63 种回应，核对数值、插图索引和遭遇册');
  } finally { await p.close(); }
}

async function portable(browser) {
  const p = await load(browser,390,844);
  const file = async buffer => {
    const [picker] = await Promise.all([p.waitForEvent('filechooser'),press(p,'pick-file')]);
    await picker.setFiles({name:'审稿人备份.json',mimeType:'application/json',buffer});
  };
  try {
    await press(p,'start');
    await press(p,'comment','key');
    await press(p,'decide','major');
    await p.locator('.note summary').click();
    const note = '这份手写批注随存档迁移。\n</textarea>🐾';
    await p.locator('#note').fill(note);
    const before = await get(p);
    await press(p,'settings');
    await press(p,'backup');
    const [download] = await Promise.all([p.waitForEvent('download'),p.locator('dialog a[download]').click()]);
    const bytes = require('node:fs').readFileSync(await download.path());
    assert.deepEqual(S.fromPortable(bytes.toString('utf8')),before);
    assert.ok(download.suggestedFilename().endsWith('.json'));
    await file(Buffer.from('{"game":"wrong"}'));
    await p.locator('.file-error').waitFor();
    assert.deepEqual(await get(p),before);
    await file(Buffer.alloc(S.BACKUP_LIMIT+1));
    await p.locator('.file-error').waitFor();
    assert.deepEqual(await get(p),before);

    const nextSave = S.clean({...S.defaults(),muted:true,started:true,issue:2,cover:false,actions:tour(routes.radio).actions});
    await file(Buffer.from(S.portable(nextSave)));
    await button(p,'confirm-restore').waitFor();
    await press(p,'backup');
    assert.deepEqual(await get(p),before);
    await file(Buffer.from(S.portable(nextSave)));
    await press(p,'confirm-restore');
    assert.equal(await p.locator('.ending h1').textContent(),E.endings.radio.title);
    assert.equal((await get(p)).muted,false);
    await press(p,'settings');
    await press(p,'backup');
    await file(bytes);
    await press(p,'confirm-restore');
    await p.reload();
    assert.equal(await p.locator('#note').inputValue(),note);
    assert.deepEqual((await get(p)).unlocked,['radio']);
    assert.equal((await get(p)).discoveries.length,3);
    assert.equal((await get(p)).issue,1);
    console.log('✓ 下载备份、读回批注、取消覆盖、错误文件和合并收藏');
  } finally { await p.close(); }
}

async function main() {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    await interactions(browser);
    await portable(browser);
    await replay(browser);
    await migrate(browser);
    await allEncounters(browser);
    const series = Object.entries(routes);
    for (let i=0;i<series.length;i+=2) {
      const [one,two] = series.slice(i,i+2);
      await Promise.all([
        playUI(browser,one[1],one[0],1280,720),
        playUI(browser,two[1],two[0],390,844)
      ]);
    }
    assert.deepEqual(errors,[]);
    console.log('✓',target,'全部通过');
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error,errors); process.exitCode=1; });
