/* Diccionario: término del día y test rápido.
   Se genera a partir de los términos de la propia página. No usa cookies ni almacenamiento. */
(function () {
  'use strict';
  var box = document.getElementById('dd-hook');
  if (!box) return;
  var items = [].slice.call(document.querySelectorAll('.term')).map(function (s) {
    var h = s.querySelector('h3'), p = s.querySelector('p');
    return h && p ? { id: s.id, name: h.textContent.trim(), def: p.textContent.trim() } : null;
  }).filter(Boolean);
  if (items.length < 8) return;

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function button(cls, text, fn) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function mask(def, name) {
    var parts = [name];
    name.split(/\s+/).forEach(function (w) { if (w.length >= 5) parts.push(w); });
    parts.sort(function (a, b) { return b.length - a.length; });
    return def.replace(new RegExp(parts.map(esc).join('|'), 'gi'), '_____');
  }

  /* Término del día */
  var d = new Date();
  var today = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) % items.length;
  var dayCard = el('div', 'dd-card');
  box.appendChild(dayCard);
  function showTerm(i) {
    var it = items[i];
    dayCard.textContent = '';
    dayCard.appendChild(el('p', 'dd-k', i === today ? 'TÉRMINO DEL DÍA' : 'TÉRMINO AL AZAR'));
    dayCard.appendChild(el('p', 'dd-t', it.name));
    dayCard.appendChild(el('p', null, it.def));
    var row = el('p', 'dd-row');
    var a = el('a', 'dd-link', 'Ver en el diccionario');
    a.href = '#' + it.id;
    row.appendChild(a);
    row.appendChild(button('btn', 'Otro término al azar', function () {
      var n;
      do { n = Math.floor(Math.random() * items.length); } while (n === i);
      showTerm(n);
    }));
    dayCard.appendChild(row);
  }
  showTerm(today);

  /* Test rápido */
  var quiz = el('div', 'dd-card');
  box.appendChild(quiz);
  var qs, qi, score;

  function intro() {
    quiz.textContent = '';
    quiz.appendChild(el('p', 'dd-k', 'TEST RÁPIDO'));
    quiz.appendChild(el('p', 'dd-t', '¿Cuánto sabes de finanzas?'));
    quiz.appendChild(el('p', null, 'Cinco preguntas: te damos la definición y eliges el término. No se guarda ningún dato.'));
    quiz.appendChild(button('btn p', 'Empezar el test', start));
  }
  function start() {
    if (window.ccTrack) window.ccTrack('quiz_start', {}, { once: true });
    qs = shuffle(items).slice(0, 5);
    qi = 0;
    score = 0;
    ask();
  }
  function ask() {
    var it = qs[qi];
    quiz.textContent = '';
    quiz.appendChild(el('p', 'dd-k', 'PREGUNTA ' + (qi + 1) + ' DE ' + qs.length));
    quiz.appendChild(el('p', 'dd-t', '¿Qué término se define así?'));
    quiz.appendChild(el('p', 'dd-q', mask(it.def, it.name)));
    var opts = shuffle([it].concat(shuffle(items.filter(function (x) { return x !== it; })).slice(0, 2)));
    var list = el('div', 'dd-opts');
    var fb = el('p', 'dd-fb');
    fb.setAttribute('aria-live', 'polite');
    opts.forEach(function (o) {
      list.appendChild(button('btn', o.name, function (ev) {
        var chosen = ev.currentTarget;
        [].forEach.call(list.children, function (x) {
          x.disabled = true;
          if (x.textContent === it.name) x.classList.add('dd-ok');
        });
        var ok = o === it;
        if (ok) score++; else chosen.classList.add('dd-no');
        fb.textContent = ok ? '¡Correcto!' : 'No exactamente: la respuesta era «' + it.name + '».';
        var next = button('btn p', qi + 1 < qs.length ? 'Siguiente' : 'Ver resultado', function () {
          qi++;
          if (qi < qs.length) ask(); else end();
        });
        quiz.appendChild(next);
        next.focus();
      }));
    });
    quiz.appendChild(list);
    quiz.appendChild(fb);
  }
  function end() {
    if (window.ccTrack) window.ccTrack('quiz_complete', { score: score, total: qs.length });
    quiz.textContent = '';
    quiz.appendChild(el('p', 'dd-k', 'RESULTADO'));
    quiz.appendChild(el('p', 'dd-t', 'Has acertado ' + score + ' de ' + qs.length));
    quiz.appendChild(el('p', null, score >= 4 ? 'Muy bien: dominas el vocabulario básico.' :
      score >= 2 ? 'Vas por buen camino. Repasa los términos que has fallado.' :
      'Repasa el diccionario y vuelve a intentarlo: cada término enlaza con su guía.'));
    var row = el('p', 'dd-row');
    row.appendChild(button('btn p', 'Repetir con otras preguntas', start));
    var a = el('a', 'dd-link', 'Ir a las guías');
    a.href = 'guias.html';
    row.appendChild(a);
    quiz.appendChild(row);
  }
  intro();
})();
