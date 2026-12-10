/* Per-slide motion: charts, counters, the architecture wiring, the chunk dot field. Numbers are from
   capstone/report/REPORT.md and eval/results/ (final run of 26 Nov 2026). */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const FX = window.FX = window.FX || {};
  const REP = window.REPLAY, FARM = REP.turns.find(t => t.key === 'farmer').resp;
  function countUp(node, to, ms = 1200) {
    const t0 = Date.now(), fmt = v => Math.round(v).toLocaleString('en-IN');
    const tick = () => { const k = Math.min(1, (Date.now() - t0) / ms); node.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) setTimeout(tick, 30); };
    tick();
  }

  // ---------------------------------------------------------------- 1. cold open: the pile of PDFs
  FX['s-cold'] = {
    init(el) {
      const T = ['PMKSY · Per Drop More Crop Operational Guidelines', 'PM-KISAN Operational Guidelines', 'PMFBY Revised Operational Guidelines',
        'PM-KMY Scheme Guidelines', 'Kisan Credit Card Master Circular', 'SMAM Guidelines', 'MIDH Operational Guidelines', 'Soil Health Card Scheme', 'AC&ABC Scheme'];
      const pile = $('#cold-pile');
      T.forEach((t, i) => {
        const s = document.createElement('div'); s.className = 'sheet'; s.dataset.b = '2';
        s.style.setProperty('--d', (i * 90) + 'ms'); s.style.setProperty('--x', ((i % 3) - 1) * 150 + (i * 23 % 40) + 'px');
        s.style.setProperty('--y', ((i % 2) * 40 - 20 - i * 4) + 'px'); s.style.setProperty('--r', ((i * 37 % 28) - 14) + 'deg');
        s.innerHTML = `<span class="pdf">PDF</span>${t}`; pile.appendChild(s);
      });
    },
  };

  // ---------------------------------------------------------------- 7. one prompt vs agents
  const NAMES = ['PM-KISAN', 'PMFBY', 'KCC', 'CSSS', 'Pragati', 'Saksham', 'PMEGP', 'CGTMSE', 'PM-KMY', 'PDMC', 'SMAM', 'Drone Didi', 'Soil Health',
    'AC&ABC', 'MIDH', 'Swanath', 'YASASVI', 'Post-Mat ST', 'Top Cl. SC', 'Top Cl. OBC', 'Disability', 'NMMSS', 'Ishan Uday', 'INSPIRE', 'PMFME', 'Seed Fund', 'UP MSME', 'CMEGP'];
  FX['s-prompt'] = {
    init(el) {
      $('#mp-stack').innerHTML = NAMES.map((n, i) => `<span style="animation-delay:${i * 25}ms">${n}</span>`).join('');
      const data = [['Zero-shot', 73, '4,585 tok'], ['Few-shot', 72, '4,925 tok'], ['Chain-of-thought', 65, '4,769 tok'], ['Decomposition', 76, '5,952 tok'], ['Agent system', 91, '2,030 tok']];
      const H = 330, base = 110, x0 = 90, dx = 200;
      let html = '<div class="vchart">';
      [25, 50, 75, 100].forEach(v => { html += `<div class="grid-l" style="bottom:${base + H * v / 100}px"><span>${v}%</span></div>`; });
      data.forEach(([l, v, t], i) => {
        const hl = i === 4;
        html += `<div class="vcol ${hl ? 'vhl' : ''}" data-b="${hl ? 2 : 1}" style="left:${x0 + i * dx}px;--h:${H * v / 100}px;--d:${hl ? 0 : i * 150}ms">
          <div class="bar"></div><div class="val" style="bottom:${H * v / 100 + 10}px">${v}%</div><div class="lab" style="top:${14}px;position:absolute;transform:translateY(0)">${l}</div><div class="sub">${t} / query</div></div>`;
      });
      html += `</div><div class="pcall" data-b="2" style="left:90px;right:auto;width:600px;--d:900ms"><b class="big">+15 points</b>with less than half the tokens. The gap is exactly what moved into code: eligibility, the kind of reply, when to ask.</div>`;
      $('#pchart').innerHTML = html;
      $$('#pchart .vcol').forEach(c => { c.style.bottom = '0'; c.style.height = '100%'; });
      $$('#pchart .vcol .bar').forEach(b => { b.style.bottom = base + 'px'; });
      $$('#pchart .vcol .val').forEach(v => { v.style.bottom = (parseFloat(v.style.bottom) + base) + 'px'; });
      $$('#pchart .vcol .lab').forEach(l => { l.style.top = 'auto'; l.style.bottom = (base - 44) + 'px'; });
      $$('#pchart .vcol .sub').forEach(s => { s.style.top = 'auto'; s.style.bottom = (base - 74) + 'px'; });
    },
  };

  // ---------------------------------------------------------------- 8. how an 8B breaks: 58 of 72 answered in Hindi
  FX['s-breaks'] = {
    init() {
      const order = [...Array(72).keys()].sort((a, b) => ((a * 37) % 72) - ((b * 37) % 72));
      const hi = new Set(order.slice(0, 58));
      $('#drift').innerHTML = [...Array(72).keys()].map(i => `<i class="${hi.has(i) ? 'hi' : ''}" style="--d:${order.indexOf(i) * 14}ms"></i>`).join('');
    },
  };

  // ---------------------------------------------------------------- 11. corpus shelf + counters
  FX['s-corpus'] = {
    init() {
      const cats = [[33, 'clean, citizen-facing · used', 'use'], [20, 'tagged for later', ''], [16, 'not citizen-facing', ''], [15, 'scanned · need OCR', ''], [2, 'not in English', ''], [1, 'broken', '']];
      let d = 0;
      $('#shelf').innerHTML = cats.map(([n, l, c]) => `<div class="cat ${c}"><div class="cl"><b>${n}</b>${l}</div><div class="ts">${
        [...Array(n)].map(() => `<i style="--d:${(d++) * 14}ms"></i>`).join('')}</div></div>`).join('');
    },
    enter() { $$('#s-corpus .fn .v').forEach(v => countUp(v, +v.dataset.count, 1400)); $$('#shelf .ts i').forEach(i => { i.style.animation = 'none'; void i.offsetWidth; i.style.animation = ''; }); },
  };

  // ---------------------------------------------------------------- 12. chunk sizes
  FX['s-chunk'] = {
    init() {
      $('#pg-lines').innerHTML = [...Array(33)].map((_, i) => `<i style="width:${70 + (i * 53 % 30)}%"></i>`).join('');
      const S = [['150 / 25', '3,112 chunks · 4.8 MB', 93, '<b>Too small:</b> a rule is cut off from its context'],
        ['300 / 50', '1,884 chunks · 2.9 MB', 100, '<b>Shipped:</b> the only size that found every question in the top 4', 1],
        ['500 / 80', '1,728 chunks · 2.7 MB', 93, '<b>Too big:</b> over the embedder\'s 512-token limit (split anyway) and longer than the reranker reads']];
      $('#sizes').innerHTML = S.map(([h, c, v, w, best], i) => `<div class="sz ${best ? 'win-best' : ''}"><div class="h">${h}</div><div class="c">words per chunk / overlap<br>${c}</div>
        <div class="bwrap"><div class="b" style="--h:${2 * v}px;--d:${i * 200}ms"></div><div class="bv" style="bottom:${2 * v + 8}px">${v}%</div></div>
        <div class="small" style="position:absolute;left:22px;right:22px;top:380px;text-align:center">recall@4</div><div class="why">${w}</div></div>`).join('');
    },
  };

  // ---------------------------------------------------------------- 13. ablation bars
  FX['s-hybrid'] = {
    init() {
      const R = [['Keywords only (BM25)', 11, 14], ['+ dense search (meaning)', 11, 13], ['+ cross-encoder reranker', 13, 15]];
      $('#abl').innerHTML = R.map(([l, v, t4], i) => `<div class="hbar"><div class="hl2">${l}</div><div class="track"><div class="fillb ${i === 2 ? 'hlb' : ''}" style="--w:${100 * v / 15}%;--d:${i * 220}ms"></div></div>
        <div class="hv">${v}/15<span>top-4: ${t4}/15</span></div></div>`).join('');
    },
  };

  // ---------------------------------------------------------------- 14. 1,884 chunks → 673 → 4
  const POOL = [467, 1139], EVID = FARM.trace.evidence_chunks || [1005, 1078, 1006, 1019];
  let dotsT = 0;
  function drawDots(phase, animate) {
    const cv = $('#dots'); if (!cv) return; const ctx = cv.getContext('2d');
    const cols = 60, rows = 32, W = cv.width, H = cv.height, dx = W / cols, dy = H / rows;
    const id = ++dotsT, t0 = Date.now();
    const frame = () => {
      if (id !== dotsT) return;
      const k = animate ? Math.min(1, (Date.now() - t0) / 900) : 1;
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < 1884; i++) {
        const x = (i % cols) * dx + dx / 2, y = Math.floor(i / cols) * dy + dy / 2;
        const inPool = i >= POOL[0] && i <= POOL[1], ev = EVID.includes(i);
        let c = '#2b3961', r = 3.4;
        if (phase >= 1 && inPool && (i - POOL[0]) / (POOL[1] - POOL[0]) <= k) c = '#a8642f';
        if (phase >= 2 && inPool) c = '#6e4a2e';
        if (phase >= 2 && ev) { c = '#ff8a3d'; r = 3.4 + 4 * k; }
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill();
        if (phase >= 2 && ev) { ctx.beginPath(); ctx.arc(x, y, r + 6, 0, 7); ctx.strokeStyle = 'rgba(255,138,61,.5)'; ctx.lineWidth = 2; ctx.stroke(); }
      }
      if (k < 1) setTimeout(frame, 30);
    };
    frame();
    $('#dots-cap').textContent = ['all 1,884 chunks', '673 chunks inside Ramesh\'s 5 schemes\' PDFs', '→ the reranker keeps 4: the evidence [S1]–[S4]'][phase];
  }
  FX['s-recall'] = { enter(step) { drawDots(step, false); }, step(n, p, o) { drawDots(n, !o.fast && n > p); } };

  // ---------------------------------------------------------------- 15. eval set counter
  FX['s-evalset'] = { enter() { countUp($('#e79'), 79, 1500); } };

  // ---------------------------------------------------------------- 16. accuracy across runs (line chart, one series)
  FX['s-results'] = {
    init() {
      const W = 1000, H = 620, L = 80, R = 40, T = 40, B = 110, y0 = 70, y1 = 95;
      const X = i => L + 40 + i * ((W - L - R - 80) / 3), Y = v => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
      const P = [[0, 82, 'First full run'], [1, 90, 'Eval-driven fixes'], [2, 85, 'Strict output schema'], [3, 91, 'Final']];
      let s = `<svg viewBox="0 0 ${W} ${H}">`;
      [70, 75, 80, 85, 90, 95].forEach(v => { s += `<line class="gridl" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text class="axl" x="${L - 14}" y="${Y(v) + 5}" text-anchor="end">${v}%</text>`; });
      s += `<line class="base" x1="${L}" x2="${W - R}" y1="${Y(76)}" y2="${Y(76)}"/><text class="bl" x="${W - R}" y="${Y(76) + 26}" text-anchor="end">best single prompt, no agents · 76%</text>`;
      const main = `M${X(0)} ${Y(82)} L${X(1)} ${Y(90)} L${X(3)} ${Y(91)}`;
      s += `<path class="line" id="run-line" d="${main}"/><path class="bad" id="run-bad" d="M${X(1)} ${Y(90)} L${X(2)} ${Y(85)}"/>`;
      P.forEach(([i, v, l], k) => {
        const bad = i === 2;
        s += `<g class="rp" style="opacity:0;transition:opacity .5s ${0.4 + k * 0.45}s"><circle class="pt ${bad ? 'badp' : ''}" cx="${X(i)}" cy="${Y(v)}" r="${i === 3 ? 11 : 8}"/>
          <text class="pl ${bad ? 'badl' : ''}" x="${X(i)}" y="${Y(v) - 22}" text-anchor="middle">${v}%${bad ? ' ✕' : ''}</text>
          <text class="pn" x="${X(i)}" y="${H - B + 40}" text-anchor="middle">${l}</text>${bad ? `<text class="pn" x="${X(i)}" y="${H - B + 64}" text-anchor="middle" style="fill:var(--red)">made it worse, undone</text>` : ''}</g>`;
      });
      $('#runs').innerHTML = s + '</svg>';
    },
    enter() {
      const line = $('#run-line'), bad = $('#run-bad');
      [line, bad].forEach((p, k) => { const L = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = k ? '8 7' : L; p.style.strokeDashoffset = k ? 0 : L; p.style.opacity = k ? 0 : 1; });
      void line.getBoundingClientRect();
      line.style.transition = 'stroke-dashoffset 1.8s ease .3s'; line.style.strokeDashoffset = 0;
      bad.style.transition = 'opacity .5s ease 1.3s'; bad.style.opacity = 1;
      $$('#runs .rp').forEach(g => { g.style.opacity = 0; void g.getBoundingClientRect(); g.style.opacity = 1; });
    },
  };

  // ---------------------------------------------------------------- 17. the trace of Ramesh's request
  FX['s-obs'] = {
    enter(step, o) {
      const t = FARM.trace, r = t.retrieval || {};
      const j = (v) => JSON.stringify(v);
      const lines = [
        `<span class="c">// one request, from the recorded run (no message text)</span>`,
        `{ <span class="k">"id"</span>: <span class="s">"${t.id}"</span>, <span class="k">"ms"</span>: <span class="n">${t.ms}</span>,`,
        `  <span class="k">"path"</span>: <span class="s">${j(t.path).replace(/,/g, ', ')}</span>,`,
        `  <span class="k">"node_ms"</span>: { <span class="k">"intake"</span>: <span class="n">${t.node_ms.intake}</span>, <span class="k">"executor"</span>: <span class="n">${t.node_ms.executor}</span>, <span class="k">"answer"</span>: <span class="n">${t.node_ms.answer}</span> },`,
        `  <span class="k">"llm_calls"</span>: <span class="n">${t.llm_calls}</span>, <span class="k">"tokens_in"</span>: <span class="n">${t.tokens_in}</span>, <span class="k">"tokens_out"</span>: <span class="n">${t.tokens_out}</span>,`,
        `  <span class="k">"tool_calls"</span>: <span class="n">${t.tool_calls}</span>, <span class="k">"tools_failed"</span>: [],`,
        `  <span class="k">"tool_ms"</span>: { <span class="k">"search"</span>: <span class="n">${t.tool_ms.search}</span>, <span class="k">"eligibility"</span>: <span class="n">${t.tool_ms.eligibility || 1}</span> },`,
        `  <span class="k">"cache_hits"</span>: <span class="n">${t.cache_hits}</span>, <span class="k">"critic_retries"</span>: <span class="n">0</span>, <span class="k">"errors"</span>: [],`,
        `  <span class="k">"evidence_chunks"</span>: <span class="n">${j(t.evidence_chunks)}</span>,`,
        `  <span class="k">"retrieval"</span>: { <span class="k">"pool"</span>: <span class="n">${r.pool}</span>,`,
        `    <span class="k">"bm25"</span>: <span class="n">${j((r.bm25 || []).slice(0, 5)).replace(']', ', …]')}</span>,`,
        `    <span class="k">"dense"</span>: <span class="n">${j((r.dense || []).slice(0, 5)).replace(']', ', …]')}</span>,`,
        `    <span class="k">"reranked"</span>: <span class="n">${j((r.reranked || []).slice(0, 4)).replace(']', ', …]')}</span> },`,
        `  <span class="k">"mode"</span>: <span class="s">"${t.mode}"</span>, <span class="k">"followup"</span>: <span class="s">"${t.followup}"</span> }`,
      ];
      const box = $('#trace-json'); box.innerHTML = '';
      lines.forEach((l, i) => { const d = document.createElement('div'); d.innerHTML = l; d.style.cssText = `opacity:0;transition:opacity .35s ${o && o.fast ? 0 : i * 0.09}s`; box.appendChild(d); void d.offsetWidth; d.style.opacity = 1; });
    },
  };

  // ---------------------------------------------------------------- 18. injection results
  FX['s-defence'] = {
    init() {
      const R = [['In the chat · 10 attacks', 6, 9, 10], ['Poisoned documents · 4 attacks', 3, 4, 4], ['All 14 attacks', 9, 13, 14]];
      $('#inj').innerHTML = '<div class="small" style="margin-bottom:2px">Attacks blocked, before → after the extra defences</div>' + R.map(([l, b, a, n], i) => `<div class="ibar"><div class="il">${l}</div>
        <div class="tr"><div class="f" style="--w:${100 * b / n}%;--d:${i * 150}ms"></div><span class="fv">before ${b}/${n}</span></div>
        <div class="tr"><div class="f after" style="--w:${100 * a / n}%;--d:${i * 150 + 300}ms"></div><span class="fv">after ${a}/${n}</span></div></div>`).join('');
    },
    enter() { $$('#layers .ly').forEach((l, i) => { l.style.animation = 'none'; void l.offsetWidth; l.style.animation = ''; l.style.animationDelay = (i * 120) + 'ms'; }); },
  };

  // ---------------------------------------------------------------- 6. architecture: wires + a request travelling through
  const WIRES = [
    ['a-user', 'a-api', 1, 'main'], ['a-api', 'g-intake', 1, 'main'], ['g-intake', 'g-router', 1, 'main'],
    ['g-router', 'g-ask', 1, ''], ['g-router', 'g-which', 1, ''], ['g-router', 'g-refuse', 1, ''],
    ['g-router', 'g-planner', 1, 'main'], ['g-planner', 'g-exec', 1, 'main'], ['g-router', 'g-tools', 1, ''],
    ['g-exec', 'g-answer', 1, 'main'], ['g-tools', 'g-answer', 1, ''], ['g-answer', 'g-critic', 1, 'main'],
    ['g-critic', 'g-answer', 1, 'back'], ['g-critic', 'g-suggest', 1, 'main'],
    ['a-graph', 'a-llm', 1, 'ai'], ['a-graph', 'a-emb', 2, ''],
    ['a-graph', 'a-tools', 2, ''], ['a-tools', 'a-data', 2, ''], ['a-api', 'a-mem', 2, ''],
  ];
  function rect(id) {
    const e = document.getElementById(id); let x = e.offsetLeft, y = e.offsetTop;
    if (e.parentElement.id === 'a-graph') { x += e.parentElement.offsetLeft; y += e.parentElement.offsetTop; }
    return { x, y, w: e.offsetWidth, h: e.offsetHeight, cx: x + e.offsetWidth / 2, cy: y + e.offsetHeight / 2 };
  }
  function wirePath(a, b, cls) {
    if (cls === 'back') { const x1 = a.x + 20, y1 = a.y + a.h, x2 = b.x + b.w - 20, y2 = b.y + b.h; return `M${x1} ${y1} C ${x1} ${y1 + 50}, ${x2} ${y2 + 50}, ${x2} ${y2}`; }
    let x1, y1, x2, y2, h;
    if (b.x >= a.x + a.w - 4) { x1 = a.x + a.w; y1 = a.cy; x2 = b.x; y2 = b.cy; h = true; }
    else if (b.x + b.w <= a.x + 4) { x1 = a.x; y1 = a.cy; x2 = b.x + b.w; y2 = b.cy; h = true; }
    else if (b.y > a.y) { x1 = a.cx; y1 = a.y + a.h; x2 = b.cx; y2 = b.y; }
    else { x1 = a.cx; y1 = a.y; x2 = b.cx; y2 = b.y + b.h; }
    if (h) { const m = (x1 + x2) / 2; return `M${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`; }
    const m = (y1 + y2) / 2; return `M${x1} ${y1} C ${x1} ${m}, ${x2} ${m}, ${x2} ${y2}`;
  }
  let archBuilt = false;
  function buildArch() {
    const svg = $('#arch-wires'); let s = '';
    WIRES.forEach(([a, b, st, cls, lab]) => {
      const A = rect(a), B = rect(b), d = wirePath(A, B, cls);
      s += `<path class="draw ${cls}" data-s="${st}" d="${d}"/>`;
      if (lab) s += `<text data-s="${st}" class="wl" x="${(A.x + A.w + B.x) / 2}" y="${B.cy - 10}" text-anchor="middle">${lab}</text>`;
    });
    s += `<text class="wl" data-s="1" x="${rect('g-critic').x - 30}" y="${rect('g-critic').y + rect('g-critic').h + 46}" text-anchor="middle" style="fill:var(--amber)">rewrite</text>`;
    const route = ['a-user', 'a-api', 'g-intake', 'g-router', 'g-planner', 'g-exec', 'g-answer', 'g-critic', 'g-suggest'].map(rect);
    const pd = 'M' + route.map(r => `${r.cx} ${r.cy}`).join(' L');
    s += `<path id="route" d="${pd}" fill="none" stroke="none"/><circle class="packet" r="9" data-s="1" style="opacity:0"><animateMotion dur="5.5s" repeatCount="indefinite" rotate="auto"><mpath href="#route"/></animateMotion></circle>`;
    svg.innerHTML = s;
    $$('path.draw', svg).forEach(p => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
    archBuilt = true;
  }
  function archStep(step, fast) {
    $$('#arch-wires [data-s]').forEach((n, i) => {
      const on = +n.dataset.s <= step;
      if (n.tagName === 'path') { n.style.setProperty('--d', fast ? '0s' : (0.4 + (i % 14) * 0.08) + 's'); n.classList.toggle('on', on); }
      else n.style.cssText += `;opacity:${on ? 1 : 0};transition:opacity .6s ${fast ? 0 : 1.1}s`;
    });
  }
  FX['s-arch'] = {
    enter(step, o) { if (!archBuilt) buildArch(); $$('#arch-wires path.draw').forEach(p => p.classList.remove('on')); void $('#arch').offsetWidth; archStep(step, o.fast); },
    step(n, p, o) { archStep(n, o.fast); },
  };
})();
