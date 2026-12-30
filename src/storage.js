(function (root) {
  'use strict';
  const commonJS = typeof module !== 'undefined' && module.exports;
  const E = commonJS ? require('./engine.js') : root.ReviewerEngine;
  const KEY = 'absurd-journal.reviewer-no-2.v1';
  const blankDraft = () => ({ decision: '', comments: [], note: '' });
  const defaults = () => ({ issue: 1, started: false, cover: true, muted: false, unlocked: [], actions: [], draft: blankDraft() });

  function clean(raw) {
    const data = defaults();
    if (!raw || typeof raw !== 'object') return data;
    data.muted = raw.muted === true;
    if (Array.isArray(raw.unlocked)) {
      data.unlocked = [...new Set(raw.unlocked.filter(k => typeof k === 'string' && Object.hasOwn(E.endings, k)))];
    }
    if (!Number.isSafeInteger(raw.issue) || raw.issue < 1 || raw.issue > 999999) return data;
    data.issue = raw.issue;
    if (raw.started !== true) return data;
    data.started = true;
    data.cover = raw.cover === true;
    let state = E.play(data.issue);
    if (Array.isArray(raw.actions)) {
      for (const command of raw.actions.slice(0, E.MAX_ACTIONS)) {
        try {
          state = E.play(data.issue, [...data.actions, command]);
          const entry = { type: command.type };
          if (entry.type === 'submit') {
            entry.decision = command.decision;
            entry.comments = [...command.comments];
            entry.note = command.note;
          }
          data.actions.push(entry);
        } catch {
          // 即使记录最后一条指令损坏，也可从上一张回执继续。
          break;
        }
      }
    }
    if (E.validDraft(state, raw.draft) && data.actions.length === raw.actions?.length) {
      const { decision, comments, note } = raw.draft;
      data.draft = { decision, comments: [...comments], note };
    }
    if (state.ending && !data.unlocked.includes(state.ending)) data.unlocked.push(state.ending);
    return data;
  }

  function load(getStorage = () => root.localStorage) {
    try {
      const content = getStorage().getItem(KEY);
      if (!content) return { data: defaults() };
      const raw = JSON.parse(content);
      const data = clean(raw);
      const recovered = raw?.started && raw.actions?.length !== data.actions.length;
      return { data, recovered: Boolean(recovered) };
    } catch (error) {
      return { data: defaults(), unavailable: !(error instanceof SyntaxError), recovered: error instanceof SyntaxError };
    }
  }

  function save(data, getStorage = () => root.localStorage) {
    try {
      getStorage().setItem(KEY, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  }

  const api = { KEY, defaults, blankDraft, clean, load, save };
  if (commonJS) module.exports = api;
  else root.ReviewerStorage = api;
})(globalThis);
