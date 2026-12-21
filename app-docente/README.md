# Saber 11 · Matemáticas

Banco de ítems de Matemáticas de la plataforma Saber 11.

Aplicación web estática para que los docentes de Matemáticas construyan, validen y reutilicen ítems
de selección múltiple con el marco del **Diseño Centrado en Evidencias** de la Guía de orientación
del Examen Saber 11.º 2026-1 del ICFES: competencia → afirmación → evidencia → ítem.

Sin dependencias externas, sin paso de compilación y sin instalación: se abre el archivo o se
levanta un servidor local con Python.

## Qué incluye

- **Editor de situaciones** con contexto, recurso (tabla, gráfica, figura, fórmula) y varias
  preguntas por situación.
- **Validación en vivo** con las 10 reglas de calidad ICFES: errores que bloquean, advertencias que
  guían.
- **Panel de cobertura** por competencia (34 / 43 / 23), categoría, contexto y evidencia.
- **Simulacro** (`#/practica`) con selección balanceada por porcentajes oficiales (34 / 43 / 23),
  respuesta por pregunta, calificación inmediata y reporte de desempeño por competencia.
- **Imagen del problema**: cada situación admite una imagen adjunta (PNG, JPG, WebP, GIF o SVG, máx.
  4 MB) con pie opcional; se guarda embebida en el banco y se muestra en banco, simulacro y resultados.
- **Carga masiva** por CSV y **exportación/importación** del banco completo en JSON.
- **Respaldo automático** con fecha y hora en cada guardado cuando se trabaja en modo servidor.

## Estructura de archivos

```
index.html                    interfaz (router por hash)
CONTRATO.md                   contrato técnico: modelo de datos, API y formato CSV
assets/css/estilos.css        estilos
assets/js/taxonomia.js        taxonomía ICFES (copia de datos/taxonomia.json)
assets/js/almacen.js          persistencia: servidor o localStorage, import/export
assets/js/validacion.js       reglas de calidad y resumen de cobertura
assets/js/app.js              router por hash y vistas
datos/taxonomia.json          fuente de verdad de la taxonomía
datos/banco.json              banco de situaciones e ítems
datos/plantilla-docente.csv   plantilla de carga masiva (encabezado de 33 columnas del contrato)
datos/respaldos/              respaldos automáticos (los crea el servidor)
servidor.py                   servidor local con API JSON
doc/guia-docente.md           manual operativo del docente
README.md                     este archivo
```

## Inicio rápido

### Modo navegador (sin instalar nada)

1. Abra la carpeta del proyecto.
2. Doble clic en `index.html`.
3. El banco se guarda en el `localStorage` de ese navegador. Para respaldar, exporte el JSON desde
   `#/ajustes`.

### Modo servidor (recomendado para trabajo institucional)

```
python3 servidor.py
python3 servidor.py --puerto 8080
python3 servidor.py --host 0.0.0.0 --puerto 8000
```

La consola imprime la URL y el modo de almacenamiento detectado. Abra esa URL. Requiere Python 3.8
o superior; el servidor usa solo la biblioteca estándar.

En modo servidor el banco vive en `datos/banco.json` y cada guardado deja una copia en
`datos/respaldos/banco-AAAAMMDD-HHMMSS.json`. La aplicación detecta el modo con `GET /api/estado` y
cae en `localStorage` si el servidor no responde.

API expuesta: `GET /api/estado`, `GET /api/banco`, `PUT /api/banco`, `DELETE /api/banco`.

## Flujo docente → simulacro

1. **Crear**: `#/editor` → nueva situación, contexto, recurso y preguntas; el ítem nace en
   `borrador`.
2. **Validar**: la validación en vivo debe quedar sin errores; cada distractor se documenta con el
   error típico que lo origina.
3. **Revisar**: el ítem pasa a `revision` y lo lee un par; se publica o se devuelve con
   observaciones.
4. **Publicar**: solo los ítems `publicado` entran al simulacro.
5. **Simulacros**: `#/practica` arma la prueba con la distribución oficial y entrega resultados por
   competencia y por evidencia.
6. **Ajustar**: `#/panel` muestra la cobertura; lo que falta se escribe en el editor o se importa por
   CSV.

Detalle de cada paso, campos, etiquetado y errores frecuentes: `doc/guia-docente.md`.

## Notas de persistencia

| | Modo navegador | Modo servidor |
|---|---|---|
| Dónde vive el banco | `localStorage`, clave `saber11.banco` | `datos/banco.json` |
| Alcance | un navegador, un equipo | cualquier navegador que abra la URL |
| Respaldo | manual (exportar JSON) | automático en `datos/respaldos/` |
| Riesgo | borrar datos del sitio o usar modo incógnito elimina el banco | perder la carpeta del proyecto elimina banco y respaldos |

En ambos modos conviene exportar el JSON al cerrar una jornada de trabajo y guardarlo fuera del
proyecto.

## Licencia y atribución

Contenido y código bajo licencia **Creative Commons Atribución-NoComercial-CompartirIgual 4.0
Internacional (CC BY-NC-SA 4.0)**. Se puede usar, adaptar y redistribuir con atribución, sin fines
comerciales y bajo la misma licencia.

Atribución: taxonomía, porcentajes y reglas de calidad adaptados de la **Guía de orientación del
Examen Saber 11.º 2026-1**, ICFES, diciembre de 2025. Los ítems del banco son de autoría de los
docentes que los firman y no reproducen preguntas oficiales del examen.

## Institución única

La plataforma atiende a **un solo colegio**. El nombre se define una vez en `assets/js/config-app.js`
(`window.SABER11_CONFIG.institucion`) y se aplica en la interfaz, en cada situación guardada y al importar
CSV; no existe campo editable para cambiarlo. Para otra institución hay que editar ese archivo y desplegar.

## Cinco pruebas del examen

La plataforma cubre las cinco pruebas de Saber 11 con su taxonomía oficial: **Matemáticas** (50 preguntas;
competencias y categorías de contenido), **Lectura Crítica** (41; tres competencias y tipos de texto),
**Sociales y Ciudadanas** (50; tres competencias, sin segundo eje), **Ciencias Naturales** (58; tres
competencias y componentes) e **Inglés** (55; siete partes, sin evidencias desagregadas).

Cada situación declara su `prueba`; el editor, el banco, el panel y el simulacro se adaptan a ella
(selector de prueba, evidencias, 'categoría / componente / parte' y contenidos válidos). El simulacro
permite además elegir el **grado** (5 a 11) y el resultado queda etiquetado con prueba y grado.

## Grados quinto a once

Cada situación declara el **grado** que puede resolverla (5 a 11). El editor lo exige, el banco se filtra por
grado y el simulacro solo ofrece ítems del grado elegido: un estudiante de 8.º resuelve únicamente preguntas
de 8.º. No se usan cursos ni grupos: el grado es el único criterio de pertenencia. La lista de grados vive en
`assets/js/config-app.js` (`grados: [5, 6, 7, 8, 9, 10, 11]`).
