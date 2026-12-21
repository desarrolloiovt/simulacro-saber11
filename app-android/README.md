# Simulacro Saber 11 · estudiantes (Android)

App **solo para estudiantes**: contiene el simulacro de la prueba Saber 11 del
Banco personal de ítems Saber 11. No incluye editor, banco administrativo
ni ajustes: el estudiante entra, elige área y grado, responde y recibe su puntaje.

- Paquete: `com.bancosaber11.simulacro` · versión 1.0.0
- minSdk 24 (Android 7) · targetSdk 36
- APK: `build/app/outputs/flutter-apk/app-release.apk` (~89 MB)
- Firma: certificado debug de Android (instalable; no para Play Store)
- Funciona **sin conexión**: el banco (807 situaciones / 814 preguntas) y las
  1 097 ilustraciones viajan dentro del APK.

## Qué puede hacer el estudiante

1. Elegir **área** (Matemáticas, Lectura Crítica, Sociales y Ciudadanas,
   Ciencias Naturales, Inglés), **grado** (5.º a 11.º o todos) y **cantidad**
   de preguntas (10 a 50).
2. Responder con cronómetro visible; puede devolverse y cambiar respuestas.
3. Ver su puntaje, aciertos, errores y **desempeño por competencia**.
4. **Revisar** cada pregunta con la clave, la justificación y por qué fallan las
   otras opciones.
5. Historial de los últimos resultados, guardado en el propio teléfono.

El sorteo de preguntas respeta los pesos oficiales por competencia
(Matemáticas 34/43/23, Lectura Crítica 25/42/33, Sociales 30/40/30,
Ciencias 30/30/40).

## Cómo se compila

```bash
export ANDROID_HOME=/home/iovalenciat/Android/Sdk
export ANDROID_SDK_ROOT=$ANDROID_HOME
export JAVA_HOME=/media/iovalenciat/Datos5/01-Apps/herramientas-android/jdk17
export PUB_CACHE=/media/iovalenciat/Datos5/01-Apps/herramientas-android/.pub-cache
export GRADLE_USER_HOME=/media/iovalenciat/Datos5/01-Apps/herramientas-android/.gradle
export PATH="/media/iovalenciat/Datos5/01-Apps/herramientas-android/flutter-sdk/bin:$JAVA_HOME/bin:$PATH"

cd /media/iovalenciat/Datos5/01-Apps/saber11_simulacro
flutter pub get
flutter build apk --release
```

El código de la app web está en `../simulacro-estudiante/web` (index.html,
estilos.css, app.js) y se copia a `assets/web/` antes de compilar. Para
actualizar el banco: copiar de nuevo `banco-seed.js`, `taxonomia.js` e
`imagenes/`, y recompilar. `pubspec.yaml` debe listar cada carpeta con archivos.
