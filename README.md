# Simulacro Saber 11

Banco de práctica para la prueba Saber 11 (Colombia) con explicaciones, simulacros de 15
preguntas, puntos y energías. Funciona sin conexión. Proyecto personal y gratuito.

- **App web instalable (PWA):** https://banco-saber11.web.app
- **Guías y preguntas explicadas:** https://banco-saber11.web.app/contenido/index.html
- **Descarga del APK:** https://github.com/desarrolloiovt/simulacro-saber11/releases/latest
- **Enlace directo:** https://github.com/desarrolloiovt/simulacro-saber11/releases/latest/download/Simulacro-Saber11.apk

## Qué es

Práctica para la prueba Saber 11 con un banco de **975 situaciones y 1 053 preguntas** de las
cinco áreas (Matemáticas, Lectura Crítica, Sociales y Ciudadanas, Ciencias Naturales e Inglés),
239 de ellas explicadas pregunta por pregunta (justificación de la respuesta correcta y de cada
distractor).

La prueba arma **15 preguntas: 3 de cada área, filtradas por el grado que elige el estudiante**
(6.º a 11.º). Cada respuesta se explica en el momento. Las preguntas ya hechas no se repiten por
cuenta; la práctica libre (sin puntos) siempre está disponible.

No es un servicio oficial del ICFES ni de ninguna institución educativa.

## De dónde salen las preguntas

El banco puede vivir en **Supabase** y actualizarse sin publicar otra versión de la app:

1. `app-docente/supabase/migracion-banco-publico.sql` crea la tabla `banco_publicado`
   (lectura pública para `anon`, escritura solo con sesión) y abre la lectura de
   `situaciones`, `preguntas` y `taxonomia`.
2. `app-estudiante/herramientas/publicar-banco.py` sube `datos/banco.json` a esa tabla
   (`SUPABASE_URL` y `SUPABASE_KEY` en el entorno).
3. Al abrir, `app-estudiante/web/banco-carga.js` prueba en este orden: banco publicado en
   Supabase → copia descargada antes en el teléfono → banco semilla incluido en la app
   (`banco-seed.js`). Si llega uno más nuevo, lo guarda y recarga. Sin internet no se nota:
   sigue con lo local.

## Estructura del repositorio

| Carpeta | Qué es |
|---|---|
| `app-estudiante/` | App web del estudiante (HTML + JS sin framework): `web/` con el cliente, `generar-contenido.py` que produce las 70 páginas públicas de `/contenido/`, `herramientas/capturas-play.mjs` que captura las pantallas de tienda, `sincronizar-apk.sh` que copia la web dentro del APK y `servidor-https.py` para probar el acceso con Google en local |
| `app-docente/` | App del docente para cargar y revisar el banco (JavaScript estático + `servidor.py`), con `datos/banco.json`, `supabase/` (esquema y migraciones) y las figuras |
| `app-android/` | Proyecto Flutter que empaqueta la web como app Android (`lib/main.dart` con el canal `AppSaber11`, anuncio recompensado de AdMob, consentimiento UMP, comprobación de versión y firma de release) |
| `tienda/` | Material de Google Play: ficha, textos, iconos, gráfica y capturas reales 412×915 |
| `explicaciones-icfes/` | Lotes de justificaciones y distractores de las preguntas de cuadernillos ICFES y su validación |

No se publican en el repositorio: los APK/AAB (van en *Releases*), las llaves de firma, los
certificados locales, los cuadernillos PDF del ICFES ni los artefactos de compilación.

## Cómo se ejecuta en local

```bash
# app del estudiante (http)
cd app-estudiante/web && python3 -m http.server 8899

# app del estudiante con HTTPS (necesario para el botón de Google)
cd app-estudiante && python3 servidor-https.py     # https://localhost:8443

# app del docente
cd app-docente && python3 servidor.py --puerto 8765

# app Android
cd app-android && flutter build apk --release
```

## Instalación

**Como PWA:** abre https://banco-saber11.web.app en Chrome y elige *Instalar app* (o *Agregar a
pantalla de inicio*). Queda con su icono y funciona sin conexión.

**Como APK:** descarga la última versión de *Releases*, activa «Instalar apps desconocidas» y
confirma la instalación.

## Privacidad

https://banco-saber11.web.app/privacidad.html · No hay analítica ni rastreadores. Los puntos se
guardan en el dispositivo; con cuenta de Google solo se usan nombre y correo para identificar al
estudiante.

**Publicidad:** desde la versión 1.27.0 la app Android incluye un único anuncio **con recompensa**
de AdMob: solo se muestra si el estudiante se queda sin energías y pulsa «Ver un anuncio y
recuperar 1 ⚡». Los anuncios se piden **no personalizados** (la app la usan menores) y hay
consentimiento UMP de Google antes de cargarlos. La versión web usa AdSense, pendiente de
aprobación.

## Actualizaciones

La app Android consulta al abrir la última versión publicada aquí: si hay una más nueva, deja de
funcionar y ofrece actualizar. Sin conexión funciona con normalidad.

## Licencia

Contenido propio y código: CC BY-NC-SA 4.0 (ver `LICENSE`). Las situaciones provenientes de
cuadernillos públicos del ICFES se citan como material de práctica.
