# Ficha para Google Play · Simulacro Saber 11

Todo lo que hay que pegar en Play Console cuando la cuenta de desarrollador esté lista.

## Identidad de la app

| Campo | Valor |
|---|---|
| Nombre (máx. 30) | `Simulacro Saber 11` |
| Nombre del paquete | `com.bancosaber11.simulacro` |
| Versión a subir | `1.28.0` (versionCode 48) |
| Archivo | `apk/Simulacro-Saber11-1.28.0.aab` (firmado en release, con AdMob y banco desde Supabase) |
| Categoría | Educación |
| Tipo | Aplicación (gratis) |
| Correo de contacto | correo-de-contacto@ejemplo.com |
| Política de privacidad | https://banco-saber11.web.app/privacidad.html |
| Condiciones | https://banco-saber11.web.app/terminos.html |

## Descripción corta (máx. 80)

> Practica Saber 11 con explicaciones, simulacros y puntos. Sin conexión.

## Descripción larga (máx. 4000)

> **Practica para la prueba Saber 11 y entiende cada respuesta.**
>
> Simulacro Saber 11 reúne más de 970 situaciones y 1 050 preguntas de las cinco áreas de la
> prueba —Matemáticas, Lectura Crítica, Ciencias Naturales, Sociales y Ciudadanas, e Inglés— y
> funciona completa sin conexión: todo el banco viaja dentro de la app.
>
> **Aprende del error, no solo del puntaje**
> Cuando marcas una respuesta en un simulacro, la app te muestra en el acto si acertaste o no y,
> si te equivocaste, cuál era la respuesta correcta, la explicación paso a paso y por qué falla
> cada una de las otras opciones. Cada pregunta tiene su justificación escrita para enseñanza,
> no solo la letra de la respuesta.
>
> **La prueba: 3 preguntas de cada área, de tu grado**
> Elige tu grado y la prueba arma 15 preguntas: 3 de Matemáticas, 3 de Lectura Crítica, 3 de
> Sociales y Ciudadanas, 3 de Ciencias Naturales y 3 de Inglés, todas de ese grado. Cada correo
> guarda las preguntas que ya hizo, así que las siguientes pruebas no repiten.
>
> **Tu resultado por área y por competencia**
> Al terminar ves cuántas acertaste en cada área y cómo te fue en cada competencia, con la
> revisión pregunta por pregunta.
>
> **Puntos y energías**
> Cada respuesta correcta suma un punto. Los puntos, tu historial y tu mejor puntaje quedan
> guardados en el dispositivo, y puedes entrar con una cuenta para que no se pierdan. Las
> energías de práctica se gastan al equivocarte y se recargan a las 24 horas; si te quedas sin
> ellas siempre puedes practicar sin puntos.
>
> **Guías y muchas más preguntas explicadas**
> Desde la app puedes abrir las guías de cada área y más de 60 preguntas explicadas en detalle
> en el sitio del proyecto.
>
> **Qué esta app NO es**
> Es un proyecto personal y gratuito. No es un servicio oficial del ICFES ni de ninguna
> institución educativa, no vende nada y no muestra publicidad.
>
> **Privacidad**
> No hay analítica, no hay rastreadores y no se muestra publicidad. Los resultados se guardan en
> el dispositivo; si entras con tu cuenta de Google, solo se usan tu nombre y tu correo para
> identificar la cuenta.
>
> Las preguntas propias se publican con licencia CC BY-NC-SA 4.0. Algunas situaciones provienen
> de cuadernillos públicos del ICFES y se citan como material de práctica.

## Recursos gráficos

| Recurso | Archivo | Requisito de Play |
|---|---|---|
| Icono | `play/icono-512.png` | 512 × 512, PNG 32 bits |
| Gráfica destacada | `play/grafica-1024x500.png` | 1024 × 500, JPEG o PNG de 24 bits |
| Capturas de teléfono | `play/capturas/01..05-*.png` | 412 × 915 (9:16, dentro del mínimo 320 y máximo 3840) |

Orden sugerido de las capturas (todas 412 × 915, tomadas de la app real el 2026-12-20 con
`simulacro-estudiante/herramientas/capturas-play.mjs`, versión 1.26.0):

1. `01-inicio.png` — inicio de invitado: la prueba de 15 preguntas, el selector de grado (11.º),
   las 386 preguntas disponibles del grado y la barra de energía 5/5.
2. `02-pregunta.png` — pregunta 1 de 15, Matemáticas · Grado 11, con su contexto y su figura.
3. `03-explicacion.png` — explicación inmediata tras fallar: respuesta correcta, por qué falla la
   marcada, justificación paso a paso y el botón «¿Problema con esta pregunta? Repórtala».
4. `04-resultado.png` — resultado real de esa prueba: 13 aciertos, 2 errores, 87 %, desglose por
   área y por competencia, energía restante y puntos ganados.
5. `05-cuenta.png` — «Mi cuenta»: botón de Google, entrada con correo, puntos y tabla por área.

Para regenerarlas:

```bash
cd simulacro-estudiante && python3 servidor-https.py &   # https://localhost:8443
node herramientas/capturas-play.mjs /tmp/capturas https://localhost:8443/
```

## Formularios de Play Console

**Clasificación de contenido:** cuestionario de siempre; respuesta esperada «Apto para todos»
(tiene preguntas de examen, no contenido sensible; admite usuarios de todas las edades).

**Anuncios:** desde la 1.27.0 la app **sí contiene anuncios** (marcar «Sí»). Es un único anuncio
con recompensa de **AdMob** (app `ca-app-pub-6530488241169693~3696995289`, unidad
`ca-app-pub-6530488241169693/8430447217`): solo aparece si el estudiante pulsa «Ver un anuncio
y recuperar 1 ⚡» cuando se queda sin energías, y se pide siempre **no personalizado** porque la
app la usan menores.

**Audiencia / Público objetivo:** estudiantes de secundaria. Al declarar que la app atiende
menores hay que completar el formulario de *Contenido para niños* y aplicar la política de
familias: aquí no hay compras, no se piden datos de contacto, no hay chats y la publicidad es
solo la de AdMob (SDK certificado) con anuncios no personalizados.

**Estado de comerciante:** con publicidad la cuenta pasa a **comerciante** (app financiada con
anuncios), así que el nombre legal, la dirección y el teléfono de contacto aparecen en la ficha
pública. Es irreversible sin quitar los anuncios: si algún día se vuelve a una versión sin
publicidad, hay que actualizar la declaración otra vez.

**Seguridad de los datos (Data safety):**

| Pregunta | Respuesta |
|---|---|
| ¿Recoge datos? | Sí, solo si el usuario inicia sesión con Google |
| Datos que recoge | Nombre y correo electrónico (cuenta de Google) |
| ¿Se comparten con terceros? | No |
| ¿Cifrado en tránsito? | Sí |
| ¿El usuario puede pedir borrado? | Sí (desde *Mi cuenta → Cerrar sesión* y *Borrar mis puntos*) |
| ¿Se usa para publicidad? | Sí, solo por el SDK de AdMob: anuncios **no personalizados** (ID de publicidad para frecuencia y antifraude) |
| ¿Se recopila información de salud, ubicación o contactos? | No |
| Identificadores del dispositivo | Sí, los del SDK de AdMob (ver arriba) |

## Comprobación de actualizaciones (ya incluida)

La app consulta `api.github.com/repos/desarrolloiovt/simulacro-saber11/releases/latest`: si la
versión publicada es mayor que la instalada, la app **deja de funcionar** y ofrece actualizar.
Sin conexión no bloquea. Si algún día se publica en Play, conviene cambiar esta comprobación por
la API de actualizaciones dentro de la app (Play Core) y ahí no se puede forzar el bloqueo sin
respetar las políticas de Play sobre actualizaciones forzadas: solo se permite cuando la versión
instalada tiene un problema crítico o de seguridad.

## Antes de poder crear la app: 4 verificaciones obligatorias

La cuenta de desarrollador (nombre **Banco Saber 11**, ID ID-de-cuenta-de-desarrollador, pagada el
2026-12-20 con `correo-de-contacto@ejemplo.com`) no deja pulsar *Crear app* hasta completar:

1. **Verifica tu identidad** — documento de identidad + selfie desde el propio formulario de Play
   Console. Tarda 1–2 días hábiles.
2. **Declara tu condición de comerciante** — formulario de datos fiscales/de comerciante.
3. **Verifica acceso a dispositivo Android** — instalar la app *Play Console* en un teléfono real,
   entrar con `correo-de-contacto@ejemplo.com` y aceptar la invitación «Banco Saber 11».
4. **Verifica tu teléfono** — se habilita cuando la identidad esté aprobada; llega un SMS con código.

Ninguna se puede automatizar: exigen documento, teléfono físico y código SMS. En cuanto la 1 y la 2
estén listas, *Crear app* se desbloquea: subir el AAB y pegar esta ficha.

## Notas técnicas antes de subir

- **Firma:** el AAB `apk/Simulacro-Saber11-1.28.0.aab` ya va firmado con la *release key* de
  `apk/llaves/banco-saber11-release.jks` (SHA-1 `52:09:4C:26:…`). Activar **Play App Signing** al
  subir: Google guarda la clave de firma y la de subida queda solo en `apk/llaves/`. Si se pierde
  el keystore sin Play App Signing, la app no se puede volver a actualizar.
- **Play y el contenido de ICFES:** el paquete incluye preguntas de cuadernillos públicos del
  ICFES, citadas como material de práctica. Si Google pide acreditación, el texto de la
  descripción y la política ya lo mencionan; conviene tener a mano la referencia de cada
  cuadernillo.
- **Política de «webview»:** la app es un WebView, pero el contenido viaja embebido y funciona
  sin conexión. Para la revisión conviene explicar en las *Notas de prueba* que se trata de una
  app offline con banco propio, no de una web externa.
- **Cuentas personales nuevas:** Play exige 14 días de **prueba cerrada con 12 testers** antes
  de habilitar la producción. Conviene reclutarlos desde el colegio desde el primer día.
