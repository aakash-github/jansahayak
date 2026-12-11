/* JanSahayak deck engine: scaling, steps (builds), navigation, overview, notes, presenter window, and the bridge
   to the real app (app/index.html) that the demo slides drive. Works from file:// with no server. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const stage = $('#stage');
  const SLIDES = $$('.slide');
  const MAIN = SLIDES.filter(s => !s.classList.contains('appendix'));
  const FX = window.FX = window.FX || {};
  const D = window.DECK = { i: 0, step: 0, short: false, t0: null, slideT0: Date.now() };
  const listeners = {};
  D.on = (ev, fn) => (listeners[ev] = listeners[ev] || []).push(fn);
  D.emit = (ev, ...a) => (listeners[ev] || []).forEach(fn => fn(...a));
  D.sleep = sleep;

  // ---------------------------------------------------------------- scale the 1920x1080 stage to the window
  function fit() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transformOrigin = '50% 50%';
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    D.scale = s;
  }
  addEventListener('resize', fit); fit();

  // ---------------------------------------------------------------- steps
  const stepsOf = el => +(el.dataset.steps || 0);
  function applyBuilds(el, step) {
    el.querySelectorAll('[data-b]').forEach(n => n.classList.toggle('on', +n.dataset.b <= step));
    el.querySelectorAll('[data-hide]').forEach(n => n.classList.toggle('gone', +n.dataset.hide <= step));
    for (let k = 1; k <= Math.max(stepsOf(el), 1); k++) el.classList.toggle('st-' + k, k <= step);
    el.dataset.step = step;
  }

  // ---------------------------------------------------------------- go to a slide / step
  function go(i, step = 0, opt = {}) {
    i = Math.max(0, Math.min(SLIDES.length - 1, i));
    const el = SLIDES[i], prev = SLIDES[D.i], prevStep = D.step;
    step = Math.max(0, Math.min(stepsOf(el), step));
    const changed = el !== prev || opt.force;
    if (changed) {
      if (prev && prev !== el) { prev.classList.remove('active'); prev.classList.add('past'); (FX[prev.id] || {}).leave?.(); }
      SLIDES.forEach(s => { if (s !== el) s.classList.toggle('past', SLIDES.indexOf(s) < i); });
      el.classList.remove('past');
      applyBuilds(el, step);
      void el.offsetWidth;
      el.classList.add('active');
      D.slideT0 = Date.now();
    } else applyBuilds(el, step);
    D.i = i; D.step = step;
    document.body.classList.toggle('show-app', !!el.dataset.app);
    document.body.classList.toggle('show-replay', !!el.dataset.app);
    document.body.classList.toggle('no-chrome', el.id === 's-cold' || el.id === 's-close');
    const fx = FX[el.id] || {};
    const fast = opt.fast || (!changed && Math.abs(step - prevStep) > 1) || (!changed && step < prevStep);
    if (changed) fx.enter?.(step, { fast: opt.fast || step > 0, from: prevStep });
    else fx.step?.(step, prevStep, { fast });
    chrome(el, i);
    history.replaceState(null, '', '#' + (i + 1) + (step ? '.' + step : ''));
    syncPresenter();
    if (D.t0 == null && (i > 0 || step > 0)) D.t0 = Date.now();
  }
  D.go = go;
  const isSkipped = s => D.short && s.dataset.optional;
  function next() {
    const el = SLIDES[D.i];
    if (D.step < stepsOf(el)) return go(D.i, D.step + 1);
    let j = D.i + 1; while (j < SLIDES.length && isSkipped(SLIDES[j])) j++;
    if (j < SLIDES.length) go(j, 0);
  }
  function prev() {
    if (D.step > 0) return go(D.i, D.step - 1);
    let j = D.i - 1; while (j >= 0 && isSkipped(SLIDES[j])) j--;
    if (j >= 0) go(j, stepsOf(SLIDES[j]), { fast: true });
  }
  D.next = next; D.prev = prev;

  // ---------------------------------------------------------------- chrome: chapter, brief rail, counter, progress
  const doneParts = i => {
    const s = new Set();
    MAIN.slice(0, Math.min(i, MAIN.length)).forEach(x => (x.dataset.brief || '').split(',').filter(Boolean).forEach(p => s.add(p)));
    return s;
  };
  function chrome(el, i) {
    const mi = MAIN.indexOf(el);
    const ch = el.dataset.chapter || '';
    $('#chapter').innerHTML = ch ? `<b>${String(mi >= 0 ? mi + 1 : 'B').padStart(2, '0')}</b>${ch}` : '';
    const now = (el.dataset.brief || '').split(',').filter(Boolean), done = doneParts(mi >= 0 ? mi : MAIN.length);
    $$('#rail .p').forEach(p => { p.classList.toggle('now', now.includes(p.dataset.p)); p.classList.toggle('done', !now.includes(p.dataset.p) && done.has(p.dataset.p)); });
    document.body.classList.toggle('app-slide', !!el.dataset.app);
    $('#count').textContent = (mi >= 0 ? `${mi + 1} / ${MAIN.length}` : `backup ${SLIDES.indexOf(el) - MAIN.length + 1}`) + (D.short ? ' · short' : '');
    $('#progress').style.width = (100 * (mi >= 0 ? (mi + (stepsOf(el) ? D.step / (stepsOf(el) + 1) : 0)) / (MAIN.length - 1) : 1)) + '%';
  }

  // ---------------------------------------------------------------- notes
  const notesOf = el => (el.querySelector('.notes')?.textContent || '').trim();
  function notesHTML(el, step) {
    return notesOf(el).split('\n').map(l => {
      const m = l.match(/\[(\d+)\]/), cur = m ? +m[1] === step : step === 0 && !/→/.test(l);
      return `<div ${cur ? 'data-cur="1" ' : ''}style="padding:3px 0;${cur ? 'color:#ffb37a;font-weight:600' : ''}">${l.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</div>`;
    }).join('');
  }
  function renderNotesBar() {
    const el = SLIDES[D.i];
    $('#notes-bar').innerHTML = `<div class="meta">${el.dataset.title} · step ${D.step}/${stepsOf(el)} · target ${el.dataset.time || 0}s</div>${notesHTML(el, D.step)}`;
  }
  D.on('sync', () => { if ($('#notes-bar').classList.contains('on')) renderNotesBar(); });

  // ---------------------------------------------------------------- presenter window (opened with P)
  let P = null;
  const target = el => { const mi = MAIN.indexOf(el); return MAIN.slice(0, Math.max(0, mi)).filter(s => !isSkipped(s)).reduce((a, s) => a + +(s.dataset.time || 0), 0); };
  function syncPresenter() {
    D.emit('sync');
    if (!P || P.closed) return;
    const el = SLIDES[D.i];
    let j = D.i + 1; while (j < SLIDES.length && isSkipped(SLIDES[j])) j++;
    const nx = SLIDES[j];
    const total = MAIN.filter(s => !isSkipped(s)).reduce((a, s) => a + +(s.dataset.time || 0), 0);
    P.postMessage({ src: 'js-deck-state', title: el.dataset.title, chapter: el.dataset.chapter, n: MAIN.indexOf(el) + 1, of: MAIN.length,
      step: D.step, steps: stepsOf(el), notes: notesHTML(el, D.step), next: D.step < stepsOf(el) ? `next build on this slide (${D.step + 1}/${stepsOf(el)})` : (nx ? nx.dataset.title : '— end —'),
      t0: D.t0, slideT0: D.slideT0, target: target(el), slideTime: +(el.dataset.time || 0), total, short: D.short }, '*');
  }
  D.sync = syncPresenter;
  const PRESENTER = `<!doctype html><html><head><meta charset="utf-8"><title>Presenter · JanSahayak</title><style>
    body{margin:0;background:#0a0f1d;color:#eef1f8;font:16px/1.5 'Segoe UI',system-ui,sans-serif;padding:22px 28px}
    .top{display:flex;gap:18px;align-items:baseline;flex-wrap:wrap}.t{font-size:30px;font-weight:800}.c{color:#9aa6c2;letter-spacing:.16em;text-transform:uppercase;font-size:13px}
    .clocks{display:flex;gap:14px;margin:16px 0}.clk{background:#121a2f;border:1px solid #253152;border-radius:12px;padding:10px 16px;min-width:150px}
    .clk b{display:block;font:800 30px Consolas,monospace}.clk span{color:#9aa6c2;font-size:12px;letter-spacing:.12em;text-transform:uppercase}
    .ok b{color:#3ddc97}.late b{color:#ff6b7a}.notes{background:#121a2f;border:1px solid #253152;border-radius:14px;padding:16px 20px;font-size:19px;max-height:52vh;overflow:auto}
    .nx{margin-top:14px;color:#9aa6c2}.nx b{color:#eef1f8}.btns{margin-top:14px;display:flex;gap:10px}button{background:#18223b;color:#eef1f8;border:1px solid #33416a;border-radius:10px;padding:10px 18px;font-size:16px;cursor:pointer}
    </style></head><body><div class="top"><div class="t" id="t"></div><div class="c" id="c"></div><div class="c" id="n"></div></div>
    <div class="clocks"><div class="clk"><b id="el">0:00</b><span>elapsed</span></div><div class="clk"><b id="tg">0:00</b><span>target at this slide</span></div>
    <div class="clk" id="pc"><b id="pace">on time</b><span>pace</span></div><div class="clk"><b id="sl">0:00</b><span id="slt">this slide</span></div></div>
    <div class="notes" id="notes"></div><div class="nx">Next: <b id="nx"></b></div>
    <div class="btns"><button onclick="send('prev')">◀ back</button><button onclick="send('next')">next ▶</button><button onclick="send('short')">short mode</button><button onclick="send('timer')">reset timer</button><button onclick="send('black')">black</button></div>
    <script>
    let S=null;const f=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
    function send(cmd){opener&&opener.postMessage({src:'js-pres',cmd},'*')}
    addEventListener('message',e=>{const m=e.data||{};if(m.src!=='js-deck-state')return;S=m;
      t.textContent=m.title;c.textContent=m.chapter||'';n.textContent=(m.n>0?m.n+' / '+m.of:'backup')+' · step '+m.step+'/'+m.steps+(m.short?' · short mode':'');
      notes.innerHTML=m.notes;nx.textContent=m.next;const cu=notes.querySelector('[data-cur]');if(cu)cu.scrollIntoView({block:'center'});tick()});
    function tick(){if(!S)return;const now=Date.now(),el=S.t0?(now-S.t0)/1000:0,sl=(now-S.slideT0)/1000;
      document.getElementById('el').textContent=f(el);tg.textContent=f(S.target)+' / '+f(S.total);sl_=document.getElementById('sl');sl_.textContent=f(sl);
      slt.textContent='this slide (target '+S.slideTime+'s)';const d=el-S.target-Math.min(sl,S.slideTime);
      pace.textContent=Math.abs(d)<15?'on time':(d>0?f(d)+' behind':f(-d)+' ahead');pc.className='clk '+(d>20?'late':'ok')}
    setInterval(tick,500);
    addEventListener('keydown',e=>{const k=e.key;if(['ArrowRight','PageDown',' ','Enter'].includes(k)){e.preventDefault();send('next')}
      else if(['ArrowLeft','PageUp','Backspace'].includes(k)){e.preventDefault();send('prev')}});
    send('hello');
    <\/script></body></html>`;
  function openPresenter() {
    P = window.open('', 'js-presenter', 'width=1180,height=820');
    if (!P) return toast('Allow pop-ups for this file to open the presenter window');
    P.document.open(); P.document.write(PRESENTER); P.document.close();
    setTimeout(syncPresenter, 300);
  }
  addEventListener('message', e => {
    const m = e.data || {}; if (m.src !== 'js-pres') return;
    if (m.cmd === 'next') next(); else if (m.cmd === 'prev') prev(); else if (m.cmd === 'short') toggleShort();
    else if (m.cmd === 'timer') { D.t0 = Date.now(); syncPresenter(); } else if (m.cmd === 'black') $('#black').classList.toggle('on');
    else if (m.cmd === 'hello') syncPresenter();
  });

  // ---------------------------------------------------------------- overview, help, toast, short mode
  function buildOverview() {
    const tile = (s, k, lbl) => `<div class="tile ${s.dataset.optional ? 'opt' : ''} ${SLIDES.indexOf(s) === D.i ? 'cur' : ''}" data-i="${SLIDES.indexOf(s)}">
      <div class="n">${lbl}</div><div class="t">${s.dataset.title}</div><div class="c">${s.dataset.chapter || ''} · ${s.dataset.time || 0}s</div></div>`;
    const BACK = SLIDES.filter(s => s.classList.contains('appendix'));
    $('#overview').innerHTML = `<h3>Main · about ${Math.round(MAIN.reduce((a, s) => a + +(s.dataset.time || 0), 0) / 60)} min (short mode skips the optional ones)</h3>
      <div class="grid">${MAIN.map((s, k) => tile(s, k, String(k + 1).padStart(2, '0'))).join('')}</div>` +
      (BACK.length ? `<h3>Backup slides for questions</h3><div class="grid">${BACK.map((s, k) => tile(s, k, 'B' + (k + 1))).join('')}</div>` : '');
    $$('#overview .tile').forEach(t => t.onclick = () => { $('#overview').classList.remove('on'); go(+t.dataset.i, 0); });
  }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); }
  D.toast = toast;
  function toggleShort() { D.short = !D.short; toast(D.short ? 'Short mode: optional slides are skipped (≈ 9 min)' : 'Full mode: all slides (≈ 10½ min)'); chrome(SLIDES[D.i], D.i); syncPresenter(); }

  // ---------------------------------------------------------------- keys
  let numBuf = '', numT;
  addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey || e.altKey)) onKey(e.key, e); });
  D.onKey = (k) => onKey(k, { preventDefault() {} });
  function onKey(k, e) {
    if ($('#overview').classList.contains('on') && k !== 'Escape' && k.toLowerCase() !== 'o') return;
    if (/^\d$/.test(k)) { numBuf += k; clearTimeout(numT); numT = setTimeout(() => (numBuf = ''), 1500); return; }
    if (k === 'Enter' && numBuf) { const n = +numBuf; numBuf = ''; return go(n - 1, 0); }
    if (['ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0, 0); else if (k === 'End') go(MAIN.length - 1, 0);
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
    else if (k === 'p' || k === 'P') openPresenter();
    else if (k === 'n' || k === 'N') { $('#notes-bar').classList.toggle('on'); renderNotesBar(); }
    else if (k === 'o' || k === 'O' || k === 'Escape') { const o = $('#overview'); if (!o.classList.contains('on')) buildOverview(); o.classList.toggle('on'); }
    else if (k === 'b' || k === 'B' || k === '.') $('#black').classList.toggle('on');
    else if (k === 's' || k === 'S') toggleShort();
    else if (k === 't' || k === 'T') { D.t0 = Date.now(); D.slideT0 = Date.now(); toast('Timers reset'); syncPresenter(); }
    else if (k === 'h' || k === 'H' || k === '?') $('#help').classList.toggle('on');
    else if (k === 'r' || k === 'R') { if (SLIDES[D.i].dataset.app) { APP.reset(); go(D.i, 0, { force: true }); toast('Demo restarted'); } }
  }
  // never let the app frame keep the keyboard
  addEventListener('blur', () => setTimeout(() => { if (document.activeElement === APP.frame) { APP.frame.blur(); window.focus(); } }, 0));
  $('#help').onclick = () => $('#help').classList.remove('on');
  let idle; addEventListener('mousemove', () => { document.body.classList.remove('cursor-hidden'); clearTimeout(idle); idle = setTimeout(() => document.body.classList.add('cursor-hidden'), 2500); });

  // ---------------------------------------------------------------- the real app (replay), driven by the demo slides
  const APP = window.APP = { frame: $('#app'), log: [], owner: null, chain: Promise.resolve(), waiters: [] };
  APP.frame.src = 'app/index.html';
  addEventListener('message', e => {
    const m = e.data || {}; if (m.src !== 'js-app') return;
    APP.waiters = APP.waiters.filter(w => { if (w.type === m.type) { w.res(m); return false; } return true; });
    if (m.type === 'key') { D.onKey(m.key); return; }
    D.emit('app:' + m.type, m.key);
  });
  const post = cmd => APP.frame.contentWindow?.postMessage({ src: 'js-deck', ...cmd }, '*');
  const waitFor = (type, ms) => new Promise(res => { const w = { type, res }; APP.waiters.push(w); setTimeout(() => res(null), ms); });
  async function reload() {
    const ready = waitFor('ready', 6000);
    APP.frame.src = 'app/index.html?t=' + Date.now();
    await ready; await sleep(150);
  }
  async function run(a, fast) {
    if (a.cmd === 'type' || a.cmd === 'tap') {
      post({ cmd: 'delay', ms: fast ? 0 : (a.delay ?? 1700) });
      const got = waitFor('reply', 9000);
      post({ ...a, fast });
      await got; await sleep(fast ? 250 : 400);
    } else if (a.cmd === 'newchat') { post(a); await sleep(fast ? 500 : 800); }
    else if (a.cmd === 'scroll') { post({ ...a, fast }); await sleep(fast ? 60 : 700); }
  }
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const isPrefix = (a, b) => a.length <= b.length && a.every((x, k) => same(x, b[k]));
  // Make the app show exactly what `owner` (a slide) needs after `actions`. The last `animated` actions (the step just
  // entered) play at normal speed; anything missing before them is caught up instantly.
  APP.sync = (owner, actions, animated = 0) => {
    APP.chain = APP.chain.then(async () => {
      if (APP.owner === owner && isPrefix(actions, APP.log) && !isPrefix(APP.log, actions)) {   // stepped back
        const dropped = APP.log.slice(actions.length);
        if (dropped.every(a => a.cmd === 'scroll')) {                       // only scrolled: scroll back, no reload
          const sc = actions.filter(a => a.cmd === 'scroll').pop();
          await run(sc || { cmd: 'scroll', to: 'top' }, true); APP.log = actions.slice(); return;
        }
        await reload(); APP.log = [];                                       // a message or tap undone: rebuild that screen
      }
      if (APP.owner !== owner || !isPrefix(APP.log, actions)) { await reload(); APP.owner = owner; APP.log = []; }
      if (!APP.log.length) {                                    // fresh page: anything before the last "new chat" can't be seen
        const ln = actions.map(a => a.cmd).lastIndexOf('newchat');
        if (ln > 0) APP.log = actions.slice(0, ln);
      }
      const start = APP.log.length;
      for (let k = start; k < actions.length; k++) { await run(actions[k], k < actions.length - animated); APP.log.push(actions[k]); }
    }).catch(err => console.error(err));
    return APP.chain;
  };
  APP.reset = () => { APP.owner = null; APP.log = []; };
  APP.veil = html => { const v = $('#veil'); if (html) { $('#veil-txt').innerHTML = html; v.classList.add('on'); } else v.classList.remove('on'); };

  // ---------------------------------------------------------------- start
  addEventListener('load', () => {
    Object.entries(FX).forEach(([id, fx]) => { const el = document.getElementById(id); if (el) fx.init?.(el); });
    const m = location.hash.match(/^#(\d+)(?:\.(\d+))?/);
    go(m ? +m[1] - 1 : 0, m ? +(m[2] || 0) : 0, { force: true, fast: !!m });
    const press = +(new URLSearchParams(location.search).get('press') || 0);
    for (let k = 1; k <= press; k++) setTimeout(next, 1500 + k * 2600);
  });
})();
