# Guía del docente — Banco de ítems de Matemáticas, Saber 11.º


Plataforma Saber 11 · Banco de ítems de Matemáticas. Marco: Diseño Centrado en Evidencias de la
Guía de orientación del Examen Saber 11.º 2026-1 (ICFES, diciembre de 2025):
**competencia → afirmación → evidencia → ítem**.

---

## 1. Qué es el banco y para qué sirve

El banco es una colección de **situaciones** de Matemáticas. Cada situación aporta un contexto real
o matemático, un recurso (tabla, gráfica, figura, fórmula) y una o más **preguntas** de selección
múltiple con única respuesta, etiquetadas con la taxonomía del ICFES.

Sirve para tres usos concretos:

- **Diagnóstico**: identificar en qué competencia, afirmación y evidencia falla el grupo.
- **Simulacro**: armar una prueba con la distribución oficial (34 % interpretación, 43 %
  formulación, 23 % argumentación) y calificar por evidencia, no solo por nota.
- **Banco institucional**: acumular ítems entre periodos, con autoría, estado editorial y respaldo,
  para no volver a escribir lo que ya está validado.

Un ítem del banco no es un taller ni un banco de ejercicios: es una pregunta de examen con
distractores documentados y nivel de dificultad declarado.

---

## 2. Arranque del sistema

Hay dos modos y la diferencia está en dónde se guarda el banco.

| Aspecto | Modo navegador | Modo servidor |
|---|---|---|
| Cómo se abre | doble clic en `index.html` (protocolo `file://`) | `python3 servidor.py` y abrir la URL que imprime |
| Dónde se guarda | `localStorage` del navegador, clave `saber11.banco` | `datos/banco.json` + respaldos en `datos/respaldos/` |
| Alcance | solo ese navegador y ese equipo | cualquier navegador del equipo o de la red local |
| Inconvenientes | se pierde al borrar datos del navegador; no se comparte; el modo incógnito no conserva nada | ocupa un puerto; si se abre desde otro equipo, ese equipo debe poder alcanzar la IP |
| Respaldo | exportar JSON a mano desde `#/ajustes` | automático en cada guardado y en cada reinicio |

### Modo navegador

1. Abra la carpeta del proyecto.
2. Doble clic en `index.html`.
3. Trabaje con normalidad. En `#/ajustes` debe decir **navegador**.

### Modo servidor

1. Abra una terminal en la carpeta del proyecto.
2. Ejecute:

```
python3 servidor.py
```

3. La consola imprime la URL (por defecto `http://127.0.0.1:8000`) y el modo de almacenamiento
   detectado. Abra esa URL en el navegador.
4. Opciones disponibles:

```
python3 servidor.py --puerto 8080
python3 servidor.py --host 0.0.0.0 --puerto 8000    # accesible desde la red local
```

5. Para detenerlo: `Ctrl+C`.

No requiere instalar nada: solo Python 3.8 o superior. Si el puerto está ocupado, el servidor lo
informa y sugiere otro; use `--puerto` para cambiarlo.

Qué cambia con el servidor, en la práctica: el banco queda en un archivo que se puede copiar,
versionar o enviar por correo; varios docentes pueden abrir el mismo banco desde sus equipos, y cada
guardado deja un respaldo con fecha y hora. La aplicación detecta el modo sola (`GET /api/estado`);
si el servidor no responde, cae en `localStorage` sin avisar y sin perder trabajo.

---

> **Institución fija.** El nombre del colegio ya viene definido por configuración
> (`assets/js/config-app.js`) y se muestra como etiqueta no editable en cada situación. No lo escribas a mano:
> la plataforma atiende solo a esta institución.

## 3. Crear una situación paso a paso

1. Entre a `#/editor` y pulse **Nueva situación**. El identificador se asigna solo
   (`sit-math-0001`).
2. Escriba el título y el contexto (ver campos abajo).
3. Elija tipo de contexto, representación, recurso, grado y dificultad.
4. Agregue la primera pregunta con `+ Pregunta`. Cada pregunta tiene su propio etiquetado.
5. Revise el panel de validación en vivo: debe quedar sin errores antes de guardar.
6. Guarde. La situación nace en estado **borrador**.

### Campos de la situación

| Campo | Qué debe contener | Criterio de aceptación |
|---|---|---|
| `titulo` | 3 a 8 palabras que nombren el asunto | se entiende sin leer el contexto |
| `contexto` | el relato completo que lee el estudiante, mínimo 60 caracteres | datos suficientes para responder; sin datos que sobren |
| `tipo_contexto` | `familiar_personal`, `laboral_ocupacional`, `comunitario_social` o `matematico_cientifico` | el escenario pertenece de verdad a ese ámbito |
| `representacion` | una o más de `texto`, `tabla`, `grafica`, `figura`, `diagrama`, `esquema`, `formula` | coincide con lo que realmente se muestra |
| `recurso` | `tipo` (tabla, grafica, figura, diagrama, formula, ninguna), `contenido` y `pie` opcional | el recurso se lee sin ambigüedad y tiene unidades |
| `grado` | 9, 10 u 11 | 11 por defecto en este banco |
| `dificultad` | `baja`, `media` o `alta` | coherente con el tiempo estimado |
| `autor` | nombre del docente | sirve para trazabilidad |
| `institucion` | IE y municipio | permite agrupar por institución |
| `licencia` | `CC BY-NC-SA 4.0` | no se modifica |
| `estado` | `borrador`, `revision`, `publicado`, `archivado` | ver flujo editorial, sección 7 |

Reglas prácticas del contexto: use una sola situación por ítem, sin pistas de la respuesta; no
invente cifras que contradigan la tabla; escriba en tercera persona y en presente; evite marcas
reales y nombres de estudiantes.

### Campos de la pregunta

| Campo | Qué debe contener |
|---|---|
| `id` | `p01`, `p02`, `p03`… único dentro de la situación |
| `enunciado` | situación breve (si aplica) + **tarea de evaluación explícita** |
| `opciones` | exactamente `A`, `B`, `C`, `D` |
| `clave` | la letra de la opción correcta, una sola |
| `competencia` | `interpretacion`, `formulacion` o `argumentacion` |
| `afirmacion` | `1`, `2` o `3`, según la competencia |
| `evidencia` | `1.1`, `1.2`, `2.1`, `2.2`, `2.3`, `3.1`, `3.2` o `3.3` |
| `categoria` | `estadistica`, `geometria` o `algebra_calculo` |
| `tipo_contenido` | `generico` o `no_generico` |
| `contenido` | el contenido específico, con el nombre que usa la guía ICFES |
| `justificacion` | el procedimiento que demuestra que la clave es correcta |
| `distractores` | para cada opción incorrecta, el error típico que lleva a elegirla |
| `tiempo_estimado` | minutos previstos (1 a 4 en Matemáticas) |
| `dificultad` | `baja`, `media` o `alta` |

---

## 4. Etiquetar: competencia, afirmación, evidencia, categoría, tipo de contenido y contexto

El etiquetado es la parte que hace útil el banco: si el ítem queda mal etiquetado, el reporte de
cobertura miente. La regla de coherencia es obligatoria: **la evidencia pertenece a la afirmación y
la afirmación pertenece a la competencia.**

### Las 8 evidencias

| Competencia | Peso oficial | Afirmación | Evidencia | Qué debe poder hacer el estudiante |
|---|---|---|---|---|
| Interpretación y representación | 34 % | 1. Comprende y transforma la información cuantitativa y esquemática presentada en distintos formatos | **1.1** | Dar cuenta de características básicas de series, gráficas, tablas y esquemas (leer máximos, mínimos, unidades, tendencia general) |
| Interpretación y representación | 34 % | 1 | **1.2** | Transformar la representación de una o más piezas de información (pasar de tabla a gráfica, de gráfica a expresión, de texto a esquema) |
| Formulación y ejecución | 43 % | 2. Frente a un problema que involucre información cuantitativa, plantea e implementa estrategias que lleven a soluciones adecuadas | **2.1** | Diseñar un plan de solución (elegir el procedimiento, ordenar los pasos) |
| Formulación y ejecución | 43 % | 2 | **2.2** | Ejecutar el plan: aplicar correctamente el procedimiento elegido |
| Formulación y ejecución | 43 % | 2 | **2.3** | Resolver el problema y llegar al valor o a la decisión pedida |
| Argumentación | 23 % | 3. Valida procedimientos y estrategias matemáticas utilizadas para dar solución a problemas | **3.1** | Plantear afirmaciones que sustentan o refutan una interpretación de la información disponible |
| Argumentación | 23 % | 3 | **3.2** | Argumentar a favor o en contra de un procedimiento, a la luz de criterios dados |
| Argumentación | 23 % | 3 | **3.3** | Establecer la validez o pertinencia de una solución propuesta |

Cómo distinguir 2.2 de 2.3: si la pregunta pide **el paso** (qué operación, qué expresión
intermedia), es 2.2; si pide **el resultado**, es 2.3. Cómo distinguir 1.1 de 1.2: si basta con leer
el dato, es 1.1; si obliga a reexpresarlo, es 1.2. Cómo distinguir 3.1 de 3.3: 3.1 juzga una
**interpretación**, 3.3 juzga una **solución**.

### Categorías y tipo de contenido

| Categoría | Contenidos genéricos | Contenidos no genéricos |
|---|---|---|
| `estadistica` | Representación de datos en tablas y gráficas, unión, intersección y contenencia de conjuntos, promedio y rango, conteos simples, población y muestra | Estimación del error, varianza, percentiles, mediana, correlación, combinaciones y permutaciones |
| `geometria` | Triángulos, círculos, paralelogramos, esferas, paralelepípedos y cilindros y sus medidas, paralelismo y ortogonalidad, desigualdad triangular, coordenadas cartesianas | Pirámides y polígonos de más de cuatro lados, congruencia y semejanza, Pitágoras y Tales, coordenadas polares y tridimensionales, transformaciones en el plano |
| `algebra_calculo` | Racionales como fracciones, razones, decimales y porcentajes; propiedades de las operaciones y notación científica; relaciones lineales y afines y razones de cambio | Expresiones algebraicas y sus operaciones, funciones racionales, trigonométricas, polinomiales, exponenciales y logarítmicas, sucesiones y límites |

`tipo_contenido` se marca `generico` cuando el contenido aparece en la columna de genéricos y
`no_generico` cuando aparece en la otra. Un contenido no genérico debe ir preferentemente en
contexto `matematico_cientifico` (regla R07).

### Contextos

| Código | Ámbito | Ejemplo de uso |
|---|---|---|
| `familiar_personal` | finanzas del hogar, transporte, salud, recreación | recibo de servicios, presupuesto familiar, distancia al colegio |
| `laboral_ocupacional` | tareas del trabajo que no exigen saber técnico de un oficio | inventario de una tienda, horarios de turnos, empaque |
| `comunitario_social` | asuntos de la sociedad: política, economía, convivencia, ambiente | presupuesto municipal, resultados de una consulta, consumo de agua del barrio |
| `matematico_cientifico` | situaciones abstractas de matemáticas o ciencias | propiedades de una función, experimento de laboratorio |

---

## 5. Redactar la tarea de evaluación, la clave, la justificación y los distractores

La **tarea de evaluación** es la instrucción final del enunciado: dice exactamente qué debe
producir el estudiante. Sin ella no hay pregunta, solo información.

Ejemplo contrastado. Tema: porcentajes, contexto familiar, 2.3.

**Defectuoso**

```
Enunciado: "Calcula el 20 % de descuento de una camisa que cuesta 80.000 pesos. ¿Cuánto se paga?"
Opciones: A) 16.000   B) 64.000   C) 96.000   D) Todas las anteriores
Clave: B
Justificación: "Porque es la correcta."
Distractores: (vacíos)
```

Defectos: empieza con un verbo imperativo que revela el procedimiento; no hay situación, solo una
cuenta; la opción D resuelve el ítem por descarte (R04); la justificación no demuestra el resultado
(R03); los distractores no están documentados (R06); "Todas las anteriores" y la ambigüedad de "se
paga" frente a "descuento" violan el lenguaje claro (R08).

**Correcto**

```
Situación: "En la tienda del barrio una camisa cuesta 80.000 pesos. Durante la liquidación de fin
de año la tienda anuncia un descuento del 20 % sobre el precio de la camisa."
Tarea de evaluación: "¿Cuánto debe pagar una persona por la camisa durante la liquidación?"
Opciones: A) 16.000 pesos   B) 64.000 pesos   C) 76.000 pesos   D) 96.000 pesos
Clave: B
Justificación: "El descuento es 0,20 × 80.000 = 16.000 pesos. El precio final es
80.000 − 16.000 = 64.000 pesos, de modo que la opción B corresponde al pago y no al descuento."
Distractores:
  A: calcula el descuento (16.000) y olvida restarlo del precio.
  C: aplica un descuento de 5 % (4.000 pesos) por confundir el porcentaje anunciado.
  D: suma el descuento al precio en lugar de restarlo (80.000 + 16.000).
```

Por qué funciona: la tarea es explícita y no revela el método; las cuatro opciones son del mismo
tipo y orden de magnitud; cada distractor documenta un error real y previsible; la justificación
muestra el procedimiento completo y por qué la clave es única; las unidades son coherentes (R09) y
el cálculo es mental (R10).

Reglas de redacción para cada pieza:

- **Tarea**: una sola pregunta por ítem; empiece con "¿Cuál…?", "¿Cuánto…?", "¿Qué…?"; indique la
  unidad o el formato esperado; no use "calcule", "halle" ni "aplique".
- **Clave**: una sola opción correcta y verificable; compruebe usted mismo el cálculo antes de
  publicar.
- **Justificación**: escriba el procedimiento paso a paso, con los mismos números y unidades del
  enunciado y de las opciones. Sirve para que otro docente audite el ítem y para retroalimentar al
  estudiante.
- **Distractores**: tres opciones incorrectas, plausibles y del mismo tipo de magnitud que la clave.
  Documente el error que produce cada una (omitir un paso, invertir la operación, confundir
  unidades, leer mal un dato, redondear de más). No use "ninguna de las anteriores", "todas las
  anteriores", ni opciones evidentemente absurdas.

---

## 6. Las 10 reglas de calidad y por qué existen

| Regla | Nivel | Enunciado | Por qué |
|---|---|---|---|
| R01 | error | Cuatro opciones (A, B, C, D) y una única respuesta correcta | replica el formato oficial y hace comparables los resultados del simulacro |
| R02 | error | El enunciado describe la situación o figura y formula la tarea de evaluación | sin tarea explícita el ítem mide adivinación, no competencia |
| R03 | error | La clave coincide con la opción correcta según el procedimiento declarado | un banco con claves falsas invalida todo diagnóstico que se haga con él |
| R04 | error | Prohibidas "todas las anteriores", "ninguna de las anteriores" y combinaciones que se resuelvan por descarte | permiten acertar sin resolver; distorsionan el puntaje de la evidencia |
| R05 | error | Competencia, afirmación y evidencia coherentes entre sí | una evidencia fuera de su afirmación arruina el reporte de cobertura |
| R06 | advertencia | Cada distractor documenta el error típico que lo origina | convierte el error del estudiante en información didáctica utilizable |
| R07 | advertencia | Los contenidos no genéricos van preferentemente en contextos matemáticos o científicos | así aparecen en la prueba oficial; forzarlos en un contexto cotidiano suena artificial |
| R08 | advertencia | Contexto significativo, no estereotipado, con lenguaje claro y sin ambigüedad | evita sesgos y evita que el ítem mida comprensión lectora en lugar de matemáticas |
| R09 | advertencia | Unidades, cifras y redondeos consistentes entre enunciado, opciones y justificación | la inconsistencia produce reclamos y claves indefendibles |
| R10 | advertencia | No exigir calculadora ni cómputos desproporcionados al tiempo estimado | la prueba es sin calculadora; un ítem que exige cálculo largo mide otra cosa |

Las reglas R01 a R05 bloquean la publicación; R06 a R10 generan advertencia y se resuelven antes de
pasar a `publicado`, dejando registro de la decisión.

---

## 7. Flujo editorial: borrador → revisión → publicado

| Estado | Quién lo pone | Qué significa | Qué se puede hacer |
|---|---|---|---|
| `borrador` | autor | ítem en construcción, puede tener errores de validación | editar libremente, clonar |
| `revision` | autor | ítem terminado que espera lectura de un par | editar solo con observaciones del revisor |
| `publicado` | revisor o coordinador | validado y disponible para simulacros | usar en `#/practica`; editar implica devolverlo a `revision` |
| `archivado` | coordinador | fuera de circulación (duplicado, obsoleto, con falla detectada) | consultar, clonar como punto de partida |

Rutina sugerida:

1. El autor deja el ítem en `revision` solo cuando la validación en vivo no marque errores.
2. El revisor resuelve una lista corta: la clave se sostiene con el procedimiento; los distractores
   son plausibles y documentados; el etiquetado es coherente; el contexto no sugiere la respuesta;
   el tiempo estimado es realista.
3. Se devuelve con observaciones (vuelve a `borrador`) o se publica.
4. Un ítem publicado no se edita en caliente: se clona, se corrige la copia y se archiva la
   original si quedó con falla. Así los simulacros ya aplicados conservan trazabilidad.
5. Antes de cada simulacro, revise en `#/panel` la cobertura por competencia y las alertas de
   calidad.

---

## 8. Imagen asociada al problema

Cuando la situación necesita una figura, un plano, una gráfica o una fotografía, adjúntala en el bloque
**Imagen asociada al problema** del editor (dentro del paso 1, después del recurso complementario):

1. Pulsa **Adjuntar imagen** y elige el archivo: PNG, JPG, WebP, GIF o SVG, hasta 25 MB de entrada.
2. Elige el perfil de **Compresión** antes de adjuntar:
   - `equilibrada` (recomendada): lado mayor hasta 1400 px, calidad 85 %; sirve para fotos, planos y gráficas.
   - `máxima compresión`: lado mayor hasta 900 px, calidad 72 %; útil cuando la red del colegio es lenta.
   - `sin recomprimir`: guarda el archivo tal cual (solo para figuras vectoriales o de mucha precisión).
3. Verifica el ahorro que aparece junto al botón: por ejemplo `1,4 MB → 168 KB (−88 %) · 1400×900 px`.
4. Escribe el **pie de imagen** con lo que el estudiante necesita saber para leerla (qué representa, unidades, escala).
5. Usa **Cambiar imagen** para reemplazarla o **Quitar imagen** para eliminarla.

La reducción ocurre en tu propio equipo antes de guardar, así que no necesita internet ni servidor: se limita
el tamaño, se recodifica a WebP y, si el resultado pesara más que el original, se conserva el original. SVG y
GIF animados no se recomprimen.

Buenas prácticas:

- La imagen debe ser legible en pantalla: evita capturas borrosas, texto diminuto o marcas de agua.
- No repitas en el texto lo que la imagen ya muestra; el contexto debe indicar qué debe observarse en ella.
- Al adjuntar una imagen el editor añade automáticamente la representación `figura`; declara el recurso
  como `figura` o `grafica` y el validador avisará si no coinciden.
- Comprime la imagen antes de subirla: a partir de 1,5 MB el sistema muestra una advertencia.
- La exportación CSV **no** incluye imágenes. Para respaldarlas o moverlas entre equipos usa **Exportar
  banco (JSON)**, que las guarda embebidas en el archivo.

## 9. Carga masiva por CSV

Archivo: `datos/plantilla-docente.csv`. Una fila por **pregunta**; las columnas de la situación se
repiten en cada fila de la misma situación.

### Reglas de agrupación

- Todas las filas con el mismo `id_situacion` forman **una sola situación** con varias preguntas.
- El `id_pregunta` debe ser único dentro de la situación (`p01`, `p02`…).
- Si una fila repite el `id_situacion` pero cambia el título, el contexto o el recurso, se conservan
  los datos de la primera fila: las siguientes solo aportan preguntas.
- `representacion` admite varias etiquetas separadas por barra vertical, sin espacios:
  `texto|tabla`. Es el único campo multivalor.
- `distractor_a` a `distractor_d`: deje vacía la casilla de la opción que es clave; al importar, los
  distractores vacíos se omiten del objeto `distractores`.
- Los campos con comas van entre comillas dobles; no use comillas dobles dentro del texto.
- Guarde el archivo en UTF-8. Un archivo guardado en otra codificación llega con caracteres
  dañados.
- No cambie ni reordene el encabezado: son 33 columnas y el importador las lee por nombre.
- El pie del recurso (`recurso.pie`) no viaja en el CSV: se completa en el editor después de
  importar.

### Columnas (33)

El encabezado del contrato va literal, en minúscula y en este orden:

```
id_situacion,titulo,contexto,tipo_contexto,representacion,recurso_tipo,recurso_contenido,grado,dificultad,autor,institucion,licencia,estado,id_pregunta,enunciado,opcion_a,opcion_b,opcion_c,opcion_d,clave,competencia,afirmacion,evidencia,categoria,tipo_contenido,contenido,justificacion,distractor_a,distractor_b,distractor_c,distractor_d,tiempo_estimado,pregunta_dificultad
```

| # | Columna | Qué lleva |
|---|---|---|
| 1 | `id_situacion` | identificador común a todas las filas de la misma situación (`sit-math-0001`) |
| 2 | `titulo` | 3 a 8 palabras |
| 3 | `contexto` | situación que lee el estudiante, 60 caracteres o más |
| 4 | `tipo_contexto` | `familiar_personal`, `laboral_ocupacional`, `comunitario_social`, `matematico_cientifico` |
| 5 | `representacion` | una o varias etiquetas separadas por barra vertical (`texto\|tabla`) |
| 6 | `recurso_tipo` | `tabla`, `grafica`, `figura`, `diagrama`, `formula` o `ninguna` |
| 7 | `recurso_contenido` | contenido del recurso en markdown, svg o texto |
| 8 | `grado` | 9, 10 u 11 |
| 9 | `dificultad` | dificultad de la situación: `baja`, `media`, `alta` |
| 10 | `autor` | nombre del docente |
| 11 | `institucion` | IE y municipio |
| 12 | `licencia` | `CC BY-NC-SA 4.0` |
| 13 | `estado` | `borrador`, `revision`, `publicado`, `archivado` |
| 14 | `id_pregunta` | `p01`, `p02`… único dentro de la situación |
| 15 | `enunciado` | tarea de evaluación explícita |
| 16 | `opcion_a` | texto de la opción A |
| 17 | `opcion_b` | texto de la opción B |
| 18 | `opcion_c` | texto de la opción C |
| 19 | `opcion_d` | texto de la opción D |
| 20 | `clave` | letra de la opción correcta: `A`, `B`, `C` o `D` |
| 21 | `competencia` | `interpretacion`, `formulacion`, `argumentacion` |
| 22 | `afirmacion` | `1`, `2` o `3` |
| 23 | `evidencia` | `1.1`, `1.2`, `2.1`, `2.2`, `2.3`, `3.1`, `3.2`, `3.3` |
| 24 | `categoria` | `estadistica`, `geometria`, `algebra_calculo` |
| 25 | `tipo_contenido` | `generico`, `no_generico` |
| 26 | `contenido` | contenido específico con el nombre de la guía ICFES |
| 27 | `justificacion` | procedimiento que demuestra la clave |
| 28 | `distractor_a` | error típico que lleva a la opción A; vacío si A es la clave |
| 29 | `distractor_b` | error típico que lleva a la opción B; vacío si B es la clave |
| 30 | `distractor_c` | error típico que lleva a la opción C; vacío si C es la clave |
| 31 | `distractor_d` | error típico que lleva a la opción D; vacío si D es la clave |
| 32 | `tiempo_estimado` | minutos previstos, en número entero |
| 33 | `pregunta_dificultad` | dificultad de la pregunta: `baja`, `media`, `alta` |

Cómo cargar: `#/ajustes` → **Importar CSV** → elegir el archivo. El resultado informa cuántas
preguntas se importaron y en qué fila está cada error. Un archivo con errores importa las filas
válidas y enumera las rechazadas; no detiene todo el proceso.

Ejemplo mínimo de dos filas para una situación con dos preguntas (encabezado recortado por espacio):

```
id_situacion,...,id_pregunta,enunciado,...,clave,competencia,afirmacion,evidencia,...
sit-math-0001,...,p01,"¿Cuál es el consumo total...?",...,C,interpretacion,1,1.1,...
sit-math-0001,...,p02,"¿Cuánto debe pagar...?",...,B,formulacion,2,2.3,...
```

---

## 10. Respaldo y exportación JSON

El formato de transporte del banco completo es JSON:

```json
{ "version": 1, "actualizado": "2026-02-14T09:30:00-05:00", "situaciones": [ ] }
```

- **Exportar**: `#/ajustes` → **Exportar banco (JSON)**. Descarga el banco completo; guárdelo con la
  fecha en el nombre (`banco-2026-02-14.json`). Es el respaldo que usted controla.
- **Importar**: `#/ajustes` → **Importar JSON**. Reemplaza el banco actual; exporte antes.
- **Respaldo automático** (modo servidor): cada `PUT` y cada reinicio copian el banco anterior a
  `datos/respaldos/banco-AAAAMMDD-HHMMSS.json`. Para volver atrás, copie ese archivo sobre
  `datos/banco.json` con el servidor detenido y vuelva a arrancarlo.
- **Reiniciar banco**: `#/ajustes` → **Reiniciar banco**. También deja respaldo en modo servidor.
- **API** (solo útil para integraciones):

```
GET    /api/estado   -> {"ok":true,"version":1,"situaciones":12}
GET    /api/banco    -> banco completo
PUT    /api/banco    -> reemplaza el banco y responde {"ok":true,"situaciones":n}
DELETE /api/banco    -> respalda y deja el banco vacío
```

Ni el respaldo automático ni la exportación reemplazan la copia en un disco distinto: el respaldo
del servidor vive en la misma carpeta del proyecto y se pierde con ella.

---

## 11. Errores frecuentes y cómo resolverlos

| Síntoma | Causa | Solución |
|---|---|---|
| El ítem desaparece al cerrar el navegador | estaba en modo navegador y se borraron los datos del sitio, o se usó modo incógnito | exporte el JSON antes de cerrar; use servidor para trabajo institucional |
| En `#/ajustes` dice navegador aunque abrí el servidor | el servidor no está corriendo, o la URL abierta no es la del servidor | verifique la URL impresa por la consola; recargue sin caché |
| No guarda y no dice por qué | puerto ocupado: el servidor no arrancó | lea el mensaje de error, cambie de puerto con `--puerto 8080` |
| Guardado rechazado con error 400 | el JSON enviado no tiene `version` entera o `situaciones` como lista | exporte el banco, corrija la estructura y vuelva a importar |
| Guardado rechazado con error 413 | el banco supera 20 MB | divida el banco por grados o por categoría |
| `datos/banco.json` no es un JSON válido | edición manual con una coma o comilla de más | restaure el último archivo de `datos/respaldos/` |
| La validación marca "evidencia fuera de la afirmación" | etiquetado incoherente | consulte la tabla de las 8 evidencias (sección 4) |
| La validación marca "opción prohibida" | usé "todas las anteriores" o similar | reescriba las cuatro opciones con valores concretos |
| El CSV importa 0 situaciones | encabezado modificado, archivo separado por punto y coma o codificación distinta de UTF-8 | restaure el encabezado de la plantilla, exporte como CSV UTF-8 con separador coma |
| El CSV importa una situación por pregunta | el `id_situacion` cambia entre filas de la misma situación | use el mismo identificador en todas las filas |
| Las preguntas de una situación se mezclan con otras | `id_pregunta` repetido | renumere `p01`, `p02`, `p03` |
| La gráfica o tabla no aparece | `representacion` no incluye el tipo usado o `recurso.tipo` quedó en `ninguna` | marque la representación real y complete `recurso.contenido` |
| Los acentos se ven mal en el CSV | archivo guardado en Latin-1 | vuelva a guardar como UTF-8 |
