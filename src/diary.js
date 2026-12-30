(function (root) {
  'use strict';
  const commonJS = typeof module !== 'undefined' && module.exports;
  const E = commonJS ? require('./engine.js') : root.ReviewerEngine;
  const { byId } = commonJS ? require('./papers.js') : root.ReviewerPapers;

  // 黑猫只在自己的手记里吐槽。编辑的判定和作者回信仍由审稿规则决定。
  const thoughts = {
    paw: '声明一下，我踩键盘从来不看期刊分区。',
    noodles: '等电梯的工夫，我把这篇看完了。面也泡过了。',
    umbrella: '来上班时没带伞。希望这篇论文真的说对了。',
    chair: '我去接了杯水，回来发现自己的座位被一本统计学占了。',
    coffee: '今天第三杯了。到现在我写得最快的还是咖啡订单。',
    alarm: '第八个闹钟是主编，没法按掉。',
    socks: '我有四只脚。这个问题给我的困扰是普通读者的两倍。',
    printer: '我盯着作者的进度条看了一会儿，似乎也没变快。',
    melon: '声明利益相关。我想参加盲测，负责吃。',
    chat: '给主编的消息已经打好了。末尾那个点，我删了三次。',
    pigeon: '鸽子靠近的时候，我也在做观察。隔着玻璃的那种。',
    fan: '我把风扇关了。丢了那张票，连版面费都报不了。',
    moon: '看完我下意识查了下今晚的月相，和账户余额。',
    cake: '下次组会，能不能把切蛋糕安排在“我再补充两点”之前？',
    fish: '我在鱼缸前坐了半小时。现在不知道是谁在观察谁。',
    stairs: '刚才在拐角和主编左右谦让了三个来回。'
  };

  function reflection(state, entry) {
    if (entry.legacy) return '旧版记录保留原评分，心情从 60 开始。';
    if (entry.type === 'rest') return E.breaks[entry.kind].quote;
    if (entry.type === 'read') return entry.delta.work ? '原始记录已经摊开了。先看数字，再读结论。' : '调档券交给了馆员，这回少跑一趟。';
    if (entry.type === 'choose') return state.events[entry.index].reply;
    if (entry.type !== 'submit') return '';
    const r = state.reports[entry.index];
    if (r.phase === 'mentor') return r.decision === 'recuse'
      ? '有些意见，我得换个身份再说。' : '真轮到我回那句“在吗”了。';
    if (entry.stats.work === 100) return '刚想在结论上画个圈，低头发现手里拿的是勺子。';
    if (r.comments.includes('self')) {
      const n = state.reports.slice(0,entry.index+1).filter(t=>t.comments.includes('self')).length;
      return ['引一篇自己的论文，应该看不出我是谁吧？','又加了一篇。匿名审稿的“匿”字已经有点淡了。',
        '第三篇。再这样下去，参考文献就能自动生成我的简历了。'][n-1] || '作者已经学会照着我的主页填参考文献了。';
    }
    if (r.phase === 'revision') {
      if (r.rescued) return '划掉的那句结论终于站得住了。原来大修真的可以有用。';
      if (!r.good) return '我还是应该先读完逐条回复。';
      return r.decision === 'accept' ? '今天终于给“最终版”这三个字盖了个章。' : '有些地方，换个说法也补不上证据。';
    }
    if (r.comments.includes('absurd')) return '刚刚笑出了声。等等，当年让我补实验的那个人是不是也在笑？';
    if (entry.stats.mood < 35 && entry.stats.mood - entry.delta.mood >= 35) return '开始对着标点生气了。要不趴桌上眯一会儿？';
    if (r.busy && entry.stats.work - entry.delta.work < 70) return '我给一封催稿信回复了“同意录用”。该歇歇了。';
    return thoughts[r.id];
  }

  function point(state,index) {
    const records = state.timeline.filter(e=>e.delta);
    const entry = records[index-1];
    if (!entry) return { serial:0, name:'开始值班', mood:E.INITIAL.mood, change:0, line:'红笔有墨，咖啡还热。今天打算做个好人。' };
    const name = entry.type === 'choose' ? state.events[entry.index].title :
      entry.type === 'read' ? '调阅附件 · ' + byId[entry.id].title :
      entry.type === 'rest' ? E.breaks[entry.kind].label :
      (state.reports[entry.index].phase === 'revision' ? '复审 · ' : '') + byId[entry.id].title;
    return { serial:state.timeline.indexOf(entry)+1, name, mood:entry.stats.mood,
      change:entry.delta.mood, line:reflection(state,entry) };
  }

  function feedback(state) {
    const e = state.timeline.at(-1);
    if (!e || e.legacy || e.type !== 'submit') return null;
    const r = state.reports[e.index];
    const band = E.moodFor(e.stats.mood);
    const crossed = E.moodFor(e.stats.mood - e.delta.mood) !== band;
    const busy = r.busy && e.stats.work - e.delta.work < 70;
    const special = e.index === 0 || r.comments.includes('absurd') || r.comments.includes('self') ||
      (r.rescued && state.repaired === 1) || e.stats.work === 100;
    if (!(crossed || special || busy)) return null;
    const line = crossed && e.stats.work < 100 ? band.text : reflection(state,e);
    return { band, line, crossed };
  }

  const api = { point, feedback, reflection };
  if (commonJS) module.exports = api;
  else root.ReviewerDiary = api;
})(globalThis);
