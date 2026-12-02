/* CapitalClaro · portada sin 3D
   Controla los textos de la portada con el scroll (capítulos, frase final, tarjeta)
   mientras el 3D no esté activo o cuando no se pueda cargar. Si hero3d.js arranca,
   él toma el control (window.ccHero3D) y este archivo se detiene.
   En móvil no hace nada: allí la portada es estática y se anima con CSS. */
(function () {
  'use strict';
  if (window.ccHeroStatic) return;
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduced) return;

  var story = document.getElementById('story');
  if (!story) return;
  var word = document.querySelector('.hero-word');
  var glass = document.querySelector('.glass');
  var note = document.querySelector('.hero-note');
  var chapter = document.getElementById('chn');
  var captions = [].slice.call(document.querySelectorAll('.cap'));
  var ranges = [[0.08, 0.16, 0.30, 0.38], [0.36, 0.44, 0.58, 0.66], [0.64, 0.72, 0.84, 0.92]];

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function seg(v, a, b) { return clamp((v - a) / (b - a)); }
  function progress() {
    var dist = story.offsetHeight - window.innerHeight;
    if (dist <= 0) return 1;
    return clamp(-story.getBoundingClientRect().top / dist);
  }
  function ui(p) {
    if (word) {
      word.style.opacity = 1 - 0.55 * seg(p, 0.1, 0.75);
      word.style.transform = 'translateY(-' + (58 + p * 9) + '%)';
    }
    captions.forEach(function (el, i) {
      var r = ranges[i]; if (!r) return;
      var a = seg(p, r[0], r[1]), b = seg(p, r[2], r[3]);
      el.style.opacity = a * (1 - b);
      el.style.transform = 'translateY(' + ((1 - a) * 26 - b * 26) + 'px)';
    });
    if (glass) {
      var o = Math.max(1 - seg(p, 0.05, 0.13), seg(p, 0.9, 0.98));
      glass.style.opacity = o; glass.style.pointerEvents = o > 0.5 ? 'auto' : 'none';
    }
    if (note) note.style.opacity = 1 - seg(p, 0, 0.06);
    if (chapter) chapter.textContent = p < 0.36 ? '01' : p < 0.64 ? '02' : '03';
  }

  var last = -1, pending = false;
  function update() {
    pending = false;
    if (window.ccHero3D) { removeEventListener('scroll', schedule); removeEventListener('resize', schedule); return; }
    var p = progress();
    if (p !== last) { ui(p); last = p; }
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(update); } }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  update();
})();
