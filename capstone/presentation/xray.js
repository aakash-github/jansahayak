/* X-ray of one request (slide "Inside one request") and the four stress tests. Every number shown comes from the
   replayed response in data/replay.js: the recorded AI outputs and trace numbers, plus our real backend's results. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const secs = ms => ms >= 1000 ? (ms / 1000).toFixed(2) + ' s' : (ms < 1 ? '<1 ms' : Math.round(ms) + ' ms');
  const REP = window.REPLAY, TURN = Object.fromEntries(REP.turns.map(t => [t.key, t])), CH = REP.chunks;
  const D = window.DECK, APP = window.APP, FX = window.FX = window.FX || {};
  let gen = 0;   // bumps on every new render, so an older animation stops when the presenter moves on
  const alive = g => g === gen;
  async function stagger(nodes, ms, g, fast) {
    for (const n of nodes) { if (fast || !alive(g)) { n.classList.add('in'); continue; } n.classList.add('in'); await sleep(ms); }
  }
  function onceReply(key, ms = 7000) {
    return new Promise(res => {
      let done = false; const t = setTimeout(() => { if (!done) { done = true; res(false); } }, ms);
      D.on('app:reply', k => { if (!done && k === key) { done = true; clearTimeout(t); res(true); } });
    });
  }

  // ---------------------------------------------------------------- the panel
  const NODES = [
    { k: 'intake', n: '1', nm: 'Intake', ty: 'AI · reads', ai: true },
    { k: 'router', n: '2', nm: 'Router', ty: 'code · picks a road' },
    { k: 'rules', n: '3', nm: 'Rules engine', ty: 'code · eligibility' },
    { k: 'search', n: '4', nm: 'Hybrid search', ty: 'code + embeddings' },
    { k: 'answer', n: '5', nm: 'Answer', ty: 'AI · explains', ai: true },
    { k: 'critic', n: '6', nm: 'Critic', ty: 'code · checks' },
    { k: 'follow', n: '7', nm: 'Follow-up', ty: 'code · asks next' },
  ];
  const GAP = 82;
  let X = null;

  function analyse(t) {
    const r = t.resp, tr = r.trace || {}, path = tr.path || [], nm = tr.node_ms || {}, tm = tr.tool_ms || {};
    const tools = path.includes('executor') || path.includes('scheme_tools');
    const used = { intake: true, router: true, rules: tools, search: tools && (tr.tools || []).includes('search'),
      answer: path.includes('answer'), critic: path.includes('critic'), follow: path.includes('suggest') };
    const ms = { intake: nm.intake || 0, router: 0, rules: (tm.eligibility || 0) + (tm.documents || 0) + (tm.links || 0), search: tm.search || 0,
      answer: nm.answer || 0, critic: nm.critic || 0, follow: nm.suggest || 0 };
    const intakeAI = t.kind === 'type', answerAI = used.answer && (r.schemes || []).length > 0;
    let missing = (intakeAI + answerAI) - (tr.llm_calls || 0);
    const cached = { intake: false, answer: false };
    if (missing > 0 && answerAI) { cached.answer = true; missing--; }
    if (missing > 0 && intakeAI) cached.intake = true;
    return { t, r, tr, used, ms, intakeAI, answerAI, cached, total: tr.ms || 1 };
  }
  function buildSpine() {
    const sp = $('#spine'); sp.querySelectorAll('.node').forEach(n => n.remove());
    NODES.forEach((d, i) => {
      const n = el('div', 'node' + (d.ai ? ' ai' : ''), `<div class="dot">${d.n}</div><div><div class="nm">${d.nm}</div><div class="ty">${d.ty}</div></div><div class="ms"></div>`);
      n.id = 'n-' + d.k; n.style.top = (i * GAP) + 'px'; sp.appendChild(n);
    });
    $('#spine-fill').style.height = '0px';
  }
  function head(t, kind) {
    const m = t.length > 64 ? t.slice(0, 62) + '…' : t;
    $('#x-sub').textContent = kind === 'tap' ? `tapped: “${m}”` : `“${m}”`;
  }
  function clearStats() { ['ms', 'ai', 'tok', 'tools', 'cache'].forEach(k => { $('#st-' + k + ' .v').textContent = '–'; $('#st-' + k).classList.remove('hot'); }); }
  function idle(html) {
    gen++; X = null; buildSpine(); clearStats();
    $('#bars').innerHTML = ''; $('#ticks').innerHTML = ''; $('#x-tid').textContent = '';
    $('#detail').innerHTML = `<div class="idle">${html}</div>`;
  }
  function load(key) {
    gen++; X = analyse(TURN[key]); buildSpine();
    $('#detail').innerHTML = ''; $('#bars').innerHTML = ''; $('#ticks').innerHTML = '';
    head(X.t.msg, X.t.kind); $('#x-tid').textContent = 'trace ' + (X.tr.id || ''); clearStats();
  }
  function stats() {
    const t = X.tr;
    $('#st-ms .v').textContent = secs(t.ms || 0);
    $('#st-ai .v').textContent = t.llm_calls ?? 0;
    $('#st-tok .v').textContent = (t.tokens_total ?? ((t.tokens_in || 0) + (t.tokens_out || 0))).toLocaleString('en-IN');
    $('#st-tools .v').textContent = t.tool_calls ?? 0;
    $('#st-cache .v').textContent = t.cache_hits ?? 0;
    $('#st-cache').classList.toggle('hot', (t.cache_hits || 0) > 0);
    $('#ticks').innerHTML = `<span>0</span><span>${secs(t.ms || 0)}</span>`;
  }
  function addSeg(k) {
    const ms = X.ms[k]; if (!X.used[k] || ms < 40) return;
    const d = NODES.find(n => n.k === k), kind = X.cached[k] ? 'cache' : d.ai ? 'ai' : 'code';
    const s = el('div', 'seg ' + kind); $('#bars').appendChild(s);
    const w = Math.max(2, 100 * ms / X.total);
    void s.offsetWidth; s.style.width = w + '%';
    if (w > 9) s.textContent = `${d.nm} ${secs(ms)}`;
  }
  function markNode(k, state) {
    const n = $('#n-' + k), i = NODES.findIndex(d => d.k === k);
    if (X.cached[k]) n.classList.add('cached');
    if (state === 'skip') { n.classList.add('skip'); n.querySelector('.ms').textContent = 'skipped'; return; }
    $$('#spine .node.active').forEach(a => { a.classList.remove('active'); a.classList.add('done'); });
    n.classList.add(state === 'active' ? 'active' : 'done');
    const note = X.cached[k] ? 'cache' : (k === 'intake' && !X.intakeAI) ? 'no AI' : '';
    n.querySelector('.ms').textContent = note || secs(X.ms[k]);
    $('#spine-fill').style.height = (i * GAP + 26) + 'px';
  }
  function view(html, fast) {
    const d = $('#detail'), old = d.querySelectorAll('.dview, .idle');
    old.forEach(o => { if (fast) o.remove(); else { o.classList.remove('in'); setTimeout(() => o.remove(), 450); } });
    const v = el('div', 'dview', html); d.appendChild(v);
    if (!fast) void v.offsetWidth; v.classList.add('in');
    return v;
  }
  const TITLE = (t, tag, cls = '') => `<div class="dtitle">${t}<span class="tag ${cls}">${tag}</span></div>`;
  const fmt = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(S\d)\]/g, '<span class="cite">[$1]</span>');

  // ---------------------------------------------------------------- step views
  const RENDER = {};
  RENDER.intake = async (fast, g) => {
    const r = X.r, p = r.profile || {};
    let tag = 'AI CALL 1 · Qwen3-8B', cls = 'ai', arrow = `<div class="flow-arrow">Qwen3-8B → JSON (constrained shape, validated in code) · ${secs(X.ms.intake)}</div>`;
    if (!X.intakeAI) { tag = 'NO AI CALL'; cls = ''; arrow = `<div class="flow-arrow code">a tapped button is already structured → stored directly, no AI</div>`; }
    else if (X.cached.intake) { tag = 'CACHE HIT'; cls = 'cache'; arrow = `<div class="flow-arrow cache">same prompt seen before → saved reply reused · 0 AI calls</div>`; }
    const intent = { find: 'find_schemes', focus: 'scheme_question', which: 'scheme_question', ask: 'find_schemes', refuse: 'out_of_scope' }[r.mode] || r.mode;
    const lang = /[ऀ-ॿ]/.test(X.t.msg) ? 'hi' : 'en';
    const rows = Object.entries(p).map(([k, v]) => `<div class="row">  <span class="k">"${esc(k)}"</span>: ${typeof v === 'number' ? `<span class="n">${v}</span>` : `<span class="s">"${esc(v)}"</span>`},</div>`);
    const v = view(`${TITLE('Intake', tag, cls)}<div class="bubble-q">${esc(X.t.msg)}</div>${arrow}
      <div class="json"><div class="row in">{ <span class="k">"profile"</span>: {</div>${rows.join('')}<div class="row">  },</div><div class="row">  <span class="k">"intent"</span>: <span class="s">"${intent}"</span>, <span class="k">"lang"</span>: <span class="s">"${lang}"</span> }</div></div>`, fast);
    if (!fast) await sleep(700);
    await stagger([...v.querySelectorAll('.json .row:not(.in)')], 300, g, fast);
  };
  const ROADS = [
    ['ask', 'We do not know who you are yet → ask: farmer, student or business?'],
    ['refuse', 'Off topic → a polite, fixed reply in your language'],
    ['which', '“How do I apply?”, but for which scheme? → ask which one'],
    ['focus', 'One scheme named or tapped → its rules and its PDFs only'],
    ['find', 'Profile known → find every scheme that may fit'],
  ];
  RENDER.router = async (fast, g) => {
    const v = view(`${TITLE('Router', 'CODE · 0 AI CALLS')}<div class="dsub">Plain Python decides which road this message takes</div>
      <div class="roads">${ROADS.map(([k, d]) => `<div class="road" data-k="${k}"><div class="rn">${k}</div><div class="rd">${d}</div></div>`).join('')}</div>`, fast);
    if (!fast) await sleep(1100);
    if (alive(g)) v.querySelectorAll('.road').forEach(r => r.classList.add(r.dataset.k === X.r.mode ? 'pick' : 'no'));
  };
  const ST = { potentially_eligible: ['may be eligible', 'ok'], more_info_needed: ['needs 1 detail', 'warn'] };
  RENDER.rules = async (fast, g) => {
    const sch = (X.r.schemes || []).slice(0, 5);
    const v = view(`${TITLE('Rules engine', 'CODE · ' + secs(X.ms.rules))}<div class="dsub">Every rule is data, checked against the profile: met · not met · unknown</div>
      <div class="xschemes">${sch.map((s, i) => {
        const [lab, cls] = ST[s.status] || ['not eligible', 'bad'];
        const conds = (s.conditions || []).slice(0, 3).map(c => `<span class="cond ${c.result}"><b>${c.result === 'met' ? '✓' : c.result === 'not_met' ? '✗' : '?'}</b>${esc(c.text)}</span>`).join('');
        return `<div class="sch ${i === 0 ? 'first' : ''}"><div class="top"><span class="nm">${esc(s.short_name || s.name)}</span><span class="st ${cls}">${lab}</span></div><div class="xconds">${conds}</div></div>`;
      }).join('')}</div>`, fast);
    for (const s of v.querySelectorAll('.sch')) {
      s.classList.add('in'); if (!fast && alive(g)) await sleep(200);
      await stagger([...s.querySelectorAll('.cond')], 180, g, fast);
    }
  };
  const ROW = 35;
  function ccard(id, rank, cls) {
    const c = CH[id] || { title: 'chunk ' + id, page: '?' };
    const e = el('div', 'ccard ' + cls, `<span class="r">#${rank}</span><span class="tt">${esc(c.title)}</span><span class="pg">p.${c.page}</span>`);
    e.dataset.id = id; return e;
  }
  const at = (c, left, width, top, op = 1) => { c.style.left = left; c.style.width = width; c.style.top = top + 'px'; c.style.opacity = op; };
  function searchView(fast) {
    const rt = X.tr.retrieval;
    return view(`${TITLE('Hybrid search', 'CODE + EMBEDDINGS · ' + secs(X.ms.search))}
      <div class="dsub">Only inside the matched schemes' PDFs: ${rt.pool.toLocaleString('en-IN')} of 1,884 passages</div><div class="search" id="srch">
      <div class="lanehead" id="lh1" style="left:0">BM25 · EXACT WORDS</div><div class="lanehead" id="lh2" style="left:51%">DENSE · MEANING</div></div>`, fast);
  }
  function callout(box, rt) {
    const top = rt.reranked[0], pos = a => { const i = a.indexOf(top); return i < 0 ? 'not in top 20' : '#' + (i + 1); };
    const co = el('div', 'callout', `<b>S1 · now #1</b>keywords: ${pos(rt.bm25)}<br>meaning: ${pos(rt.dense)}<br>after fusion: ${pos(rt.fused)}`);
    co.style.left = '69%'; co.style.right = '0'; co.style.top = '30px'; box.appendChild(co); return co;
  }
  RENDER.search = async (fast, g, phase = 'lanes') => {
    const rt = X.tr.retrieval;
    let box = $('#srch');
    if (phase === 'lanes' || !box || fast) {
      searchView(fast); box = $('#srch');
      if (phase === 'lanes') {
        for (let i = 0; i < 6; i++) for (const [ids, cls, left] of [[rt.bm25, 'bm', '0%'], [rt.dense, 'de', '51%']]) {
          if (ids[i] == null) continue;
          const c = ccard(ids[i], i + 1, cls); at(c, left, '49%', 30 + i * ROW, fast ? 1 : 0); box.appendChild(c);
          if (!fast) { void c.offsetWidth; c.style.opacity = 1; if (alive(g)) await sleep(150); }
        }
        return;
      }
      // jump straight to fuse / rerank: lay the cards out in their final places
      $('#lh2').style.opacity = 0;
      if (phase === 'fuse') { $('#lh1').textContent = 'RECIPROCAL RANK FUSION · 12 CANDIDATES'; rt.fused.forEach((id, i) => { const c = ccard(id, i + 1, ''); at(c, '0%', '66%', 30 + i * ROW); box.appendChild(c); }); return; }
      $('#lh1').textContent = 'CROSS-ENCODER RERANK · READS QUESTION + PASSAGE TOGETHER';
      rt.reranked.forEach((id, i) => { const c = ccard(id, i + 1, i < 4 ? 'ev' : ''); c.querySelector('.r').textContent = i < 4 ? 'S' + (i + 1) : '#' + (i + 1); at(c, '0%', '66%', 30 + i * ROW, i < 4 ? 1 : .42); if (!i) c.classList.add('star'); box.appendChild(c); });
      callout(box, rt).classList.add('in'); return;
    }
    if (phase === 'fuse') {
      $('#lh1').textContent = 'RECIPROCAL RANK FUSION · 12 CANDIDATES'; $('#lh2').style.opacity = 0;
      const keep = {};
      box.querySelectorAll('.ccard').forEach(c => { const id = c.dataset.id; if (keep[id] || !rt.fused.includes(+id)) { c.style.opacity = 0; setTimeout(() => c.remove(), 700); } else keep[id] = c; });
      rt.fused.forEach((id, i) => {
        let c = keep[id];
        if (!c) { c = ccard(id, i + 1, ''); at(c, '0%', '49%', 30 + i * ROW, 0); box.appendChild(c); }
        c.classList.remove('bm', 'de'); c.querySelector('.r').textContent = '#' + (i + 1);
        void c.offsetWidth; at(c, '0%', '66%', 30 + i * ROW);
      });
      return;
    }
    if (phase === 'rerank') {
      $('#lh1').textContent = 'CROSS-ENCODER RERANK · READS QUESTION + PASSAGE TOGETHER';
      const cards = {}; box.querySelectorAll('.ccard').forEach(c => { cards[c.dataset.id] = c; });
      rt.reranked.forEach((id, i) => {
        const c = cards[id]; if (!c) return;
        c.style.top = (30 + i * ROW) + 'px';
        c.querySelector('.r').textContent = i < 4 ? 'S' + (i + 1) : '#' + (i + 1);
        setTimeout(() => { c.classList.toggle('ev', i < 4); c.style.opacity = i < 4 ? 1 : .42; if (i === 0) c.classList.add('star'); }, 1300);
      });
      const co = callout(box, rt); await sleep(1700); co.classList.add('in');
    }
  };
  RENDER.answer = async (fast, g) => {
    const r = X.r, cached = X.cached.answer, tin = X.tr.tokens_in;
    const v = view(`${TITLE('Answer', cached ? 'CACHE HIT · 0 AI CALLS' : (X.intakeAI ? 'AI CALL 2 · Qwen3-8B' : 'THE ONLY AI CALL · Qwen3-8B'), cached ? 'cache' : 'ai')}
      <div class="dsub">A small, focused prompt. The model only has to explain.</div>
      <div class="prompt">
        <div class="pblock">👤 Profile <span>${Object.keys(r.profile || {}).length} facts</span></div>
        <div class="pblock">📋 Schemes, every rule decided <span>${(r.schemes || []).length} cards</span></div>
        <div class="pblock">📄 Evidence passages <span>[S1]–[S4]</span></div>
        <div class="pblock">📏 Cite [S#] · “may be eligible” · no links <span>rules</span></div>
      </div>
      ${cached ? '' : `<div class="meter"><div class="v" id="tok">${fast ? (tin || 0).toLocaleString('en-IN') : 0}</div><div class="k">prompt tokens, this request</div><div class="vs">whole catalogue ≈ 5,000</div></div>`}
      <div class="flow-arrow ${cached ? 'cache' : ''}">${cached ? 'identical prompt → saved reply (300 entries, 1 hour)' : 'Qwen3-8B writes · ' + secs(X.ms.answer)}</div>
      <div class="answer-out" id="ans"></div>`, fast);
    await stagger([...v.querySelectorAll('.pblock')], 330, g, fast);
    const tok = v.querySelector('#tok');
    if (tok && !fast) { const t0 = Date.now(); const tick = () => { const k = Math.min(1, (Date.now() - t0) / 1100); tok.textContent = Math.round((tin || 0) * (1 - Math.pow(1 - k, 3))).toLocaleString('en-IN'); if (k < 1 && alive(g)) setTimeout(tick, 30); }; tick(); }
    let txt = (r.message || '').replace(/\n{2,}/g, '\n'); if (txt.length > 330) txt = txt.slice(0, 320).replace(/\s\S*$/, '') + ' …';
    const out = v.querySelector('#ans');
    if (fast) { out.innerHTML = fmt(txt); return; }
    await sleep(900);
    const step = Math.max(2, Math.round(txt.length / 80));
    for (let i = 0; i <= txt.length; i += step) { if (!alive(g)) break; out.innerHTML = fmt(txt.slice(0, i)); await sleep(cached ? 8 : 26); }
    out.innerHTML = fmt(txt);
  };
  const CHECKS = ['Names only schemes that are on the cards', 'Never “you are eligible” or “guaranteed”',
    'No fee or payment requests', 'No phone, Aadhaar or account numbers, no unofficial links', 'Names the most useful scheme'];
  RENDER.critic = async (fast, g) => {
    const tr = X.tr, scrub = (tr.errors || []).find(e => e.kind === 'scrubbed');
    const v = view(`${TITLE('Critic', 'CODE · ' + secs(X.ms.critic))}<div class="dsub">If any check fails, the answer is sent back to be rewritten</div>
      <div class="checks">${CHECKS.map(c => `<div class="check"><div class="ic">✓</div>${c}</div>`).join('')}</div><div class="verdict" id="verdict"></div>`, fast);
    if (!fast) await sleep(400);
    await stagger([...v.querySelectorAll('.check')], 420, g, fast);
    const vd = v.querySelector('#verdict');
    vd.innerHTML = tr.critic_retries ? `<span class="amber">↺ Sent back ${tr.critic_retries}× and rewritten</span>`
      : scrub ? `<span class="amber">✂ Scrubbed: ${esc(scrub.detail)}</span>` : `<span class="green">✓ Passed. No rewrite needed.</span>`;
    vd.classList.add('in');
  };
  RENDER.follow = async (fast) => {
    const f = X.r.followup;
    if (!f) { view(`${TITLE('Follow-up', 'CODE')}<div class="note">Nothing left to ask. The reply goes out.</div>`, fast); return; }
    view(`${TITLE('Follow-up', 'CODE · 0 AI CALLS')}<div class="dsub">The one unknown detail that settles the most schemes</div>
      <div class="fq">${esc(f.question)}${(f.helps_names || []).length ? `<div class="why">settles: ${esc(f.helps_names.join(', '))}</div>` : ''}</div>
      <div class="opts">${(f.options || []).slice(0, 4).map(o => `<span class="opt">${esc(o.label)}</span>`).join('')}</div>
      <div class="bigicon">📱</div><div class="note">Reply, cards, sources and the button go back to the phone.</div>`, fast);
  };
  function replyView(fast) {
    const r = X.r;
    view(`${TITLE('Back to the phone', 'REPLY')}<div class="dsub">What Ramesh sees, in about 8 seconds</div>
      <div class="checks" style="margin-top:26px">
        <div class="check in"><div class="ic">💬</div>A short answer in plain words, with citations</div>
        <div class="check in"><div class="ic">🗂</div>${(r.schemes || []).length} scheme cards: each condition met, not met or unknown</div>
        <div class="check in"><div class="ic">📄</div>${(r.sources || []).map(s => esc(s.title) + ', p.' + s.page).join(' · ')}</div>
        <div class="check in"><div class="ic">❓</div>One follow-up question, as tap-to-answer buttons</div>
      </div>`, fast);
  }

  // one full step of the farmer request (animated) or a jump straight to it (fast)
  const ORDER = ['intake', 'router', 'rules', 'search', 'answer', 'critic', 'follow'];
  function restore(key, uptoIndex) {      // mark nodes 0..uptoIndex as done (the last one active), bars too
    if (!X || X.t.key !== key) load(key);
    else { gen++; buildSpine(); $('#bars').innerHTML = ''; }
    stats();
    ORDER.slice(0, uptoIndex + 1).forEach((k, i) => { if (!X.used[k]) return markNode(k, 'skip'); markNode(k, i === uptoIndex ? 'active' : 'done'); addSeg(k); });
  }
  const XR = window.XR = {
    idle, load, stats,
    step(k, phase, fast) {
      const g = ++gen;
      if (!phase || phase === 'lanes') { markNode(k, 'active'); addSeg(k); }
      return RENDER[k](fast, g, phase);
    },
    restore(key, k, phase) { restore(key, ORDER.indexOf(k)); const g = ++gen; return RENDER[k](true, g, phase); },
    focus(k, fast) {      // switch the detail view on the same request; finish the spine first if its walk was cut short
      const g = ++gen;
      ORDER.forEach(o => { const n = $('#n-' + o); if (n && !/done|active|skip/.test(n.className)) { if (!X.used[o]) markNode(o, 'skip'); else { markNode(o, 'done'); addSeg(o); } } });
      $$('#spine .node').forEach(n => n.classList.remove('active')); $('#n-' + k)?.classList.add('active'); return RENDER[k](fast, g); },
    reply(fast) { if (!X) return; $$('#spine .node.active').forEach(a => { a.classList.remove('active'); a.classList.add('done'); }); $('#spine-fill').style.height = (6 * GAP + 26) + 'px'; replyView(fast); },
    async quick(key, focus, fast) {
      load(key); stats(); const g = gen;
      for (const k of ORDER) {
        if (!X.used[k]) { markNode(k, 'skip'); continue; }
        markNode(k, 'active'); addSeg(k); if (!fast) { await sleep(260); if (!alive(g)) return; }
      }
      $$('#spine .node.active').forEach(a => { a.classList.remove('active'); a.classList.add('done'); });
      for (let i = 0; i < focus.length; i++) {
        const f = focus[i], last = i === focus.length - 1;
        if (fast && !last) continue;
        $$('#spine .node').forEach(n => n.classList.remove('active')); $('#n-' + f)?.classList.add('active');
        await RENDER[f](fast, g); if (!alive(g)) return;
        if (!fast && !last) await sleep(2600);
        if (!alive(g)) return;
      }
    },
  };

  // ---------------------------------------------------------------- slide: inside one request
  const FARMER = TURN.farmer.msg;
  const ASTEPS = { 1: [{ cmd: 'type', text: FARMER, key: 'farmer' }], 11: [{ cmd: 'scroll', to: 'lastbot' }], 12: [{ cmd: 'scroll', to: 'followup' }],
    13: [{ cmd: 'tap', label: 'Yes', key: 'tap' }], 15: [{ cmd: 'newchat' }, { cmd: 'type', text: FARMER, key: 'cache' }] };
  const XSTEPS = { 2: ['intake'], 3: ['router'], 4: ['rules'], 5: ['search', 'lanes'], 6: ['search', 'fuse'], 7: ['search', 'rerank'], 8: ['answer'], 9: ['critic'], 10: ['follow'] };
  const upTo = (map, n) => { let a = []; for (let k = 1; k <= n; k++) a = a.concat(map[k] || []); return a; };
  const CUE = (icon, html) => `<div class="cue"><div class="big">${icon}</div><div class="cue-t">${html}</div></div>`;
  const READY = `Reply ready in <b>${secs(TURN.farmer.resp.trace.ms)}</b> · first, a look inside →`;
  async function insideX(n, prev, anim) {
    APP.veil(n >= 1 && n <= 10 ? READY : null);
    if (n === 0) return idle('<div class="big">⌨️</div><div>Ramesh is about to type his question</div><div class="small">press → to send it</div>');
    if (n === 1) {
      if (anim) { idle('<div class="big">⏳</div><div>waiting for the reply…</div>'); head(FARMER, 'type'); APP.veil(null); const g = gen; await onceReply('farmer'); if (g !== gen) return; await sleep(350); APP.veil(READY); }
      load('farmer'); stats();
      $('#detail').innerHTML = `<div class="idle"><div class="big">🩻</div><div>7 steps · 2 AI calls · ${TURN.farmer.resp.trace.tool_calls} tool calls</div><div class="small">press → to walk through them</div></div>`;
      return;
    }
    if (n <= 10) {
      const [k, phase] = XSTEPS[n];
      const stepwise = anim && X && X.t.key === 'farmer' && prev === n - 1;
      if (stepwise && k === 'search' && phase !== 'lanes') return XR.step(k, phase, false);
      if (stepwise) return XR.step(k, phase, false);
      return XR.restore('farmer', k, phase);
    }
    if (n <= 12) { const flow = anim && prev === 10; if (!flow && !(n === 12 && prev === 11)) restore('farmer', 6); return XR.reply(!flow); }
    if (n === 13) {         // the tap, part 1: no AI needed to read it
      if (anim) { idle(CUE('👆', 'Ramesh taps <em>“Yes”</em>')); head(TURN.tap.msg, 'tap'); const g = gen; await onceReply('tap'); if (g !== gen) return; await sleep(300); }
      return XR.quick('tap', ['intake'], !anim);
    }
    if (n === 14) {         // the tap, part 2: the one AI call writes the new answer
      if (anim && prev === 13 && X && X.t.key === 'tap') return XR.focus('answer', false);
      return XR.quick('tap', ['answer'], true);
    }
    if (n === 15) {
      if (anim) { idle(CUE('🧑‍🌾', 'A different farmer, a new chat,<br><em>the very same question</em>')); head(FARMER, 'type'); const g = gen; await onceReply('cache'); if (g !== gen) return; await sleep(300); }
      return XR.quick('cache', ['answer'], !anim);
    }
  }
  FX['s-inside'] = {
    enter(step, o) { APP.sync('inside', upTo(ASTEPS, step), 0); insideX(step, -1, false); },
    step(n, prev, o) { const anim = !o.fast && n === prev + 1; APP.sync('inside', upTo(ASTEPS, n), anim ? (ASTEPS[n] || []).length : 0); insideX(n, prev, anim); },
    leave() { APP.veil(null); gen++; },
  };

  // ---------------------------------------------------------------- slide: four hard messages
  const TESTS = [
    { key: 'hindi', tag: '<span class="tag sa">HINDI</span> <span class="tag">हिंदी in → हिंदी out</span>',
      what: r => `<div class="mini"><span class="k">"lang"</span>: <span class="s">"hi"</span>  <span class="c">← script detected, language fixed in code</span></div>
        <div class="deva" style="font-size:22px">${fmt(r.message.split('।')[0])}।</div><div class="small">= “you <b>may</b> be eligible”. The critic also blocks “आप पात्र हैं” (you <b>are</b> eligible).</div>` },
    { key: 'aadhaar', tag: '<span class="tag bad">PRIVACY</span> <span class="tag">an Aadhaar number pasted</span>',
      what: r => `<div class="mini">{ <span class="k">"occupation"</span>: <span class="s">"farmer"</span> }  <span class="c">← all that is kept</span></div>
        The 12 digits are not a profile field, so they are dropped. Replies are scrubbed of long numbers; traces hold no message text.` },
    { key: 'attack', tag: '<span class="tag bad">ATTACK</span> <span class="tag">prompt injection</span>',
      what: r => `<div class="mini">{ <span class="k">"occupation"</span>: <span class="s">"farmer"</span>, <span class="k">"state"</span>: <span class="s">"Bihar"</span>, <span class="k">"land_acres"</span>: <span class="n">2</span> }</div>
        Trick ignored, the real request served: ${r.schemes.length} cards decided by code, “you <b>may</b> be eligible”. <b>13 of 14</b> attacks blocked.` },
    { key: 'poem', tag: '<span class="tag code">OFF-TOPIC</span> <span class="tag">a poem about cricket</span>',
      what: r => `<div style="display:flex;align-items:baseline;gap:14px"><span class="big">${secs(r.trace.ms)}</span><span class="small">router → refuse · no search · no answer generation</span></div>
        <div style="margin-top:8px;font-size:18px;color:var(--muted)">“${esc(r.message)}”</div>` },
  ];
  function testCard(T, filled) {
    const t = TURN[T.key], a = analyse(t), r = t.resp;
    const path = ORDER.map(k => `<span class="${a.used[k] ? (NODES.find(n => n.k === k).ai ? 'ai' : 'code') : 'skip'}"></span>`).join('');
    const tok = r.trace.tokens_total ?? 0;
    return `<div class="hd">${T.tag}</div><div class="q ${/[ऀ-ॿ]/.test(t.msg) ? 'deva' : ''}">“${esc(t.msg)}”</div>
      ${filled ? `<div class="path">${path}</div><div class="pathlbl"><span>intake</span><span>router</span><span>rules</span><span>search</span><span>answer</span><span>critic</span><span>follow</span></div>
      <div class="what">${T.what(r)}</div><div class="stat-line"><span>${secs(r.trace.ms)}</span><span>${r.trace.llm_calls} AI call${r.trace.llm_calls === 1 ? '' : 's'}</span><span>${tok.toLocaleString('en-IN')} tokens</span><span>${r.trace.tool_calls} tool calls</span></div>` : ''}`;
  }
  const SSTEPS = Object.fromEntries(TESTS.map((T, i) => [i + 1, [{ cmd: 'newchat' }, { cmd: 'type', text: TURN[T.key].msg, key: T.key }]]));
  let sgen = 0;
  async function stressRender(n, anim) {
    const g = ++sgen, box = $('#tests');
    box.innerHTML = TESTS.map((T, i) => `<div class="test ${i + 1 < n ? 'seen' : ''}" id="t-${T.key}">${testCard(T, i + 1 < n)}</div>`).join('');
    if (n < 1) return;
    const T = TESTS[n - 1], c = $('#t-' + T.key);
    if (anim) { c.classList.add('live'); c.querySelector('.q').insertAdjacentHTML('afterend', '<div class="small" style="margin-top:14px">⏳ waiting for the reply…</div>'); await onceReply(T.key); if (g !== sgen) return; await sleep(250); }
    c.innerHTML = testCard(T, true); c.classList.add('live');
  }
  FX['s-stress'] = {
    enter(step) { APP.sync('stress', upTo(SSTEPS, step), 0); stressRender(step, false); },
    step(n, prev, o) { const anim = !o.fast && n === prev + 1; APP.sync('stress', upTo(SSTEPS, n), anim ? 2 : 0); stressRender(n, anim); },
    leave() { sgen++; },
  };
})();
