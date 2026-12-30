(function (root) {
  'use strict';
  const { icon, mark } = root.ReviewerIcons;
  const { byId } = root.ReviewerPapers;
  const E = root.ReviewerEngine;
  const { STATS, COUNT, NOTE_LIMIT, READ_COST, decisions, endings } = E;
  const countEndings = Object.keys(endings).length;
  const statIcons = { rep: 'medal', heart: 'heart', work: 'stack' };
  const esc = value => String(value).replace(/[&<>"']/g,
    char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const pad = n => String(n).padStart(2, '0');
  const signed = n => (n > 0 ? '+' : '') + n;
  const titleFor = (id, revision) => revision && id === 'accept' ? '录用' : decisions[id].label;
  const news = [
    '本刊平均审稿周期已从 90 天缩短至 89 个工作日。',
    '来信请勿称呼“尊敬的匿名老师张教授”。',
    '编辑部提醒：“见附件”中的附件也需要上传。',
    '昨晚一篇稿件自行撤回。监控显示，猫还在键盘上。',
    '本期征稿方向为拖延症研究，截稿日期另行通知。',
    '今日收到第 27 份“最终版”。编辑决定从头开始编号。'
  ];
  const quips = ['先说好，我只看证据。', '谁把我列为通讯作者了？', '我踩的是退格键。', '稿费能换成小鱼干吗？'];
  // 每幅手绘图的白边略有差异。按原画坐标定位，避免相邻图案露出。
  const frames = [
    [0,0,417], [407,0,417], [820,0,417],
    [0,414,418], [421,415,413], [832,411,420],
    [-18,821,410], [391,818,436], [825,815,425]
  ];
  function portrait(i, extra = '') {
    const [x,y,size] = frames[i];
    const pc = n => n * 100 / (1254 - size);
    return `<span class="portrait ${extra}" aria-hidden="true" style="--x:${pc(x)}%;--y:${pc(y)}%;background-size:${125400 / size}%"></span>`;
  }
  const figure = p => `<span class="figure" aria-hidden="true" style="--x:${p.art % 4 * 100 / 3}%;--y:${Math.floor(p.art / 4) * 100 / 3}%"></span>`;
  const switchButton = muted => `<button class="icon-button" data-do="sound" aria-label="${muted ? '开启音效' : '关闭音效'}" title="${muted ? '开启音效' : '关闭音效'}">${icon(muted ? 'mute' : 'sound')}</button>`;
  const archiveCount = data => `<span class="count">${data.unlocked.length} / ${countEndings}</span>`;
  const eyebrow = label => `<div class="eyebrow"><i></i>${label}<i></i></div>`;
  const primary = (action, label, glyph = 'arrow') =>
    `<button data-do="${action}" class="primary">${label}${glyph ? icon(glyph) : ''}</button>`;

  function header(data, cover) {
    const brand = `${mark}<span class="nameplate">荒诞学报</span>`;
    return `<header class="mast">
      <div class="imprint">${cover ? `<span class="brand">${brand}</span>` :
        `<button class="brand" data-do="cover" title="返回封面">${brand}</button>`}
        <span class="mast-note">${cover ? 'JOURNAL OF<br>ABSURD STUDIES' : '审稿人二号'}</span>
      </div>
      <nav aria-label="游戏菜单">${!cover ? `
        <button class="nav-text" data-do="journal">${icon('journal')}<span>审稿记录</span></button>
        <button class="nav-text" data-do="guide">${icon('help')}<span>指南</span></button>` : ''}
        ${switchButton(data.muted)}
        <button class="icon-button" data-do="settings" aria-label="设置" title="设置">${icon('settings')}</button>
      </nav>
    </header>`;
  }

  function cover(state, data, newsIndex) {
    const active = data.started && state.phase !== 'end';
    const label = active ? '继续审稿' : data.started ? '开启新一期' : '开始审稿';
    return `<main class="front">
      <div class="intro">
        <div class="overline"><span></span> REVIEWER NO. 2</div>
        <h1 tabindex="-1" aria-label="审稿人二号">审稿人<span class="seal">二号</span></h1>
        <p class="tagline">这一次，轮到你说<em>「建议大修」<svg viewBox="0 0 146 13" aria-hidden="true" preserveAspectRatio="none"><path d="M4 8C38 0 118 0 143 6C108 4 39 5 4 11ZM33 11q45-5 100-2-54-1-100 4Z" fill="currentColor"/></svg></em>。</p>
        <div class="front-actions">
          <button class="primary enter" data-do="start">${icon('stamp')}<span>${label}</span>${icon('arrow')}</button>
          <div class="front-links">
            <button data-do="guide">${icon('book')}审稿指南</button><i></i>
            <button data-do="album">${icon('trophy')}结局图鉴 ${archiveCount(data)}</button>
          </div>
          ${data.started ? `<button class="resume-detail" data-do="${active ? 'new' : 'resume'}">${active ?
            `第 ${pad(data.issue)} 期 · 已初审 ${state.seen}/${COUNT} &nbsp; | &nbsp; 换一批稿件` : '查看上期结局'}${icon('right')}</button>` : ''}
        </div>
      </div>
      <button class="hero" data-do="cat" aria-label="戳一戳黑猫审稿人">
        <img src="assets/cover.webp" alt="戴圆眼镜的黑猫手握红铅笔，在堆成山的稿件旁审稿" width="1254" height="1254" draggable="false" fetchpriority="high">
        <span class="bubble" hidden></span>
      </button>
    </main>
    <footer class="news">
      <strong>${icon('notice')}编辑部快讯</strong>
      <p id="news" aria-live="polite">${news[newsIndex]}</p>
      <button class="news-next" aria-label="下一条快讯" data-do="news">${icon('redo')}</button>
      <div class="edition"><span>VOL. 02 &nbsp; / &nbsp; NO. ${pad(data.issue)}</span><i aria-hidden="true"></i></div>
    </footer>`;
  }

  function stats(state, compact = false) {
    return `<div class="measures${compact ? ' compact' : ''}">${Object.entries(STATS).map(([key, label]) => {
      const n = state.stats[key];
      return `<div class="measure ${key}${key === 'work' && n >= 80 ? ' danger' : ''}">
        ${icon(statIcons[key])}<span>${label}</span><b>${n}</b>
        <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="width:${n}%"></i></div>
      </div>`;
    }).join('')}</div>`;
  }

  function deskHeader(state) {
    const revision = state.phase === 'revision';
    const index = Math.min(COUNT, state.seen + (state.phase === 'review' ? 1 : 0));
    const progress = state.phase === 'mentor' ? '特邀来稿' : revision ? '复审稿件' : '本期稿件';
    return `<div class="status-strip">
      <div class="progress"><span>${progress}</span><b>${pad(index)}</b><small>/ ${pad(COUNT)}</small>
        <div class="ticks" aria-hidden="true">${state.deck.map((_, i) => `<i class="${i < state.seen ? 'done' : i < index ? 'here' : ''}"></i>`).join('')}</div>
      </div>
      ${stats(state)}
      ${state.phase === 'mentor' ? `<span class="special">${icon('mail')}加急</span>` :
      `<button class="coffee" data-do="rest" ${E.canRest(state) ? '' : 'disabled'} title="每期一次，工作量 −28，声誉 −3，良心 +3">${icon('cup')}<span>${state.rested ? '已休息' : '喝咖啡'}</span></button>`}
    </div>`;
  }

  function manuscript(state) {
    const p = byId[state.id];
    const revision = state.phase === 'revision';
    const special = state.phase === 'mentor';
    const read = state.opened.includes(p.id);
    return `<article class="sheet manuscript">
      <div class="paper-top"><span>${special ? '加急稿' : revision ? '返修稿' : '初审稿'}</span>
        <b>${p.field}</b><small>${p.code}${revision ? ' · R1' : ''}</small></div>
      <h1 tabindex="-1">${p.title}</h1>
      ${revision ? replyLetter(state) :
        `<div class="article-text">
          ${special ? portrait(7, 'inline-mentor') : figure(p)}
          <p><b>摘要</b>${p.abstract}</p>
          <p><b>方法</b>${p.methods}</p>
        </div>
        ${special || read ? `<div class="attachment open">
          <strong>${icon(special ? 'mail' : 'clip')}${special ? '未匿名的附件' : '原始记录'}</strong><p>${p.evidence}</p>
        </div>` :
        `<button data-do="read" class="attachment">${icon('clip')}<span>查阅原始记录</span><small>工作量 +${READ_COST}</small>${icon('right')}</button>`}`}
      <div class="paper-tail"><span>荒诞学报</span><i></i><span>${special ? '特邀评审' : '双盲评审'} · ${pad(state.issue)}</span></div>
    </article>`;
  }

  function replyLetter(state) {
    const { decision, result, note } = state.prior;
    return `<div class="reply-letter"><div class="reply-head">${icon('mail')}作者回复<span>上轮建议 · ${decisions[decision].label}</span></div>
      ${result.replies.map(r => `<div class="exchange"><p>${icon('pen')}${r.text}</p><p>${r.reply}</p></div>`).join('')}
      ${note ? `<p class="extra-note">上轮手写批注　${esc(note)}</p>` : ''}
      <p class="revision-summary"><b>修订说明</b>${result.summary}</p>
      <button class="link-button" data-do="original">${icon('files')}对照初稿${icon('right')}</button>
    </div>`;
  }

  function draftStatus(state, draft) {
    const revision = state.phase === 'revision';
    const special = state.phase === 'mentor';
    const cost = E.cost(state, draft);
    const ready = E.validDraft(state, draft, true);
    const overload = state.stats.work + cost >= 100 && draft.decision && !special;
    const hint = !draft.comments.length && draft.decision !== 'recuse' ? '请选择至少一条意见' :
      !draft.decision ? '请选择处理建议' :
        draft.decision === 'recuse' ? '交由其他审稿人处理' :
        special ? '本次决定将写入结局' : overload ? '盖章后将触发过劳' :
          revision ? '终审后直接归档' : ['major','minor'].includes(draft.decision) ? '作者将提交返修稿' : '本稿将直接归档';
    return { ready, overload, hint, cost };
  }

  function form(state, draft) {
    const revision = state.phase === 'revision';
    const special = state.phase === 'mentor';
    const opts = E.options(state);
    const verdicts = E.allowed(state).filter(d => d !== 'recuse');
    const status = draftStatus(state, draft);
    return `<section class="report" aria-label="填写审稿意见">
      <div class="section-title"><h2>${icon('pen')}审稿意见</h2><span>选 1–2 条 <b id="selected-count">${draft.comments.length} / 2</b></span></div>
      <div class="comments">${E.commentOrder(state).map((id, i) =>
        `<button data-do="comment" data-key="${id}" aria-pressed="${draft.comments.includes(id)}" aria-keyshortcuts="${i + 1}">
          <i>${icon('tick')}</i><span>${opts[id].text}</span><kbd>${i + 1}</kbd></button>`).join('')}</div>
      <details class="note" ${draft.note ? 'open' : ''}>
        <summary>${icon('plus')}补充手写批注<span>选填</span>${icon('down')}</summary>
        <div><textarea id="note" aria-label="补充手写批注" placeholder="还有什么想对作者说的？" maxlength="${NOTE_LIMIT}" rows="2">${esc(draft.note)}</textarea>
        <small><span id="note-length">${draft.note.length}</span> / ${NOTE_LIMIT}　仅作留档，不计分</small></div>
      </details>
      <div class="decision-block">
        <div class="section-title"><h2>${icon('stamp')}${revision ? '终审决定' : '处理建议'}</h2>
          <span>${revision ? '本轮不再返修' : special ? '特别来稿' : '单选'}</span>
        </div>
        <div class="decisions ${revision ? 'final-round' : ''}">${verdicts.map((id, i) => {
          const d = decisions[id];
          return `<button data-do="decide" data-key="${id}" title="${d.tip}" aria-pressed="${draft.decision === id}" aria-keyshortcuts="${'ASDF'[i]}">
            ${icon(d.icon)}${titleFor(id,revision)}</button>`;
        }).join('')}</div>
        ${special ? `<button class="recuse" data-do="decide" data-key="recuse" aria-pressed="${draft.decision === 'recuse'}">${icon('shield')}申报师生关系，主动回避</button>` : ''}
        <div class="preflight" aria-live="polite"><span id="submit-hint" class="${status.overload ? 'warning' : ''}">${status.hint}</span>
          <span id="cost">${status.cost ? '工作量 +' + status.cost : ''}</span></div>
        <button data-do="submit" class="primary submit" ${status.ready ? '' : 'disabled'}>${icon('stamp')}<span>${draft.decision === 'recuse' ? '确认回避' : '盖章提交'}</span>${icon('arrow')}</button>
      </div>
    </section>`;
  }

  function increments(delta) {
    return `<div class="changes">${Object.entries(STATS).map(([key, label]) => {
      const d = delta[key];
      const tint = d === 0 ? '' : (key === 'work' ? d < 0 : d > 0) ? 'plus' : 'minus';
      return `<span>${icon(statIcons[key])}${label}<b class="${tint}">${signed(d)}</b></span>`;
    }).join('')}</div>`;
  }

  function receipt(state) {
    const r = state.reports.at(-1);
    const p = byId[r.id];
    const waiting = state.queue[0]?.after <= state.seen;
    const overload = state.stats.work === 100;
    const action = overload ? '查看结局' : waiting ? '查收返修稿' :
      state.seen < COUNT ? '审下一篇' : E.inviteReady(state) ? '查看新来信' : '本期结算';
    return `<main class="center-stage">
      <article class="sheet receipt">
        <div class="paper-top"><b>${icon('mail')} 编辑部回执</b><small>${p.code} · ${r.phase === 'revision' ? '终审' : '初审'}</small></div>
        <div class="receipt-body">
          <div class="ink-stamp" data-key="${r.decision}">${titleFor(r.decision,r.phase === 'revision')}</div>
          <h1 tabindex="-1">${r.title}</h1>
          <p class="paper-name">《${p.title}》</p>
          <p>${r.editor}${r.reason}</p>
          <blockquote><b>作者回信</b>${r.quote}</blockquote>
        </div>
        ${increments(r.delta)}
        <div class="receipt-bottom"><small>${overload ? '工作量已满，本期提前结束。' :
          r.result ? '已发回作者，本期内复审。' : '本稿已归档。'}</small>${primary('next',action)}</div>
      </article>
    </main>`;
  }

  function invitation() {
    return `<main class="center-stage"><article class="sheet invitation">
      ${portrait(8)}
      ${eyebrow('23:47 · 编辑部加急信')}
      <h1 tabindex="-1">还有一篇，接吗？</h1>
      <p>“二号老师，有篇特邀稿的研究方向和您特别对口。<br>作者说，您一看方法部分就明白了。”</p>
      <div class="row-actions"><button class="plain" data-do="leave">照常下班</button>${primary('open','拆开加急信','mail')}</div>
    </article></main>`;
  }

  function resultText(state) {
    return state.ending === 'mentor' ? state.reports.at(-1).editor : endings[state.ending].text;
  }

  function ending(state, data) {
    const e = endings[state.ending];
    const counts = E.summaryOf(state);
    return `<main class="center-stage"><article class="sheet ending">
      <div class="paper-top"><b>${icon('trophy')} 第 ${pad(state.issue)} 期 · 审稿人评语</b>
        <button class="link-button" data-do="album">结局图鉴 ${archiveCount(data)}${icon('right')}</button></div>
      <div class="ending-grid">
        ${portrait(e.art)}
        <div><div class="ending-number">ENDING &nbsp; ${pad(e.art+1)} / ${pad(countEndings)}</div>
          <h1 tabindex="-1">${e.title}</h1>
          <p>${resultText(state)}</p>
          <div class="end-tally">已初审 ${state.seen} 篇　·　录用 ${counts.finalAccepts} 篇　·　救回 ${state.repaired} 篇</div>
        </div>
      </div>
      ${stats(state,true)}
      <div class="ending-actions">
        <button class="link-button" data-do="journal">${icon('journal')}本期记录</button>
        <button class="link-button" data-do="card">${icon('save')}保存结局卡</button>
        <button class="link-button back-cover" data-do="cover">${icon('home')}返回封面</button>
        ${primary('new','开启新一期')}
      </div>
    </article></main>`;
  }

  function page(state, data, newsIndex) {
    if (data.cover) return header(data, true) + cover(state, data, newsIndex);
    let body;
    switch (state.phase) {
      case 'receipt': body = receipt(state); break;
      case 'invite': body = invitation(); break;
      case 'end': body = ending(state, data); break;
      default:
        body = `<main class="workspace">${deskHeader(state)}
          <div class="desk">${manuscript(state)}${form(state, data.draft)}</div>
          <div class="desk-foot"><span>第 ${pad(state.issue)} 期　·　待复审 ${state.queue.length} 篇</span>
          <span>${state.stats.work >= 80 && state.phase !== 'mentor' ? '工作量达到 100 将在盖章后停刊' : state.phase === 'mentor' ? '特别来稿不增加工作量' : '本期共 ' + COUNT + ' 篇初稿'}</span></div>
        </main>`;
    }
    return header(data, false) + body;
  }

  function guide() {
    return `<div class="guide">
      <p class="lead">你是《荒诞学报》的二号审稿人。每期有 <b>6 篇初稿</b>，需要你读稿、提意见，再盖章决定去留。</p>
      <h3>一、读稿，必要时查附件</h3>
      <p>先看方法能否证明摘要里的结论。查阅原始记录能看到更多线索，每篇只增加一次工作量（+${READ_COST}）。</p>
      <h3>二、选 1–2 条意见，再决定去留</h3>
      <p>切中问题能提高学术声誉。无理要求和强求自引会消耗良心值。第二条意见额外增加 2 点工作量。手写批注只在本机留档。</p>
      <div class="rubric">${['accept','minor','major','reject'].map(id => {
        const d = decisions[id];
        return `<div data-key="${id}"><b>${d.label}</b><span>${d.tip}</span><small>+${d.cost}</small></div>`;
      }).join('')}</div>
      <h3>三、复审与休息</h3>
      <p>大修或小修后，通常隔一篇初稿收到作者回复。最后两篇会在期末集中返修。终审只能录用或拒稿，基础工作量 +5。改对问题并录用，就能救回稿件。</p>
      <p>盖章后工作量达到 <b>100</b> 会提前结束本期。每期可喝一次咖啡，工作量 −28，学术声誉 −3，良心值 +3。</p>
      <p>读过原始记录、救回过稿件的好评审，可能在下班前收到意想不到的来信。</p>
      <div class="keyboard-help"><b>快捷键</b>　1–4 选择意见，A / S / D / F 从左到右选择决定，Enter 提交或继续，Esc 关闭弹窗。</div>
    </div>`;
  }

  function album(state, data) {
    return `<p class="subtle">已收集 ${data.unlocked.length} / ${countEndings}　·　点开查看评语或线索</p>
      <div class="albums">${Object.entries(endings).map(([id,e]) => {
        const unlocked = data.unlocked.includes(id);
        const special = id === 'mentor' && !unlocked;
        return `<button data-do="detail" data-key="${id}" class="${unlocked ? 'unlocked' : 'locked'}">
          <small>NO. ${pad(e.art + 1)}</small>${unlocked ? portrait(e.art) : icon('lock')}
          <b>${special ? '隐藏结局' : e.title}</b></button>`;
      }).join('')}</div>
      <p class="subtle">开新一期会保留已收集的结局。过劳优先结算，其次依次看加急稿、自引、初审偏好和综合表现。</p>`;
  }

  function albumDetail(id, state, data) {
    const e = endings[id];
    const open = data.unlocked.includes(id);
    return `<div class="album-detail">${open ? portrait(e.art) : icon('lock')}
      <h3>${id === 'mentor' && !open ? '隐藏结局' : e.title}</h3>
      ${open ? `<p>${e.text || (state.ending === 'mentor' ? resultText(state) : '23:47，你认出了特邀稿的作者。那个每天催论文的人，现在正等着你的评语。')}</p>` : ''}
      <div>${icon('bulb')}${e.hint}</div>
      <button class="plain" data-do="album">${icon('back')}返回图鉴</button></div>`;
  }

  function journal(state) {
    const list = state.reports.map((r, i) => `<details class="journal-entry" ${i === state.reports.length-1 ? 'open' : ''}>
      <summary><span>${pad(i+1)}. ${byId[r.id].title}</span><b data-key="${r.decision}">${r.phase === 'revision' ? '复审 · ' : ''}${titleFor(r.decision, r.phase==='revision')}</b>${icon('down')}</summary>
      <div>${r.remarks.map(t => `<p>${icon('pen')}${t}</p>`).join('')}
      ${r.note ? `<p class="extra-note">手写批注　${esc(r.note)}</p>` : ''}
      <p><b>编辑部</b>　${r.editor}${r.reason || ''}</p>
      ${r.quote ? `<p><b>作者</b>　${r.quote}</p>` : ''}
      ${increments(r.delta)}</div></details>`).reverse().join('');
    return `<p class="subtle">第 ${pad(state.issue)} 期　·　初审 ${state.seen} / ${COUNT}　·　已查附件 ${state.opened.length}　·　成功救回 ${state.repaired}</p>
      ${stats(state,true)}
      ${list || `<div class="empty">${portrait(8)}<p>第一封回执，会在盖章后送达这里。</p></div>`}
      <p class="subtle">分数变化按每次盖章记录。查阅附件和喝咖啡的数值已计入上方总计。</p>`;
  }

  function settings(state,data) {
    const rows = [
      ['sound',data.muted ? 'mute' : 'sound','游戏音效', data.muted ? '已关闭' : '已开启'],
      ['guide','book','审稿指南'],['album','trophy','结局图鉴',archiveCount(data)],
      ...(data.started ? [['journal','journal','本期审稿记录']] : []),
      ...(!data.cover ? [['cover','home','保存并返回封面']] : []),
      ...(data.started && state.phase !== 'end' ? [['new','redo','换一批稿件']] : [])
    ];
    return `<div class="settings">${rows.map(([a,i,label,value]) =>
      `<button data-do="${a}">${icon(i)}${label}<span>${value || ''}</span>${icon('right')}</button>`).join('')}</div>
      <p class="subtle">进度只存于当前浏览器。游戏中的期刊、稿件和人物均为虚构。</p>`;
  }

  function confirmation(description, action, label) {
    return `<p class="lead">${description}</p><div class="row-actions"><button class="plain" data-do="close">取消</button>${primary(action,label,'')}</div>`;
  }

  function dialog(name,state,data,key) {
    const p = byId[state.id];
    const values = {
      guide: ['book','审稿指南', guide],
      journal: ['journal','审稿记录',() => journal(state)],
      settings: ['settings','设置',() => settings(state,data)],
      card: ['save','保存结局卡',() => '<div class="card-preview"><p role="status">正在排印结局卡…</p></div>'],
      album: ['trophy','结局图鉴',() => album(state,data)],
      detail: ['trophy','结局档案',() => albumDetail(key,state,data)],
      original: ['files','初稿对照',() => `<h3>${p.title}</h3><p>${p.abstract}</p><p>${p.methods}</p>
        ${state.opened.includes(state.id) ? `<p><b>原始记录</b>　${p.evidence}</p>` : ''}`],
      rest: ['cup','喝杯咖啡？',() => confirmation(
        `本期只有一次休息机会。工作量从 <b>${state.stats.work}</b> 降到 <b>${Math.max(0,state.stats.work + E.BREAK.work)}</b>，学术声誉 −3，良心值 +3。草稿会保留。`,'confirm-rest','休息一下')],
      new: ['redo','换一批稿件？',() => confirmation(
        '开启新一期会替换本期的进度、批注和审稿记录。已收集的结局会保留。','confirm-new','开启新一期')],
      overload: ['alert','这枚章会让你过劳',() => confirmation(
        '盖章后工作量将达到 100，本期会提前结束。' + (E.canRest(state) ? '还可以先取消，去喝杯咖啡。' : '你可以回去调整本次评审。'),
        'confirm-submit','照常盖章')]
    };
    const [symbol,title,body] = values[name];
    return `<div class="dialog-top"><h2 id="dialog-title">${icon(symbol)}${title}</h2>
      <button aria-label="关闭" class="icon-button" data-do="close">${icon('cross')}</button></div>
      <div class="dialog-body">${body()}</div>`;
  }

  root.ReviewerView = { page, dialog, draftStatus, news, quips, frames, resultText };
})(globalThis);
