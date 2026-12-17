# Preparación para Google Ads y analítica

Documento de trabajo. Resume cómo está montado el seguimiento, qué datos faltan y qué hay que comprobar antes de invertir en publicidad. Nada de lo que aparece aquí es un identificador inventado: lo que falta está en blanco.

## 1. Cómo funciona ahora

- `consent.js` se carga en el `<head>` de todas las páginas, **antes** del script de AdSense.
  - Declara Google Consent Mode v2 con todo en «denegado» (`ad_storage`, `ad_user_data`, `ad_personalization`, `analytics_storage`).
  - Muestra el aviso de cookies con tres opciones: **Aceptar**, **Rechazar** y **Configurar** (analítica y publicidad por separado).
  - El enlace «Configurar cookies» del pie permite cambiar la elección.
  - Guarda la elección en `localStorage` (`cc-consent`).
- **Google Tag Manager** (`GTM-K8L8QFPS`, el contenedor que ya existía) solo se carga si la persona acepta analítica o publicidad.
- `window.ccTrack(nombre, parámetros, opciones)` es la única vía para registrar eventos. No registra nada sin consentimiento y evita duplicados (`opciones.once`).
- Los eventos se envían a `dataLayer`, que lee GTM.

## 2. Eventos disponibles en `dataLayer`

| Evento | Cuándo se envía | Parámetros | Conversión sugerida |
|---|---|---|---|
| `contact_click` | Clic en un enlace de correo (una vez por página y sesión) | `page`, `method` | Principal |
| `reto_start` | Primera casilla marcada de un reto | `reto` | Secundaria |
| `reto_complete` | Reto completado | `reto` | Secundaria |
| `guide_read` | El lector llega al 75 % de una guía | `page` | Secundaria |
| `calc_use` | Primer uso de una calculadora | `tool` | Secundaria |
| `calc_pdf` | Descarga o impresión del resultado | `page` | Secundaria |
| `share_whatsapp` | Clic en «Enviar por WhatsApp» | `page` | Informativa |
| `quiz_start` / `quiz_complete` | Test del diccionario | `score`, `total` | Informativa |
| `click_guide` / `click_tools` / `click_social` | Navegación interna y redes | `page`, `target`, `url` | Informativa |
| `outbound_click` | Clic a una web externa | `page`, `host` | Informativa |
| `assistant_open` | Apertura del asistente | `page` | Informativa |

La web no tiene formularios, teléfono ni botón de WhatsApp de contacto: el único canal de contacto es el correo. Si más adelante se añaden, deben enviar su evento con `ccTrack`.

## 3. Datos que hay que facilitar (no están en el código)

1. **ID de medida de GA4** (`G-XXXXXXXXXX`). Se obtiene en Google Analytics → Administrar → Flujos de datos → tu flujo web.
2. **ID de Google Ads** (`AW-XXXXXXXXX`) y **etiqueta de cada conversión**. Se obtienen en Google Ads → Objetivos → Conversiones → tu conversión → «Configuración de etiquetas».
3. Confirmar si GA4 y Google Ads se gestionan **dentro de GTM** (recomendado) o con `gtag` directo.

## 4. Dos formas de conectarlo (elige una, no las dos)

**A. Desde Google Tag Manager (recomendada).** Deja `GA4` y `ADS` vacíos en `consent.js`. En el contenedor `GTM-K8L8QFPS`:
1. Crea una etiqueta «Google tag» con el ID de GA4 y activa la comprobación de consentimiento (`analytics_storage`).
2. Crea los activadores «Evento personalizado» con los nombres de la tabla.
3. Crea la etiqueta «Conversión de Google Ads» con su ID y etiqueta, y exige `ad_storage`, `ad_user_data` y `ad_personalization`.
4. Activa **Consent Mode** en la configuración del contenedor.

**B. Con `gtag` directo.** Rellena `GA4`, `ADS` y `ADS_CONVERSIONS` en `consent.js`. Entonces no repitas las mismas etiquetas dentro de GTM, o contarás las visitas y conversiones dos veces.

## 5. Antes de invertir

- Comprobar en **Google Tag Assistant** y en la vista previa de GTM que los eventos llegan solo después de aceptar y que cambian el estado de consentimiento.
- Vincular GA4 con Google Ads y marcar la conversión principal como «Principal».
- Esperar a que AdSense apruebe el sitio (es independiente de Google Ads).
- **Decisión pendiente sobre el aviso:** en AdSense hay un mensaje de consentimiento de Google activo (Reglamentos europeos) además de este aviso propio. Los dos pueden mostrarse a la vez. Hay que probar la web en el estado real, decidir cuál se mantiene y revisarlo con una persona especializada en protección de datos.
- Los textos legales no han sido revisados por un profesional. Falta, además, la identificación del titular en el aviso legal si hay actividad económica.
