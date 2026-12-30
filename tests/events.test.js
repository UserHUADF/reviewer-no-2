'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../src/engine');
const S = require('../src/storage');
const Events = require('../src/encounters');
const { tour, submit, routes, middleRoutes } = require('./driver.cjs');

const next = { type: 'next' };
const read = { type: 'read' };
const coffee = { type: 'rest', kind:'coffee' };
const nap = { type: 'rest', kind:'nap' };
const choose = (state, option) => ({ type:'choose', event:state.event.id, option });
const scene = (n, route={}) => tour({ ...route, stopAt: s=>s.phase==='encounter' && s.seen===n });

test('每个故事和 63 种回应都能走到，预告与实际变化完全一致', () => {
  const reached = new Set();
  const data = S.defaults();
  function exercise({state,actions}) {
    const ev = state.event;
    const chapter = Events.chapter(ev);
    assert.equal(state.seen,2 * chapter - 1);
    assert.equal(state.events.length,chapter - 1);
    assert.equal(ev.choices.length,3);
    assert.equal(typeof ev.story,'string');
    assert.ok(ev.title && ev.time && ev.place && ev.hint && ev.story);
    assert.equal(new Set(ev.choices.map(c=>c.id)).size,3);
    reached.add(ev.id);
    for (const c of ev.choices) {
      const p = E.eventPreview(state,c.id);
      const cmd = choose(state,c.id);
      const after = E.play(state.issue,[...actions,cmd]);
      assert.equal(after.phase,'outcome');
      assert.equal(after.events.length,chapter);
      assert.equal(after.events.at(-1).reply,c.reply);
      assert.deepEqual(after.events.at(-1).delta,p.delta);
      assert.deepEqual(after.timeline.at(-1).delta,p.delta);
      assert.deepEqual(after.timeline.at(-1).stats,after.stats);
      assert.ok(!c.perk || Events.perks[c.perk]);
      assert.ok(!c.route || E.endings[c.route]);
      for (const key of Object.keys(E.STATS)) {
        assert.equal(after.stats[key]-state.stats[key],p.delta[key]);
        assert.ok(after.stats[key] >= 0 && after.stats[key] <= 100);
      }
      for (const key of Object.keys(Events.perks)) {
        assert.equal(after.perks[key],state.perks[key]+Number(c.perk===key));
      }
      S.remember(data,after);
      S.remember(data,after);
      assert.throws(()=>E.play(state.issue,[...actions,cmd,cmd]));
      const back = E.play(state.issue,[...actions,cmd,next]);
      assert.ok(['review','revision'].includes(back.phase));
    }
    assert.throws(()=>E.play(state.issue,[...actions,next]));
    assert.throws(()=>E.play(state.issue,[...actions,choose(state,'missing')]));
    assert.throws(()=>E.play(state.issue,[...actions,{...choose(state,ev.choices[0].id),event:'unknown'}]));
  }
  for (let issue=1; issue<=6; issue++) {
    exercise(scene(1,{issue}));
    for (const pick of [0,1,2]) {
      const part = scene(5,{issue,picks:[pick,1]});
      exercise(part);
      const ev = part.state.event;
      assert.equal(ev.art,issue+5);
      assert.equal(ev.story,Events.byId[ev.id].story[pick]);
      assert.equal(ev.earlier,Events.all[issue-1].choices[pick].label);
      for (const [index,option] of ev.choices.entries()) {
        const result = Events.reward(ev,option);
        assert.equal(result.echo,index===pick);
        assert.equal(result.delta.mood || 0,(option.delta.mood || 0)+(index===pick?5:0));
      }
    }
    assert.equal(scene(1,{issue:issue+6}).state.event.id,Events.all[issue-1].id);
  }
  for (const [id,route] of Object.entries(middleRoutes)) {
    const part = scene(3,route);
    assert.equal(part.state.event.id,id);
    exercise(part);
  }
  assert.equal(Events.all.length,21);
  assert.equal(reached.size,Events.all.length);
  assert.deepEqual(Events.all.map(e=>e.art).sort((a,b)=>a-b),Array.from({length:21},(_,i)=>i));
  assert.equal(data.discoveries.length,63);
  assert.deepEqual(S.clean({...data,discoveries:[...data.discoveries,'kitten/missing','invalid',null,0]}).discoveries,data.discoveries);
});

test('心情档位影响查阅与盖章，工作量 70 恰好触发额外疲劳', () => {
  const state = E.play();
  const two = submit('major','key','detail');
  for (const [value,level,readPrice,stamp] of [
    [0,'低落',6,16], [34,'低落',6,16], [35,'平静',6,14],
    [74,'平静',6,14], [75,'舒畅',4,12], [100,'舒畅',4,12]
  ]) {
    state.stats.mood = value;
    assert.equal(E.moodFor(value).title, level);
    assert.equal(E.readCost(state),readPrice);
    assert.equal(E.cost(state,two),stamp);
    assert.equal(E.cost({...state,phase:'mentor'}, two),0);
  }
  assert.deepEqual(E.previewDelta(state,{heart:80,mood:25,rep:-88,work:-10}),{rep:-55,heart:35,mood:0,work:0});
  const {state:busy} = tour(routes.tired);
  assert.ok(busy.reports.some(r=>r.busy));
  for (const t of busy.timeline.filter(t=>t.type==='submit')) {
    assert.equal(busy.reports[t.index].busy, t.stats.work>=70);
  }
  const exact = tour(routes.kitten).state;
  assert.equal(exact.stats.work,70);
  assert.equal(exact.reports.at(-1).busy,true);
});

test('调档券、代校券只用一次，至少花一点工作量，休息次数与心情恢复可累计', () => {
  const first = scene(1);
  const open = option=>[...first.actions,choose(first.state,option),next];
  const free = open('poster');
  assert.equal(E.readCost(E.play(1,free)),0);
  const checked = E.play(1,[...free,read]);
  assert.equal(checked.perks.file,0);
  assert.equal(checked.stats.work,first.state.stats.work);
  assert.equal(checked.opened.length,1);
  assert.throws(()=>E.play(1,[...free,read,read]));
  const proof = open('hire');
  const withTicket = E.play(1,[...proof,read,coffee]);
  assert.equal(withTicket.perks.proof,1);
  assert.equal(withTicket.stats.work,0);
  assert.equal(withTicket.stats.mood,first.state.stats.mood+6+8);
  const stamped = E.play(1,[...proof,read,coffee,submit('accept','key')]);
  assert.equal(stamped.stats.work,1);
  assert.equal(stamped.reports.at(-1).bill.proof,3);
  assert.equal(stamped.perks.proof,0);
  const second = scene(1,{issue:2});
  const extra = [...second.actions,choose(second.state,'silent'),next,nap];
  const asleep = E.play(2, extra);
  assert.equal(asleep.stats.mood,100);
  assert.equal(asleep.perks.pause,1);
  assert.equal(asleep.rested,true);
  const twice = E.play(2,[...extra,read,coffee]);
  assert.equal(twice.breakCount,2);
  assert.equal(twice.perks.pause,0);
  assert.equal(E.canRest(twice),false);
  assert.throws(()=>E.play(2,[read,{type:'rest',kind:'unknown'}]));
});

test('过劳和加急稿优先，心情与支线不会截断导师剧情', () => {
  const route = {...routes.kitten,countRead:2};
  assert.equal(tour({...route,open:true}).state.ending,'mentor');
  assert.equal(tour(route).state.ending,'kitten');
  const s = tour(route).state;
  const ending = (patch,route=s.route) => E.endingFor({...s,route,stats:{...s.stats,...patch}});
  assert.equal(ending({work:100}),'tired');
  assert.equal(ending({heart:70,mood:50}),'kitten');
  assert.notEqual(ending({heart:69}),'kitten');
  assert.notEqual(ending({mood:49}),'kitten');
  assert.equal(ending({rep:70,mood:50},'radio'),'radio');
  assert.notEqual(ending({rep:69},'radio'),'radio');
  assert.equal(ending({work:55,mood:90},''),'breeze');
  assert.equal(ending({work:56,mood:90},''),'gold');
  assert.equal(ending({mood:20},''),'thunder');
  assert.equal(ending({mood:21},''),'gold');
  const tired = tour(routes.tired);
  assert.equal(Events.next(E.play(1,tired.actions.slice(0,-1))),null);
});

test('首版存档原样保留，旧指令不插入遭遇，后续按当前规则继续', () => {
  const old = { started:true, issue:1, cover:false, unlocked:['yes'],
    actions:[read,{type:'rest'},submit('major','key'),next],
    draft:{ comments:['key'],decision:'minor',note:'别忘了核实数字' }};
  const map = new Map([[S.OLD_KEY,JSON.stringify(old)]]);
  const get = ()=>({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)});
  const {data,migrated,recovered} = S.load(get);
  assert.ok(migrated && !recovered);
  assert.equal(data.legacySteps,4);
  assert.deepEqual(data.draft,old.draft);
  const first = E.play(1,data.actions,data.legacySteps);
  assert.equal(first.id,'noodles');
  assert.equal(first.events.length,0);
  assert.deepEqual(first.stats,{rep:61,heart:73,work:12,mood:60});
  const more = [...data.actions,submit('reject','detail'),next,submit('accept','fixed'),next,submit('reject','key'),next];
  const middle = E.play(1,more,4);
  assert.equal(middle.phase,'encounter');
  assert.ok(middle.stats.mood!==60);
  const actions = [...more,choose(middle,middle.event.choices[0].id),next,submit('accept','key'),next,submit('accept','key'),next];
  const after = E.play(1,actions,4);
  assert.equal(after.events.length,1);
  assert.equal(after.phase,'review');
  assert.equal(after.seen,5);
  S.save({...data,actions,draft:S.blankDraft()},get);
  assert.equal(S.load(get).migrated,false);
  assert.deepEqual(S.load(get).data.actions,actions);
  assert.deepEqual(JSON.parse(map.get(S.OLD_KEY)),old);
});

test('重选只接受已通关的记录节点，重新提交可还原所有分支和批注', () => {
  assert.throws(()=>E.rewind(1,[read],0));
  for (const route of [...Object.values(routes),{...routes.mentor,restAt:10,restKind:'nap'}]) {
    const { actions } = tour(route);
    const issue = route.issue || 1;
    actions.find(c=>c.type==='submit').note = '批注保留';
    const state = E.play(issue,actions);
    assert.throws(()=>E.rewind(issue,actions,actions.findIndex(a=>a.type==='next')));
    for (const entry of state.timeline) {
      const branch = E.rewind(issue,actions,entry.step);
      assert.deepEqual(branch.actions,actions.slice(0,entry.step));
      if (entry.type==='submit') assert.deepEqual({type:'submit',...branch.draft},actions[entry.step]);
      else assert.deepEqual(branch.draft,S.blankDraft());
      assert.deepEqual(E.play(issue,[...branch.actions,...actions.slice(entry.step)]),state);
    }
  }
});

test('遭遇推满工作量时仍可先休息，只有盖章会触发过劳', () => {
  const { actions, state } = tour({ style:'major',countRead:3,picks:[0,2,0],
    stopAt:s=>s.phase==='outcome' && s.stats.work===100 });
  assert.equal(state.phase,'outcome');
  assert.ok(E.canRest(E.play(1,[...actions,next])));
  assert.equal(E.play(1,[...actions,next,coffee]).stats.work,72);
  const nextPaper = E.play(1,[...actions,next]);
  const stamp = nextPaper.phase==='revision'?submit('reject','open'):submit('reject','key');
  assert.equal(E.play(1,[...actions,next,stamp,next]).ending,'tired');
});
