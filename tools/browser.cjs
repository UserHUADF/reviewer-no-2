'use strict';

// 可选的端到端测试。仅用于本项目的本地构建，浏览器在隔离的空配置下启动。
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const E = require('../src/engine');
const S = require('../src/storage');
const { byId } = require('../src/papers');
const { routes, tour } = require('../tests/driver.cjs');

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
    const { actions, state } = tour(route);
    const history = [];
    let revisited = false;
    for (const step of actions) {
      const before = E.play(1,history);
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
        await press(page,'rest'); await press(page,'confirm-rest');
      } else await press(page,step.type);
      history.push(step);
      const after = E.play(1,history);
      const saved = await get(page);
      assert.deepEqual(saved.actions,history);
      assert.equal(saved.muted,true);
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
    assert.equal(fresh.issue,2);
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
    await press(p,'start');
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
    await press(p,'confirm-rest');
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
    console.log('✓ 草稿、批注、快捷键、咖啡、换稿确认与续玩');
  } finally { await p.close(); }
}

async function main() {
  const browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH || undefined});
  try {
    await interactions(browser);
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
