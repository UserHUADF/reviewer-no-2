(function () {
  'use strict';
  const E = window.ReviewerEngine;
  const S = window.ReviewerStorage;
  const V = window.ReviewerView;
  document.documentElement.style.setProperty('--portraits','url("' + window.ReviewerPortraits + '")');
  document.documentElement.style.setProperty('--moods','url("' + window.ReviewerMoods + '")');
  const app = document.getElementById('app');
  const modal = document.getElementById('dialog');
  const toast = document.getElementById('toast');
  const loaded = S.load();
  const data = loaded.data;
  let state = E.play(data.issue, data.actions, data.legacySteps);
  let noticeTimer, bubbleTimer;
  let pendingSave, parentDialog;
  let warned = loaded.unavailable;
  let newsIndex = (data.issue - 1) % V.news.length;
  let catIndex = 0;
  const audio = {
    paper: new Audio('assets/paper.wav'),
    stamp: new Audio('assets/stamp.wav'),
    bell: new Audio('assets/bell.wav')
  };

  function sound(which) {
    if (data.muted) return;
    const clip = audio[which];
    try {
      clip.currentTime = 0;
      clip.volume = which === 'paper' ? 0.28 : 0.48;
      clip.play()?.catch(() => {});
    } catch { /* 浏览器禁用音频时不影响操作。 */ }
  }

  function message(text, time = 2400) {
    clearTimeout(noticeTimer);
    toast.textContent = text;
    toast.hidden = false;
    noticeTimer = setTimeout(() => { toast.hidden = true; }, time);
  }

  function persist() {
    if (!S.save(data) && !warned) {
      warned = true;
      message('浏览器未能保存进度，本次仍可继续游玩。', 4400);
    }
  }

  function render(reset = true) {
    app.className = data.cover ? 'cover' : 'inside';
    app.innerHTML = V.page(state, data, newsIndex);
    document.title = data.cover ? '审稿人二号 · 荒诞学报' :
      (app.querySelector('h1')?.textContent || '荒诞学报') + ' · 审稿人二号';
    if (reset) {
      window.scrollTo(0, 0);
      app.querySelector('h1')?.focus({ preventScroll: true });
    }
  }

  function show(name, key) {
    if (name !== 'restore') pendingSave = null;
    // 返回长图鉴或记录时，把滚动位置、展开项和键盘焦点也还给玩家。
    if (modal.open && parentDialog?.page === name) {
      modal.dataset.page = name;
      modal.replaceChildren(...parentDialog.nodes);
      modal.querySelector('.dialog-body').scrollTop = parentDialog.scroll;
      parentDialog.focus?.focus({preventScroll:true});
      parentDialog = null;
      return;
    }
    parentDialog = modal.open && ['detail','memory','rewind'].includes(name) ?
      {page:modal.dataset.page, nodes:[...modal.children], focus:document.activeElement,
        scroll:modal.querySelector('.dialog-body').scrollTop} : null;
    modal.dataset.page = name;
    modal.innerHTML = V.dialog(name, state, data, key);
    if (!modal.open) modal.showModal();
    modal.querySelector('.dialog-body').scrollTop = 0;
    modal.querySelector('[data-do="close"]').focus({ preventScroll: true });
    if (name === 'card') {
      const holder = modal.querySelector('.card-preview');
      window.ReviewerCard.preview(holder, state).catch(() => {
        holder.textContent = '当前浏览器未能导出图片，仍可截图保存结局。';
      });
    }
  }

  function hide() {
    if (modal.open) modal.close();
  }

  modal.addEventListener('close', () => {
    if (!modal.open) {
      modal.replaceChildren();
      parentDialog = pendingSave = null;
    }
  });

  modal.addEventListener('change', async event => {
    const input = event.target;
    if (input.id !== 'save-file' || !input.files.length) return;
    const file = input.files[0];
    input.value = '';
    try {
      if (file.size > S.BACKUP_LIMIT) throw new Error('文件过大');
      const parsed = S.fromPortable(await file.text());
      if (!modal.open || !input.isConnected) return;
      pendingSave = parsed;
      show('restore',parsed);
    } catch {
      if (!modal.open || !input.isConnected) return;
      const error = modal.querySelector('.file-error');
      error.textContent = '读不到有效进度。请使用《审稿人二号》导出的 JSON 存档，当前进度没有改变。';
      error.hidden = false;
    }
  });

  function restore() {
    if (!pendingSave) return;
    Object.assign(data,S.combine(data,pendingSave));
    pendingSave = null;
    state = E.play(data.issue,data.actions,data.legacySteps);
    newsIndex = (data.issue-1) % V.news.length;
    hide();
    render();
    message('已导入第 ' + data.issue + ' 期进度，收藏已合并。');
    persist();
  }

  function begin(fresh = false) {
    hide();
    if (fresh) {
      data.issue = (data.issue % 999999) + 1;
      data.draft = S.blankDraft();
      data.actions = [];
      data.legacySteps = 0;
      state = E.play(data.issue);
      newsIndex = (data.issue - 1) % V.news.length;
    }
    data.started = true;
    data.cover = false;
    persist();
    render();
    sound('paper');
  }

  function rewind(step) {
    const branch = E.rewind(data.issue, data.actions, step, data.legacySteps);
    hide();
    Object.assign(data, branch, { cover:false });
    state = E.play(data.issue, data.actions, data.legacySteps);
    persist();
    render();
    sound('paper');
    message('已回到这一步。之前解锁的结局和遭遇都在。');
  }

  function move(command) {
    const actions = [...data.actions, command];
    const next = E.play(data.issue, actions, data.legacySteps);
    const same = next.phase === state.phase && next.id === state.id;
    const writing = same && app.querySelector('.note')?.open;
    hide();
    state = next;
    data.actions = actions;
    if (!same) data.draft = S.blankDraft();
    S.remember(data, state);
    persist();
    render(!same);
    if (writing) app.querySelector('.note').open = true;
    if (command.type === 'submit') sound('stamp');
    else if (['invite','end','revision','encounter'].includes(state.phase) && !same) sound('bell');
    else sound('paper');
    if (command.type === 'rest') message(E.breaks[command.kind].quote, 3200);
    if (command.type === 'read') {
      const revealed = app.querySelector('.attachment');
      revealed.tabIndex = -1;
      revealed.focus({ preventScroll: true });
      revealed.scrollIntoView({ block:'nearest' });
    }
  }

  function syncForm() {
    const draft = data.draft;
    for (const btn of app.querySelectorAll('[data-do="comment"]')) {
      btn.setAttribute('aria-pressed', String(draft.comments.includes(btn.dataset.key)));
    }
    for (const btn of app.querySelectorAll('[data-do="decide"]')) {
      btn.setAttribute('aria-pressed', String(draft.decision === btn.dataset.key));
    }
    const status = V.draftStatus(state, draft);
    document.getElementById('selected-count').textContent = draft.comments.length + ' / 2';
    document.getElementById('cost').textContent = status.costText;
    const hint = document.getElementById('submit-hint');
    hint.textContent = status.hint;
    hint.classList.toggle('warning', Boolean(status.overload));
    const submit = app.querySelector('[data-do="submit"]');
    submit.disabled = !status.ready;
    submit.querySelector('span').textContent = draft.decision === 'recuse' ? '确认回避' : '盖章提交';
    persist();
  }

  function toggleComment(key) {
    const selected = data.draft.comments;
    const index = selected.indexOf(key);
    if (index !== -1) selected.splice(index, 1);
    else if (selected.length === 2) return message('最多选两条，点已选的意见可取消。');
    else selected.push(key);
    syncForm();
    sound('paper');
  }

  function submit(confirm = false) {
    const status = V.draftStatus(state, data.draft);
    if (!status.ready) return message(status.hint);
    if (status.overload && !confirm) return show('overload');
    move({ type: 'submit', ...data.draft });
  }

  function toggleAudio() {
    data.muted = !data.muted;
    persist();
    if (data.muted) Object.values(audio).forEach(clip => clip.pause());
    else sound('bell');
    const b = app.querySelector('[data-do="sound"]');
    b.title = data.muted ? '开启音效' : '关闭音效';
    b.setAttribute('aria-label',b.title);
    b.innerHTML = window.ReviewerIcons.icon(data.muted ? 'mute' : 'sound');
    if (modal.open) show('settings');
  }

  function meow() {
    const bubble = app.querySelector('.bubble');
    bubble.textContent = V.quips[catIndex++ % V.quips.length];
    bubble.hidden = false;
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => { bubble.hidden = true; }, 2400);
    sound('paper');
  }

  document.addEventListener('click', event => {
    if (event.target === modal) {
      const rect = modal.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) hide();
      return;
    }
    const button = event.target.closest('button[data-do]');
    if (!button || button.disabled) return;
    const { do: action, key } = button.dataset;
    switch (action) {
      case 'cat': meow(); break;
      case 'news':
        newsIndex = (newsIndex + 1) % V.news.length;
        document.getElementById('news').textContent = V.news[newsIndex];
        sound('paper');
        break;
      case 'start': begin(data.started && state.phase === 'end'); break;
      case 'resume': begin(); break;
      case 'sound': toggleAudio(); break;
      case 'cover':
        hide(); data.cover = true; persist(); render(); sound('paper'); break;
      case 'close': hide(); break;
      case 'comment': toggleComment(key); break;
      case 'decide':
        data.draft.decision = data.draft.decision === key ? '' : key;
        syncForm(); sound('paper'); break;
      case 'read': case 'next': case 'open': case 'leave': move({ type: action }); break;
      case 'submit': submit(); break;
      case 'confirm-submit': submit(true); break;
      case 'confirm-rest': move({ type: 'rest', kind:key }); break;
      case 'choose': move({ type:'choose', event:state.event.id, option:key }); break;
      case 'pick-file': modal.querySelector('#save-file').click(); break;
      case 'confirm-restore': restore(); break;
      case 'confirm-rewind': rewind(Number(key)); break;
      case 'new':
        if (state.phase === 'end') begin(true);
        else show('new');
        break;
      case 'confirm-new': begin(true); break;
      case 'backup': case 'settings': case 'guide': case 'journal': case 'album':
      case 'moods': case 'rewind': case 'collection': case 'memory':
      case 'detail': case 'original': case 'rest': case 'card':
        show(action, key); break;
    }
  });

  modal.addEventListener('input', e => {
    if (e.target.id === 'mood-position') V.updateChart(state,e.target);
  });

  app.addEventListener('input', e => {
    if (e.target.id !== 'note') return;
    data.draft.note = e.target.value;
    document.getElementById('note-length').textContent = data.draft.note.length;
    persist();
  });

  document.addEventListener('keydown', e => {
    if (modal.open || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
      e.shiftKey || e.repeat || e.target.closest('input,textarea,[contenteditable]')) return;
    if (e.key === 'Enter') {
      if (e.target.closest('button,summary')) return;
      e.preventDefault();
      if (data.cover) begin(data.started && state.phase === 'end');
      else if (state.phase === 'receipt' || state.phase === 'outcome') move({ type:'next' });
      else if (E.allowed(state).length) submit();
      return;
    }
    if (data.cover) return;
    if (state.phase === 'encounter' && /^[123]$/.test(e.key)) {
      e.preventDefault();
      app.querySelectorAll('[data-do="choose"]')[Number(e.key)-1].click();
      return;
    }
    if (!E.allowed(state).length) return;
    const digit = '1234'.indexOf(e.key);
    const letter = 'asdf'.indexOf(e.key.toLowerCase());
    const btn = digit >= 0 ? app.querySelectorAll('[data-do="comment"]')[digit] :
      letter >= 0 ? app.querySelectorAll('.decisions button')[letter] : null;
    if (btn) {
      e.preventDefault();
      btn.click();
      btn.scrollIntoView({ block:'nearest' });
    }
  });

  if (loaded.migrated) persist();
  render(false);
  if (warned) message('浏览器未开放存储，关闭页面后进度将丢失。', 4600);
  else if (loaded.recovered) message('存档异常，已恢复可读取的进度。', 4000);
  else if (loaded.migrated) message('旧进度和图鉴已接续。心情从 60 开始，过去的评分不变。', 4800);
})();
