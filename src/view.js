(function (root) {
  'use strict';
  const { icon, mark } = root.ReviewerIcons;
  const { byId } = root.ReviewerPapers;
  const E = root.ReviewerEngine;
  const Events = root.ReviewerEvents;
  const Diary = root.ReviewerDiary;
  const { STATS, COUNT, NOTE_LIMIT, READ_COST, decisions, endings } = E;
  const countEndings = Object.keys(endings).length;
  const statIcons = { rep: 'medal', heart: 'heart', mood: 'face', work: 'stack' };
  const esc = value => String(value).replace(/[&<>"']/g,
    char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const pad = n => String(n).padStart(2, '0');
  const signed = n => (n > 0 ? '+' : '') + n;
  const titleFor = (id, revision) => revision && id === 'accept' ? '录用' : decisions[id].label;
  const news = [
    '收发室提醒，投稿箱里传出的呼噜声属于正常现象。',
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
    if (i >= 9) return moodArt(i - 6, extra);
    const [x,y,size] = frames[i];
    const pc = n => n * 100 / (1254 - size);
    return `<span class="portrait ${extra}" aria-hidden="true" style="--x:${pc(x)}%;--y:${pc(y)}%;background-size:${125400 / size}%"></span>`;
  }
  const figure = p => `<span class="figure" aria-hidden="true" style="--x:${p.art % 4 * 100 / 3}%;--y:${Math.floor(p.art / 4) * 100 / 3}%"></span>`;
  const endingPortrait = e => portrait(e.art >= 8 ? e.art + 1 : e.art);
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
        ${cover ? `<button class="nav-text collection-link" data-do="collection">${icon("spark")}<span>遭遇册</span><small>${knownEvents(data).size} / ${Events.all.length}</small></button>` : ""}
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

  function moodArt(index, extra = '') {
    return `<span aria-hidden="true" class="portrait mood-art ${extra}" style="--x:${index % 3 * 50}%;--y:${Math.floor(index / 3) * 50}%"></span>`;
  }

  function eventArt(event) {
    const small = event.art >= 12;
    const i = small ? event.art - 12 : event.art;
    const x = small && i === 7 ? 48 : small && i === 8 ? 98 : i % (small ? 3 : 4) * 100 / (small ? 2 : 3);
    return `<span aria-hidden="true" class="scene-art ${small ? 'incident' : 'story'}" style="--x:${x}%;--y:${Math.floor(i / (small ? 3 : 4)) * 50}%"></span>`;
  }

  function stats(state, compact = false) {
    return `<div class="measures${compact ? ' compact' : ''}">${Object.entries(STATS).map(([key, label]) => {
      const n = state.stats[key];
      const mood = key === 'mood';
      const band = E.moodFor(n);
      const graphic = mood ? moodArt(band.art) : icon(statIcons[key]);
      const symbol = mood ? `<span class="stat-label">心情<small> · ${band.title}</small></span>` :
        `<span class="stat-label">${label}</span>`;
      const tag = mood ? 'button' : 'div';
      const attr = mood ? `data-do="moods" title="${band.text}" aria-label="心情 ${n}，${band.title}。查看心情记录"` : '';
      return `<${tag} ${attr} class="measure ${key}${key === 'work' && n >= 80 || mood && n < 35 ? ' danger' : ''}">
        ${graphic}${symbol}<b>${n}</b>
        <div class="meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="width:${n}%"></i></div>
      </${tag}>`;
    }).join('')}</div>`;
  }

  function pocket(state) {
    const owned = Object.entries(state.perks).filter(([,n]) => n > 0);
    const route = state.route;
    if ((!owned.length && !route) || state.phase === 'mentor') return '';
    return `<button class="pocket" data-do="moods">${icon('ticket')}
      ${owned.map(([k,n]) => `<span>${Events.perks[k].label} × ${n}</span>`).join('')}
      ${route ? `<span>${route === 'kitten' ? '橘工转正申请' : '电台值班邀约'}</span>` : ''}
      ${icon('right')}</button>`;
  }

  function deskHeader(state) {
    const revision = state.phase === 'revision';
    const index = Math.min(COUNT, state.seen + (state.phase === 'review' ? 1 : 0));
    const progress = state.phase === 'mentor' ? '特邀来稿' : revision ? '复审稿件' : '本期稿件';
    const rests = Number(!state.rested) + state.perks.pause;
    return `<div class="status-strip">
      <div class="progress"><span>${progress}</span><b>${pad(index)}</b><small>/ ${pad(COUNT)}</small>
        <div class="ticks" aria-hidden="true">${state.deck.map((_, i) => `<i class="${i < state.seen ? 'done' : i < index ? 'here' : ''}"></i>`).join('')}</div>
      </div>
      ${stats(state)}
      ${state.phase === 'mentor' ? `<span class="special">${icon('mail')}加急</span>` :
      `<button class="coffee" data-do="rest" ${E.canRest(state) ? '' : 'disabled'} title="喝咖啡或小睡，剩余 ${rests} 次">${icon('cup')}<span>${rests ? '休息 × ' + rests : '已休息'}</span></button>`}
    </div>${pocket(state)}`;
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
        `<button data-do="read" class="attachment">${icon('clip')}<span>查阅原始记录</span><small>${E.readCost(state) === 0 ? '调档券 · 免费' : '工作量 +' + E.readCost(state)}</small>${icon('right')}</button>`}`}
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
    const bill = E.fees(state, draft);
    const cost = bill.total;
    const ready = E.validDraft(state, draft, true);
    const overload = state.stats.work + cost >= 100 && draft.decision && !special;
    const hint = !draft.comments.length && draft.decision !== 'recuse' ? '请选择至少一条意见' :
      !draft.decision ? '请选择处理建议' :
        draft.decision === 'recuse' ? '交由其他审稿人处理' :
        special ? '本次决定将写入结局' : overload ? '盖章后将触发过劳' :
          revision ? '终审后直接归档' : ['major','minor'].includes(draft.decision) ? '作者将提交返修稿' : '本稿将直接归档';
    const costText = cost ? `工作量 +${cost}` : '';
    const notice = !ready || !cost || overload ? hint : bill.proof ? '代校券已抵 ' + bill.proof + ' 点' :
      bill.emotion > 0 ? '低落 · 额外花 2 点' : bill.emotion < 0 ? '舒畅 · 第二条免费' : hint;
    return { ready, overload, hint: notice, cost, costText };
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
          <span id="cost">${status.costText}</span></div>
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

  function effects(delta) {
    return `<span class="effects">${Object.entries(STATS).map(([key,label]) => {
      const d = delta[key];
      if (!d) return '';
      const positive = key === 'work' ? d < 0 : d > 0;
      return `<span class="${positive ? 'plus' : 'minus'}">${key === 'rep' ? '声誉' : label} ${signed(d)}</span>`;
    }).join('')}</span>`;
  }

  function perkBadge(key) {
    return key ? `<span class="ticket-mark">${icon('ticket')}${Events.perks[key].label}</span>` : '';
  }

  function continuation(state) {
    if (state.stats.work >= 100 && state.phase === 'receipt') return '查看结局';
    if (Events.next(state)) return '看看新遭遇';
    if (state.queue[0]?.after <= state.seen) return '查收返修稿';
    return state.seen < COUNT ? '审下一篇' : E.inviteReady(state) ? '查看新来信' : '本期结算';
  }

  function reasonForEncounter(state) {
    const ev = state.event;
    const stats = state.phase==='outcome' ? state.timeline.at(-2).stats : state.stats;
    const x = E.summaryOf(state);
    const cases = {
      mirror:'你已在 ' + x.self + ' 份评语里要求作者引用自己',
      machine:'作者把你的离谱要求当真了',
      rain:'心情降到 ' + stats.mood + '，耳朵先扛不住了',
      alarm:'才审完三篇，工作量已经到了 ' + stats.work,
      bouquet:'前三篇，你直接录用了 ' + x.direct + ' 篇',
      plane:'前三篇，你拒掉了 ' + x.rejected + ' 篇',
      scroll:'前三篇，你让 ' + x.changed + ' 篇回炉重写',
      drawer:'三种决定，' + state.opened.length + ' 份原始记录',
      split:'录用、退稿、返修，正好各一次'
    };
    return cases[ev.id] || (ev.earlier ? '上回你选择了「' + ev.earlier + '」' : '一份稿件之外的请求');
  }

  function encounter(state) {
    const ev = state.event;
    const result = state.phase === 'outcome' ? state.events.at(-1) : null;
    const chapter = Events.chapter(ev);
    const intro = ['初遇', '插曲', '后续'][chapter - 1];
    const subtitle = reasonForEncounter(state);
    return `<main class="center-stage">
      <article class="sheet scene ${result ? 'resolved' : ''}">
        <div class="paper-top"><b>${icon('spark')}编辑部遭遇 · ${intro}</b><small>${ev.place}　${ev.time}</small></div>
        <div class="scene-grid">
          <div class="spot">
            ${eventArt(ev)}
            <span class="scene-index">${[1,2,3].map(n=>`<i class="${n===chapter?'now':''}"></i>`).join('')}</span>
          </div>
          <div class="scene-copy">
            <p class="scene-memory">${subtitle}</p>
            <h1 tabindex="-1">${ev.title}</h1>
            <p class="story-text">${ev.story}</p>
            ${result ? `<div class="payoff">
              <strong>${icon('tick')}${result.label}</strong>
              <p>${result.reply}</p>
              <div class="gift">${effects(result.delta)}${perkBadge(result.perk)}
                ${!result.perk && !Object.values(result.delta).some(Boolean)?'<small>数值已到边界，本次没有变化。</small>':''}</div>
              ${result.echo ? '<small>前后呼应，结算时额外计入 5 点心情，最高 100。</small>' : ''}
              ${result.perk ? `<small>${Events.perks[result.perk].text}</small>` : ''}
              ${state.stats.work===100 ? '<small>工作量已满。下一次盖章前请留意休息机会。</small>' : ''}
            </div>
            <div class="after-event"><button class="link-button" data-do="collection">${icon('journal')}遭遇册</button>${primary('next',continuation(state))}</div>` :
            `<div class="choices" aria-label="选择回应">${ev.choices.map((option,i)=>{
              const preview = E.eventPreview(state,option.id);
              const hint = [preview.echo && '前后呼应', preview.route && '结局线索'].filter(Boolean).join(' · ');
              return `<button data-do="choose" data-key="${option.id}" aria-keyshortcuts="${i+1}">
                <span class="number">${i+1}</span>
                <span class="choice-copy"><b>${option.label}</b>
                  <span class="choice-pay">${effects(preview.delta)}${perkBadge(preview.perk)}
                  ${hint ? `<small>${hint}</small>` : ''}${!hint && !preview.perk && !Object.values(preview.delta).some(Boolean)?'<small>数值不变</small>':''}</span>
                </span>${icon('right')}
              </button>`;
            }).join('')}</div>`}
          </div>
        </div>
        ${stats(state,true)}
      </article>
    </main>`;
  }

  function coffeeBreak(state) {
    return `<p class="subtle">本期还可休息 ${Number(!state.rested)+state.perks.pause} 次，草稿会保留。选择后立即生效。</p>
      <div class="breaks">${Object.entries(E.breaks).map(([key,b])=>`<button data-do="confirm-rest" data-key="${key}">
        ${moodArt(b.art)}<b>${b.label}</b>
        ${effects(E.previewDelta(state,b.delta))}
      </button>`).join('')}</div>
      <button class="link-button" data-do="close">${icon('back')}继续审稿</button>`;
  }

  function chartText(state,index) {
    const d = Diary.point(state,index);
    const change = d.change ? ' (' + signed(d.change) + ')' : '';
    return `<span class="point-label"><b>${pad(d.serial)}. ${d.name}</b>
      <strong class="${d.change>0?'plus':d.change<0?'minus':''}">心情 ${d.mood}${change}</strong></span>
      <span class="point-line">${d.line}</span>`;
  }

  function moodChart(state) {
    const rows = state.timeline.filter(entry => entry.delta);
    if (!rows.length) return '';
    const values = [E.INITIAL.mood, ...rows.map(e=>e.stats.mood)];
    const points = values.map((n,i)=>[10+480*i/(values.length-1), 100-n*.86]);
    const [x,y] = points.at(-1);
    const end = rows.length;
    return `<div class="mood-chart">
      <div class="chart-top"><b>本期心情</b><span>拖动看手记</span><small>最低 ${Math.min(...values)}　最高 ${Math.max(...values)}</small></div>
      <div class="plot">
        <svg viewBox="0 0 500 115" role="img" aria-label="心情变化，${values.join('、')}">
          <rect x="0" y="0" width="500" height="35.5" fill="#d9e7db" opacity=".62"/>
          <rect x="0" y="70" width="500" height="45" fill="#f4d7c6" opacity=".65"/>
          <path d="M0 35.5H500M0 70H500" stroke="#aa9375" stroke-dasharray="5 5" fill="none"/>
          <polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#292620" stroke-width="2.4" stroke-linejoin="round"/>
          ${points.map(([cx,cy])=>`<circle cx="${cx}" cy="${cy}" r="3.3" fill="#b2301e" stroke="#fffaf0" stroke-width="1"/>`).join('')}
          <line class="cursor-line" x1="${x}" x2="${x}" y1="0" y2="115" stroke="#a12316" stroke-width="1.25" stroke-dasharray="3 3"/>
          <circle class="cursor-dot" cx="${x}" cy="${y}" r="6.4" fill="#fffbf1" stroke="#b2301e" stroke-width="3"/>
        </svg>
        <input type="range" id="mood-position" min="0" max="${end}" step="1" value="${end}"
          aria-label="查看整个值班过程的心情手记" aria-valuetext="${Diary.point(state,end).name}，心情 ${values.at(-1)}">
      </div>
      <output for="mood-position">${chartText(state,end)}</output>
    </div>`;
  }

  function updateChart(state,input) {
    const index = Number(input.value);
    const chart = input.closest('.mood-chart');
    const point = chart.querySelectorAll('circle')[index];
    const x = point.getAttribute('cx');
    const marker = chart.querySelector('.cursor-dot');
    const guide = chart.querySelector('.cursor-line');
    marker.setAttribute('cx',x);
    marker.setAttribute('cy',point.getAttribute('cy'));
    guide.setAttribute('x1',x);
    guide.setAttribute('x2',x);
    const note = Diary.point(state,index);
    input.setAttribute('aria-valuetext',note.name+'，心情 '+note.mood);
    chart.querySelector('output').innerHTML = chartText(state,index);
  }

  function aside(state) {
    const f = Diary.feedback(state);
    if (!f) return '';
    return `<button class="desk-thought" data-do="moods">
      ${moodArt(f.band.art)}<span><b>${f.crossed ? '心情转为' + f.band.title : '二号手记'}</b>${f.line}</span>${icon('right')}
    </button>`;
  }

  function moodBook(state) {
    const m = E.moodFor(state.stats.mood);
    return `<div class="mood-detail">${moodArt(m.art)}<div>
      <h3>${m.title} · ${state.stats.mood}</h3><p>${m.text}</p>
    </div></div>${moodChart(state)}
    <div class="mood-notes"><p><b>75–100 舒畅</b>　查附件只花 4 点工作量，第二条意见免费。</p>
      <p><b>35–74 平静</b>　查附件花 6 点，第二条意见多花 2 点。</p>
      <p><b>0–34 低落</b>　按平时计算，每次盖章还要多花 2 点。</p>
      <p>判断准确、救回返修稿、休息和遭遇都会影响心情。盖章后工作量达到 70 时，这一轮多扣 3 点心情。特邀稿不计工作量。</p>
    </div>
    <div class="inventory">${Object.entries(Events.perks).map(([id,p])=>`<p>${perkBadge(id)}<b>× ${state.perks[id]}</b><span>${p.text}</span></p>`).join('')}</div>
    ${state.route ? `<p class="subtle">${endings[state.route].hint}</p>` : ''}`;
  }

  function receipt(state) {
    const r = state.reports.at(-1);
    const p = byId[r.id];
    const overload = state.stats.work === 100;
    const action = continuation(state);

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
        ${aside(state)}
        ${!state.timeline.at(-1).legacy && r.busy ? '<p class="busy">盖章后工作量达到 70，本轮心情已额外扣除 3 点。</p>' : ''}
        <div class="receipt-bottom"><small>${overload ? '工作量已满，本期提前结束。' :
          r.result ? '已发回作者，本期内复审。' : '本稿已归档。'}</small>${primary('next',action)}</div>
      </article>
    </main>`;
  }

  function invitation(state) {
    return `<main class="center-stage"><article class="sheet invitation">
      ${portrait(8)}
      ${eyebrow('23:47 · 编辑部加急信')}
      <h1 tabindex="-1">还有一篇，接吗？</h1>
      <p>“二号老师，有篇特邀稿的研究方向和您特别对口。<br>作者说，您一看方法部分就明白了。”</p>
      ${state.route ? `<p class="subtle invite-note">接下加急稿会替代本期其他结局。保留「${endings[state.route].title}」路线可选择照常下班。</p>` : ''}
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
        ${endingPortrait(e)}
        <div><div class="ending-number">ENDING &nbsp; ${pad(e.art+1)} / ${pad(countEndings)}</div>
          <h1 tabindex="-1">${e.title}</h1>
          <p>${resultText(state)}</p>
          <div class="end-tally">已初审 ${state.seen} 篇　·　录用 ${counts.finalAccepts} 篇　·　救回 ${state.repaired} 篇</div>
        </div>
      </div>
      ${stats(state,true)}
      <div class="ending-actions">
        <button class="link-button" data-do="journal">${icon('journal')}记录与重选</button>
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
      case 'encounter': case 'outcome': body = encounter(state); break;
      case 'invite': body = invitation(state); break;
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
      <p>先看方法能否证明摘要里的结论。查阅原始记录能看到更多线索，通常增加 ${READ_COST} 点工作量。调档券能免费查一次。</p>
      <h3>二、选 1–2 条意见，再决定去留</h3>
      <p>切中问题能提高学术声誉。无理要求和强求自引会消耗良心值。第二条意见额外增加 2 点工作量。手写批注只在本机留档。</p>
      <div class="rubric">${['accept','minor','major','reject'].map(id => {
        const d = decisions[id];
        return `<div data-key="${id}"><b>${d.label}</b><span>${d.tip}</span><small>+${d.cost}</small></div>`;
      }).join('')}</div>
      <h3>三、复审与休息</h3>
      <p>大修或小修后，通常隔一篇初稿收到作者回复。最后两篇会在期末集中返修。终审只能录用或拒稿，基础工作量 +5。改对问题并录用，就能救回稿件。</p>
      <p>盖章后工作量达到 <b>100</b> 会提前结束本期。每期能休息一次，也可用茶歇券加休。咖啡让工作量 −28、声誉 −3、良心 +3、心情 +8。小睡让工作量 −14、心情 +24。</p>
      <h3>四、遭遇与心情</h3>
      <p>第 1、3、5 篇初审后各有一次遭遇。开头和结尾会前后呼应，呼应的选项额外加 5 点心情，预览已计入。中段由审稿风格与当时状态决定。调档券和代校券会在下一次合适的操作中自动使用。</p>
      <p>心情达到 75，查附件只花 4 点工作量，写第二条意见免费。心情低于 35，每次盖章多花 2 点工作量。盖章后工作量达到 70 的那一轮会多扣 3 点心情。点状态栏的心情查看趋势和道具。</p>
      <p>拖动心情曲线，重读每一步的二号手记。通关后打开审稿记录，展开其中一步即可回到当时重选。已经点亮的图鉴都会保留。</p>
      <p>读过原始记录、救回过稿件的好评审，可能在下班前收到意想不到的来信。</p>
      <div class="keyboard-help"><b>快捷键</b>　1–4 选择意见，A / S / D / F 从左到右选择决定，遭遇中按 1–3 回应，Enter 提交或继续，Esc 关闭弹窗。</div>
    </div>`;
  }

  function album(state, data) {
    return `<p class="subtle">已收集 ${data.unlocked.length} / ${countEndings}　·　点开查看评语或线索</p>
      <div class="albums">${Object.entries(endings).map(([id,e]) => {
        const unlocked = data.unlocked.includes(id);
        const special = id === 'mentor' && !unlocked;
        return `<button data-do="detail" data-key="${id}" class="${unlocked ? 'unlocked' : 'locked'}">
          <small>NO. ${pad(e.art + 1)}</small>${unlocked ? endingPortrait(e) : icon('lock')}
          <b>${special ? '隐藏结局' : e.title}</b></button>`;
      }).join('')}</div>
      <p class="subtle">换稿和重选都会保留收藏。过劳优先，接着看加急稿、转正与电台、审稿偏好、心情和综合表现。</p>`;
  }

  function albumDetail(id, state, data) {
    const e = endings[id];
    const open = data.unlocked.includes(id);
    return `<div class="album-detail">${open ? endingPortrait(e) : icon('lock')}
      <h3>${id === 'mentor' && !open ? '隐藏结局' : e.title}</h3>
      ${open ? `<p>${e.text || (state.ending === 'mentor' ? resultText(state) : '23:47，你认出了特邀稿的作者。那个每天催论文的人，现在正等着你的评语。')}</p>` : ''}
      <div>${icon('bulb')}${e.hint}</div>
      <button class="plain" data-do="album">${icon('back')}返回图鉴</button></div>`;
  }

  function knownEvents(data) {
    return new Set(data.discoveries.map(key => key.split('/')[0]));
  }

  function collection(data) {
    const known = knownEvents(data);
    return `<p class="subtle">遇见 ${known.size} / ${Events.all.length} 个故事　·　收集 ${data.discoveries.length} / ${Events.all.length * 3} 种回应</p>
      <div class="story-index">${[1,2,3].map((n)=>`<h3>${['初遇 · 第 1 篇后','插曲 · 第 3 篇后','后续 · 第 5 篇后'][n-1]}</h3>
      <div class="story-cells">${Events.all.filter(ev=>Events.chapter(ev)===n).map(ev=>{
        const seen = known.has(ev.id);
        const found = ev.choices.filter(c=>data.discoveries.includes(ev.id + '/' + c.id)).length;
        return `<button data-do="memory" data-key="${ev.id}" class="${seen?'found':'hidden-story'}">
          ${seen ? eventArt(ev) : icon('lock')}
          <b>${seen ? ev.title : ev.place}</b><small>${seen ? found + ' / 3' : '未遇见 · 看线索'}</small></button>`;
      }).join('')}</div>`).join('')}</div>`;
  }

  function memory(data,id) {
    const ev = Events.byId[id];
    const seen = knownEvents(data).has(id);
    const opening = Events.all.find(e=>e.art===ev.art-6);
    const story = Array.isArray(ev.story) ? ev.story.map((text,i)=>{
      const c = opening.choices[i];
      return data.discoveries.includes(opening.id + '/' + c.id) ?
        `<details class="recall"><summary>上回 · ${c.label}${icon('down')}</summary><p>${text}</p></details>` : '';
    }).join('') : `<p class="recall">${ev.story}</p>`;
    return `<div class="memory">${seen ? '<span class="scene-memory">'+ev.place+'　'+ev.time+'</span>' : ''}
      ${seen ? eventArt(ev) : icon('lock')}<h3>${seen ? ev.title : '未遇见 · '+ev.place}</h3>
      <p class="hint">${icon('bulb')}${ev.hint}</p>
      ${seen ? story : ''}
      ${seen ? ev.choices.map(c=>data.discoveries.includes(id+'/'+c.id) ?
        `<div><b>${icon('tick')}${c.label}</b><p>${c.reply}</p></div>` : '<div class="subtle">还有一种回应没有试过</div>').join('') : ''}
      <button class="plain" data-do="collection">${icon('back')}回到遭遇册</button></div>`;
  }

  function timelineTitle(state,e) {
    if (e.type === 'submit') return byId[e.id].title;
    if (e.type === 'choose') return state.events[e.index].title;
    if (e.type === 'rest') return E.breaks[e.kind].label;
    if (e.type === 'read') return '调阅《' + byId[e.id].title + '》';
    return e.type === 'leave' ? '照常下班' : '拆开加急信';
  }

  function journalEntry(state,e,i) {
    let content = '', tag = '', stamp = '';
    if (e.type === 'submit') {
      const r = state.reports[e.index];
      tag = (r.phase === 'revision' ? '复审 · ' : '') + titleFor(r.decision,r.phase === 'revision');
      stamp = r.decision;
      content = `${r.remarks.map(t=>`<p>${icon('pen')}${t}</p>`).join('')}
        ${r.note ? `<p class="extra-note">手写批注　${esc(r.note)}</p>` : ''}
        <p><b>编辑部</b>　${r.editor}${r.reason || ''}</p>
        ${r.quote ? `<p><b>作者</b>　${r.quote}</p>` : ''}
        ${r.bill?.proof ? `<p>代校券抵扣了 ${r.bill.proof} 点工作量。</p>` : ''}`;
    } else if (e.type === 'choose') {
      const r = state.events[e.index];
      tag = '遭遇';
      content = `<p>${r.story}</p><p><b>${r.label}</b>　${r.reply}</p>${perkBadge(r.perk)}`;
    } else if (e.type === 'read') {
      tag = '附件';
      content = `<p>${byId[e.id].evidence}</p>`;
    } else if (e.type === 'rest') {
      tag = '休息';
      content = `<p>${E.breaks[e.kind].quote}</p>`;
    } else {
      tag = '来信';
      content = '<p>编辑部在下班前送来了一份特别邀请。</p>';
    }
    return `<details class="journal-entry" ${i===state.timeline.length-1?'open':''}>
      <summary><span>${pad(i+1)}. ${timelineTitle(state,e)}</span><b data-key="${stamp}">${tag}</b>${icon('down')}</summary>
      <div>${content}${e.delta?increments(e.delta):''}
      ${state.phase==='end' ? `<button class="rewind-link link-button" data-do="rewind" data-key="${e.step}">${icon('redo')}从这里重选</button>`:''}</div>
    </details>`;
  }

  function journal(state) {
    const list = state.timeline.map((e,i)=>journalEntry(state,e,i)).reverse().join('');
    return `<p class="subtle journal-stats"><span>第 ${pad(state.issue)} 期</span><span>初审 ${state.seen} / ${COUNT}</span><span>已查附件 ${state.opened.length}</span><span>救回 ${state.repaired} 篇</span></p>
      ${stats(state,true)}${moodChart(state)}
      <div class="journal-shortcuts"><button class="link-button" data-do="collection">${icon('spark')}遭遇册</button>
      <button class="link-button" data-do="moods">${icon('face')}心情与道具</button></div>
      ${list || `<div class="empty">${portrait(8)}<p>第一封回执，会在盖章后送达这里。</p></div>`}
      <p class="subtle">${state.phase === 'end' ? '展开任意记录，从那一步重新选择。已收集的结局和遭遇会保留。' : '通关后可以从记录中的任意一步重选。'}</p>`;
  }

  function rewindConfirm(state,step) {
    const e = state.timeline.find(entry=>entry.step===Number(step));
    return `<p>回到「<b>${timelineTitle(state,e)}</b>」之前？之后的审稿进度将被替换，已解锁的结局和遭遇会保留。</p>
      <div class="row-actions"><button class="plain" data-do="journal">取消</button>
      <button class="primary" data-do="confirm-rewind" data-key="${e.step}">确认重选</button></div>`;
  }

  function backup(state,data) {
    const archive = encodeURIComponent(root.ReviewerStorage.portable(data));
    return `<p>本期进度、手写批注和收藏可以存成一个文件，换设备后再读回来。</p>
      <div class="save-snapshot">
        <b>第 ${pad(state.issue)} 期 · 已初审 ${state.seen} / ${COUNT}</b>
        <span>${data.unlocked.length} 个结局　·　${data.discoveries.length} 种遭遇回应</span>
      </div>
      <div class="file-actions">
        <a class="primary" download="审稿人二号-第${pad(state.issue)}期-存档.json"
          href="data:application/json;charset=utf-8,${archive}">${icon('save')}导出存档</a>
        <button class="plain" data-do="pick-file">${icon('files')}导入存档</button>
        <input type="file" accept=".json,application/json" id="save-file" hidden>
      </div>
      <p class="subtle">文件只在本机读写，包含批注原文。请妥善保管。导入前会先让你核对进度。</p>
      <p class="file-error" role="alert" hidden></p>`;
  }

  function restore(incoming) {
    const incomingState = E.play(incoming.issue,incoming.actions,incoming.legacySteps);
    const step = incomingState.ending ? endings[incomingState.ending].title :
      '已初审 ' + incomingState.seen + ' / ' + COUNT;
    return `<p>即将读入这份存档</p>
      <div class="save-snapshot">
        <b>第 ${pad(incoming.issue)} 期 · ${step}</b>
        <span>${incoming.unlocked.length} 个结局　·　${incoming.discoveries.length} 种遭遇回应</span>
      </div>
      <p>确认后会替换当前进度和批注。两份存档的结局和遭遇将合并收藏，音效保留本机设置。</p>
      <div class="row-actions"><button class="plain" data-do="backup">取消</button>
        <button class="primary" data-do="confirm-restore">确认导入</button></div>`;
  }

  function settings(state,data) {
    const rows = [
      ['sound',data.muted ? 'mute' : 'sound','游戏音效', data.muted ? '已关闭' : '已开启'],
      ['guide','book','审稿指南'],['album','trophy','结局图鉴',archiveCount(data)],
      ['collection','spark','遭遇册',knownEvents(data).size + ' / ' + Events.all.length],
      ...(data.started ? [['moods','face','心情与道具']] : []),
      ...(data.started ? [['journal','journal','本期审稿记录']] : []),
      ['backup','save','导出与导入存档'],
      ...(!data.cover ? [['cover','home','保存并返回封面']] : []),
      ...(data.started && state.phase !== 'end' ? [['new','redo','换一批稿件']] : [])
    ];
    return `<div class="settings">${rows.map(([a,i,label,value]) =>
      `<button data-do="${a}">${icon(i)}${label}<span>${value || ''}</span>${icon('right')}</button>`).join('')}</div>
      <p class="subtle">第 2 版 · 进度只存于当前浏览器。游戏中的期刊、稿件和人物均为虚构。</p>`;
  }

  function confirmation(description, action, label) {
    return `<p class="lead">${description}</p><div class="row-actions"><button class="plain" data-do="close">取消</button>${primary(action,label,'')}</div>`;
  }

  function dialog(name,state,data,key) {
    const p = byId[state.id];
    const values = {
      guide: ['book','审稿指南', guide],
      journal: ['journal','审稿记录',() => journal(state)],
      backup: ['save','本地存档',()=>backup(state,data)],
      restore: ['files','确认导入？',()=>restore(key)],
      settings: ['settings','设置',() => settings(state,data)],
      card: ['save','保存结局卡',() => '<div class="card-preview"><p role="status">正在排印结局卡…</p></div>'],
      album: ['trophy','结局图鉴',() => album(state,data)],
      detail: ['trophy','结局档案',() => albumDetail(key,state,data)],
      original: ['files','初稿对照',() => `<h3>${p.title}</h3><p>${p.abstract}</p><p>${p.methods}</p>
        ${state.opened.includes(state.id) ? `<p><b>原始记录</b>　${p.evidence}</p>` : ''}`],
      rest: ['cup','休息一下',() => coffeeBreak(state)],
      moods: ['face','心情与道具',() => moodBook(state)],
      collection: ['spark','遭遇册',() => collection(data)],
      memory: ['spark','遭遇线索',() => memory(data,key)],
      rewind: ['redo','从这里重选？',() => rewindConfirm(state,key)],

      new: ['redo','换一批稿件？',() => confirmation(
        '开启新一期会替换本期的进度、批注和审稿记录。已收集的结局和遭遇会保留。','confirm-new','开启新一期')],
      overload: ['alert','这枚章会让你过劳',() => confirmation(
        '盖章后工作量将达到 100，本期会提前结束。' + (E.canRest(state) ? '还可以先取消，去休息一下。' : '你可以回去调整本次评审。'),
        'confirm-submit','照常盖章')]
    };
    const [symbol,title,body] = values[name];
    return `<div class="dialog-top"><h2 id="dialog-title">${icon(symbol)}${title}</h2>
      <button aria-label="关闭" class="icon-button" data-do="close">${icon('cross')}</button></div>
      <div class="dialog-body">${body()}</div>`;
  }

  root.ReviewerView = { page, dialog, draftStatus, updateChart, news, quips, frames, resultText };
})(globalThis);
