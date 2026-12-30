'use strict';
const E = require('../src/engine');
const { byId } = require('../src/papers');

function submit(decision, ...comments) {
  return { type: 'submit', decision, comments, note: '' };
}

function best(state) {
  if (state.phase === 'revision') {
    return state.prior.result.publishable ? submit('accept', 'fixed') : submit('reject', 'open');
  }
  return submit(byId[state.id].ideal, 'key');
}

// 所有路线只发出界面可用的指令，浏览器与单元测试共用。
function tour({ issue = 1, style = 'best', countRead = 0, restAt = Infinity, restKind,
  picks = [1,1,1], open = false, mentor = 'recuse', stopAt = () => false } = {}) {
  const actions = [];
  let state = E.play(issue);
  const send = cmd => { actions.push(cmd); state = E.play(issue, actions); };
  while (state.phase !== 'end' && !stopAt(state)) {
    if (state.phase === 'receipt' || state.phase === 'outcome') send({ type: 'next' });
    else if (state.phase === 'encounter') {
      const pick = picks[state.events.length] ?? 1;
      const option = typeof pick === 'string' ? pick : state.event.choices[pick].id;
      send({ type:'choose', event:state.event.id, option });
    }
    else if (state.phase === 'invite') send({ type: open ? 'open' : 'leave' });
    else if (state.phase === 'mentor') send(mentor === 'recuse' ? submit('recuse') : submit(mentor, 'key'));
    else if (state.stats.work >= restAt && E.canRest(state)) send(restKind ? { type:'rest', kind:restKind } : { type:'rest' });
    else if (E.canRead(state) && state.opened.length < countRead) send({ type: 'read' });
    else if (state.phase === 'revision' || style === 'best') send(best(state));
    else if (typeof style === 'function') send(style(state));
    else if (style === 'self') send(submit('reject', 'self'));
    else if (style === 'average') send(submit(['accept','reject','minor'][state.seen % 3], 'detail'));
    else send(submit(style, 'key'));
  }
  return { state, actions };
}

const routes = {
  gold: {}, yes: { style: 'accept' }, no: { style: 'reject' },
  loop: { style: 'minor' }, cite: { style: 'self' }, tired: { style: 'major', countRead: 6 },
  home: { style: 'average' }, mentor: { countRead: 2, open: true },
  kitten: { picks:[0,1,0] }, radio: { issue:2, picks:[0,1,0] },
  breeze: { picks:[1,0,1] },
  thunder: { style:s => submit(['accept','reject','reject','accept','accept','reject'][s.seen], 'detail'), picks:[1,0,1] }
};
const middleRoutes = {
  mirror: routes.cite,
  machine: { style:()=>submit('major','absurd') },
  rain: { style:s=>submit(s.seen===0?'accept':'reject',s.seen===0?'self':'detail') },
  alarm: routes.tired,
  bouquet: routes.yes,
  plane: routes.no,
  scroll: routes.loop,
  drawer: { style:'average', countRead:2 },
  split: routes.home
};

module.exports = { submit, best, tour, routes, middleRoutes };
