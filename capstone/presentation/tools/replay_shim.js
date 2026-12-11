/* Replay layer for the real JanSahayak app inside the presentation.
   - /api/chat answers come from data/replay.js (recorded runs), after a short pause.
   - The deck drives the app with postMessage: type a question, tap a button, start a new chat, scroll.
   Everything on screen is the real React app; only the network is replayed. */
(function () {
  var R = window.REPLAY || { turns: [] };
  var byKey = {}; R.turns.forEach(function (t) { byKey[t.key] = t; });
  var next = null, delay = 1700;
  var post = function (m) { m.src = 'js-app'; try { parent.postMessage(m, '*'); } catch (e) {} };
  var json = function (o) { return new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var realFetch = window.fetch.bind(window);

  window.fetch = async function (url, opts) {
    var u = String(url && url.url || url);
    if (u.indexOf('/api/reset') >= 0) return json({});
    if (u.indexOf('/api/chat') < 0) return realFetch(url, opts);
    var body = {}; try { body = JSON.parse((opts && opts.body) || '{}'); } catch (e) {}
    var t = next ? byKey[next] : R.turns.filter(function (x) { return x.msg === body.message && !!x.set === !!body.set; })[0];
    next = null;
    post({ type: 'sent', key: t ? t.key : null });
    await sleep(delay);
    var resp;
    if (t) { resp = JSON.parse(JSON.stringify(t.resp)); }
    else {
      resp = { session_id: body.session_id || 'replay', mode: 'refuse', profile: {}, profile_labels: {}, schemes: [], sources: [],
        followup: null, needs_followup: false, data_as_of: '2026-11-13', trace: {},
        message: 'This presentation replays recorded runs (the course AI endpoint is offline), so only the recorded questions have answers here.' };
    }
    setTimeout(function () { post({ type: 'reply', key: t ? t.key : null }); }, 60);
    return json(resp);
  };

  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;

  async function typeAndSend(text, fast) {
    var input = $('.composer input'); if (!input) return;
    var step = fast ? text.length : Math.max(1, Math.round(text.length / 46));
    for (var i = step; i < text.length + step; i += step) {
      setVal.call(input, text.slice(0, Math.min(i, text.length)));
      input.dispatchEvent(new Event('input', { bubbles: true }));
      if (!fast) await sleep(28);
    }
    await sleep(fast ? 30 : 260);
    var btn = $$('.composer button').filter(function (b) { return b.getAttribute('aria-label') === 'Send'; })[0];
    if (btn) btn.click();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  }
  function clickByText(sel, label) {
    var b = $$(sel).filter(function (x) { return x.textContent.trim() === label; })[0];
    if (b) { b.classList.add('js-press'); setTimeout(function () { b.click(); }, 380); }
    return !!b;
  }
  function scroller() { return document.scrollingElement || document.documentElement; }
  function scrollTo(to, fast) {
    var beh = fast ? 'auto' : 'smooth', el = null;
    if (to === 'top') return scroller().scrollTo({ top: 0, behavior: beh });
    if (to === 'bottom') return scroller().scrollTo({ top: scroller().scrollHeight, behavior: beh });
    if (to === 'lastbot') { var b = $$('.msg.bot'); el = b[b.length - 1]; }
    else if (to === 'cards') { var s = $$('.msg.bot .schemes'); el = s[s.length - 1]; }
    else if (to === 'sources') { var so = $$('.msg.bot .sources'); el = so[so.length - 1]; }
    else if (to === 'followup') { el = $('.followup'); }
    if (el) {
      var y = el.getBoundingClientRect().top + scroller().scrollTop - 70;
      scroller().scrollTo({ top: y, behavior: beh });
    }
  }

  // The deck owns the keyboard: any key pressed while this frame has focus goes to the deck, never into the app.
  window.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); e.stopPropagation();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    try { parent.postMessage({ src: 'js-app', type: 'key', key: e.key }, '*'); } catch (_) {}
  }, true);

  window.addEventListener('message', async function (e) {
    var m = e.data || {}; if (m.src !== 'js-deck') return;
    if (m.cmd === 'delay') delay = m.ms;
    else if (m.cmd === 'type') { next = m.key || null; await typeAndSend(m.text, m.fast); }
    else if (m.cmd === 'tap') { next = m.key || null; clickByText('.followup button.chip.opt', m.label); }
    else if (m.cmd === 'newchat') { if (!clickByText('button.ghost', '↺ New chat')) { var g = $('button.ghost'); if (g) g.click(); } }
    else if (m.cmd === 'scroll') scrollTo(m.to, m.fast);
    else if (m.cmd === 'ping') post({ type: 'ready' });
  });
  window.addEventListener('load', function () { post({ type: 'ready' }); });
})();
