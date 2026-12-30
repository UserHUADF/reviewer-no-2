(function (root) {
  'use strict';

  const commonJS = typeof module !== 'undefined' && module.exports;
  const { papers, byId, mentor } = commonJS ? require('./papers.js') : root.ReviewerPapers;
  const COUNT = 6;
  const NOTE_LIMIT = 100;
  const MAX_ACTIONS = 40;
  const READ_COST = 6;
  const BREAK = { rep: -3, heart: 3, work: -28 };
  const STATS = { rep: '学术声誉', heart: '良心值', work: '工作量' };
  const decisions = {
    reject: { label: '拒稿', icon: 'cross', cost: 4, tip: '证据基础缺失，需要重新做研究。' },
    major: { label: '大修', icon: 'redo', cost: 12, tip: '现有材料能救，但要重算或改结论。' },
    minor: { label: '小修', icon: 'pen', cost: 8, tip: '核心结论成立，只需修改局部。' },
    accept: { label: '直接录用', icon: 'check', cost: 4, tip: '证据与表述已经吻合。' },
    recuse: { label: '主动回避', icon: 'shield', cost: 0, tip: '申报与作者的关系，交给其他人评审。' }
  };
  const order = ['reject', 'major', 'minor', 'accept'];
  const endings = {
    gold: { art: 0, title: '金牌审稿人', hint: '声誉至少 80，良心值至少 70，别让任何一种极端风格占上风。',
      text: '颁奖词只有一句话：“作者修改后，文章真的变好了。”你把奖章别在胸前，发现背面还印着一个待审稿号。' },
    yes: { art: 1, title: '人形录用章', hint: '初审时直接录用至少 4 篇。',
      text: '作者群里开始流传你的头像，据说投稿前摸一摸就能接收。编辑把你请进办公室，递来一篇由打印机卡纸生成的论文。' },
    no: { art: 2, title: '冷酷退稿机', hint: '初审时拒稿至少 4 篇。',
      text: '编辑部寄来一份终身聘书。你按习惯读了前三行，指出样本量不足，把聘书也退了回去。' },
    loop: { art: 3, title: '返修永动机', hint: '至少让 5 篇初稿返修，记得留出复审的力气。',
      text: '你在邮箱里整理出一部家谱。初稿生出修订稿，修订稿生出逐条回复。那份名叫“最终版”的文件，今天满月了。' },
    cite: { art: 4, title: '自引收藏家', hint: '在 3 份审稿意见中要求作者补引自己的作品。',
      text: '本期参考文献的首字母排序失去了意义。所有名字都是你的。编辑把这本特刊寄给了全世界最关心它的读者，也就是你。' },
    tired: { art: 5, title: '过劳停刊', hint: '盖章时工作量达到 100。哪怕只差最后一篇也一样。',
      text: '你把咖啡倒进了印泥，给自己的额头盖了一个大修。编辑部收走了红笔，批准你先把睡眠补到可以送审的程度。' },
    home: { art: 6, title: '准点下班', hint: '完成本期，保持各种决定相对均衡，暂时没拿到金牌。',
      text: '你准时合上电脑，听见走廊有人说“这位二号还挺像个活人”。你决定把它写进下次职称评审的个人评价里。' },
    mentor: { art: 7, title: '导师，您也有今天', hint: '声誉达到 80，调阅至少 2 份附件，成功救回 1 篇返修稿。下班前留意加急信。' }
  };
  const mentorReplies = {
    recuse: ['编辑部另请了审稿人。', '你如实说明关系，把稿件还给了编辑。23:47，导师终于发来一句新话：“这么晚了，明天再说吧。”'],
    reject: ['稿件退回，手机震动。', '导师发来一句“这位二号，说话怎么跟我一模一样？”你翻出当年的批注，悄悄把手机调成了静音。'],
    major: ['大修通知已送达。', '你把期限设成了下周一早上。23:48，导师小心地问：“周一是指上午，还是周一结束之前？”'],
    minor: ['只改一处。', '导师把“在吗”改成了“明天有空吗”。你盯着这几个字，第一次觉得一轮小修足以改变生活。'],
    accept: ['全文照发，通讯畅通。', '导师凭这篇论文拿到了试点经费。现在全院的研究生都会在 23:47 收到一条自动发送的“在吗”。']
  };

  function assert(valid) {
    if (!valid) throw new RangeError('本期没有这一步操作');
  }

  function shuffled(values, seed) {
    const list = [...values];
    for (let i = list.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(seed / 4294967296 * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  function deckFor(issue) {
    assert(Number.isSafeInteger(issue) && issue >= 1 && issue <= 999999);
    // 前三期即可读完 16 篇。后续每期至少包含四种审稿情形。
    if (issue === 1) return ['paw', 'noodles', 'chair', 'umbrella', 'chat', 'fan'];
    if (issue === 2) return ['alarm', 'printer', 'cake', 'fish', 'moon', 'pigeon'];
    if (issue === 3) return ['melon', 'stairs', 'coffee', 'socks', 'umbrella', 'paw'];
    const pool = shuffled(papers, issue * 7649);
    const picks = order.map(id => pool.find(p => p.ideal === id));
    const bonus = pool.filter(p => !picks.includes(p)).slice(0, COUNT - picks.length);
    return shuffled([...picks, ...bonus], issue * 157).map(p => p.id);
  }

  function newState(issue) {
    const deck = deckFor(issue);
    return {
      issue, deck, seen: 0, phase: 'review', id: deck[0],
      stats: { rep: 55, heart: 65, work: 0 }, opened: [], rested: false,
      queue: [], prior: null, reports: [], repaired: 0, ending: null
    };
  }

  function update(state, changes) {
    const delta = {};
    for (const key of Object.keys(STATS)) {
      const before = state.stats[key];
      state.stats[key] = Math.max(0, Math.min(100, before + (changes[key] || 0)));
      delta[key] = state.stats[key] - before;
    }
    return delta;
  }

  function options(state) {
    const p = byId[state.id];
    if (state.phase !== 'revision') return p.comments;
    return {
      fixed: { text: '修订稿的论据已经能支撑现有结论。' },
      open: { text: '证据缺口仍在，这一版不能刊用。' },
      detail: { text: '保留本轮修改说明，方便核对版本。' },
      self: { text: '最后再引用我一篇文章就好了。' }
    };
  }

  function commentOrder(state) {
    return shuffled(Object.keys(options(state)), (state.issue * 8571 + (byId[state.id].art || 0) * 53 + state.reports.length * 7919));
  }

  function allowed(state) {
    if (state.phase === 'review') return [...order];
    if (state.phase === 'revision') return ['reject', 'accept'];
    if (state.phase === 'mentor') return [...order, 'recuse'];
    return [];
  }

  function cost(state, draft) {
    if (!allowed(state).includes(draft.decision)) return 0;
    if (state.phase === 'mentor') return 0;
    const base = state.phase === 'revision' ? 5 : decisions[draft.decision].cost;
    return base + Math.max(0, draft.comments.length - 1) * 2;
  }

  function validDraft(state, draft, complete = false) {
    if (!draft || !allowed(state).length || !Array.isArray(draft.comments) ||
      typeof draft.note !== 'string' || draft.note.length > NOTE_LIMIT) return false;
    const c = draft.comments;
    if (c.length > 2 || new Set(c).size !== c.length ||
      !c.every(k => typeof k === 'string' && Object.hasOwn(options(state), k))) return false;
    if (!draft.decision && draft.decision !== '') return false;
    if (draft.decision !== '' && !allowed(state).includes(draft.decision)) return false;
    return !complete || Boolean(draft.decision && (c.length || draft.decision === 'recuse'));
  }

  function canRest(state) {
    return ['review', 'revision'].includes(state.phase) && !state.rested && state.stats.work > 0;
  }

  function canRead(state) {
    return state.phase === 'review' && !state.opened.includes(state.id);
  }

  // 作者只能在大修期限内重做核心分析。原始证据缺失时，返修也无法凭空补出数据。
  function response(p, decision, comments) {
    const targeted = comments.includes('key');
    const short = p.ideal === 'major' && decision === 'minor';
    const fixed = (p.ideal === 'minor' || p.ideal === 'major') && targeted && !short;
    const publishable = p.ideal === 'accept' || fixed;
    const replies = comments.map(k => ({
      text: p.comments[k].text,
      reply: (short && k === 'key') ? '小修期限里来不及完成这项分析。我们只补了一句局限，结论暂时没动。' : p.comments[k].reply
    }));
    let summary = p.revised;
    if (!publishable && p.ideal !== 'reject') {
      summary = short && targeted
        ? '本次只改了文字，分析和主要结论与初稿相同。'
        : '作者逐条回复了所提意见，原稿的主要证据和结论没有变化。';
    }
    return { replies, fixed, publishable, summary };
  }

  function review(state, command, report) {
    const p = byId[report.id];
    const { decision, comments } = command;
    const distance = Math.abs(order.indexOf(decision) - order.indexOf(p.ideal));
    const key = comments.includes('key');
    const changing = ['minor', 'major'].includes(decision);
    const result = changing ? response(p, decision, comments) : null;
    const extra = comments.includes('detail');
    const absurd = comments.includes('absurd');
    const self = comments.includes('self');
    const rep = [6, 0, -6, -11][distance] + 3 * key + extra - 3 * absurd - self;
    const heart = [2, 0, -3, -6][distance] + 3 * key + 2 * extra - 7 * absurd - 10 * self;
    const reason = self ? '编辑划掉了强加的自引。'
      : absurd ? '额外要求让作者有点崩溃。'
        : key ? '意见点中了关键。' : '意见涉及细节，还可以更贴近核心证据。';
    const editor = (distance ? '编辑更倾向于「' + decisions[p.ideal].label + '」。' : '处理建议恰当。') + p.reason;
    const title = distance >= 2 ? '主编敲了敲你的门' : distance === 1 ? '分寸差了一点' :
      (self || absurd) ? '决定不错，要求有点多' : key ? '这一笔，圈得准' : '处理方向正确';
    Object.assign(report, {
      title, editor, reason, result, good: distance === 0 && key && !self && !absurd,
      quote: self ? p.comments.self.reply : absurd ? p.comments.absurd.reply : p.voice,
      delta: update(state, { rep, heart, work: cost(state, command) })
    });
    state.seen++;
    if (changing) state.queue.push({ index: state.reports.length, after: Math.min(COUNT, state.seen + 1) });
  }

  function revision(state, command, report) {
    const { decision, comments } = command;
    const { publishable, fixed } = state.prior.result;
    const accept = decision === 'accept';
    const correct = publishable === accept;
    const pointed = comments.includes(publishable ? 'fixed' : 'open');
    const wrong = comments.includes(publishable ? 'open' : 'fixed');
    const self = comments.includes('self');
    const rescued = fixed && accept;
    if (rescued) state.repaired++;
    const verdict = publishable ? '现有证据支持修订稿，可以录用。' : '这次返修仍未解决关键问题，终审应当拒稿。';
    const reason = self ? '临门一脚要求自引，作者记在了心里。' :
      wrong ? '你对证据的评语与材料不符。' : rescued ? '成功救回一篇稿件。' : '本稿已归档，不会再次返修。';
    Object.assign(report, {
      title: correct ? (rescued ? '这轮返修值了' : '终审判断准确') : '再看一眼作者的回信',
      editor: verdict + (publishable ? state.prior.result.summary : byId[report.id].reason),
      reason, good: correct && !wrong && !self, rescued,
      quote: accept ? (publishable ? '已收到录用通知。回复信比原文还长，总算值了。' : '真的可以发吗？我们连自己都有点不放心。')
        : (publishable ? '那上一封信说的“改完就好”是什么意思呢？' : '知道问题在哪儿了，下一次从头好好做。'),
      delta: update(state, {
        rep: (correct ? 4 : -7) + 2 * pointed - 3 * wrong - self,
        heart: (correct ? 2 : -4) + 2 * rescued - 2 * wrong - 10 * self, work: cost(state, command)
      })
    });
  }

  function inviteReady(state) {
    return state.seen === COUNT && !state.queue.length && state.stats.work < 100 &&
      state.stats.rep >= 80 && state.opened.length >= 2 && state.repaired >= 1;
  }

  function summaryOf(state) {
    const first = state.reports.filter(r => r.phase === 'review');
    const count = id => first.filter(r => r.decision === id).length;
    return {
      direct: count('accept'), rejected: count('reject'), changed: count('major') + count('minor'),
      self: state.reports.filter(r => r.comments.includes('self')).length,
      finalAccepts: state.reports.filter(r => r.phase !== 'mentor' && r.decision === 'accept').length,
      finished: state.reports.filter(r => r.phase !== 'mentor' && ['reject', 'accept'].includes(r.decision)).length
    };
  }

  function endingFor(state) {
    const x = summaryOf(state);
    if (state.stats.work >= 100) return 'tired';
    if (state.reports.at(-1)?.phase === 'mentor') return 'mentor';
    if (x.self >= 3) return 'cite';
    if (x.direct >= 4) return 'yes';
    if (x.rejected >= 4) return 'no';
    if (x.changed >= 5) return 'loop';
    if (state.stats.rep >= 80 && state.stats.heart >= 70) return 'gold';
    return 'home';
  }

  function finish(state) {
    state.ending = endingFor(state);
    state.phase = 'end';
    state.id = null;
    state.prior = null;
  }

  function advance(state) {
    state.prior = null;
    if (state.stats.work === 100) finish(state);
    else if (state.queue[0]?.after <= state.seen) {
      state.prior = state.reports[state.queue.shift().index];
      state.phase = 'revision';
      state.id = state.prior.id;
    } else if (state.seen < COUNT) {
      state.id = state.deck[state.seen];
      state.phase = 'review';
    } else if (inviteReady(state)) {
      state.phase = 'invite';
      state.id = mentor.id;
    } else finish(state);
  }

  function submit(state, command) {
    assert(validDraft(state, command, true));
    const { id, phase } = state;
    const { decision, comments, note } = command;
    const report = { id, phase, decision, comments: [...comments], note: note.trim(),
      remarks: comments.map(c => options(state)[c].text) };
    if (phase === 'mentor') {
      const [title, editor] = mentorReplies[decision];
      const honest = decision === 'recuse';
      Object.assign(report, { title, editor, good: honest,
        delta: update(state, { rep: honest ? 5 : -3, heart: honest ? 6 : -5 }) });
      state.reports.push(report);
      finish(state);
      return;
    }
    if (phase === 'revision') revision(state, command, report);
    else review(state, command, report);
    state.reports.push(report);
    state.phase = 'receipt';
  }

  // 只持久化指令；收据、返修队列和解锁判定全部在本地按同一规则重建。
  function act(state, action) {
    assert(action && typeof action === 'object' && !Array.isArray(action));
    switch (action.type) {
      case 'read':
        assert(canRead(state));
        state.opened.push(state.id);
        update(state, { work: READ_COST });
        break;
      case 'rest':
        assert(canRest(state));
        update(state, BREAK);
        state.rested = true;
        break;
      case 'submit':
        submit(state, action);
        break;
      case 'next':
        assert(state.phase === 'receipt');
        advance(state);
        break;
      case 'open':
        assert(state.phase === 'invite');
        state.phase = 'mentor';
        break;
      case 'leave':
        assert(state.phase === 'invite');
        finish(state);
        break;
      default: throw new RangeError('无法识别这条审稿记录');
    }
  }

  function play(issue = 1, actions = []) {
    assert(Array.isArray(actions) && actions.length <= MAX_ACTIONS);
    const state = newState(issue);
    for (const action of actions) act(state, action);
    return state;
  }

  const api = {
    STATS, COUNT, NOTE_LIMIT, MAX_ACTIONS, READ_COST, BREAK, decisions, endings,
    deckFor, play, canRead, canRest, options, commentOrder, allowed, cost, validDraft,
    inviteReady, summaryOf, endingFor
  };
  if (commonJS) module.exports = api;
  else root.ReviewerEngine = api;
})(globalThis);
