# Auditoría del banco de preguntas · Saber 11

Fecha: 30 de noviembre de 2026
Base auditada: `datos/banco.json` (idéntica a la cargada en Supabase)

## 1. Alcance

| Elemento | Valor |
|---|---|
| Situaciones | 496 |
| Preguntas | 503 |
| Pruebas | 5 (Matemáticas 100, Lectura Crítica 99, Sociales 99, Ciencias 99, Inglés 99) |
| Grados | 5.º a 11.º: 5° 12, 6° 76, 7° 77, 8° 76, 9° 75, 10° 82, 11° 98 |
| Tiempo medio estimado | 2.99 min por pregunta |
| Dificultad | {'media': 262, 'baja': 92, 'alta': 149} |
| Distribución de claves | {'D': 82, 'A': 157, 'C': 116, 'B': 148} |

## 2. Método

1. **Auditoría estructural automática** de las 503 preguntas: campos, tipos, ids únicos,
   coherencia competencia→afirmación→evidencia, contenido literal de la taxonomía, cuatro
   opciones distintas, clave válida, distractores documentados, longitudes mínimas,
   duplicados de enunciado y de contexto, tipografía y formato numérico.
2. **Verificación de contenido por muestreo** del 20 % (100 ítems, 20 por prueba):
   docentes evaluadores releyeron estímulo, opciones, clave y justificación, recalculando
   cada resultado, y clasificaron cada ítem.

## 3. Resultado estructural

Hallazgos automáticos por regla (tras descartar falsos positivos de la heurística):
{
  "opcion_contenida_en_otra": 9,
  "enunciado_duplicado": 9,
  "justificacion_repite_opcion": 8,
  "espacio_antes_puntuacion": 5,
  "opciones_repetidas": 2,
  "enunciado_largo": 1
}

Los casos marcados como `opciones_repetidas`, `opcion_contenida_en_otra` y
`justificacion_repite_opcion` fueron **falsos positivos** del comparador de texto
(pierde el signo − de las coordenadas, "organised" dentro de "has organised", o cita la
cifra de la respuesta al explicar el cálculo). Revisados uno por uno: no son defectos.

Sin defectos en: ids repetidos, competencias o evidencias inexistentes, contenido fuera de
la taxonomía, opciones prohibidas («todas/ninguna de las anteriores»), claves inválidas,
opciones vacías, distractores sin documentar, situaciones sin preguntas, grados inválidos,
autoría o institución.

## 4. Verificación de contenido (100 ítems)

| Prueba | Revisados | Clave correcta | Clave incorrecta | Ambiguo | Observación |
|---|---|---|---|---|---|
| Matemáticas | 20 | 20 | 0 | 0 | 2 |
| Lectura Crítica | 20 | 20 | 0 | 0 | 2 |
| Sociales y Ciudadanas | 20 | 20 | 0 | 0 | 2 |
| Ciencias Naturales | 20 | 20 | 0 | 0 | 0 |
| Inglés | 20 | 20 | 0 | 0 | 1 |
| **Total** | **100** | **100** | **0** | **0** | **7** |

**Ninguna clave es incorrecta en la muestra.** Las siete observaciones son menores y
afectan distractores o estímulos, no la respuesta correcta:

1. `sit-matematicas-b1-0006` — el distractor C se atribuye a «0,15 × 15.000», operación que no da la cifra ofrecida.
2. `sit-matematicas-b2-0022` — el distractor B se explica con un cálculo que produce 105.000 Wh y la opción dice 10.500 kWh.
3. `sit-lectura-critica-b3-0002` — el distractor B también es factualmente cierto; solo se excluye por pertinencia.
4. `sit-lectura-critica-b3-0006` — la justificación añade «no sobre el tránsito», contraste que la viñeta no muestra.
5. `sit-sociales-ciudadanas-b3-0010` — el contexto sugiere que en 1945 la empresa podía fijar jornadas, cuando ya regían la Ley 10 de 1934 y la Ley 83 de 1931.
6. `sit-sociales-ciudadanas-b4-0002` — el estímulo remite a un «mapa de daños» inexistente y fecha en 1999 el inicio de la norma sismorresistente (fue 1984/NSR-98).
7. `sit-ingles-b2-0022` — «take decisions» es colocación válida en inglés británico; conviene cambiar el distractor.

## 5. Cobertura

- **Evidencias sin ítems**: Ciencias Naturales 1.3, 5.5, 7.1 y 9.4. Las demás pruebas tienen todas sus evidencias cubiertas.
- **Grado 5.º**: solo 12 preguntas; suficiente para practicar, no para un simulacro de 50.
- **Balance de claves**: A 157 (31 %), B 148 (29 %), C 116 (23 %), D 82 (16 %). El ICFES tiende a un reparto cercano al 25 % por opción.

## 6. Recomendaciones, por orden de impacto

1. Reequilibrar las claves moviendo opciones entre A y D (unas 60 preguntas) sin tocar los enunciados.
2. Corregir las siete observaciones de contenido (redacción de distractores y dos estímulos).
3. Escribir al menos 8 preguntas de Ciencias Naturales para las evidencias 1.3, 5.5, 7.1 y 9.4.
4. Ampliar el banco de 5.º hasta unas 40 preguntas.
5. Repetir el muestreo con otro 20 % hasta cubrir el banco completo.
