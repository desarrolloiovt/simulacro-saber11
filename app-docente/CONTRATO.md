# Contrato técnico — Plataforma Saber 11 · Banco de ítems de Matemáticas

Base: Guía de orientación Saber 11.º 2026-1 (ICFES, dic. 2025). Todo el modelo de datos
replica el Diseño Centrado en Evidencias: **competencia → afirmación → evidencia → ítem**.

## Estructura de archivos

```
index.html
assets/css/estilos.css
assets/js/taxonomia.js      script clásico: window.SABER11_TAXONOMIA (copia de datos/taxonomia.json)
assets/js/banco-seed.js     script clásico: window.SABER11_BANCO_SEED (banco semilla)
assets/js/almacen.js        script clásico: window.Saber11Almacen · persistencia + import/export
assets/js/validacion.js     script clásico: window.Saber11Validacion · reglas de calidad ICFES
assets/js/app.js            script clásico: router hash + vistas
app-saber11-matematicas.html  versión autocontenida (CSS, JS y semilla en línea, sin servidor)
datos/taxonomia.json        fuente de verdad de la taxonomía ICFES (Matemáticas)
datos/banco.json            banco semilla de situaciones e ítems
datos/plantilla-docente.csv plantilla de carga masiva
servidor.py                 servidor local (http) con API REST y guardado en datos/banco.json
doc/guia-docente.md         manual del docente
README.md
```

## Modelo `situacion`

```json
{
  "id": "sit-math-0001",
  "titulo": "Texto corto (3-8 palabras)",
  "contexto": "Situación completa que se presenta al estudiante (>= 90 caracteres).",
  "tipo_contexto": "familiar_personal | laboral_ocupacional | comunitario_social | matematico_cientifico",
  "representacion": ["texto"],
  "recurso": { "tipo": "tabla | grafica | figura | diagrama | formula | ninguna", "contenido": "markdown/svg/texto", "pie": "opcional" },
  "imagen": {
    "nombre": "figura.webp", "tipo": "image/webp", "datos": "data:image/webp;base64,...",
    "pie": "opcional",
    "bytesOriginal": 1483210, "bytesFinal": 168420, "comprimido": true,
    "ancho": 1400, "alto": 900, "perfil": "equilibrada | maxima | original"
  },
  "grado": 11,
  "dificultad": "baja | media | alta",
  "autor": "Nombre del docente",
  "institucion": "IE / municipio",
  "licencia": "CC BY-NC-SA 4.0",
  "estado": "borrador | revision | publicado | archivado",
  "creado": "ISO-8601",
  "actualizado": "ISO-8601",
  "preguntas": [ /* ver modelo pregunta, mínimo 1 */ ]
}
```

`representacion` admite: `texto`, `tabla`, `grafica`, `figura`, `diagrama`, `esquema`, `formula`.

`imagen` es opcional y viaja dentro del JSON del banco como data URL. Antes de guardarse se **reduce en el
navegador** (`assets/js/imagen.js`): el lado mayor se limita a 1400 px (perfil `equilibrada`) o 900 px
(`maxima`) y se recodifica a WebP (o JPEG si el navegador no soporta WebP). SVG y GIF no se recomprimen,
y si el archivo resultante pesa más que el original se conserva el original. La entrada admite hasta 25 MB;
lo almacenado rara vez supera los 300 KB. Se muestra en la vista previa del banco, en el simulacro y en la
revisión de resultados. La exportación CSV **no** transporta imágenes: para moverlas usa la exportación JSON.

## Modelo `pregunta`

```json
{
  "id": "p01",
  "enunciado": "Tarea de evaluación explícita (qué debe hacer el estudiante).",
  "opciones": { "A": "...", "B": "...", "C": "...", "D": "..." },
  "clave": "A | B | C | D",
  "competencia": "interpretacion | formulacion | argumentacion",
  "afirmacion": "1 | 2 | 3",
  "evidencia": "1.1 | 1.2 | 2.1 | 2.2 | 2.3 | 3.1 | 3.2 | 3.3",
  "categoria": "estadistica | geometria | algebra_calculo",
  "tipo_contenido": "generico | no_generico",
  "contenido": "Contenido específico tal como aparece en la guía ICFES",
  "justificacion": "Por qué la clave es correcta (procedimiento).",
  "distractores": { "B": "error típico que lleva a esta opción", "C": "..." },
  "tiempo_estimado": 2,
  "dificultad": "baja | media | alta"
}
```

Coherencia obligatoria: la `evidencia` debe pertenecer a la `afirmacion`, y la `afirmacion` a la
`competencia` (ver `datos/taxonomia.json`).

## `datos/banco.json`

```json
{ "version": 1, "actualizado": "ISO-8601", "situaciones": [ /* situacion[] */ ] }
```

## API de módulos

### `assets/js/almacen.js`

| Función | Retorno |
|---|---|
| `async cargarBanco()` | `{version, actualizado, situaciones[]}` |
| `async guardarBanco(banco)` | `{ok:true, modo:"servidor"\|"navegador"}` |
| `async guardarSituacion(situacion)` | `{ok, situacion}` (upsert por `id`) |
| `async eliminarSituacion(id)` | `{ok}` |
| `modoAlmacen()` | `"servidor" \| "navegador"` |
| `async exportarJSON()` | `string` |
| `async importarJSON(texto)` | `{ok, importadas, errores[]}` |
| `async exportarCSV()` | `string` |
| `async importarCSV(texto)` | `{ok, importadas, errores[]}` |

Detección: `GET /api/estado` → `{ok:true}`. Si falla, se usa `localStorage` con la clave
`saber11.banco`, sembrado desde `datos/banco.json` en la primera carga.
Escrituras del servidor: `PUT /api/banco` (cuerpo: banco completo), `DELETE /api/banco`.
No hacer `fetch` con rutas absolutas: usar rutas relativas para permitir subcarpetas.

### `assets/js/validacion.js`

```js
window.Saber11Validacion = {
  LETRAS,                                  // ["A","B","C","D"]
  validarSituacion(situacion, taxonomia)    // -> { errores:[], advertencias:[], puntaje:0..100 }
  validarPregunta(pregunta, situacion, taxonomia) // -> { errores:[], advertencias:[] }
  resumenCobertura(banco, taxonomia)        // -> { porCompetencia, porCategoria, porContexto, porEvidencia, distribucion, desviaciones }
};
```

## Interfaz de UI (router por hash)

- `#/panel` métricas: ítems por competencia vs. distribución oficial (34/43/23), cobertura por categoría y contexto, alertas de calidad.
- `#/banco` listado filtrable (competencia, categoría, contexto, evidencia, estado, texto) + vista previa + acciones editar/clonar/eliminar.
- `#/editor/:id?` formulario de situación + editor de preguntas con validación en vivo.
- `#/practica` simulacro: selección balanceada por porcentajes ICFES (solo situaciones publicadas), respuesta por pregunta, resultados por competencia y por evidencia.
- `#/taxonomia` referencia ICFES navegable.
- `#/ajustes` modo de almacenamiento, importar/exportar JSON y CSV, reiniciar banco.

Sin dependencias externas, sin paso de compilación, compatible con `file://` (modo navegador) y con `python3 servidor.py` (modo servidor).

Scripts clásicos (sin `import`/`export`), en este orden de carga: `taxonomia.js` → `banco-seed.js` → `validacion.js` → `almacen.js` → `app.js`.

## Formato CSV de carga masiva (una fila = una pregunta)

Separador `,`, UTF-8, comillas dobles cuando el campo contiene comas o saltos de línea.
Encabezado exacto (33 columnas):

```
id_situacion,titulo,contexto,tipo_contexto,representacion,recurso_tipo,recurso_contenido,grado,dificultad,autor,institucion,licencia,estado,id_pregunta,enunciado,opcion_a,opcion_b,opcion_c,opcion_d,clave,competencia,afirmacion,evidencia,categoria,tipo_contenido,contenido,justificacion,distractor_a,distractor_b,distractor_c,distractor_d,tiempo_estimado,pregunta_dificultad
```

Reglas de importación: las filas con el mismo `id_situacion` se agrupan en una sola situación;
`representacion` admite varios valores separados por `|`; los distractores vacíos se omiten del objeto
`distractores`; una fila inválida se reporta en `errores[]` sin abortar la importación.

**Institución única:** `institucion` / `institucion_id` los fija la configuración de la app
(`window.SABER11_CONFIG.institucion`), no el usuario. El campo `institucion` del JSON se conserva para
exportaciones y respaldos.

## Cinco pruebas y grados

`prueba` es obligatorio en `situacion` y en `pregunta`: `matematicas`, `lectura_critica`,
`sociales_ciudadanas`, `ciencias_naturales` o `ingles`. La taxonomía (`datos/taxonomia.json`, versión 2)
tiene `pruebas[]` y cada una define `competencias[]` (con afirmaciones y evidencias, salvo Inglés),
`categorias[]` (con `items`, o `genericos`/`no_genericos` en Matemáticas) y `contextos[]` (solo Matemáticas).

`situacion.grado` va de 5 a 11 y determina qué estudiantes pueden resolver el ítem; el simulacro filtra por
grado. La plataforma **no maneja cursos ni grupos**. Grados y prueba por defecto se configuran en
`window.SABER11_CONFIG` (`assets/js/config-app.js`). El CSV incluye las columnas `prueba` (después de
`id_situacion`) y `grado` (35 columnas en total).

