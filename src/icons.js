(function (root) {
  'use strict';
  const paths = {
    face: '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 9.5h.15M15.5 9.5h.15M7.8 14q4.2 6 8.4 0"/>',
    spark: '<path d="M10 3c0 6 3 9 9 9-6 0-9 3-9 9 0-6-3-9-8-9 5 0 8-3 8-9ZM19 2v6m-3-3h6m-2 11v5m-2.5-2.5h5"/>',
    ticket: '<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4zM15 5v2.5M15 11v2m0 3.5V19"/>',
    book: '<path d="M2 4c4-1 7 0 10 2 3-2 6-3 10-2v15c-4-1-7 0-10 2-3-2-6-3-10-2zM12 6v15"/>',
    medal: '<circle cx="12" cy="9" r="6.5"/><path d="M7 14l-2 8 4-2 3 2 3-2 4 2-2-8M12 6.3v5.4M9.3 9h5.4"/>',
    heart: '<path d="M20.8 4.9C18 2.1 14 3.1 12 6 10 3.1 6 2.1 3.2 4.9c-2.6 2.7-2 6.2.8 9.3l8 7.1 8-7.1c2.8-3.1 3.4-6.6.8-9.3Z"/>',
    stack: '<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
    files: '<path d="M7 3h10l4 4v11H7zM16 3v5h5M3 7v15h14M11 11h6m-6 3h4"/>',
    trophy: '<path d="M6 3h12v5c0 5-3 8-6 8s-6-3-6-8zM6 5H2c0 5 1.7 7 5 7m11-7h4c0 5-1.7 7-5 7M12 16v5M7 21h10"/>',
    sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3.2 3 0 6m3-9q6 6 0 12"/>',
    mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16.5 9l5 6m0-6-5 6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m9 4 1-2h4l1 2 2 1 2.5-.1 2 3.5L20 11v2l1.5 2.6-2 3.5L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.1-2-3.5L4 13v-2L2.5 8.4l2-3.5L7 5z"/>',
    help: '<circle cx="12" cy="12" r="9.4"/><path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17h.01"/>',
    stamp: '<path d="M4 17v-2c0-2 5-2 6-4 .9-1.9-2-3.7-2-6 0-4.3 8-4.3 8 0 0 2.3-2.9 4.1-2 6 1 2 6 2 6 4v2zM3 21h18"/>',
    arrow: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
    back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
    left: '<path d="m15 5-7 7 7 7"/>',
    right: '<path d="m9 5 7 7-7 7"/>',
    down: '<path d="m5 9 7 7 7-7"/>',
    cross: '<path d="M5 5l14 14m0-14L5 19"/>',
    redo: '<path d="M3 5v6h6M3 11a9 9 0 1 1 2 7"/>',
    pen: '<path d="M3 21l1.5-6L16 3.5Q18 1.5 20.5 4 23 6.5 21 8.5L9 20zM14 6l5 5M5 15l4 4M14 21h7"/>',
    check: '<path d="M3 12.5 9 19 21 5" stroke-width="2.6"/>',
    shield: '<path d="M3 5l9-3 9 3v6c0 5-4 9-9 11-5-2-9-6-9-11zM8 12l3 3 5-6"/>',
    cup: '<path d="M3 9h14v5c0 4-2 6-7 6s-7-2-7-6zM17 10h2a3 3 0 0 1 0 6h-2M5 2l1 3m4-3 1 3m4-3 1 3M2 22h17"/>',
    clip: '<path d="M20 11l-9 9a5.3 5.3 0 1 1-7.5-7.5L13.2 3a3.5 3.5 0 1 1 5 5l-9.8 9.6a1.8 1.8 0 0 1-2.5-2.5L15 6"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 6 9 7 9-7"/>',
    bulb: '<path d="M9 17c0-5-4-4-4-9a7 7 0 1 1 14 0c0 5-4 4-4 9zM10 21h4"/>',
    lock: '<rect x="4" y="10" width="16" height="12" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 15v2"/>',
    home: '<path d="M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10"/>',
    journal: '<rect x="5" y="3" width="16" height="18" rx="2"/><path d="M2 7h5m-5 5h5m-5 5h5m4-9h6m-6 4h5"/>',
    notice: '<path d="M3 10v5h5l11 5V4L8 10zM6 15l2 6h4l-2.3-5M22 10v4M8 10v5"/>',
    tick: '<path d="M2 11c3 2 6 5 7 9C13 12 17 6 23 2" stroke-width="3.2"/>',
    menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
    save: '<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    plus: '<path d="M12 4v16M4 12h16"/>',
    alert: '<path d="m12 3 10 18H2zM12 9v5m0 3h.01"/>',
    search: '<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>'
  };
  function icon(id, extra = '') {
    return `<svg class="icon ${extra}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths[id] || ''}</svg>`;
  }
  const mark = `<svg viewBox="0 0 52 42" class="brand-mark" aria-hidden="true" fill="currentColor">
    <path d="M1 7h4v28c6-1 15 0 21 5-9-2-15-2-25-1zm50 0v32c-10-1-16-1-25 1 6-5 15-6 21-5V7z"/>
    <path d="M7 2q10 0 18 6v28q-7-5-18-4zM45 2q-10 0-18 6v28q7-5 18-4z"/>
    <path d="M34 4.2 40 2v20l-3-2.2-3 4z" fill="var(--red)" stroke="var(--paper)" stroke-width="1.1"/>
  </svg>`;
  root.ReviewerIcons = { icon, mark };
})(globalThis);
