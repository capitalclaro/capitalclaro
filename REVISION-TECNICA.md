# Informe de revisión técnica de CapitalClaro

Fecha de preparación: 26 de noviembre de 2026. Última actualización: 27 de noviembre de 2026.

## Comprobaciones completadas

- 12 guías publicadas. Hasta el 26 de noviembre solo 3 (fondo de emergencia, crear presupuesto y regla 50/30/20) tenían 700-1.000 palabras, fuentes y fecha de revisión; las otras 9 eran guías cortas. El 27 de noviembre se ampliaron esas 9 y ahora las 12 tienen entre unas 840 y 1.180 palabras de contenido editorial (calculadas sin navegación, metadatos de lectura ni aviso educativo).
- Las 12 guías incluyen una sección de fuentes oficiales, fecha de publicación y de última revisión (27 de noviembre de 2026 las ampliadas) y un tiempo de lectura calculado como palabras / 200, redondeado al minuto superior; las tarjetas del catálogo, de las categorías y de la portada usan los mismos minutos.
- Las 12 guías incluyen una sección de errores frecuentes, recomendaciones prácticas o comprobaciones, y enlaces relacionados.
- Catálogo: 12 tarjetas únicas. Categorías: 4 de ahorro y presupuesto, 3 de inversión y vivienda, 2 de educación financiera y 3 de emprendimiento y negocios.
- 5 calculadoras en la página de herramientas.
- Imágenes locales: todas las rutas comprobadas, con texto alternativo, dimensiones y versiones adaptables.
- Enlaces internos y anclas: no se detectaron destinos locales ausentes en la revisión estática.
- Sitemap XML: válido; `robots.txt` apunta al sitemap.
- JavaScript: `node --check` correcto para `app.js` y `hero3d.js`.
- CSS: análisis sintáctico sin errores.
- Imagen social: `og-image.jpg`, 1200 × 630 px.
- Peso del paquete completo: aproximadamente 0,53 MB sin vídeos.
- Los archivos `privacidad.html`, `cookies.html`, `aviso-legal.html` y `descargo.html` tienen el mismo SHA-256 que en el ZIP de entrada; se han conservado sin cambios.

## Límites de las pruebas

No se ha podido completar la emulación visual con navegador automatizado en este entorno. Por tanto, no se afirma que Lighthouse supere 90 ni que se haya certificado ausencia de desbordamiento en todas las combinaciones de pantalla. Debe hacerse una comprobación final en Chrome DevTools/Lighthouse tras publicar.

No se han añadido vídeos. Se han priorizado ilustraciones WebP originales de bajo peso para que el sitio no dependa de clips pesados ni de enlaces de descarga de vídeo cuya licencia o archivo no pudiera comprobarse aquí.

## Propuestas pendientes

Las cuatro guías nuevas sugeridas están descritas en `PROPUESTAS-GUIAS-PENDIENTES.md` y no se han publicado porque la instrucción inicial pedía aprobar los temas antes de redactarlas.

## Notas de la actualización del 27 de noviembre de 2026

- `og:image` y `twitter:card` presentes en todas las páginas; `Article` en JSON-LD (con fechas) en las 12 guías.
- Las fuentes citadas en las guías ampliadas se abrieron una a una durante la redacción. Los datos que no se pudieron respaldar con una fuente oficial (por ejemplo, el 30-35 % de tasa de esfuerzo, el 80 % de financiación o el 10 % de gastos de compra) se presentan como referencias o supuestos de ejemplo, no como normas.
- No se dan cuotas de autónomos, tipos de interés, Euríbor, IPC ni ayudas vigentes: las guías remiten a la fuente oficial.
- Pendiente: si se añade publicidad (p. ej. AdSense) o actividad económica, completar la identificación del titular (nombre completo, NIF y domicilio o medio de contacto exigible), sustituir el correo personal por uno del proyecto y revisar la web con Lighthouse y en móvil tras publicar.

## Rediseño y capa de movimiento (28 de noviembre de 2026)

- Nueva página `sobre.html` (portada animada, índice con seguimiento, pestañas de contenido, contadores) con `sobre.css`.
- Capa compartida `motion.css` + `motion.js` en todas las páginas: transición suave de tema, foco de luz en tarjetas, cinta de la portada con pausa al pasar el ratón, microinteracciones de botones. Todo respeta `prefers-reduced-motion`. Sin librerías ni vídeo.
- Corrección de privacidad: Google Tag Manager estaba incrustado de forma fija en `index.html` y `guias.html` y se cargaba sin consentimiento. Se ha retirado; solo se carga desde `app.js` tras aceptar las cookies (como indica la política de cookies). No hay `noscript` de GTM porque no puede condicionarse al consentimiento.
- Corrección móvil: la cabecera pegaba el contenido a los bordes en pantallas estrechas (`.bar` sin padding lateral).


## Buscador, asistente y nuevos contenidos (1 de diciembre de 2026)

- Nuevas páginas: `como-trabajamos.html` (método, fuentes, límites e independencia) y `diccionario-financiero.html` (27 términos con enlaces a las guías y datos `DefinedTermSet`). Ambas están en el sitemap, que ahora tiene 27 URL.
- Buscador y asistente (`extras.js`, `extras.css`, `search-index.json`): sin librerías, sin cookies y sin almacenamiento. El índice se genera con `.tools/generar-indice.py` (20 páginas, unos 245 fragmentos, 89 KB). El asistente responde con fragmentos de la web, avisa cuando no encuentra respuesta y no da recomendaciones personalizadas. No usa ningún modelo de IA ni envía datos a terceros.
- Migas de pan visibles y `BreadcrumbList` en las 12 guías y las 4 categorías; firma y `author` en las guías.
- Calculadoras: de 5 a 8 (préstamo con cuota fija, fondo de emergencia y punto de equilibrio). Comprobada la cuota de ejemplo (10.000 € al 7 % a 5 años: 198,01 €).
- Pruebas realizadas con Chromium automatizado (escritorio y móvil de 390 px): sin errores de JavaScript propios, sin desbordamiento horizontal, buscador y asistente operativos, 0 enlaces o anclas internas rotas y JSON-LD válido en todas las páginas.
- Límites: no se ha medido Lighthouse. El `FAQPage` ya no suele generar resultados enriquecidos en Google para webs que no sean oficiales o de salud, por lo que no se ha ampliado. Sigue pendiente completar la identificación del titular (apellidos, NIF y contacto) en el aviso legal si se añade publicidad.

## Calculadoras: PDF y WhatsApp (2 de diciembre de 2026)

- Las 8 calculadoras tienen "Descargar PDF" (generado en el navegador, A4, una página) y "Enviar por WhatsApp" (`wa.me` con el resultado y un enlace que rellena los datos).
- Probado con Chromium: los 8 PDF abren correctamente (`pdfinfo`/`pdftotext`), conservan € y acentos, el enlace de WhatsApp es correcto y los valores no numéricos del enlace se ignoran. Sin errores de JavaScript ni desbordamiento en móvil de 390 px.
- Privacidad: no se envía nada a servidores propios. Los números viajan en el enlace solo si el usuario pulsa el botón de WhatsApp. Ya se explica en `como-trabajamos.html`.
- Pendiente: no se ha probado la descarga del PDF en Safari de iPhone, donde los navegadores a veces abren el PDF en otra pestaña en lugar de descargarlo.

## Portada en móvil y carga del 3D (2 de diciembre de 2026)

- Causa del problema: `hero3d.js` se cargaba a la vez que Three.js desde un solo servidor y, si fallaba, terminaba sin activar el resto de la portada. Resultado en móvil: frases y capítulo invisibles, tarjeta fija y dos pantallas de scroll vacías por la portada "clavada".
- Solución: `hero-loader.js` (carga diferida con tres servidores y tiempos máximos), `hero-lite.js` (textos de la portada sin 3D), portada estática con frases rotatorias en móvil, DPR máximo 1,25 y sin antialias en móvil, y varios ajustes de CSS en `extras.css`.
- Probado con Chromium (320, 360 y 390 px, y escritorio) SIN Three.js, que es el caso que fallaba: portada correcta, textos visibles, sin desbordes en las 28 páginas y sin errores de JavaScript. El respaldo de escritorio mueve capítulos, frases y tarjeta con el scroll.
- NO probado: el 3D real en un teléfono. En el entorno de pruebas no hay acceso a Three.js, así que el camino con 3D activo solo se ha revisado por código (sintaxis y lógica). Conviene mirarlo en un móvil real, idealmente también dentro del navegador interno de TikTok e Instagram.

## Revisión del 13 de diciembre de 2026

- Three.js r128 ahora se sirve desde el propio sitio (`vendor/three-r128.min.js`, licencia MIT en `vendor/three-LICENSE.txt`). Los CDN (jsDelivr y unpkg) quedan como respaldo con integridad SRI (SHA-384). Se retira cdnjs, cuyo archivo no se pudo verificar contra el hash, y su `preconnect` en `index.html`.
- Títulos de `fondos-indexados-etf.html` y `hipoteca-que-puedo-permitirme.html` acortados a menos de 65 caracteres.
- `CREDITOS.md`: rutas corregidas (las imágenes están en la raíz, no en `assets/images/`).
- Pendiente (requiere datos o acciones del titular): completar el aviso legal (nombre completo, NIF, domicilio, correo del proyecto) y activar "Enforce HTTPS" en GitHub Pages.
