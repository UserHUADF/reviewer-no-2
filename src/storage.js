(function (root) {
  'use strict';
  const commonJS = typeof module !== 'undefined' && module.exports;
  const E = commonJS ? require('./engine.js') : root.ReviewerEngine;
  const Events = commonJS ? require('./encounters.js') : root.ReviewerEvents;
  const OLD_KEY = 'absurd-journal.reviewer-no-2.v1';
  const KEY = 'absurd-journal.reviewer-no-2.v2';
  const collectibles = new Set(Events.all.flatMap(e => e.choices.map(c => e.id + '/' + c.id)));
  const blankDraft = () => ({ decision: '', comments: [], note: '' });
  const defaults = () => ({ issue: 1, started: false, cover: true, muted: false, unlocked: [], discoveries: [],
    legacySteps: 0, actions: [], draft: blankDraft() });

  function remember(data, state) {
    if (state.ending && !data.unlocked.includes(state.ending)) data.unlocked.push(state.ending);
    for (const event of state.events) {
      const found = event.id + '/' + event.option;
      if (!data.discoveries.includes(found)) data.discoveries.push(found);
    }
  }

  function clean(raw, migrate = false) {
    const data = defaults();
    if (!raw || typeof raw !== 'object') return data;
    data.muted = raw.muted === true;
    if (Array.isArray(raw.unlocked)) {
      data.unlocked = [...new Set(raw.unlocked.filter(k => typeof k === 'string' && Object.hasOwn(E.endings, k)))];
    }
    if (Array.isArray(raw.discoveries)) {
      data.discoveries = [...new Set(raw.discoveries.filter(k => collectibles.has(k)))];
    }
    if (!Number.isSafeInteger(raw.issue) || raw.issue < 1 || raw.issue > 999999) return data;
    data.issue = raw.issue;
    if (raw.started !== true) return data;
    data.started = true;
    data.cover = raw.cover === true;
    let state = E.play(data.issue);
    if (Array.isArray(raw.actions)) {
      const legacy = migrate ? raw.actions.length :
        (Number.isInteger(raw.legacySteps) && raw.legacySteps >= 0 ? raw.legacySteps : 0);
      for (const command of raw.actions.slice(0, E.MAX_ACTIONS)) {
        try {
          const legacySteps = Math.min(data.actions.length + 1, legacy);
          state = E.play(data.issue, [...data.actions, command], legacySteps);
          const entry = { type: command.type };
          if (entry.type === 'submit') {
            entry.decision = command.decision;
            entry.comments = [...command.comments];
            entry.note = command.note;
          }
          if (entry.type === 'choose') {
            entry.event = command.event;
            entry.option = command.option;
          }
          if (entry.type === 'rest' && command.kind !== undefined) entry.kind = command.kind;
          data.actions.push(entry);
          data.legacySteps = legacySteps;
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
    remember(data, state);
    return data;
  }

  function load(getStorage = () => root.localStorage) {
    try {
      const storage = getStorage();
      const current = storage.getItem(KEY);
      const content = current ?? storage.getItem(OLD_KEY);
      if (!content) return { data: defaults() };
      const raw = JSON.parse(content);
      const migrated = current == null;
      const data = clean(raw, migrated);
      const recovered = raw?.started && raw.actions?.length !== data.actions.length;
      return { data, recovered: Boolean(recovered), migrated };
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

  const BACKUP_LIMIT = 64 * 1024;
  const BACKUP_ID = 'absurd-journal.reviewer-no-2';

  function portable(data) {
    return JSON.stringify({ game:BACKUP_ID, version:2, save:clean(data) });
  }

  // 手动导入不可静默截掉坏指令。先完整重放，再让玩家核对期号和进度。
  function fromPortable(text) {
    const invalid = () => { throw new Error('无法识别这份存档'); };
    if (typeof text !== 'string' || text.length > BACKUP_LIMIT) invalid();
    const pack = JSON.parse(text);
    const raw = pack?.save;
    if (pack?.game !== BACKUP_ID || pack.version !== 2 || !raw ||
      !Array.isArray(raw.actions) || raw.actions.length > E.MAX_ACTIONS ||
      !Array.isArray(raw.unlocked) || !Array.isArray(raw.discoveries) ||
      !Array.isArray(raw.draft?.comments)) invalid();
    const safe = clean(raw);
    if (['started','issue','legacySteps','cover','muted'].some(k=>raw[k]!==safe[k]) ||
        ['actions','unlocked','discoveries'].some(k=>raw[k].length!==safe[k].length) ||
        raw.draft.note!==safe.draft.note || raw.draft.decision!==safe.draft.decision ||
        JSON.stringify(raw.draft.comments)!==JSON.stringify(safe.draft.comments)) invalid();
    return safe;
  }

  function combine(current, incoming) {
    const data = clean(incoming);
    data.muted = current.muted;
    for (const key of ['unlocked','discoveries']) {
      data[key] = [...new Set([...current[key], ...data[key]])];
    }
    return data;
  }

  const api = { KEY, OLD_KEY, defaults, blankDraft, clean, remember, load, save,
    BACKUP_LIMIT, portable, fromPortable, combine };
  if (commonJS) module.exports = api;
  else root.ReviewerStorage = api;
})(globalThis);
