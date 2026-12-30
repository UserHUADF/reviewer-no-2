'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine');
const S = require('../src/storage');
const Diary = require('../src/diary');
const { tour, submit, routes } = require('./driver.cjs');

test('手记能追溯每篇初稿、附件、返修和遭遇，与当时的心情相符', () => {
  const visited = new Set();
  const all = [...Object.values(routes), ...[1,2,3].map(issue=>({issue,countRead:6,restAt:45,open:true}))];
  for (const route of all) {
    const {state,actions} = tour(route);
    const rows = state.timeline.filter(e=>e.delta);
    assert.equal(Diary.point(state,0).mood,E.INITIAL.mood);
    rows.forEach((entry,i)=>{
      const p = Diary.point(state,i+1);
      assert.ok(p.line && p.name);
      assert.equal(p.mood,entry.stats.mood);
      assert.equal(p.change,entry.delta.mood);
      const previous = E.play(state.issue,actions.slice(0,entry.step+1));
      assert.deepEqual(Diary.point(previous,i+1), p);
      if (entry.type==='submit' && state.reports[entry.index].phase==='review') visited.add(entry.id);
      if (entry.type==='submit' && i===0) assert.ok(Diary.feedback(previous).line);
    });
  }
  assert.equal(visited.size,16);
});

test('本地备份在游戏中途、结局和新一期均可还原，合并收藏，保留本机音效设置', () => {
  const existing = {...S.defaults(),muted:true,unlocked:['cite'],discoveries:['kitten/poster']};
  const data = S.defaults();
  for (const route of Object.values(routes)) {
    const {state,actions} = tour(route);
    S.remember(data,state);
    data.issue = state.issue;
    data.started = true;
    data.cover = false;
    for (let i=0;i<=actions.length;i++) {
      data.actions = actions.slice(0,i);
      const json = S.portable(data);
      assert.ok(Buffer.byteLength(json)<S.BACKUP_LIMIT);
      assert.deepEqual(S.fromPortable(json),data);
    }
  }
  const draft = {...S.defaults(),started:true,cover:false,
    draft:{decision:'major',comments:['key'],note:'一本存档\n</textarea>🐾'}};
  const parsed = S.fromPortable(S.portable(draft));
  assert.deepEqual(parsed,draft);
  assert.deepEqual(S.fromPortable(S.portable(S.defaults())),S.defaults());
  const kitten = tour(routes.kitten);
  const incoming = S.clean({...S.defaults(),started:true,actions:kitten.actions});
  const merged = S.combine(existing,incoming);
  assert.deepEqual(merged.unlocked,['cite','kitten']);
  assert.ok(merged.discoveries.includes('kitten/poster') && merged.discoveries.includes('kitten/basket'));
  assert.equal(merged.muted,true);
  assert.deepEqual(merged.actions,kitten.actions);
  assert.deepEqual(existing.unlocked,['cite']);
  assert.deepEqual(incoming.unlocked,['kitten']);
});

test('拒绝无关 JSON、错误版本、损坏尾部、超长批注和畸形存档', () => {
  const pack = JSON.parse(S.portable({...S.defaults(),started:true,actions:[{type:'read'}]}));
  for (const text of ['','{','null','[]','x'.repeat(S.BACKUP_LIMIT+1),
    JSON.stringify({...pack,version:3}),JSON.stringify({...pack,game:'another-game'})]) {
    assert.throws(()=>S.fromPortable(text));
  }
  for (const patch of [{draft:null},{draft:{...S.blankDraft(),note:'字'.repeat(101)}},
    {issue:-7},{actions:[{type:'read'},{type:'read'}]},{actions:[null]},{legacySteps:77},
    {discoveries:['kitten/missing']},{unlocked:['constructor']},{unlocked:['yes','yes']}]) {
    assert.throws(()=>S.fromPortable(JSON.stringify({...pack,save:{...pack.save,...patch}})));
  }
});

test('多期随机操作可在上限内完成，账目及时间线始终一致', () => {
  let seed = 20261230;
  const sample = values => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return values[Math.floor(seed / 4294967296 * values.length)];
  };
  const phases = new Set();
  for (let issue = 1; issue <= 400; issue++) {
    const actions = [];
    let s = E.play(issue);
    while (s.phase!=='end') {
      phases.add(s.phase);
      let action;
      if (['receipt','outcome'].includes(s.phase)) action={type:'next'};
      else if (s.phase==='invite') action={type:sample(['open','leave'])};
      else if (s.phase==='encounter') action={type:'choose',event:s.event.id,option:sample(s.event.choices).id};
      else if (E.canRest(s)&&sample([true,false,false,false])) action={type:'rest',kind:sample(['nap','coffee'])};
      else if (E.canRead(s)&&sample([true,false])) action={type:'read'};
      else {
        const options = E.commentOrder(s);
        const one = sample(options);
        const comments = [one];
        if (sample([true,false])) comments.push(sample(options.filter(c=>c!==one)));
        action = submit(sample(E.allowed(s)),...comments);
      }
      actions.push(action);
      const after = E.play(issue,actions);
      if (action.type==='submit') {
        assert.equal(after.stats.work, Math.min(100,s.stats.work + E.cost(s,action)));
      }
      for (const n of Object.values(after.stats)) assert.ok(n>=0 && n<=100 && Number.isInteger(n));
      for (const n of Object.values(after.perks)) assert.ok(n>=0);
      s = after;
    }
    assert.ok(s.ending && actions.length<=E.MAX_ACTIONS);
    assert.ok(s.events.length<=3);
    assert.deepEqual(s.timeline.at(-1).stats,s.stats);
    if (s.ending!=='tired') {
      assert.equal(s.events.length,3);
      assert.equal(E.summaryOf(s).finished,6);
    }
    const check = S.clean({...S.defaults(),issue,started:true,actions});
    assert.deepEqual(check.actions,actions);
    assert.deepEqual(check.unlocked,[s.ending]);
  }
  for (const p of ['review','revision','encounter','outcome','receipt']) assert.ok(phases.has(p));
});
