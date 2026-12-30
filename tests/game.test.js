'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine.js');
const { papers, byId } = require('../src/papers.js');
const S = require('../src/storage.js');
const { tour, submit, routes } = require('./driver.cjs');
const next = { type: 'next' }, read = { type: 'read' }, rest = { type: 'rest' };

const opening = [next, { type:'choose', event:'kitten', option:'poster' }, next];

test('稿库与抽稿：每期 6 篇互异，含四类稿件，前三期覆盖每篇论文', () => {
  assert.equal(papers.length, 16);
  assert.equal(new Set(papers.map(p => p.code)).size, papers.length);
  assert.equal(new Set([1, 2, 3].flatMap(E.deckFor)).size, papers.length);
  for (let i = 1; i < 401; i++) {
    const deck = E.deckFor(i);
    assert.deepEqual(deck, E.deckFor(i));
    assert.equal(new Set(deck).size, E.COUNT);
    assert.equal(new Set(deck.map(id => byId[id].ideal)).size, 4);
  }
  for (const p of papers) {
    assert.equal(Object.keys(p.comments).length, 4);
    assert.ok(p.reason && p.evidence && p.revised && p.voice);
    assert.ok(Object.values(p.comments).every(c => c.reply && c.text));
  }
});

test('首轮重算与原文录用篇数相符', () => {
  const p = byId.paw;
  assert.match(p.evidence, /30 篇.+10 篇/);
  assert.match(p.comments.key.reply, /90%.+10%/);
  assert.equal((30 * 0.9 + 10 * 0.1) / 40, 0.7);
  assert.equal((10 * 0.9 + 30 * 0.1) / 40, 0.3);
});

test('每个结局都能从相应期开局由正常操作达到且中途可续', () => {
  assert.deepEqual(Object.keys(E.endings).sort(), Object.keys(routes).sort());
  for (const [id, route] of Object.entries(routes)) {
    const { actions, state } = tour(route);
    assert.equal(state.ending, id);
    assert.ok(actions.length <= E.MAX_ACTIONS);
    for (let j = 0; j <= actions.length; j++) {
      const history = actions.slice(0,j);
      const raw = { ...S.defaults(), issue:route.issue || 1, started:true, cover:false, actions:history };
      const restored = S.clean(JSON.parse(JSON.stringify(raw)));
      assert.deepEqual(restored.actions, history);
      assert.deepEqual(E.play(restored.issue, [...restored.actions, ...actions.slice(j)]), state);
    }
  }
});

test('返修隔一篇送回，最后两篇依序清空队列，每篇只返修一次', () => {
  const { state } = tour(routes.loop);
  assert.deepEqual(state.reports.map(r => r.id), ['paw','noodles','paw','chair','noodles','umbrella','chair','chat','umbrella','fan','chat','fan']);
  assert.equal(state.queue.length, 0);
  assert.equal(E.summaryOf(state).finished, 6);
  assert.equal(state.reports.filter(r => r.phase === 'revision').length, 6);
});

test('同一篇稿件因时限和意见不同，能得到不同的作者回复与终审结果', () => {
  const reply = (choice, comment) => E.play(1,[submit(choice,comment),...opening,submit('minor','key'),next]).prior.result;
  const ok = reply('major','key');
  assert.equal(ok.fixed, true);
  assert.match(ok.replies[0].reply, /90%/);
  assert.equal(reply('major','detail').fixed,false);
  assert.match(reply('minor','key').replies[0].reply,/来不及/);
  assert.equal(reply('minor','key').publishable,false);
});

test('只有读过两份附件且救回稿件并有足够声誉时，出现特邀稿', () => {
  const stopAt = s => s.phase === 'invite';
  assert.equal(tour({countRead:1,stopAt}).state.phase,'end');
  assert.equal(tour({countRead:2,style:'accept',stopAt}).state.phase,'end');
  const { state, actions } = tour({countRead:2,stopAt});
  assert.equal(state.phase,'invite');
  assert.equal(E.inviteReady({...state,stats:{ ...state.stats, rep:79 }}),false);
  assert.equal(E.inviteReady({...state,stats:{ ...state.stats, rep:80 }}),true);
  assert.equal(E.inviteReady({...state,repaired:0}),false);
  assert.equal(E.play(1,[...actions,{type:'leave'}]).ending,'gold');
  for (const mentor of Object.keys(E.decisions)) {
    const s = tour({ ...routes.mentor, mentor }).state;
    assert.equal(s.ending,'mentor');
    assert.equal(s.reports.at(-1).decision,mentor);
    assert.ok(s.reports.at(-1).editor);
  }
});

test('附件只计费一次，无茶歇券只准休息一次，预估成本与实际工作量一致', () => {
  const both = submit('major','key','detail');
  const s = E.play(1,[read,both]);
  assert.equal(s.stats.work,E.READ_COST + E.cost(E.play(),both));
  assert.equal(E.canRest(E.play()),false);
  assert.throws(() => E.play(1,[read,read]));
  const paused = E.play(1,[read,rest]);
  assert.equal(paused.stats.work,0);
  assert.equal(paused.stats.rep,52);
  assert.equal(paused.stats.heart,68);
  assert.throws(() => E.play(1,[read,rest,both,...opening,rest]));
  assert.equal(tour({ ...routes.tired, restAt:75 }).state.ending, 'loop');
  const all = tour({ style:'major', countRead:3, restAt:75 }).state;
  assert.equal(all.stats.work,76);
  assert.equal(all.ending,'loop');
});

test('边界：工作量 100 过劳，99 正常。退稿和直接录用都没有返修', () => {
  const s = tour(routes.gold).state;
  assert.equal(E.endingFor({...s,stats:{ ...s.stats, work:99 }}),'gold');
  assert.equal(E.endingFor({...s,stats:{ ...s.stats, work:100 }}),'tired');
  for (const decision of ['accept','reject']) {
    const {state} = tour({style:decision});
    assert.equal(state.reports.length,6);
    assert.ok(state.reports.every(r=>r.phase==='review'));
  }
});

test('拒绝越权步骤、超长批注和无效草稿', () => {
  for (const action of [null, next, rest, {type:'leave'}, {type:'open'}, submit('major'),
    submit('recuse'), submit('major','key','key'), submit('major','key','absurd','detail'),
    submit('minor','__proto__'),submit('mine','key'),{...submit('major','key'),note:'喵'.repeat(101)}]) {
    assert.throws(()=>E.play(1,[action]));
  }
  assert.throws(()=>E.play(0));
  assert.throws(()=>E.play(1,[submit('minor','key'),submit('accept','key')]));
  assert.throws(()=>E.play(1,[submit('minor','key'),...opening,submit('accept','key'),next,submit('major','fixed')]));
  assert.throws(()=>E.play(1,[...tour().actions,next]));
});

test('本地存档容错，不信任存储的分数、未知 ID 和损坏的历史尾部', () => {
  const actions=[read,submit('accept','key'),...opening];
  const raw={...S.defaults(), started:true, stats:{rep:100}, actions:[...actions,null,read],
    draft:{ decision:'major',comments:['key'],note:'草稿' },unlocked:['yes','bogus','yes',null]};
  const clean=S.clean(raw);
  assert.deepEqual(clean.actions,actions);
  assert.equal(clean.stats,undefined);
  assert.deepEqual(clean.draft,S.blankDraft());
  assert.deepEqual(clean.unlocked,['yes']);
  assert.deepEqual(S.clean({...raw,actions}).draft,raw.draft);
  const denied=()=>{ throw new Error('Storage denied'); };
  assert.equal(S.save(raw,denied),false);
  assert.equal(S.load(denied).unavailable,true);
  assert.ok(S.load(()=>({getItem:()=>'{bad'})).recovered);
  const local = new Map();
  const get=()=>({getItem:key=>local.get(key),setItem:(k,v)=>local.set(k,v)});
  assert.equal(S.save(clean,get),true);
  assert.deepEqual(S.load(get).data,clean);
});
