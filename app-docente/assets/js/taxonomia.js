/* Taxonomía ICFES — cinco pruebas de Saber 11.º (Guía de orientación 2026-1)
   Fuente: datos/taxonomia.json. Uso: window.SABER11_TAXONOMIA.pruebas[] + window.Saber11Tax */
window.SABER11_TAXONOMIA = {
  "version": 2,
  "examen": "Saber 11.º 2026-1 — Calendario B",
  "fuente": "Guía de orientación del Examen Saber 11.º 2026-1, ICFES, diciembre de 2025",
  "marco": "Diseño Centrado en Evidencias: competencia → afirmación → evidencia",
  "representaciones": [
    "texto",
    "tabla",
    "grafica",
    "figura",
    "diagrama",
    "esquema",
    "formula"
  ],
  "dificultades": [
    "baja",
    "media",
    "alta"
  ],
  "estados": [
    "borrador",
    "revision",
    "publicado",
    "archivado"
  ],
  "reglas_calidad": [
    {
      "id": "R01",
      "nivel": "error",
      "texto": "Pregunta de selección múltiple con exactamente 4 opciones (A, B, C, D) y una única respuesta correcta."
    },
    {
      "id": "R02",
      "nivel": "error",
      "texto": "El enunciado describe una situación o figura y formula explícitamente la tarea de evaluación."
    },
    {
      "id": "R03",
      "nivel": "error",
      "texto": "La clave debe corresponder a la opción efectivamente correcta según el procedimiento declarado."
    },
    {
      "id": "R04",
      "nivel": "error",
      "texto": "Prohibidas opciones del tipo «todas las anteriores», «ninguna de las anteriores» o combinaciones que resuelvan el ítem por descarte."
    },
    {
      "id": "R05",
      "nivel": "error",
      "texto": "Competencia, afirmación y evidencia deben ser coherentes entre sí según el diseño centrado en evidencias."
    },
    {
      "id": "R06",
      "nivel": "advertencia",
      "texto": "Cada distractor debe documentarse con el error típico que lo origina."
    },
    {
      "id": "R07",
      "nivel": "advertencia",
      "texto": "Contenidos no genéricos deben ubicarse preferentemente en contextos matemáticos o científicos."
    },
    {
      "id": "R08",
      "nivel": "advertencia",
      "texto": "El contexto debe ser significativo, no estereotipado, y con lenguaje claro y sin ambigüedad."
    },
    {
      "id": "R09",
      "nivel": "advertencia",
      "texto": "Unidades, cifras y redondeos consistentes entre enunciado, opciones y justificación."
    },
    {
      "id": "R10",
      "nivel": "advertencia",
      "texto": "La resolución no debe exigir calculadora ni cómputos desproporcionados al tiempo estimado."
    }
  ],
  "pruebas": [
    {
      "id": "matematicas",
      "nombre": "Matemáticas",
      "preguntas": 50,
      "sesiones": "25 preguntas en la primera sesión y 25 en la segunda",
      "descripcion": "Evalúa las competencias para enfrentar situaciones que pueden resolverse con herramientas matemáticas. Las competencias y los conocimientos evaluados se basan en los Estándares Básicos de Competencias en Matemáticas del MEN y se integran en distintas situaciones o contextos.",
      "categorias_etiqueta": "Categoría de contenido",
      "categorias": [
        {
          "id": "estadistica",
          "nombre": "Estadística",
          "descripcion": "",
          "items": [
            "Diferentes tipos de representación de datos (tablas y gráficas)",
            "Intersección, unión y contenencia de conjuntos",
            "Promedio y rango estadístico",
            "Conteos simples que utilizan principios de suma y multiplicación",
            "Noción de población, muestra e inferencia muestral",
            "Estimación del error",
            "Varianza, percentiles, mediana y correlación",
            "Combinaciones y permutaciones"
          ],
          "genericos": [
            "Diferentes tipos de representación de datos (tablas y gráficas)",
            "Intersección, unión y contenencia de conjuntos",
            "Promedio y rango estadístico",
            "Conteos simples que utilizan principios de suma y multiplicación",
            "Noción de población, muestra e inferencia muestral"
          ],
          "no_genericos": [
            "Estimación del error",
            "Varianza, percentiles, mediana y correlación",
            "Combinaciones y permutaciones"
          ]
        },
        {
          "id": "geometria",
          "nombre": "Geometría",
          "descripcion": "",
          "items": [
            "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "Relaciones de paralelismo y ortogonalidad entre rectas",
            "Desigualdad triangular",
            "Sistemas de coordenadas cartesianas",
            "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "Relaciones de congruencia y semejanza",
            "Teoremas clásicos, como el de Pitágoras y el de Tales",
            "Coordenadas polares y tridimensionales",
            "Transformaciones en el plano (translaciones, rotaciones, homotecias, reflexiones)"
          ],
          "genericos": [
            "Triángulos, círculos, paralelogramos, esferas, paralelepípedos rectos, cilindros y sus medidas",
            "Relaciones de paralelismo y ortogonalidad entre rectas",
            "Desigualdad triangular",
            "Sistemas de coordenadas cartesianas"
          ],
          "no_genericos": [
            "Sólidos y figuras geométricas, como pirámides y polígonos de más de cuatro lados",
            "Relaciones de congruencia y semejanza",
            "Teoremas clásicos, como el de Pitágoras y el de Tales",
            "Coordenadas polares y tridimensionales",
            "Transformaciones en el plano (translaciones, rotaciones, homotecias, reflexiones)"
          ]
        },
        {
          "id": "algebra_calculo",
          "nombre": "Álgebra y cálculo",
          "descripcion": "Integra herramientas de los pensamientos variacional y numérico de los EBC.",
          "items": [
            "Los números racionales expresados como fracciones, razones, números decimales o porcentajes",
            "Propiedades básicas de las operaciones aritméticas de suma, resta, multiplicación, división y potenciación (incluida notación científica)",
            "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)",
            "Expresiones algebraicas; propiedades, relaciones y operaciones entre ellas",
            "Representación gráfica y algebraica de funciones racionales, trigonométricas, polinomiales, exponenciales y logarítmicas; propiedades básicas, periodicidad, dominios y rangos, condiciones de crecimiento e intersecciones con otras funciones",
            "Sucesiones y sus límites"
          ],
          "genericos": [
            "Los números racionales expresados como fracciones, razones, números decimales o porcentajes",
            "Propiedades básicas de las operaciones aritméticas de suma, resta, multiplicación, división y potenciación (incluida notación científica)",
            "Relaciones lineales y afines y razones de cambio (tasas de interés, tasas cambiarias, velocidad, aceleración, etcétera)"
          ],
          "no_genericos": [
            "Expresiones algebraicas; propiedades, relaciones y operaciones entre ellas",
            "Representación gráfica y algebraica de funciones racionales, trigonométricas, polinomiales, exponenciales y logarítmicas; propiedades básicas, periodicidad, dominios y rangos, condiciones de crecimiento e intersecciones con otras funciones",
            "Sucesiones y sus límites"
          ]
        }
      ],
      "contextos": [
        {
          "id": "familiar_personal",
          "nombre": "Familiares o personales",
          "descripcion": "Situaciones cotidianas del entorno familiar o personal: finanzas personales, gestión del hogar, transporte, salud y recreación."
        },
        {
          "id": "laboral_ocupacional",
          "nombre": "Laborales u ocupacionales",
          "descripcion": "Tareas que se desarrollan en el trabajo, siempre que no requieran conocimientos o habilidades técnicas propias de una ocupación específica."
        },
        {
          "id": "comunitario_social",
          "nombre": "Comunitarios o sociales",
          "descripcion": "Interacción social de los ciudadanos y asuntos propios de la sociedad en su conjunto: política, economía, convivencia y cuidado del medioambiente."
        },
        {
          "id": "matematico_cientifico",
          "nombre": "Matemáticos o científicos",
          "descripcion": "Situaciones abstractas propias de las matemáticas o de las ciencias, no inmersas en la vida cotidiana; se relacionan con los contenidos no genéricos."
        }
      ],
      "competencias": [
        {
          "id": "interpretacion",
          "nombre": "Interpretación y representación",
          "porcentaje": 34,
          "descripcion": "Habilidad para comprender y transformar la información presentada en formatos distintos (tablas, gráficas, conjuntos de datos, diagramas, esquemas) y utilizarla para extraer información relevante, establecer relaciones matemáticas e identificar tendencias y patrones. Se relaciona con los procesos de comunicación, representación y razonamiento de los EBC.",
          "afirmaciones": [
            {
              "id": "1",
              "texto": "Comprende y transforma la información cuantitativa y esquemática presentada en distintos formatos.",
              "evidencias": [
                {
                  "id": "1.1",
                  "texto": "Da cuenta de las características básicas de la información presentada en diferentes formatos, como series, gráficas, tablas y esquemas."
                },
                {
                  "id": "1.2",
                  "texto": "Transforma la representación de una o más piezas de información."
                }
              ]
            }
          ]
        },
        {
          "id": "formulacion",
          "nombre": "Formulación y ejecución",
          "porcentaje": 43,
          "descripcion": "Capacidad de plantear y diseñar estrategias para solucionar problemas de contextos matemáticos o cotidianos, y de seleccionar y verificar la pertinencia de soluciones y estrategias. Se relaciona con formulación y resolución de problemas, ejecución de procedimientos y modelación de los EBC.",
          "afirmaciones": [
            {
              "id": "2",
              "texto": "Frente a un problema que involucre información cuantitativa, plantea e implementa estrategias que lleven a soluciones adecuadas.",
              "evidencias": [
                {
                  "id": "2.1",
                  "texto": "Diseña planes para la solución de problemas que involucran información cuantitativa o esquemática."
                },
                {
                  "id": "2.2",
                  "texto": "Ejecuta un plan de solución para un problema que involucra información cuantitativa o esquemática."
                },
                {
                  "id": "2.3",
                  "texto": "Resuelve un problema que involucra información cuantitativa o esquemática."
                }
              ]
            }
          ]
        },
        {
          "id": "argumentacion",
          "nombre": "Argumentación",
          "porcentaje": 23,
          "descripcion": "Capacidad para validar o refutar conclusiones, estrategias, soluciones, interpretaciones y representaciones, justificando el porqué o el cómo de los hallazgos mediante ejemplos, contraejemplos o identificación de inconsistencias. Se relaciona con razonamiento y modelación de los EBC.",
          "afirmaciones": [
            {
              "id": "3",
              "texto": "Valida procedimientos y estrategias matemáticas utilizadas para dar solución a problemas.",
              "evidencias": [
                {
                  "id": "3.1",
                  "texto": "Plantea afirmaciones que sustentan o refutan una interpretación dada a la información disponible en el marco de la solución de un problema."
                },
                {
                  "id": "3.2",
                  "texto": "Argumenta a favor o en contra de un procedimiento para resolver un problema a la luz de criterios presentados o establecidos."
                },
                {
                  "id": "3.3",
                  "texto": "Establece la validez o pertinencia de una solución propuesta a un problema dado."
                }
              ]
            }
          ]
        }
      ],
      "estructura": {
        "preguntas_prueba": 50,
        "sesiones": [
          {
            "sesion": 1,
            "preguntas_matematicas": 25
          },
          {
            "sesion": 2,
            "preguntas_matematicas": 25
          }
        ],
        "tiempo_por_sesion": "4 h 30 min",
        "pruebas_del_examen": [
          "Matemáticas",
          "Lectura Crítica",
          "Sociales y Ciudadanas",
          "Ciencias Naturales",
          "Inglés"
        ],
        "cuestionarios_auxiliares": [
          "Socioeconómico",
          "Clima escolar"
        ],
        "formato_pregunta": "Selección múltiple con única respuesta: enunciado (situación, figura o texto) + tarea de evaluación + 4 opciones de respuesta"
      }
    },
    {
      "id": "lectura_critica",
      "nombre": "Lectura Crítica",
      "preguntas": 41,
      "sesiones": "41 preguntas en la primera sesión",
      "descripcion": "Esta prueba evalúa las habilidades de entender, interpretar y evaluar textos que pueden encontrarse tanto en la vida cotidiana como en ámbitos académicos no especializados; se espera que los estudiantes que culminan la educación media cuenten con las capacidades lectoras para tomar posturas críticas frente a esta clase de textos. La prueba no presupone ni exige conocimientos especiales en alguna disciplina específica: evalúa la capacidad de interpretar y analizar de manera coherente y apropiada los contenidos de los textos. La competencia lectora se evalúa mediante textos que difieren en su tipo y propósito, porque la lectura crítica de todo texto exige el ejercicio de los mismos procesos, aunque se ejercitan de diferentes maneras en función de las características particulares de cada texto.",
      "categorias_etiqueta": "Tipos de texto",
      "categorias": [
        {
          "id": "continuo_literario",
          "nombre": "Textos continuos literarios",
          "descripcion": "Textos que se leen de manera secuencial y se organizan en frases, párrafos, secciones o capítulos, de carácter literario. Representan aproximadamente el 24 % de las preguntas de la prueba (tabla 22).",
          "items": [
            "Novela",
            "Cuento",
            "Poesía",
            "Canción",
            "Dramaturgia"
          ]
        },
        {
          "id": "continuo_informativo",
          "nombre": "Textos continuos informativos",
          "descripcion": "Textos continuos de tipo informativo que se dividen en descriptivos, expositivos y argumentativos y pueden tratar sobre literatura, filosofía o problemáticas culturales y sociales. Se reparten en un 30 % de tipo filosófico y un 30 % no filosófico de las preguntas (tabla 22); con los textos filosóficos no se evalúan conocimientos puntuales en historia de la filosofía ni el significado de sus términos técnicos, sino la estructura del texto, sus ideas y los argumentos que las sostienen.",
          "items": [
            "Ensayo",
            "Columna de opinión",
            "Crónica"
          ]
        },
        {
          "id": "discontinuo_literario",
          "nombre": "Textos discontinuos literarios",
          "descripcion": "Textos que no se leen secuencialmente y que, en su variante literaria, apelan a la imagen y a la narración gráfica. Representan aproximadamente el 8 % de las preguntas de la prueba (tabla 22).",
          "items": [
            "Caricatura",
            "Cómic"
          ]
        },
        {
          "id": "discontinuo_informativo",
          "nombre": "Textos discontinuos informativos",
          "descripcion": "Textos que no se leen secuencialmente e incluyen cuadros, gráficas, tablas, etcétera, en su variante informativa. Representan aproximadamente el 8 % de las preguntas de la prueba (tabla 22).",
          "items": [
            "Etiqueta",
            "Infografía",
            "Tabla",
            "Diagrama",
            "Aviso publicitario",
            "Manual",
            "Reglamento"
          ]
        }
      ],
      "contextos": [],
      "competencias": [
        {
          "id": "identificar_ubicar_informacion",
          "nombre": "Identificar y ubicar información local",
          "porcentaje": 25,
          "descripcion": "Proceso relacionado con la capacidad de comprender el significado de las palabras, expresiones y frases que aparecen explícitamente en el texto; la evaluación no indaga por conocimientos propios de la gramática, pero sí por la comprensión de las relaciones semánticas entre los elementos que constituyen una oración. Permite dar respuesta a preguntas como ¿qué?, ¿dónde?, ¿cuándo?, ¿quién?, ¿de qué manera?, ¿con quién?.",
          "afirmaciones": [
            {
              "id": "1",
              "texto": "Identifica y entiende los contenidos locales que conforman un texto.",
              "evidencias": [
                {
                  "id": "1.1",
                  "texto": "Entiende el significado de los elementos locales que constituyen un texto."
                },
                {
                  "id": "1.2",
                  "texto": "Identifica los eventos narrados de manera explícita en un texto (literario, descriptivo, caricatura o cómic) y los personajes involucrados (si los hay)."
                }
              ]
            }
          ]
        },
        {
          "id": "relacionar_interpretar",
          "nombre": "Relacionar e interpretar información",
          "porcentaje": 42,
          "descripcion": "Proceso relacionado con la capacidad de comprender cómo se relacionan formal y semánticamente los elementos locales que constituyen un texto, de manera que este adquiera un sentido global (a nivel de párrafos, secciones, capítulos, etcétera). Las preguntas de este proceso involucran varios elementos locales del texto y exigen reconocer y comprender su articulación, activando el conocimiento previo del lector para obtener conclusiones, plantear una hipótesis, hacer generalizaciones, comprender el lenguaje figurado o predecir un final.",
          "afirmaciones": [
            {
              "id": "2",
              "texto": "Comprende cómo se articulan las partes de un texto para darle un sentido global.",
              "evidencias": [
                {
                  "id": "2.1",
                  "texto": "Comprende la estructura formal de un texto y la función de sus partes."
                },
                {
                  "id": "2.2",
                  "texto": "Identifica y caracteriza las diferentes voces o situaciones presentes en un texto."
                },
                {
                  "id": "2.3",
                  "texto": "Comprende las relaciones entre diferentes partes o enunciados de un texto."
                },
                {
                  "id": "2.4",
                  "texto": "Identifica y caracteriza las ideas o afirmaciones presentes en un texto informativo."
                },
                {
                  "id": "2.5",
                  "texto": "Identifica el tipo de relación existente entre diferentes elementos de un texto (discontinuo)."
                }
              ]
            }
          ]
        },
        {
          "id": "evaluar_reflexionar",
          "nombre": "Evaluar y reflexionar sobre la forma y el contenido de los textos",
          "porcentaje": 33,
          "descripcion": "Proceso relacionado con la capacidad de enfrentar un texto críticamente e implica identificar la intención comunicativa del autor y reflexionar sobre la forma y el contenido del texto. Incluye evaluar la validez de argumentos, advertir supuestos, derivar implicaciones, reconocer estrategias argumentativas y retóricas, relacionar contenidos con variables contextuales, etcétera. Es la habilidad propiamente crítica y, como tal, exige un ejercicio adecuado de los dos procesos anteriores.",
          "afirmaciones": [
            {
              "id": "3",
              "texto": "Reflexiona a partir de un texto y evalúa su contenido.",
              "evidencias": [
                {
                  "id": "3.1",
                  "texto": "Establece la validez e implicaciones de un enunciado de un texto (argumentativo o expositivo)."
                },
                {
                  "id": "3.2",
                  "texto": "Establece relaciones entre un texto y otros textos o enunciados."
                },
                {
                  "id": "3.3",
                  "texto": "Reconoce contenidos valorativos presentes en un texto."
                },
                {
                  "id": "3.4",
                  "texto": "Reconoce las estrategias discursivas en un texto."
                },
                {
                  "id": "3.5",
                  "texto": "Contextualiza adecuadamente un texto o la información contenida en este."
                }
              ]
            }
          ]
        }
      ],
      "fuente": "Guía de orientación Saber 11.º 2026-1, ICFES, diciembre de 2025"
    },
    {
      "id": "sociales_ciudadanas",
      "nombre": "Sociales y Ciudadanas",
      "preguntas": 50,
      "sesiones": "Dos sesiones; las preguntas de la prueba se distribuyen entre ambas.",
      "descripcion": "De acuerdo con el Marco de referencia, esta prueba evalúa los conocimientos y habilidades que les permiten a los evaluados comprender el mundo social a partir de las ciencias sociales y establecer esa comprensión como referente para su ejercicio ciudadano. Asimismo, evalúa la habilidad para analizar distintos eventos, argumentos, posturas, conceptos, modelos, dimensiones y contextos, al igual que la capacidad para reflexionar y emitir juicios críticos de estos. La prueba no les pide a los evaluados que respondan desde su opinión, ni desde lo que se considera «políticamente correcto» o desde el «deber ser».",
      "categorias_etiqueta": "",
      "categorias": [],
      "contextos": [],
      "competencias": [
        {
          "id": "pensamiento_social",
          "nombre": "Pensamiento social",
          "porcentaje": 30,
          "descripcion": "Capacidad de los evaluados para usar y apropiarse de categorías básicas de las ciencias sociales, así como el conocimiento que tienen de principios constitucionales, del ordenamiento político colombiano y de los mecanismos constitucionales de participación. A través de esta competencia se evalúan dos habilidades: la capacidad para identificar y usar conceptos básicos de las ciencias sociales y la capacidad para identificar dimensiones temporales y espaciales de eventos y problemáticas sociales.",
          "afirmaciones": [
            {
              "id": "1",
              "texto": "Comprende modelos conceptuales, sus características y contextos de aplicación.",
              "evidencias": [
                {
                  "id": "1.1",
                  "texto": "Identifica y usa conceptos sociales básicos (económicos, políticos, culturales y geográficos)."
                },
                {
                  "id": "1.2",
                  "texto": "Conoce el modelo de Estado Social de Derecho y su aplicación en Colombia."
                },
                {
                  "id": "1.3",
                  "texto": "Conoce la organización del Estado: Conoce las funciones y alcances de las ramas del poder y de los organismos de control."
                },
                {
                  "id": "1.4",
                  "texto": "Conoce los mecanismos que los ciudadanos tienen a su disposición para participar activamente en la democracia y para garantizar el respeto de sus derechos."
                }
              ]
            },
            {
              "id": "2",
              "texto": "Comprende dimensiones espaciales y temporales de eventos, problemáticas y prácticas sociales.",
              "evidencias": [
                {
                  "id": "2.1",
                  "texto": "Localiza en el tiempo y en el espacio eventos históricos y prácticas sociales."
                },
                {
                  "id": "2.2",
                  "texto": "Relaciona dimensiones históricas y geográficas de eventos y problemáticas sociales."
                },
                {
                  "id": "2.3",
                  "texto": "Relaciona problemáticas o prácticas sociales con características del espacio geográfico."
                }
              ]
            }
          ]
        },
        {
          "id": "interpretacion_perspectivas",
          "nombre": "Interpretación y análisis de perspectivas",
          "porcentaje": 40,
          "descripcion": "Habilidad de los evaluados para analizar críticamente la información que circula en la sociedad acerca de asuntos políticos, económicos y culturales, con la intención de valorar argumentos y explicaciones sobre problemáticas sociales e identificar diversos intereses, opiniones y perspectivas de personas y grupos sociales que interactúan en un momento dado. Se fundamenta en procesos cognitivos de identificación, comprensión, análisis y evaluación de sentido, pertinencia y solidez de enunciados o planteamientos. Evalúa dos habilidades: el reconocimiento de diversas opiniones, posturas e intereses y el análisis crítico de fuentes y argumentos.",
          "afirmaciones": [
            {
              "id": "3",
              "texto": "Contextualiza y evalúa usos de fuentes y argumentos.",
              "evidencias": [
                {
                  "id": "3.1",
                  "texto": "Inscribe una fuente primaria dada en un contexto económico, político o cultural."
                },
                {
                  "id": "3.2",
                  "texto": "Evalúa posibilidades y limitaciones del uso de una fuente para apoyar argumentos o explicaciones."
                },
                {
                  "id": "3.3",
                  "texto": "Devela prejuicios e intenciones en enunciados o argumentos."
                }
              ]
            },
            {
              "id": "4",
              "texto": "Comprende perspectivas de distintos actores y grupos sociales.",
              "evidencias": [
                {
                  "id": "4.1",
                  "texto": "Reconoce y compara perspectivas de actores y grupos sociales."
                },
                {
                  "id": "4.2",
                  "texto": "Reconoce que las cosmovisiones, ideologías y roles sociales influyen en diferentes argumentos, posiciones y conductas."
                },
                {
                  "id": "4.3",
                  "texto": "Establece relaciones entre las perspectivas de los individuos en una situación conflictiva y las propuestas de solución."
                }
              ]
            }
          ]
        },
        {
          "id": "pensamiento_reflexivo_sistemico",
          "nombre": "Pensamiento reflexivo y sistémico",
          "porcentaje": 30,
          "descripcion": "Capacidad de los evaluados para identificar las diferentes dimensiones presentes en una problemática social y las relaciones que se dan entre ellas, así como para comprender y evaluar el uso de modelos conceptuales en la toma de decisiones en contextos sociales. Evalúa dos habilidades: identificar modelos conceptuales que orientan decisiones sociales y establecer relaciones entre dimensiones presentes en una situación problemática y sus posibles alternativas de solución.",
          "afirmaciones": [
            {
              "id": "5",
              "texto": "Evalúa usos sociales de las ciencias sociales.",
              "evidencias": [
                {
                  "id": "5.1",
                  "texto": "Analiza modelos conceptuales y sus usos en decisiones sociales."
                }
              ]
            },
            {
              "id": "6",
              "texto": "Comprende que los problemas y sus soluciones involucran distintas dimensiones y reconoce relaciones entre estas.",
              "evidencias": [
                {
                  "id": "6.1",
                  "texto": "Establece relaciones que hay entre dimensiones presentes en una situación problemática."
                },
                {
                  "id": "6.2",
                  "texto": "Analiza los efectos en distintas dimensiones que tendría una posible intervención."
                }
              ]
            }
          ]
        }
      ],
      "fuente": "Guía de orientación Saber 11.º 2026-1, ICFES, diciembre de 2025"
    },
    {
      "id": "ciencias_naturales",
      "nombre": "Ciencias Naturales",
      "preguntas": 58,
      "sesiones": "La prueba se aplica dentro de las dos sesiones del examen (4 h 30 min por sesión); la guía no detalla cuántas preguntas de Ciencias Naturales van en cada sesión.",
      "descripcion": "Evalúa la capacidad de comprender y usar nociones, conceptos y teorías de las ciencias naturales en la solución de problemas, y la habilidad para explicar cómo ocurren algunos fenómenos de la naturaleza con base en observaciones, patrones y conceptos propios del conocimiento científico. Involucra además el proceso de indagación, que incluye observar y relacionar patrones en los datos para llegar a conclusiones sobre fenómenos naturales. No pretende evaluar conocimientos científicos en sentido estricto, sino la capacidad para reconstruir significativamente el conocimiento existente, razonar, tomar decisiones, resolver problemas, pensar con rigurosidad y valorar de manera crítica el conocimiento y sus consecuencias en la sociedad y en el ambiente.",
      "categorias_etiqueta": "Componentes",
      "categorias": [
        {
          "id": "biologico",
          "nombre": "Conceptos del componente biológico",
          "descripcion": "Componente derivado de los EBC; aporta el 30 % de las preguntas de la prueba (9 % en uso comprensivo del conocimiento científico, 9 % en explicación de fenómenos y 12 % en indagación).",
          "items": [
            "Homeostasis en los seres vivos",
            "La herencia y la reproducción",
            "Las relaciones ecológicas",
            "La evolución y transformación de la vida en el planeta",
            "La conservación de la energía"
          ]
        },
        {
          "id": "fisico",
          "nombre": "Conceptos del componente físico",
          "descripcion": "Componente derivado de los EBC; aporta el 30 % de las preguntas de la prueba (9 % en uso comprensivo del conocimiento científico, 9 % en explicación de fenómenos y 12 % en indagación).",
          "items": [
            "Cinemática",
            "Dinámica",
            "Electromagnetismo",
            "Energía mecánica",
            "Ondas",
            "Energía térmica",
            "Campo gravitacional",
            "Transformación y conservación de la energía"
          ]
        },
        {
          "id": "quimico",
          "nombre": "Conceptos del componente químico",
          "descripcion": "Componente derivado de los EBC; aporta el 30 % de las preguntas de la prueba (9 % en uso comprensivo del conocimiento científico, 9 % en explicación de fenómenos y 12 % en indagación).",
          "items": [
            "Cambios químicos",
            "El átomo",
            "Tipos de enlaces",
            "Propiedades de la materia",
            "Estequiometría",
            "Separación de mezclas",
            "Solubilidad",
            "Gases ideales",
            "Transformación y conservación de la energía"
          ]
        },
        {
          "id": "cts",
          "nombre": "Temáticas del componente de Ciencia, Tecnología y Sociedad (CTS)",
          "descripcion": "Temáticas interdisciplinares relacionadas con las ciencias naturales; algunas son globales y otras locales, y no se requiere un conocimiento previo de ellas. Aporta el 10 % de las preguntas de la prueba (3 % en uso comprensivo, 3 % en explicación de fenómenos y 4 % en indagación). El objetivo, en concordancia con los EBC, es estimular en los jóvenes el desarrollo de un pensamiento crítico y de un sentido de responsabilidad cívica ante la ciencia y la tecnología.",
          "items": [
            "Deforestación",
            "Efecto invernadero",
            "Producción de transgénicos",
            "Explotación de recursos",
            "Tratamiento de basuras"
          ]
        }
      ],
      "contextos": [],
      "competencias": [
        {
          "id": "explicacion_fenomenos",
          "nombre": "Explicación de fenómenos",
          "porcentaje": 30,
          "descripcion": "Capacidad de construir explicaciones y comprender argumentos y modelos que den razón de fenómenos, así como de establecer la validez o coherencia de una afirmación o de un argumento relacionados con un fenómeno o problema científico.",
          "afirmaciones": [
            {
              "id": "1",
              "texto": "Analiza el potencial del uso de recursos naturales o artefactos y sus efectos sobre el entorno y la salud, así como las posibilidades de desarrollo para las comunidades.",
              "evidencias": [
                {
                  "id": "1.1",
                  "texto": "Explica algunos principios para mantener la salud individual y la pública basado en principios biológicos, químicos y físicos."
                },
                {
                  "id": "1.2",
                  "texto": "Explica cómo la explotación de un recurso o el uso de una tecnología tiene efectos positivos o negativos en las personas y en el entorno."
                },
                {
                  "id": "1.3",
                  "texto": "Explica el uso correcto y seguro de una tecnología o artefacto en un contexto específico."
                }
              ]
            },
            {
              "id": "2",
              "texto": "Explica cómo ocurren algunos fenómenos de la naturaleza basado en observaciones, patrones y conceptos propios del conocimiento científico.",
              "evidencias": [
                {
                  "id": "2.1",
                  "texto": "Da las razones por las cuales una reacción describe un fenómeno y justifica las relaciones cuantitativas existentes, teniendo en cuenta la ley de conservación de la masa y carga."
                },
                {
                  "id": "2.2",
                  "texto": "Reconoce las razones por las cuales la materia se puede diferenciar, según su estructura y propiedades, y justifica las diferencias existentes entre distintos elementos, compuestos y mezclas."
                },
                {
                  "id": "2.3",
                  "texto": "Reconoce los atributos que definen ciertos procesos fisicoquímicos simples (separación de mezclas, solubilidad, gases ideales, cambios de fase) y da razón de la manera en que ocurren."
                },
                {
                  "id": "2.4",
                  "texto": "Elabora explicaciones al relacionar las variables de estado que describen un sistema electrónico, argumentando a partir de los modelos básicos de circuitos."
                },
                {
                  "id": "2.5",
                  "texto": "Elabora explicaciones al relacionar las variables de estado que describen un sistema, argumentando a partir de los modelos básicos de cinemática y dinámica newtoniana."
                },
                {
                  "id": "2.6",
                  "texto": "Elabora explicaciones al relacionar las variables de estado que describen un sistema, argumentando a partir de los modelos básicos de la termodinámica."
                },
                {
                  "id": "2.7",
                  "texto": "Elabora explicaciones al relacionar las variables de estado que describen un sistema, argumentando a partir de los modelos básicos de ondas."
                },
                {
                  "id": "2.8",
                  "texto": "Analiza aspectos de los ecosistemas y da razón de cómo funcionan, de sus interrelaciones con los factores bióticos y abióticos y de sus efectos al modificarse alguna variable interna."
                },
                {
                  "id": "2.9",
                  "texto": "Analiza la dinámica interna de los organismos y da razón de cómo funcionan sus componentes por separado y en conjunto para mantener la vida en el organismo."
                }
              ]
            },
            {
              "id": "3",
              "texto": "Modela fenómenos de la naturaleza basado en el análisis de variables, la relación entre dos o más conceptos del conocimiento científico y de la evidencia derivada de investigaciones científicas.",
              "evidencias": [
                {
                  "id": "3.1",
                  "texto": "Usa modelos físicos basados en dinámica clásica para comprender un fenómeno particular en un sistema."
                },
                {
                  "id": "3.2",
                  "texto": "Identifica y usa modelos químicos para comprender fenómenos particulares de la naturaleza."
                },
                {
                  "id": "3.3",
                  "texto": "Analiza y usa modelos biológicos para comprender la dinámica que se da en lo vivo y en el entorno."
                }
              ]
            }
          ]
        },
        {
          "id": "uso_comprensivo",
          "nombre": "Uso comprensivo del conocimiento científico",
          "porcentaje": 30,
          "descripcion": "Capacidad de comprender y usar nociones, conceptos y teorías de las ciencias naturales en la solución de problemas, y de establecer relaciones entre conceptos y conocimientos adquiridos y fenómenos que se observan con frecuencia.",
          "afirmaciones": [
            {
              "id": "4",
              "texto": "Asocia fenómenos naturales con conceptos propios del conocimiento científico.",
              "evidencias": [
                {
                  "id": "4.1",
                  "texto": "Relaciona los componentes de un circuito en serie y en paralelo con sus respectivos voltajes y corrientes."
                },
                {
                  "id": "4.2",
                  "texto": "Relaciona los distintos factores que determinan la dinámica de un sistema o fenómeno (condiciones iniciales, parámetros y constantes) para identificar su comportamiento, teniendo en cuenta las leyes de la física."
                },
                {
                  "id": "4.3",
                  "texto": "Relaciona los tipos de energía presentes en un objeto con las interacciones que presenta el sistema con su entorno."
                },
                {
                  "id": "4.4",
                  "texto": "Establece relaciones entre fenómenos biológicos para comprender la dinámica de lo vivo."
                },
                {
                  "id": "4.5",
                  "texto": "Establece relaciones entre fenómenos biológicos para comprender su entorno."
                },
                {
                  "id": "4.6",
                  "texto": "Diferencia distintos tipos de reacciones químicas y realiza de manera adecuada cálculos teniendo en cuenta la ley de conservación de la masa y carga."
                },
                {
                  "id": "4.7",
                  "texto": "Establece relaciones entre conceptos fisicoquímicos simples (separación de mezclas, solubilidad, gases ideales) con distintos fenómenos naturales."
                },
                {
                  "id": "4.8",
                  "texto": "Establece relaciones entre las propiedades y estructura de la materia con la formación de iones y moléculas."
                }
              ]
            },
            {
              "id": "5",
              "texto": "Identifica las características de algunos fenómenos de la naturaleza basado en el análisis de información y conceptos propios del conocimiento científico.",
              "evidencias": [
                {
                  "id": "5.1",
                  "texto": "Identifica las características fundamentales de las ondas, así como las variables y parámetros que afectan estas características en un medio de propagación."
                },
                {
                  "id": "5.2",
                  "texto": "Identifica las formas de energía presentes en un fenómeno físico y las transformaciones que se dan entre ellas."
                },
                {
                  "id": "5.3",
                  "texto": "Identifica los diferentes tipos de fuerzas que actúan sobre los cuerpos que conforman un sistema."
                },
                {
                  "id": "5.4",
                  "texto": "Identifica características de algunos procesos que se da en los ecosistemas para comprender la dinámica que se dan a su interior."
                },
                {
                  "id": "5.5",
                  "texto": "Identifica características de algunos procesos que se dan en los organismos para comprender la dinámica de lo vivo."
                },
                {
                  "id": "5.6",
                  "texto": "Identifica las propiedades y estructura de la materia y diferencia elementos, compuestos y mezclas."
                },
                {
                  "id": "5.7",
                  "texto": "Reconoce posibles cambios en el entorno por la explotación de un recurso o el uso de una tecnología."
                }
              ]
            }
          ]
        },
        {
          "id": "indagacion",
          "nombre": "Indagación",
          "porcentaje": 40,
          "descripcion": "Capacidad para comprender que, a partir de la investigación científica, se construyen explicaciones del mundo natural, e involucra los procedimientos o metodologías que se aplican para generar más preguntas o intentar dar respuestas a estas: observar la situación planteada, formular preguntas, recurrir a fuentes de información, hacer predicciones, plantear experimentos, identificar variables, realizar mediciones y organizar y analizar resultados.",
          "afirmaciones": [
            {
              "id": "6",
              "texto": "Comprende que a partir de la investigación científica se construyen explicaciones sobre el mundo natural.",
              "evidencias": [
                {
                  "id": "6.1",
                  "texto": "Analiza qué tipo de pregunta puede ser contestada a partir del contexto de una investigación científica."
                },
                {
                  "id": "6.2",
                  "texto": "Reconoce la importancia de la evidencia para comprender fenómenos naturales."
                }
              ]
            },
            {
              "id": "7",
              "texto": "Deriva conclusiones para algunos fenómenos de la naturaleza, basándose en conocimientos científicos y en la evidencia de su propia investigación y la de otros.",
              "evidencias": [
                {
                  "id": "7.1",
                  "texto": "Comunica de forma apropiada el proceso y los resultados de investigación en ciencias naturales."
                },
                {
                  "id": "7.2",
                  "texto": "Determina si los resultados derivados de una investigación son suficientes y pertinentes para sacar conclusiones en una situación dada."
                },
                {
                  "id": "7.3",
                  "texto": "Elabora conclusiones a partir de información o evidencias que las respalden."
                },
                {
                  "id": "7.4",
                  "texto": "Hace predicciones basado en información, patrones y regularidades."
                }
              ]
            },
            {
              "id": "8",
              "texto": "Observa y relaciona patrones en los datos para evaluar las predicciones.",
              "evidencias": [
                {
                  "id": "8.1",
                  "texto": "Interpreta y analiza datos representados en texto, gráficas, dibujos, diagramas o tablas."
                },
                {
                  "id": "8.2",
                  "texto": "Representa datos en gráficas y tablas."
                }
              ]
            },
            {
              "id": "9",
              "texto": "Utiliza algunas habilidades de pensamiento y de procedimiento para evaluar predicciones.",
              "evidencias": [
                {
                  "id": "9.1",
                  "texto": "Da posibles explicaciones de eventos o fenómenos consistentes con conceptos de la ciencia."
                },
                {
                  "id": "9.2",
                  "texto": "Diseña experimentos para dar respuesta a sus preguntas."
                },
                {
                  "id": "9.3",
                  "texto": "Elige y utiliza instrumentos adecuados para reunir datos."
                },
                {
                  "id": "9.4",
                  "texto": "Reconoce la necesidad de registrar y clasificar la información para realizar un buen análisis."
                },
                {
                  "id": "9.5",
                  "texto": "Usa información adicional para evaluar una predicción."
                }
              ]
            }
          ]
        }
      ],
      "fuente": "Guía de orientación Saber 11.º 2026-1, ICFES, diciembre de 2025"
    },
    {
      "id": "ingles",
      "nombre": "Inglés",
      "preguntas": 55,
      "sesiones": "Una sesión única dentro de la jornada de aplicación; la prueba no se subdivide en sesiones.",
      "descripcion": "De acuerdo con el Marco de referencia, esta prueba evalúa la competencia para comunicarse efectivamente en inglés, y la evaluación se alinea con los Estándares Básicos de Competencias en Lenguas Extranjeras: Inglés del MEN. Está conformada por siete partes, cada una de las cuales evalúa una habilidad específica. La prueba busca que los evaluados demuestren sus habilidades comunicativas en lectura y uso de la lengua inglesa.",
      "categorias_etiqueta": "Partes de la prueba",
      "categorias": [
        {
          "id": "lexical",
          "nombre": "Parte 1",
          "descripcion": "Representa el 11 % de las preguntas y evalúa el conocimiento lexical. Los evaluados deben comprender una serie de descripciones con el fin de relacionarlas con una lista de palabras; la lista consta de siete palabras disponibles, clasificadas de la letra A a la G, y cinco descripciones con las que deben relacionarlas, de modo que al final sobran dos opciones.",
          "items": [
            "Relacionar descripciones con una lista de palabras (emparejamiento léxico)",
            "Cinco descripciones frente a siete palabras disponibles (A a G); sobran dos opciones de respuesta",
            "Marcar la relación escogida en la hoja de respuestas"
          ]
        },
        {
          "id": "pragmatico",
          "nombre": "Parte 2",
          "descripcion": "Representa el 11 % de las preguntas e indaga por el conocimiento pragmático. Los evaluados deben reconocer el propósito comunicativo de un aviso y el lugar donde este puede aparecer; para ello leen el aviso y escogen entre las tres opciones de respuesta disponibles (A, B o C) el lugar más apropiado, marcándolo en la hoja de respuestas.",
          "items": [
            "Reconocer el propósito comunicativo de un aviso",
            "Identificar el lugar donde puede aparecer el aviso",
            "Elegir entre tres opciones de respuesta (A, B o C)"
          ]
        },
        {
          "id": "comunicativo",
          "nombre": "Parte 3",
          "descripcion": "Representa el 11 % de las preguntas y evalúa el conocimiento comunicativo. Los evaluados deben elegir la intervención más adecuada que un interlocutor 2 haría frente a lo dicho por un interlocutor 1, lo que se relaciona con la pertinencia del lenguaje usado en situaciones particulares recreadas en pequeñas conversaciones; así, completan conversaciones cortas seleccionando la respuesta correcta entre las tres opciones de la hoja de respuestas.",
          "items": [
            "Completar conversaciones cortas eligiendo la intervención más adecuada del interlocutor 2 frente a lo dicho por el interlocutor 1",
            "Valorar la pertinencia del lenguaje usado en situaciones particulares",
            "Elegir entre tres opciones de respuesta (A, B o C)"
          ]
        },
        {
          "id": "gramatical",
          "nombre": "Parte 4",
          "descripcion": "Representa el 18 % de las preguntas y, con base en un texto, evalúa el conocimiento gramatical. Los evaluados deben elegir las palabras más adecuadas para completar un texto, leyendo y prestando atención a una serie de espacios, pues para cada uno se debe seleccionar la palabra gramaticalmente correcta entre las tres opciones presentadas (A, B o C).",
          "items": [
            "Completar un texto con la palabra gramaticalmente correcta en cada espacio",
            "Prestar atención a una serie de espacios dentro del texto",
            "Elegir entre tres opciones de respuesta (A, B o C)"
          ]
        },
        {
          "id": "lectura_literal",
          "nombre": "Parte 5",
          "descripcion": "Representa el 16 % de las preguntas y evalúa la comprensión de lectura literal de un texto. El ejercicio consiste en que los evaluados seleccionen la paráfrasis que permite responder correctamente a cada pregunta planteada en un texto, escogiendo la respuesta correcta para cada pregunta entre tres opciones (A, B o C) y señalándola en la hoja de respuestas.",
          "items": [
            "Seleccionar la paráfrasis que permite responder correctamente a cada pregunta planteada sobre el texto",
            "Elegir entre tres opciones de respuesta (A, B o C)"
          ]
        },
        {
          "id": "lectura_inferencial",
          "nombre": "Parte 6",
          "descripcion": "Representa el 11 % de las preguntas y evalúa el proceso de lectura inferencial. Se plantean distintas preguntas sobre la intención del autor y los aspectos generales y particulares destacables del texto; el evaluado debe seleccionar la respuesta correcta para cada pregunta entre cuatro opciones (A, B, C o D) y marcarla en su hoja de respuestas.",
          "items": [
            "Identificar la intención del autor",
            "Reconocer los aspectos generales y particulares destacables del texto",
            "Elegir entre cuatro opciones de respuesta (A, B, C o D)"
          ]
        },
        {
          "id": "gramatical_lexical",
          "nombre": "Parte 7",
          "descripcion": "Representa el 22 % de las preguntas y, con base en un texto, evalúa el conocimiento gramatical y lexical. El ejercicio consiste en elegir las palabras más adecuadas para completar el texto: se debe seleccionar la palabra correcta, es decir, aquella que completa cada uno de los espacios en el texto presentado, entre cuatro opciones dadas (A, B, C o D), y marcarla en la hoja de respuestas.",
          "items": [
            "Completar un texto eligiendo la palabra que completa cada uno de los espacios",
            "Integrar en una misma tarea el conocimiento gramatical y el lexical",
            "Elegir entre cuatro opciones de respuesta (A, B, C o D)"
          ]
        }
      ],
      "contextos": [],
      "competencias": [
        {
          "id": "comprension_lectora",
          "nombre": "Comunicarse efectivamente en inglés",
          "porcentaje": null,
          "descripcion": "De acuerdo con el Marco de referencia, la prueba evalúa la competencia para comunicarse efectivamente en inglés, alineada con los Estándares Básicos de Competencias en Lenguas Extranjeras: Inglés del MEN. Los evaluados demuestran sus habilidades comunicativas en lectura y uso de la lengua inglesa y se clasifican en cuatro niveles de desempeño del Marco Común Europeo de Referencia para las lenguas (MCER); como en Colombia existe población por debajo del nivel A1, se incluyó el nivel Pre A1, paso a medio camino del nivel A1 en el que los estudiantes aún no producen discurso pero comprenden algunas palabras y expresiones fijas. La guía no desagrega esta prueba en afirmaciones ni evidencias, sino en las siete partes que la componen.",
          "afirmaciones": []
        }
      ],
      "fuente": "Guía de orientación Saber 11.º 2026-1, ICFES, diciembre de 2025"
    }
  ]
};
