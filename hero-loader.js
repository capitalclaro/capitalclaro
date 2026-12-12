/* CapitalClaro · cargador del 3D de la portada
   - Carga Three.js con varios servidores de respaldo y un tiempo máximo por servidor.
   - No bloquea la primera pintura: empieza cuando la página ya se ve.
   - En conexiones muy lentas, con ahorro de datos o sin WebGL no descarga nada y
     la portada funciona igualmente con su escena dibujada (hero-lite.js).
   - En móvil (hasta 700 px) la portada no se "clava" al hacer scroll: ccHeroStatic. */
(function () {
  'use strict';
  var w = window, d = document;
  var mobile = false;
  try { mobile = w.matchMedia('(max-width: 700px)').matches; } catch (e) {}
  w.ccHeroStatic = mobile;

  var conn = navigator.connection || {};
  var weak = !!conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '') ||
             (navigator.deviceMemory && navigator.deviceMemory <= 2);

  function webgl() {
    try {
      var c = d.createElement('canvas');
      return !!(w.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }
  if (weak || !webgl()) { d.documentElement.classList.add('hero-lite'); return; }

  /* Primero la copia propia (vendor/); los CDN son respaldo y se verifican con SRI
     (hash SHA-384 de three@0.128.0/build/three.min.js). Si un CDN sirviera otro
     contenido, el navegador lo rechaza y se pasa al siguiente. */
  var SRI = 'sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu';
  var URLS = [
    { src: 'vendor/three-r128.min.js' },
    { src: 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js', sri: SRI },
    { src: 'https://unpkg.com/three@0.128.0/build/three.min.js', sri: SRI }
  ];

  function start3D() {
    var s = d.createElement('script');
    s.src = 'hero3d.js';
    s.async = true;
    d.body.appendChild(s);
  }
  function fail() { d.documentElement.classList.add('hero-lite'); }

  function tryLoad(i) {
    if (w.THREE) { start3D(); return; }
    if (i >= URLS.length) { fail(); return; }
    var s = d.createElement('script'), done = false;
    function next() { if (done) return; done = true; clearTimeout(t); tryLoad(i + 1); }
    var t = setTimeout(next, i === 0 ? 8000 : 6500);
    s.onload = function () { if (done) return; done = true; clearTimeout(t); if (w.THREE) start3D(); else tryLoad(i + 1); };
    s.onerror = next;
    s.async = true;
    if (URLS[i].sri) { s.integrity = URLS[i].sri; s.crossOrigin = 'anonymous'; }
    s.src = URLS[i].src;
    d.head.appendChild(s);
  }
  function kick() {
    if ('requestIdleCallback' in w) w.requestIdleCallback(function () { tryLoad(0); }, { timeout: 1500 });
    else setTimeout(function () { tryLoad(0); }, 200);
  }
  if (d.readyState === 'complete') kick(); else w.addEventListener('load', kick);
})();
