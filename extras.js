/* CapitalClaro · buscador y asistente (sin librerías, sin cookies, sin almacenamiento)
   - Buscador: abre con el botón de la cabecera, con "/" o con Ctrl+K.
   - Asistente: responde con fragmentos de las guías, el diccionario y las calculadoras
     de esta web (search-index.json). No es un asesor financiero.
   - Ambos usan search-index.json, que se genera con .tools/generar-indice.py.

   IA real (opcional): si indicas una dirección en ENDPOINT, el asistente le enviará
   la pregunta y los fragmentos encontrados (POST JSON) y mostrará su respuesta.
   Nunca pongas claves de API en este archivo: ve el LEEME.txt. */
(function () {
  'use strict';
  var ENDPOINT = ''; /* p. ej. 'https://tu-servicio.example/asistente'. Vacío = solo contenido de la web. */

  var doc = document;
  var BASE = (doc.currentScript && doc.currentScript.src || '').replace(/[^\/]*$/, '');
  var rd = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- utilidades ---------- */
  function h(tag, props, kids) {
    var e = doc.createElement(tag), k;
    if (props) for (k in props) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'class') e.className = props[k];
      else e.setAttribute(k, props[k]);
    }
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? doc.createTextNode(c) : c); });
    return e;
  }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function stem(w) { if (w.length > 3 && w.charAt(w.length - 1) === 's') w = w.slice(0, -1); return w.length > 5 ? w.slice(0, 5) : w; }
  var STOP = {};
  ('de la el en y a los las un una unos unas que es son por para con sin se su sus lo al del como cual cuales cuando donde quien me mi mis tu tus te yo ' +
   'puedo puede pueden hay ser esta este estos estas muy mas menos o u ni si no ya le les funciona significa explica explicame dime quiero saber sobre tengo hacer ' +
   'cuanto cuanta cuantos cuantas existe hola buenas gracias favor ayuda hablame cosa cosas tipo vale ' +
   'deberia debo deber tener tengo tiene tienes necesito necesita poner cuesta cuestan diferencia diferencias diferente diferentes entre')
    .split(' ').forEach(function (w) { STOP[w] = 1; });
  function words(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean); }
  function toks(s, dropStop) {
    return words(s).filter(function (w) { return !(dropStop && STOP[w]); }).map(stem);
  }
  function set(arr) { var o = {}; arr.forEach(function (t) { o[t] = 1; }); return o; }
  function hasTok(map, q) {
    if (map[q]) return true;
    if (q.length < 3) return false;
    for (var t in map) if (t.indexOf(q) === 0) return true;
    return false;
  }
  function cut(s, n) { return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; }

  /* ---------- índice ---------- */
  var idx = null, idxP = null;
  function loadIndex() {
    if (idxP) return idxP;
    idxP = fetch(BASE + 'search-index.json').then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); })
      .then(function (d) { idx = build(d); return idx; })
      .catch(function () { idxP = null; return null; });
    return idxP;
  }
  function build(d) {
    var pages = [], chunks = [], entries = [], df = {}, vocab = {};
    d.pages.forEach(function (p) {
      var pt = set(toks(p.t));
      var hs = [], body = [];
      p.s.forEach(function (c) {
        var ht = set(toks(c.h)), xt = set(toks(c.x, true));
        var ch = { p: p, h: c.h, a: c.a, x: c.x, ht: ht, xt: xt, pt: pt, hn: norm(c.h) };
        chunks.push(ch);
        for (var t in ht) df[t] = (df[t] || 0) + 1;
        for (var t2 in xt) if (!ht[t2]) df[t2] = (df[t2] || 0) + 1;
        hs.push(c.h); body.push(c.x);
        words(c.h + ' ' + c.x).forEach(function (w) { vocab[w] = 1; });
        if (p.k === 'Diccionario' && c.a) entries.push({ t: c.h, u: p.u + '#' + c.a, k: 'Diccionario', s: c.x, tt: set(toks(c.h)), ht: {}, dt: set(toks(c.x, true)), bt: {} });
        if (p.k === 'Calculadora' && c.a) entries.push({ t: c.h, u: p.u + '#' + c.a, k: 'Calculadora', s: c.x, tt: set(toks(c.h)), ht: {}, dt: set(toks(c.x, true)), bt: {} });
      });
      if (p.k !== 'Diccionario' && p.k !== 'Calculadora')
        entries.push({ t: p.t, u: p.u, k: p.k, s: p.d, tt: pt, ht: set(toks(hs.join(' '))), dt: set(toks(p.d, true)), bt: set(toks(body.join(' '), true)) });
      pages.push(p);
    });
    return { pages: pages, chunks: chunks, entries: entries, df: df, vocab: vocab, n: chunks.length };
  }

  /* ---------- buscador ---------- */
  var SUGG = [['guias.html', 'Todas las guías'], ['fondo-emergencia.html', 'Qué es un fondo de emergencia'], ['regla-50-30-20.html', 'La regla 50/30/20'],
              ['diccionario-financiero.html', 'Diccionario financiero'], ['herramientas.html', 'Calculadoras']];
  function searchEntries(q) {
    var qt = toks(q, true);
    if (!qt.length) return [];
    function run(strict) {
      var out = [];
      idx.entries.forEach(function (e) {
        var sc = 0, hit = 0;
        qt.forEach(function (t) {
          var s = 0;
          if (hasTok(e.tt, t)) s = 8; else if (hasTok(e.ht, t)) s = 3; else if (hasTok(e.dt, t)) s = 2; else if (hasTok(e.bt, t)) s = 1;
          if (s) { hit++; sc += s; }
        });
        if (strict ? hit === qt.length : hit > 0) out.push({ e: e, s: sc });
      });
      return out.sort(function (a, b) { return b.s - a.s; });
    }
    var r = run(true);
    if (!r.length) r = run(false);
    return r.slice(0, 8).map(function (x) { return x.e; });
  }

  var S = { open: false, active: -1, opener: null, items: [] };
  function buildSearch() {
    var input = h('input', { id: 'cc-sq', type: 'search', placeholder: 'Busca guías, términos o calculadoras…', autocomplete: 'off', spellcheck: 'false', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'cc-sr', 'aria-autocomplete': 'list', 'aria-label': 'Buscar en CapitalClaro' });
    var list = h('ul', { id: 'cc-sr', role: 'listbox', 'aria-label': 'Resultados' });
    var close = h('button', { type: 'button', class: 'ccx-x', 'aria-label': 'Cerrar el buscador' }, ['Esc']);
    var live = h('p', { class: 'ccx-vh', role: 'status', 'aria-live': 'polite' });
    var box = h('div', { class: 'ccx-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Buscar en CapitalClaro' }, [
      h('div', { class: 'ccx-sf' }, [input, close]), list, live,
      h('p', { class: 'ccx-hint', text: '↑ ↓ para moverte · Intro para abrir · Esc para cerrar' })]);
    var ov = h('div', { id: 'cc-s', class: 'ccx-ov', hidden: '' }, [box]);
    doc.body.appendChild(ov);
    S.ov = ov; S.input = input; S.list = list; S.live = live; S.close = close;

    ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeSearch(); });
    close.addEventListener('click', closeSearch);
    input.addEventListener('input', function () { render(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { var a = S.items[S.active] || S.items[0]; if (a) { e.preventDefault(); location.href = a.href; } }
    });
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
      else if (e.key === 'Tab') { e.preventDefault(); (doc.activeElement === input ? close : input).focus(); }
    });
  }
  function move(d) {
    if (!S.items.length) return;
    S.active = (S.active + d + S.items.length) % S.items.length; paint();
  }
  function paint() {
    S.items.forEach(function (a, i) {
      var on = i === S.active; a.parentNode.setAttribute('aria-selected', on ? 'true' : 'false'); a.parentNode.classList.toggle('on', on);
    });
    var a = S.items[S.active];
    if (a) { S.input.setAttribute('aria-activedescendant', a.parentNode.id); a.parentNode.scrollIntoView({ block: 'nearest' }); }
    else S.input.removeAttribute('aria-activedescendant');
  }
  function row(i, href, title, kind, text) {
    var a = h('a', { href: href, tabindex: '-1' }, [
      h('span', { class: 'ccx-t' }, [h('b', { text: title }), kind ? h('em', { text: kind }) : null]),
      text ? h('span', { class: 'ccx-s', text: cut(text, 120) }) : null]);
    var li = h('li', { id: 'ccr-' + i, role: 'option', 'aria-selected': 'false' }, [a]);
    return { li: li, a: a };
  }
  function render(q) {
    S.list.textContent = ''; S.items = []; S.active = -1;
    q = q.trim();
    if (!q) {
      SUGG.forEach(function (s, i) { var r = row(i, s[0], s[1], '', ''); S.list.appendChild(r.li); S.items.push(r.a); });
      S.live.textContent = ''; return;
    }
    if (!idx) { S.list.appendChild(h('li', { class: 'ccx-empty', text: 'Cargando…' })); return; }
    var res = searchEntries(q);
    if (!res.length) {
      S.list.appendChild(h('li', { class: 'ccx-empty', text: 'No hay resultados para «' + q + '». Prueba con otra palabra o mira todas las guías.' }));
      S.live.textContent = 'Sin resultados'; return;
    }
    res.forEach(function (e, i) { var r = row(i, e.u, e.t, e.k, e.s); S.list.appendChild(r.li); S.items.push(r.a); });
    S.active = 0; paint();
    S.live.textContent = res.length + (res.length === 1 ? ' resultado' : ' resultados');
  }
  function openSearch(opener) {
    if (S.open) return;
    if (!S.ov) buildSearch();
    S.open = true; S.opener = opener || doc.activeElement;
    S.ov.hidden = false; doc.documentElement.classList.add('ccx-lock');
    S.input.value = ''; render('');
    S.input.focus();
    loadIndex().then(function () { if (S.open) render(S.input.value); });
  }
  function closeSearch() {
    if (!S.open) return;
    S.open = false; S.ov.hidden = true; doc.documentElement.classList.remove('ccx-lock');
    if (S.opener && S.opener.focus) S.opener.focus();
  }
  function addSearchButton() {
    var bar = doc.querySelector('header .bar'); if (!bar) return;
    var btn = h('button', { type: 'button', class: 'tg ccx-sb', 'aria-label': 'Buscar en CapitalClaro', 'aria-haspopup': 'dialog', title: 'Buscar (/)' });
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M16 16l5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Buscar</span>';
    var th = doc.getElementById('th');
    if (th && th.parentNode === bar) bar.insertBefore(btn, th); else bar.appendChild(btn);
    btn.addEventListener('click', function () { openSearch(btn); });
    btn.addEventListener('pointerenter', loadIndex, { once: true });
    doc.addEventListener('keydown', function (e) {
      var t = e.target, typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if ((e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault(); openSearch(btn);
      }
    });
  }

  /* ---------- asistente ---------- */
  var ASESORIA = /\b(debo|me recomiendas|recomiendame|recomienda|conviene que|en que (invierto|invertir)|que acciones|que fondo (compro|elijo|contrato)|donde (invierto|invertir|meto)|mejor (banco|broker|fondo|deposito|inversion)|criptomonedas?|bitcoin|compro|vendo)\b/;
  var SALUDO = /^(hola|buenas|buenos dias|buenas tardes|buenas noches|hey|ey)\b/;
  var GRACIAS = /\b(gracias|genial|perfecto|vale gracias)\b/;
  var A = { open: false, busy: false, opener: null };

  var SYN = { impre: 'emerg', colch: 'emerg', credi: 'prest', sueld: 'ingre', nomin: 'ingre', salar: 'ingre', bolsa: 'inver' };
  function chunkScore(c, qg, qn) {
    var sc = 0, hit = 0, strong = false;
    qg.forEach(function (g) {
      var best = 0;
      g.forEach(function (t) {
        var idf = Math.log(1 + idx.n / (1 + (idx.df[t] || 0)));
        var s = 0;
        if (hasTok(c.ht, t)) s += 3; if (c.pt[t]) s += 1.5; if (hasTok(c.xt, t)) s += 1;
        if (s * idf > best) best = s * idf;
        if (hasTok(c.ht, t) || c.pt[t]) strong = true;
      });
      if (best) { hit++; sc += best; }
    });
    if (!hit) return { s: 0, cov: 0 };
    var cov = hit / qg.length;
    if (c.hn && c.hn.length >= 3 && (' ' + qn + ' ').indexOf(' ' + c.hn + ' ') !== -1) sc += 8;
    if (c.p.k === 'Información' && !/cookie|privacidad|contacto|aviso|datos|publicidad/.test(qn)) sc *= 0.6;
    return { s: sc * (0.5 + cov), cov: cov, strong: strong };
  }
  function knownWord(w) {
    if (idx.vocab[w] || idx.vocab[w.replace(/s$/, '')] || idx.vocab[w.replace(/es$/, '')]) return true;
    if (w.length < 4) return false;
    for (var k in idx.vocab) if (k.indexOf(w) === 0) return true;
    return false;
  }
  function retrieve(q) {
    var qt = toks(q, true), qn = words(q).join(' ');
    if (!qt.length) return [];
    var qg = qt.map(function (t) { return SYN[t] ? [t, SYN[t]] : [t]; });
    var unseen = words(q).filter(function (w) { return !STOP[w] && !SYN[stem(w)] && w.length > 2 && !/^\d+$/.test(w) && !knownWord(w); }).length;
    var scored = [];
    idx.chunks.forEach(function (c) { var r = chunkScore(c, qg, qn); if (r.s > 0) scored.push({ c: c, s: r.s, cov: r.cov, unseen: unseen, nt: qg.length, strong: r.strong }); });
    scored.sort(function (a, b) { return b.s - a.s; });
    return scored;
  }
  function link(href, text) { return h('a', { href: href }, [text]); }
  function srcUrl(c) { return c.p.u + (c.a ? '#' + c.a : ''); }

  function addMsg(who, nodes) {
    var m = h('div', { class: 'ccx-m ' + who }, [h('span', { class: 'ccx-vh', text: who === 'u' ? 'Tú: ' : 'Asistente: ' })].concat(nodes));
    A.log.appendChild(m); A.log.scrollTop = A.log.scrollHeight; return m;
  }
  function sourcesNode(list) {
    var seen = {}, items = [];
    list.forEach(function (c) { var u = srcUrl(c); if (!seen[c.p.u]) { seen[c.p.u] = 1; items.push(h('li', {}, [link(u, c.p.k === 'Diccionario' ? 'Diccionario: ' + c.h : c.p.k === 'Calculadora' ? 'Calculadora: ' + c.h : c.p.t)])); } });
    return h('div', { class: 'ccx-src' }, [h('b', { text: items.length > 1 ? 'Más información' : 'Fuente' }), h('ul', {}, items)]);
  }
  function localAnswer(q, top, advice) {
    var nodes = [];
    if (advice) nodes.push(h('p', { class: 'ccx-note', text: 'No puedo darte recomendaciones personalizadas ni decirte qué producto elegir. Te cuento lo que explica CapitalClaro sobre el tema:' }));
    if (!top.length || top[0].s < 2.2 || top[0].cov < 0.5 || (top[0].unseen && top[0].cov < 1) || (top[0].nt >= 2 && top[0].cov < 0.67 && top[0].c.p.k !== 'Diccionario') || (!top[0].strong && top[0].nt === 1 && top[0].s < 5.5)) {
      nodes.push(h('p', { text: 'No he encontrado una respuesta clara a eso en CapitalClaro.' }));
      nodes.push(h('p', {}, ['Puedes probar con otras palabras, usar el ', h('button', { type: 'button', class: 'ccx-lk', 'data-act': 'search' }, ['buscador']), ', mirar el ', link('diccionario-financiero.html', 'diccionario'), ' o ', link('contacto.html', 'escribirnos'), '.']));
      return nodes;
    }
    var best = top[0].c;
    if (best.h && best.p.k !== 'Calculadora') nodes.push(h('p', { class: 'ccx-h', text: best.h }));
    if (top[0].cov < 1 || !top[0].strong) nodes.push(h('p', { class: 'ccx-note', text: 'Esto es lo más cercano que he encontrado; puede que no responda exactamente a tu pregunta.' }));
    nodes.push(h('p', { text: best.x.replace(/\s*Más información:.*$/, '') }));
    if (best.p.k === 'Calculadora') nodes.push(h('p', {}, ['Puedes probarlo en la ', link(srcUrl(best), 'calculadora «' + best.h + '»'), '.']));
    if (best.p.k === 'Diccionario') {
      var qn2 = words(q).join(' ');
      for (var j = 1; j < Math.min(top.length, 8); j++) {
        var o = top[j].c;
        if (o.p.k === 'Diccionario' && o !== best && o.hn && (' ' + qn2 + ' ').indexOf(' ' + o.hn + ' ') !== -1) {
          nodes.push(h('p', { class: 'ccx-h', text: o.h })); nodes.push(h('p', { text: o.x.replace(/\s*Más información:.*$/, '') })); break;
        }
      }
    }
    var more = [best], seen = {}; seen[best.p.u] = 1;
    for (var i = 1; i < top.length && more.length < 3; i++) {
      var c = top[i].c;
      if (!seen[c.p.u] && top[i].s >= top[0].s * 0.45) { seen[c.p.u] = 1; more.push(c); }
    }
    nodes.push(sourcesNode(more));
    return nodes;
  }
  function ask(q) {
    q = q.trim(); if (!q || A.busy) return;
    A.chips.hidden = true;
    addMsg('u', [h('p', { text: q })]);
    A.input.value = '';
    var qn = norm(q).replace(/[¿?¡!.,;:]/g, ' ').replace(/\s+/g, ' ').trim();
    if (SALUDO.test(qn) && qn.split(' ').length <= 3) { addMsg('a', [h('p', { text: '¡Hola! Dime qué quieres saber sobre ahorro, presupuesto, inversión o negocios y lo busco en las guías.' })]); return; }
    if (GRACIAS.test(qn) && qn.split(' ').length <= 4) { addMsg('a', [h('p', { text: '¡De nada! Si tienes otra pregunta, aquí estoy.' })]); return; }
    A.busy = true; A.form.setAttribute('aria-busy', 'true');
    var wait = addMsg('a', [h('p', { class: 'ccx-wait', text: 'Buscando…' })]);
    loadIndex().then(function (ix) {
      if (!ix) { wait.replaceWith(addMsg('a', [h('p', { text: 'No he podido cargar el contenido de la web ahora mismo. Prueba de nuevo en unos segundos o usa el menú.' })])); return; }
      var top = retrieve(q), advice = ASESORIA.test(qn);
      var done = function (nodes) {
        var m = h('div', { class: 'ccx-m a' }, [h('span', { class: 'ccx-vh', text: 'Asistente: ' })].concat(nodes));
        wait.replaceWith(m); A.log.scrollTop = A.log.scrollHeight;
      };
      if (!ENDPOINT || !top.length || top[0].s < 2.2) { done(localAnswer(q, top, advice)); return; }
      var ctl = ('AbortController' in window) ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
      return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
        body: JSON.stringify({ question: q, context: top.slice(0, 4).map(function (t) { return { title: t.c.p.t, heading: t.c.h, url: t.c.p.u, text: t.c.x }; }) }) })
        .then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); })
        .then(function (d) {
          if (!d || typeof d.answer !== 'string' || !d.answer.trim()) throw new Error('vacío');
          var nodes = [];
          if (advice) nodes.push(h('p', { class: 'ccx-note', text: 'No puedo darte recomendaciones personalizadas. Esto es información general:' }));
          d.answer.split(/\n{2,}/).forEach(function (p) { nodes.push(h('p', { text: p.trim() })); });
          nodes.push(sourcesNode(top.slice(0, 3).map(function (t) { return t.c; })));
          done(nodes);
        })
        .catch(function () { done(localAnswer(q, top, advice)); })
        .then(function () { clearTimeout(to); });
    }).then(function () { A.busy = false; A.form.removeAttribute('aria-busy'); });
  }
  function buildAssistant() {
    var log = h('div', { class: 'ccx-log', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversación' });
    var input = h('input', { type: 'text', class: 'ccx-in', placeholder: 'Escribe tu pregunta…', autocomplete: 'off', maxlength: '300', 'aria-label': 'Tu pregunta' });
    var send = h('button', { type: 'submit', class: 'ccx-send' }, ['Enviar']);
    var form = h('form', { class: 'ccx-form' }, [input, send]);
    var chips = h('div', { class: 'ccx-chips' });
    ['¿Qué es un fondo de emergencia?', '¿Cómo funciona la regla 50/30/20?', '¿Qué diferencia hay entre TIN y TAE?', '¿Cómo calculo la cuota de un préstamo?'].forEach(function (t) {
      chips.appendChild(h('button', { type: 'button', class: 'ccx-chip', text: t }));
    });
    var close = h('button', { type: 'button', class: 'ccx-cl', 'aria-label': 'Cerrar el asistente' }, ['×']);
    var panel = h('div', { id: 'cc-ai', class: 'ccx-panel', role: 'dialog', 'aria-label': 'Asistente de CapitalClaro', hidden: '' }, [
      h('div', { class: 'ccx-ph' }, [h('div', {}, [h('b', { text: 'Asistente de CapitalClaro' }), h('small', { text: 'Responde con el contenido de esta web' })]), close]),
      log, chips, form,
      h('p', { class: 'ccx-disc' }, ['Asistente automático: puede equivocarse y no da asesoramiento financiero. ', link('como-trabajamos.html', 'Cómo funciona'), '.'])]);
    var fab = h('button', { type: 'button', id: 'cc-ai-btn', class: 'ccx-fab', 'aria-expanded': 'false', 'aria-controls': 'cc-ai', 'aria-label': 'Abrir el asistente de CapitalClaro' });
    fab.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg><span>Pregunta</span>';
    doc.body.appendChild(panel); doc.body.appendChild(fab);
    A.panel = panel; A.fab = fab; A.log = log; A.input = input; A.form = form; A.chips = chips;

    addMsg('a', [h('p', { text: 'Hola, soy el asistente de CapitalClaro. Busco la respuesta en las guías, el diccionario y las calculadoras de esta web. ¿Qué quieres saber?' })]);
    fab.addEventListener('click', function () { A.open ? closeAssistant() : openAssistant(); });
    var lastY = window.scrollY, tick = false;
    window.addEventListener('scroll', function () {
      if (tick) return; tick = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, dy = y - lastY;
        var hero = doc.querySelector('.hero3d'), inHero = hero && innerWidth <= 700 && y < hero.offsetHeight * 0.7;
        if (inHero) fab.classList.add('ccx-fab-hide');
        else if (y < 80 || dy < -6) fab.classList.remove('ccx-fab-hide'); else if (dy > 8) fab.classList.add('ccx-fab-hide');
        lastY = y; tick = false;
      });
    }, { passive: true });
    window.dispatchEvent(new Event('scroll'));
    fab.addEventListener('pointerenter', loadIndex, { once: true });
    close.addEventListener('click', closeAssistant);
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    chips.addEventListener('click', function (e) { var b = e.target.closest('.ccx-chip'); if (b) { chips.hidden = true; ask(b.textContent); } });
    log.addEventListener('click', function (e) { var b = e.target.closest('[data-act="search"]'); if (b) { closeAssistant(); openSearch(b); } });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); closeAssistant(); } });
  }
  function openAssistant() {
    A.open = true; A.panel.hidden = false; A.fab.setAttribute('aria-expanded', 'true'); A.fab.setAttribute('aria-label', 'Cerrar el asistente de CapitalClaro');
    doc.documentElement.classList.add('ccx-ai-open');
    A.input.focus(); loadIndex();
  }
  function closeAssistant() {
    A.open = false; A.panel.hidden = true; A.fab.setAttribute('aria-expanded', 'false'); A.fab.setAttribute('aria-label', 'Abrir el asistente de CapitalClaro');
    doc.documentElement.classList.remove('ccx-ai-open'); A.fab.focus();
  }


  /* ---------- calculadoras: descargar PDF, enviar por WhatsApp y enlace con los datos ---------- */
  function clean(t) { return String(t).replace(/ /g, ' ').replace(/[ \t]+/g, ' ').trim(); }
  function readTool(t) {
    var title = clean(t.getAttribute('data-title') || (t.querySelector('h2') || {}).textContent || 'Calculadora');
    var desc = clean((t.querySelector('.sub') || {}).textContent || '');
    var inputs = [].slice.call(t.querySelectorAll('input,select')).map(function (i) {
      var lab = i.closest('label'), name = '';
      if (lab) [].forEach.call(lab.childNodes, function (n) { if (n.nodeType === 3) name += n.data; });
      var val = i.tagName === 'SELECT' ? clean(i.selectedOptions[0].textContent)
        : (i.value !== '' && !isNaN(Number(i.value)) ? Number(i.value).toLocaleString('es-ES', { maximumFractionDigits: 4 }) : i.value);
      return { id: i.id, k: clean(name), v: val, raw: i.value };
    });
    var res = [], r = t.querySelector('.res');
    if (r) [].forEach.call(r.children, function (c) {
      if (c.classList.contains('ccx-act')) return;
      clean(c.innerText).split(/\n+/).forEach(function (l) { l = clean(l); if (l) res.push({ t: l, strong: c.tagName === 'B' }); });
    });
    return { id: t.id, title: title, desc: desc, inputs: inputs, results: res };
  }
  /* Resumen en lenguaje sencillo de lo que se ha calculado, con los datos del usuario (para el PDF) */
  function buildSummary(d) {
    var v = {}; d.inputs.forEach(function (i) { v[i.id] = i.v; });
    var strong = '', rest = [], all = [];
    d.results.forEach(function (r) { if (r.strong && !strong) strong = r.t; else if (!r.strong) rest.push(r.t); if (r.strong) all.push(r.t); });
    var bad = !strong || strong === '—';
    if (bad) return 'Con los datos introducidos no se puede obtener un resultado. Revisa los valores e inténtalo de nuevo.';
    var tail = rest.filter(function (x) { return x.indexOf(' ') !== -1 && /\d/.test(x); }).join('. ');
    var S = {
      interes: function () { return 'Con un capital inicial de ' + v.a + ' €, aportando ' + v.b + ' € al mes durante ' + v.y + ' años a un interés anual del ' + v.r + ' %, tu ahorro llegaría a unos ' + strong + '. ' + tail + '.'; },
      ahorro: function () { return 'Para reunir ' + v.s_g + ' € en ' + v.s_y + ' años, partiendo de ' + v.s_p + ' € ya ahorrados y con un interés anual del ' + v.s_r + ' %, tendrías que ahorrar unos ' + strong + ' al mes.'; },
      regla: function () { return 'Con unos ingresos netos de ' + v.b_i + ' € al mes, la regla 50/30/20 propone este reparto: ' + all.join('; ') + '.'; },
      hipoteca: function () { return 'Con unos ingresos netos de ' + v.h_i + ' € al mes y ' + v.h_d + ' € de otras cuotas de deuda, la cuota máxima orientativa estaría entre ' + strong.replace(/\s*–\s*/, ' y ') + '. Para una vivienda de ' + v.h_p + ' €, el ahorro previo orientativo (aprox. 30 % del precio) sería de unos ' + ((tail.match(/:\s*([^:]*)$/) || [0, '—'])[1]) + '.'; },
      prestamo: function () { return 'Un préstamo de ' + v.l_c + ' € a ' + v.l_y + ' años con un TIN del ' + v.l_r + ' % tendría una cuota de unos ' + strong + ' al mes. ' + tail + '.'; },
      emergencia: function () { return 'Para cubrir ' + v.e_m + ' meses de gastos esenciales (' + v.e_g + ' € al mes) necesitarías reunir ' + strong + '. ' + tail; },
      equilibrio: function () { return 'Con costes fijos de ' + v.p_f + ' € al mes, un precio de venta de ' + v.p_p + ' € y un coste variable de ' + v.p_v + ' € por unidad, tendrías que vender ' + strong + ' al mes para cubrir tus costes. ' + tail + '.'; }
    };
    try { return S[d.id] ? S[d.id]().replace(/\.\.+/g, '.').replace(/\s+/g, ' ').replace(/(\d) ([€%])/g, '$1 $2').trim() : ''; } catch (e) { return ''; }
  }
  function pageBase() { return location.origin + location.pathname; }
  function shareURL(d) {
    var q = d.inputs.filter(function (i) { return i.id && i.raw !== ''; }).map(function (i) { return encodeURIComponent(i.id) + '=' + encodeURIComponent(i.raw); }).join('&');
    return pageBase() + (q ? '?' + q : '') + '#' + d.id;
  }
  function waText(d) {
    var lines = ['*' + d.title + '* · CapitalClaro'];
    d.results.slice(0, 4).forEach(function (r) { lines.push(r.t); });
    lines.push('', 'Haz tu propio cálculo con estos datos: ' + shareURL(d));
    return lines.join('\n');
  }

  /* PDF mínimo (A4, Helvetica) generado en el navegador, sin librerías */
  var WA_MAP = { 0x20AC: 0x80, 0x2014: 0x97, 0x2013: 0x96, 0x2019: 0x92, 0x2018: 0x91, 0x201C: 0x93, 0x201D: 0x94, 0x2026: 0x85, 0x2022: 0x95 };
  function hex(str) {
    str = str.replace(/ /g, ' ').replace(/≈/g, '~').replace(/→/g, '->').replace(/≥/g, '>=').replace(/≤/g, '<=');
    var o = '';
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i), b;
      if (WA_MAP[c]) b = WA_MAP[c]; else if (c >= 32 && c < 127) b = c; else if (c >= 160 && c <= 255) b = c; else b = 63;
      o += (b < 16 ? '0' : '') + b.toString(16);
    }
    return '<' + o + '>';
  }
  var mctx = null;
  function tw(text, size, bold) {
    try {
      mctx = mctx || doc.createElement('canvas').getContext('2d');
      mctx.font = (bold ? 'bold ' : '') + '100px Helvetica, Arial, sans-serif';
      return mctx.measureText(text).width * size / 100 * 1.04;
    } catch (e) { return text.length * size * 0.56; }
  }
  function wrap(text, size, bold, max) {
    var out = [], cur = '';
    text.split(' ').forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (cur && tw(t, size, bold) > max) { out.push(cur); cur = w; } else cur = t;
    });
    if (cur) out.push(cur);
    return out;
  }
  function buildPDF(d) {
    var NAVY = '0.071 0.161 0.290', GOLD = '0.788 0.588 0.196', GREY = '0.33 0.35 0.39', INK = '0.07 0.1 0.16';
    var c = [], y = 0, M = 50, W = 595 - 100;
    function rect(col, x, yy, w, h) { c.push(col + ' rg ' + x + ' ' + yy + ' ' + w + ' ' + h + ' re f'); }
    function text(x, yy, size, bold, col, str) { c.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + col + ' rg ' + x + ' ' + yy + ' Td ' + hex(str) + ' Tj ET'); }
    function para(str, size, bold, col, lead, indent) {
      wrap(str, size, bold, W - (indent || 0)).forEach(function (l) { text(M + (indent || 0), y, size, bold, col, l); y -= lead; });
    }
    rect(NAVY, 0, 742, 595, 100); rect(GOLD, 0, 738, 595, 4, 0);
    text(M, 794, 26, true, '1 1 1', 'CapitalClaro');
    text(M, 768, 13, false, '0.93 0.9 0.84', 'Calculadora: ' + d.title);
    y = 705;
    text(M, y, 10, false, GREY, 'Calculado el ' + new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })); y -= 30;
    var sm = buildSummary(d);
    if (d.desc || sm) {
      text(M, y, 13, true, NAVY, 'Resumen'); y -= 22;
      if (d.desc) para('Qué estás calculando: ' + d.desc, 10.5, false, GREY, 15);
      if (d.desc && sm) y -= 6;
      if (sm) para(sm, 11.5, true, INK, 17);
      y -= 20;
    }
    text(M, y, 13, true, NAVY, 'Datos que has introducido'); y -= 22;
    d.inputs.forEach(function (i) { para(i.k + ': ' + i.v, 11.5, false, INK, 18); });
    y -= 16; rect(GOLD, M, y + 8, 60, 2); y -= 16;
    text(M, y, 13, true, NAVY, 'Resultado'); y -= 26;
    d.results.forEach(function (r) { if (r.strong) para(r.t, 17, true, NAVY, 25); else para(r.t, 11.5, false, INK, 18); });
    y -= 24;
    para('Este resultado es una estimación con fines educativos. No incluye comisiones, impuestos, seguros ni tu situación personal, y no es asesoramiento financiero ni una recomendación para contratar productos.', 9.5, false, GREY, 14);
    rect(GOLD, M, 74, W, 1.2);
    text(M, 54, 10, true, NAVY, 'CapitalClaro · Aprende. Planifica. Decide mejor.');
    text(M, 40, 9.5, false, GREY, (pageBase() + '#' + d.id).replace(/^https?:\/\//, ''));
    var stream = c.join('\n');
    var objs = [null,
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'];
    var out = '%PDF-1.4\n', offs = [];
    for (var n = 1; n < objs.length; n++) { offs[n] = out.length; out += n + ' 0 obj\n' + objs[n] + '\nendobj\n'; }
    var xr = out.length;
    out += 'xref\n0 ' + objs.length + '\n0000000000 65535 f \n';
    for (var k = 1; k < objs.length; k++) out += ('0000000000' + offs[k]).slice(-10) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + objs.length + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    var u8 = new Uint8Array(out.length);
    for (var m = 0; m < out.length; m++) u8[m] = out.charCodeAt(m) & 255;
    return new Blob([u8], { type: 'application/pdf' });
  }
  function downloadPDF(t) {
    var d = readTool(t), blob = buildPDF(d), url = URL.createObjectURL(blob);
    var a = h('a', { href: url, download: 'capitalclaro-' + d.id + '.pdf' });
    doc.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 20000);
  }
  function prefillFromURL() {
    var q = new URLSearchParams(location.search), did = false;
    q.forEach(function (val, id) {
      var el = doc.getElementById(id); if (!el || !el.closest('.tool')) return;
      if (el.tagName === 'SELECT') { if (![].some.call(el.options, function (o) { return o.value === val; })) return; }
      else if (!/^-?\d{1,12}(\.\d{1,6})?$/.test(val)) return;
      el.value = val; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); did = true;
    });
    if (did && location.hash) { var tg = doc.getElementById(location.hash.slice(1)); if (tg) tg.scrollIntoView(); }
  }
  function initCalcs() {
    var tools = doc.querySelectorAll('.tool[id]'); if (!tools.length) return;
    [].forEach.call(tools, function (t) {
      var r = t.querySelector('.res'); if (!r) return;
      var pdf = h('button', { type: 'button', class: 'ccx-b ccx-pdf' }, [h('span', { text: 'Descargar PDF' })]);
      var wa = h('a', { class: 'ccx-b ccx-wa', href: '#', target: '_blank', rel: 'noopener noreferrer' }, [h('span', { text: 'Enviar por WhatsApp' })]);
      var ok = h('span', { class: 'ccx-ok', role: 'status', 'aria-live': 'polite' });
      var row = h('div', { class: 'ccx-act' }, [pdf, wa, ok]);
      r.appendChild(row);
      function say(m) { ok.textContent = m; setTimeout(function () { ok.textContent = ''; }, 2600); }
      pdf.addEventListener('click', function () { try { downloadPDF(t); say('PDF listo'); } catch (e) { say('No se pudo crear el PDF'); } });
      wa.addEventListener('click', function () { wa.href = 'https://wa.me/?text=' + encodeURIComponent(waText(readTool(t))); });
    });
    prefillFromURL();
  }

  function initPageShare() {
    if (doc.querySelector('.tool') || doc.getElementById('story')) return;
    var p = location.pathname.split('/').pop();
    var ok = /^(diccionario-financiero|cuentas-remuneradas-depositos|gastos-hormiga|diversificacion|alquilar-o-comprar-vivienda|tin-tae-prestamo|tarjetas-credito-debito-revolving|flujo-de-caja|calcular-precio-negocio|que-es-invertir|interes-compuesto|inflacion|fondo-emergencia|fondos-indexados-etf|crear-presupuesto|regla-50-30-20|salir-de-deudas|hipoteca-que-puedo-permitirme|punto-equilibrio|validar-idea-negocio|marketing-contenidos)\.html$/.test(p);
    var host = doc.querySelector('main') || doc.querySelector('article');
    if (!ok || !host) return;
    var t = (doc.querySelector('h1') || {}).textContent || doc.title;
    var u = location.href.split('#')[0];
    var a = h('a', { class: 'ccx-b ccx-wa ccx-pageshare', target: '_blank', rel: 'noopener noreferrer',
      href: 'https://wa.me/?text=' + encodeURIComponent(t.trim() + ' — ' + u) }, [h('span', { text: 'Enviar esta guía por WhatsApp' })]);
    var box = h('div', { class: 'ccx-act ccx-pagebar' }, [a]);
    host.appendChild(box);
  }
  function track(name, params, opts) {
    try { if (window.ccTrack) window.ccTrack(name, params, opts); } catch (err) {}
  }
  function initTracking() {
    var used = {};
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a,button'); if (!a) return;
      var page = location.pathname.split('/').pop() || 'index.html';
      if (a.classList.contains('ccx-pdf')) track('calc_pdf', { page: page });
      else if (a.classList.contains('ccx-wa')) track('share_whatsapp', { page: page });
      else if (a.id === 'cc-ai-btn') track('assistant_open', { page: page });
      else if (a.tagName === 'A') {
        var href = a.getAttribute('href') || '';
        if (/herramientas\.html/.test(href)) track('click_tools', { page: page });
        else if (/^https?:\/\/(www\.)?(tiktok|instagram)\.com/.test(href)) track('click_social', { url: href });
        else if (/\.html/.test(href) && !/^https?:/.test(href)) track('click_guide', { page: page, target: href.split('#')[0] });
        else if (/^mailto:/i.test(href)) track('contact_click', { page: page, method: 'email' }, { once: 'contact_click:' + page });
        else if (/^https?:\/\//i.test(href) && a.hostname && a.hostname.indexOf('elcapitalclaro.com') === -1 && !/wa\.me$/.test(a.hostname)) track('outbound_click', { page: page, host: a.hostname });
      }
    }, true);
    [].forEach.call(doc.querySelectorAll('.tool'), function (t) {
      t.addEventListener('input', function () {
        var id = t.id || 'tool'; if (used[id]) return; used[id] = 1; track('calc_use', { tool: id });
      }, { once: false });
    });
  }
  function initTOC() {
    var host = doc.querySelector('main article') || doc.querySelector('article') || doc.querySelector('main');
    if (!host || doc.querySelector('.tool') || doc.getElementById('story') || host.querySelector('.ccx-toc')) return;
    var hs = [].filter.call(host.querySelectorAll('h2'), function (x) { return x.textContent.trim().length > 2; });
    if (hs.length < 4) return;
    var items = hs.map(function (x, i) {
      if (!x.id) x.id = 'sec-' + (i + 1);
      return h('li', {}, [h('a', { href: '#' + x.id, text: x.textContent.trim() })]);
    });
    var box = h('details', { class: 'ccx-toc', 'aria-label': 'Índice de contenidos' }, [h('summary', { text: 'En esta guía · ' + hs.length + ' apartados' }), h('ol', {}, items)]);
    try { if (matchMedia('(min-width: 701px)').matches) box.open = true; } catch (e) {}
    hs[0].parentNode.insertBefore(box, hs[0]);
  }
  function initExtraTracking() {
    var page = location.pathname.split('/').pop() || 'index.html';
    doc.addEventListener('change', function (ev) {
      var t = ev.target;
      if (!t || t.type !== 'checkbox' || !t.closest) return;
      var box = t.closest('.rt');
      if (!box) return;
      var id = box.getAttribute('data-id') || 'reto';
      var all = box.querySelectorAll('input[type=checkbox]').length;
      var on = box.querySelectorAll('input:checked').length;
      if (t.checked && on === 1) track('reto_start', { reto: id }, { once: 'reto_start:' + id });
      if (all && on === all) track('reto_complete', { reto: id }, { once: 'reto_complete:' + id });
    });
    if (doc.querySelector('.ccx-pagebar')) {
      var done = false;
      var onScroll = function () {
        if (done) return;
        var h = doc.documentElement.scrollHeight - window.innerHeight;
        if (h > 0 && window.pageYOffset / h >= 0.75) {
          done = true;
          track('guide_read', { page: page }, { once: 'guide_read:' + page });
          window.removeEventListener('scroll', onScroll);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
    }
  }
  function init() { addSearchButton(); buildAssistant(); initCalcs(); initPageShare(); initTracking(); initExtraTracking(); initTOC(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
