/* CapitalClaro · consentimiento de cookies y etiquetas de Google
   -----------------------------------------------------------------
   - Google Consent Mode v2: todo en "denegado" por defecto, antes de cargar ningún script de Google.
   - Las etiquetas (Google Tag Manager y, si se configuran, GA4 / Google Ads) solo se cargan
     cuando la persona acepta analítica o publicidad. Mientras no haya consentimiento, no se
     registra ningún evento.
   - Preferencias en localStorage ("cc-consent"): { a: analítica, p: publicidad, v: 2 }.

   CONFIGURACIÓN (rellena solo lo que te hayan dado; déjalo vacío si no lo usas):
   - GTM: contenedor de Google Tag Manager (ya existente).
   - GA4: ID de medida "G-XXXXXXXXXX". Úsalo SOLO si no mides GA4 desde dentro de GTM,
     para no contar las visitas dos veces.
   - ADS: ID de Google Ads "AW-XXXXXXXXX". Igual: solo si no gestionas Ads desde GTM.
   - ADS_CONVERSIONS: etiqueta de conversión de cada evento, p. ej.
       { contact_click: 'AbC-D_efG-h12jK' }
*/
(function (w, d) {
  'use strict';

  var CONFIG = {
    GTM: 'GTM-K8L8QFPS',
    GA4: '',
    ADS: '',
    ADS_CONVERSIONS: {}
  };

  var KEY = 'cc-consent', LEGACY = 'cc-ck';
  var consent = null, loaded = false, sent = {};

  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;

  /* 1. Valores por defecto: todo denegado (Consent Mode v2) */
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    personalization_storage: 'denied',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);

  /* 2. Lectura y escritura de preferencias */
  function read() {
    try {
      var r = JSON.parse(localStorage.getItem(KEY));
      if (r && typeof r === 'object') return { a: !!r.a, p: !!r.p };
      var l = localStorage.getItem(LEGACY);
      /* Antes solo se pedía permiso para analítica: "yes" no incluía publicidad. */
      if (l === 'yes') return { a: true, p: false };
      if (l === 'no') return { a: false, p: false };
    } catch (e) { /* sin almacenamiento */ }
    return null;
  }
  function write(c) {
    try { localStorage.setItem(KEY, JSON.stringify({ a: c.a, p: c.p, v: 2, t: Date.now() })); } catch (e) { /* ignorar */ }
  }

  /* 3. Carga de etiquetas (solo tras consentimiento) */
  function loadScript(src) {
    var s = d.createElement('script');
    s.async = true;
    s.src = src;
    d.head.appendChild(s);
  }
  function loadTags() {
    if (loaded) return;
    loaded = true;
    if (CONFIG.GTM) {
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      loadScript('https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CONFIG.GTM));
    }
    var first = CONFIG.GA4 || CONFIG.ADS;
    if (first) {
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(first));
      gtag('js', new Date());
      if (CONFIG.GA4) gtag('config', CONFIG.GA4);
      if (CONFIG.ADS) gtag('config', CONFIG.ADS);
    }
  }
  function apply(c) {
    consent = c;
    gtag('consent', 'update', {
      analytics_storage: c.a ? 'granted' : 'denied',
      ad_storage: c.p ? 'granted' : 'denied',
      ad_user_data: c.p ? 'granted' : 'denied',
      ad_personalization: c.p ? 'granted' : 'denied'
    });
    if (c.a || c.p) loadTags();
  }

  /* 4. Eventos: solo con consentimiento y sin duplicados */
  try { sent = JSON.parse(sessionStorage.getItem('cc-sent') || '{}') || {}; } catch (e) { sent = {}; }
  /* opts.once: true (una vez por sesión y evento) o una clave propia (p. ej. por reto) */
  w.ccTrack = function (name, params, opts) {
    if (!consent || (!consent.a && !consent.p)) return false;
    if (opts && opts.once) {
      var k = opts.once === true ? name : String(opts.once);
      if (sent[k]) return false;
      sent[k] = 1;
      try { sessionStorage.setItem('cc-sent', JSON.stringify(sent)); } catch (e) { /* ignorar */ }
    }
    params = params || {};
    var o = { event: name }, p;
    for (p in params) o[p] = params[p];
    w.dataLayer.push(o);
    if (CONFIG.GA4) gtag('event', name, params);
    if (CONFIG.ADS && consent.p && CONFIG.ADS_CONVERSIONS[name]) {
      gtag('event', 'conversion', { send_to: CONFIG.ADS + '/' + CONFIG.ADS_CONVERSIONS[name] });
    }
    return true;
  };

  /* 5. Interfaz: aviso, preferencias y enlace "Configurar cookies" */
  function el(tag, attrs, html) {
    var e = d.createElement(tag), k;
    for (k in (attrs || {})) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function closeAll() {
    var a = d.getElementById('ck'), b = d.getElementById('ck-m');
    if (a) a.remove();
    if (b) b.remove();
  }
  function decide(c) {
    write(c);
    apply(c);
    closeAll();
  }

  function openPrefs() {
    if (d.getElementById('ck-m')) return;
    var cur = consent || { a: false, p: false };
    var m = el('div', { id: 'ck-m', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ck-m-t' },
      '<div class="ck-box">' +
      '<h2 id="ck-m-t">Preferencias de cookies</h2>' +
      '<p>Elige qué tecnologías permites. Puedes cambiarlo cuando quieras desde «Configurar cookies», en el pie de la página.</p>' +
      '<label class="ck-row"><input type="checkbox" checked disabled> <span><b>Necesarias</b><br>Guardan tu tema, tu elección sobre las cookies y el progreso de los retos. Siempre activas; no se usan para rastrearte.</span></label>' +
      '<label class="ck-row"><input type="checkbox" id="ck-a"' + (cur.a ? ' checked' : '') + '> <span><b>Analítica</b><br>Nos ayuda a saber qué páginas se usan y a mejorarlas, con Google Tag Manager.</span></label>' +
      '<label class="ck-row"><input type="checkbox" id="ck-p"' + (cur.p ? ' checked' : '') + '> <span><b>Publicidad</b><br>Permite que Google use cookies para mostrar y medir anuncios, y personalizarlos.</span></label>' +
      '<div class="ck-act"><button class="btn" type="button" id="ck-m-x">Cancelar</button> <button class="btn p" type="button" id="ck-m-s">Guardar preferencias</button></div>' +
      '</div>');
    d.body.appendChild(m);
    var first = d.getElementById('ck-a');
    if (first) first.focus();
    d.getElementById('ck-m-s').onclick = function () {
      decide({ a: d.getElementById('ck-a').checked, p: d.getElementById('ck-p').checked });
    };
    function cancel() { var b = d.getElementById('ck-m'); if (b) b.remove(); }
    d.getElementById('ck-m-x').onclick = cancel;
    m.addEventListener('keydown', function (e) { if (e.key === 'Escape') cancel(); });
    m.addEventListener('click', function (e) { if (e.target === m) cancel(); });
  }

  function showBanner() {
    if (d.getElementById('ck')) return;
    var b = el('div', { id: 'ck', role: 'dialog', 'aria-label': 'Cookies' },
      '<span>Usamos cookies de analítica y publicidad solo si las aceptas. Puedes aceptarlas, rechazarlas o elegir cuáles. <a href="cookies.html" style="text-decoration:underline">Más info</a></span>' +
      '<span><button class="btn" type="button" id="ck-n">Rechazar</button> <button class="btn" type="button" id="ck-c">Configurar</button> <button class="btn p" type="button" id="ck-y" style="padding:8px 18px">Aceptar</button></span>');
    d.body.appendChild(b);
    d.getElementById('ck-y').onclick = function () { decide({ a: true, p: true }); };
    d.getElementById('ck-n').onclick = function () { decide({ a: false, p: false }); };
    d.getElementById('ck-c').onclick = openPrefs;
  }

  function addFooterLink() {
    var box = d.querySelector('footer .links');
    if (!box || d.getElementById('ck-open')) return;
    var a = el('a', { href: '#', id: 'ck-open' }, 'Configurar cookies');
    a.addEventListener('click', function (e) { e.preventDefault(); openPrefs(); });
    box.appendChild(a);
  }

  w.ccConsent = {
    get: function () { return consent ? { analytics: consent.a, ads: consent.p } : null; },
    open: openPrefs
  };

  /* 6. Arranque */
  var saved = read();
  if (saved) apply(saved);
  function ui() {
    addFooterLink();
    if (!saved) showBanner();
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ui); else ui();
})(window, document);
