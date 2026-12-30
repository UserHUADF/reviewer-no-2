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
function tour({ issue = 1, style = 'best', countRead = 0, restAt = Infinity,
  open = false, mentor = 'recuse', stopAt = () => false } = {}) {
  const actions = [];
  let state = E.play(issue);
  const send = cmd => { actions.push(cmd); state = E.play(issue, actions); };
  while (state.phase !== 'end' && !stopAt(state)) {
    if (state.phase === 'receipt') send({ type: 'next' });
    else if (state.phase === 'invite') send({ type: open ? 'open' : 'leave' });
    else if (state.phase === 'mentor') send(mentor === 'recuse' ? submit('recuse') : submit(mentor, 'key'));
    else if (state.stats.work >= restAt && E.canRest(state)) send({ type: 'rest' });
    else if (E.canRead(state) && state.opened.length < countRead) send({ type: 'read' });
    else if (state.phase === 'revision' || style === 'best') send(best(state));
    else if (style === 'self') send(submit('reject', 'self'));
    else if (style === 'average') send(submit(['accept','reject','minor'][state.seen % 3], 'detail'));
    else send(submit(style, 'key'));
  }
  return { state, actions };
}

const routes = {
  gold: {}, yes: { style: 'accept' }, no: { style: 'reject' },
  loop: { style: 'minor' }, cite: { style: 'self' }, tired: { style: 'major', countRead: 6 },
  home: { style: 'average' }, mentor: { countRead: 2, open: true }
};
module.exports = { submit, best, tour, routes };
