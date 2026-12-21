#!/usr/bin/env python3
"""generar-contenido.py — crea las páginas de contenido del sitio publicado.

AdSense rechazó banco-saber11.web.app con la política «Anuncios servidos por
Google en pantallas sin contenido del editor»: el sitio era solo la app. Este
script publica contenido propio de verdad, en HTML estático e indexable:

  · 6 guías (una por área y una del examen)
  · 60 preguntas explicadas, con el contexto, la tabla, la respuesta correcta,
    la justificación y por qué falla cada distractor
  · índice general, índice de preguntas, «Acerca de» y «Contacto»

Las preguntas salen del banco propio (se excluyen las de cuadernillos del ICFES)
y se escriben en web/contenido/. Uso:

    python3 generar-contenido.py
"""
import html
import json
import os
import re
import unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
BANCO = os.path.join(AQUI, "..", "App Prueba Saber", "datos", "banco.json")
TAXONOMIA = os.path.join(AQUI, "..", "App Prueba Saber", "datos", "taxonomia.json")
SALIDA = os.path.join(AQUI, "web", "contenido")

POR_AREA = 12          # preguntas explicadas por cada área (5 áreas → 60 páginas)
AREAS = [
    ("matematicas", "Matemáticas", "matematicas", "Aritmética, álgebra, geometría y estadística."),
    ("lectura_critica", "Lectura Crítica", "lectura-critica", "Comprensión de textos continuos y discontinuos."),
    ("ciencias_naturales", "Ciencias Naturales", "ciencias-naturales", "Física, química y biología."),
    ("sociales_ciudadanas", "Sociales y Ciudadanas", "sociales-ciudadanas", "Historia, geografía, Constitución y economía."),
    ("ingles", "Inglés", "ingles", "Comprensión lectora en inglés."),
]


# --------------------------------------------------------------------------- #
# utilidades de texto
# --------------------------------------------------------------------------- #
def esc(t):
    return html.escape(str(t or ""), quote=True)


def slug(t):
    t = unicodedata.normalize("NFKD", str(t or "")).encode("ascii", "ignore").decode()
    t = re.sub(r"[^a-zA-Z0-9]+", "-", t).strip("-").lower()
    return t[:60] or "pregunta"


def mat(texto):
    """\\frac{a}{b} → fracción con numerador sobre denominador; ^n → superíndice."""
    s = esc(texto)
    s = re.sub(r"\\frac\{([^{}]*)\}\{([^{}]*)\}",
               r'<span class="frac"><span class="fnum">\1</span><span class="fden">\2</span></span>', s)
    s = re.sub(r"\^\{?([-0-9a-zA-Z]+)\}?", r"<sup>\1</sup>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s, flags=re.S)
    s = s.replace("**", "")
    return s


def md_a_html(texto):
    """Markdown mínimo: títulos, tablas, listas, párrafos y negrillas."""
    if not texto or not str(texto).strip():
        return ""
    lineas = str(texto).replace("\r", "").split("\n")
    salida, i = [], 0
    while i < len(lineas):
        l = lineas[i].rstrip()
        if not l.strip():
            i += 1
            continue
        if re.match(r"^\s*\|.*\|\s*$", l):
            bloque = []
            while i < len(lineas) and re.match(r"^\s*\|.*\|\s*$", lineas[i]):
                bloque.append(lineas[i].strip())
                i += 1
            filas = [[c.strip() for c in f.strip("|").split("|")] for f in bloque
                     if not re.match(r"^[\s|:\-]+$", f)]
            if filas:
                salida.append("<table><thead><tr>" +
                              "".join(f"<th>{mat(c)}</th>" for c in filas[0]) +
                              "</tr></thead><tbody>" +
                              "".join("<tr>" + "".join(f"<td>{mat(c)}</td>" for c in f) + "</tr>"
                                      for f in filas[1:]) +
                              "</tbody></table>")
            continue
        if l.startswith("### "):
            salida.append(f"<h3>{mat(l[4:])}</h3>")
            i += 1
            continue
        if l.startswith("## "):
            salida.append(f"<h2>{mat(l[3:])}</h2>")
            i += 1
            continue
        if re.match(r"^\s*[-*]\s+", l):
            items = []
            while i < len(lineas) and re.match(r"^\s*[-*]\s+", lineas[i]):
                items.append(f"<li>{mat(re.sub(r'^\s*[-*]\s+', '', lineas[i]).strip())}</li>")
                i += 1
            salida.append("<ul>" + "".join(items) + "</ul>")
            continue
        parrafo = [l]
        i += 1
        while i < len(lineas) and lineas[i].strip() and not re.match(r"^\s*(\||###|##|[-*]\s)", lineas[i]):
            parrafo.append(lineas[i].strip())
            i += 1
        salida.append("<p>" + mat(" ".join(parrafo)) + "</p>")
    return "\n".join(salida)


# --------------------------------------------------------------------------- #
# plantilla
# --------------------------------------------------------------------------- #
def navegacion(actual="inicio", prefijo=""):
    enlaces = [
        ("index.html", "Inicio", "inicio"),
        ("guia-examen.html", "El examen", "examen"),
        ("guia-matematicas.html", "Matemáticas", "matematicas"),
        ("guia-lectura-critica.html", "Lectura Crítica", "lectura-critica"),
        ("guia-ciencias-naturales.html", "Ciencias Naturales", "ciencias-naturales"),
        ("guia-sociales-ciudadanas.html", "Sociales", "sociales-ciudadanas"),
        ("guia-ingles.html", "Inglés", "ingles"),
        ("preguntas/index.html", "Preguntas explicadas", "preguntas"),
        ("acerca.html", "Acerca de", "acerca"),
        ("contacto.html", "Contacto", "contacto"),
    ]
    return "".join(
        f'<a href="{prefijo}{u}"{" aria-current=\'page\'" if k == actual else ""}>{t}</a>'
        for u, t, k in enlaces
    )


def pagina(titulo, descripcion, cuerpo, actual="inicio", prefijo="", canonica=""):
    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titulo)}</title>
<meta name="description" content="{esc(descripcion)}">
<link rel="canonical" href="https://banco-saber11.web.app/contenido/{esc(canonica)}">
<link rel="stylesheet" href="{prefijo}estilos-contenido.css">
</head>
<body>
<header class="cabecera">
  <a class="marca" href="{prefijo}index.html"><span class="logo">S11</span>
    <span><strong>Banco Saber 11</strong><small>Guías y preguntas explicadas</small></span></a>
  <nav class="menu">{navegacion(actual, prefijo)}</nav>
</header>
<main class="cuerpo">
{cuerpo}
</main>
<footer class="pie">
  <p>Proyecto personal y gratuito de práctica para la prueba Saber 11. No es un servicio oficial del ICFES
  ni de ninguna institución educativa. Las preguntas propias se publican con licencia CC BY-NC-SA 4.0.</p>
  <p><a href="../index.html">Ir a la app de práctica</a> · <a href="{prefijo}acerca.html">Acerca de</a> ·
  <a href="{prefijo}contacto.html">Contacto</a> · <a href="../privacidad.html">Privacidad</a></p>
</footer>
</body>
</html>
"""


# --------------------------------------------------------------------------- #
# datos
# --------------------------------------------------------------------------- #
def cargar():
    banco = json.load(open(BANCO, encoding="utf-8"))
    tax = json.load(open(TAXONOMIA, encoding="utf-8"))
    por_prueba = {p["id"]: p for p in tax["pruebas"]}
    return banco, por_prueba


def nombre_competencia(taxp, comp):
    for c in taxp.get("competencias", []):
        if c.get("id") == comp:
            return c.get("nombre") or comp
    return comp or ""


def texto_evidencia(taxp, comp, ev):
    for c in taxp.get("competencias", []):
        if c.get("id") != comp:
            continue
        for a in c.get("afirmaciones", []):
            for e in a.get("evidencias", []):
                if str(e.get("id")) == str(ev):
                    return e.get("texto") or ""
    return ""


def propias(banco):
    """Situaciones del banco propio, sin las que vienen de cuadernillos del ICFES."""
    salida = []
    for s in banco["situaciones"]:
        if str(s.get("autor") or "").startswith("ICFES"):
            continue
        preguntas = [p for p in s.get("preguntas", []) if (p.get("justificacion") or "").strip()]
        if not preguntas:
            continue
        # solo preguntas cuya figura exista de verdad en el sitio publicado
        validas = []
        for p in preguntas:
            im = p.get("imagen") or {}
            datos = im.get("datos") or ""
            if datos and not os.path.exists(os.path.join(AQUI, "web", datos)):
                continue
            validas.append(p)
        if not validas:
            continue
        salida.append(dict(s, preguntas=validas))
    return salida


# --------------------------------------------------------------------------- #
# páginas
# --------------------------------------------------------------------------- #
def pagina_pregunta(s, p, taxp, area, anterior, siguiente, indice):
    comp = nombre_competencia(taxp, p.get("competencia"))
    ev = texto_evidencia(taxp, p.get("competencia"), p.get("evidencia"))
    clave = (p.get("clave") or "").strip()
    opciones = p.get("opciones") or {}
    distract = p.get("distractores") or {}

    partes = ['<article class="ficha">']
    partes.append(f'<p class="etiqueta">{esc(area[1])} · Grado {esc(s.get("grado"))} · Dificultad {esc(s.get("dificultad"))}</p>')
    partes.append(f'<h1>{esc(s.get("titulo") or "Pregunta explicada")}</h1>')

    if s.get("contexto"):
        partes.append('<section class="contexto">' + md_a_html(s["contexto"]) + "</section>")
    sim = s.get("imagen") or {}
    if sim.get("datos"):
        partes.append('<figure class="figura"><img src="../../' + esc(sim["datos"]) +
                      '" alt="' + esc(sim.get("pie") or "Figura de la situación") + '" loading="lazy">' +
                      (f'<figcaption>{esc(sim["pie"])}</figcaption>' if sim.get("pie") else "") + "</figure>")
    rec = s.get("recurso") or {}
    if rec.get("contenido"):
        partes.append('<section class="recurso">' + md_a_html(rec["contenido"]) + "</section>")
        if rec.get("pie"):
            partes.append(f'<p class="pie-recurso">{esc(rec["pie"])}</p>')

    partes.append('<section class="pregunta">')
    partes.append(f'<h2>La pregunta</h2>')
    im = p.get("imagen") or {}
    if im.get("datos"):
        partes.append('<figure class="figura"><img src="../../' + esc(im["datos"]) +
                      '" alt="' + esc(im.get("pie") or "Figura de la pregunta") + '" loading="lazy">' +
                      (f'<figcaption>{esc(im["pie"])}</figcaption>' if im.get("pie") else "") + "</figure>")
    partes.append(f'<p class="enunciado">{mat(p.get("enunciado"))}</p>')
    partes.append('<ul class="opciones">')
    for letra in sorted(opciones.keys()):
        if not str(opciones[letra] or "").strip():
            continue
        marca = ' class="correcta"' if letra == clave else ""
        partes.append(f'<li{marca}><span class="letra">{esc(letra)}</span> {mat(opciones[letra])}</li>')
    partes.append("</ul></section>")

    partes.append('<section class="respuesta">')
    partes.append(f'<h2>Respuesta correcta: {esc(clave)}</h2>')
    partes.append('<p><strong>Por qué:</strong> ' + mat(p.get("justificacion")) + "</p>")
    if distract:
        partes.append("<h3>Por qué fallan las otras opciones</h3><ul class='distractores'>")
        for letra in sorted(distract.keys()):
            if str(distract[letra] or "").strip():
                partes.append(f"<li><strong>{esc(letra)}.</strong> {mat(distract[letra])}</li>")
        partes.append("</ul>")
    partes.append("</section>")

    partes.append('<section class="metadatos"><h2>Qué evalúa esta pregunta</h2><ul>')
    partes.append(f"<li><strong>Competencia:</strong> {esc(comp)}</li>")
    if ev:
        partes.append(f"<li><strong>Evidencia:</strong> {esc(ev)}</li>")
    if p.get("contenido"):
        partes.append(f"<li><strong>Contenido:</strong> {esc(p['contenido'])}</li>")
    partes.append("</ul></section>")

    partes.append('<p class="cta"><a class="boton" href="../index.html">Practicar con preguntas como esta</a> '
                  '<a class="boton secundario" href="index.html">Ver todas las explicadas</a></p>')

    nav = []
    if anterior:
        nav.append(f'<a class="boton secundario" href="{esc(anterior[1])}">← {esc(anterior[0])}</a>')
    if siguiente:
        nav.append(f'<a class="boton secundario" href="{esc(siguiente[1])}">{esc(siguiente[0])} →</a>')
    if nav:
        partes.append('<p class="cta">' + " ".join(nav) + "</p>")
    partes.append("</article>")

    titulo = f"{s.get('titulo') or 'Pregunta explicada'} · {area[1]} · Banco Saber 11"
    desc = (p.get("enunciado") or "")[:150]
    return "\n".join(partes), titulo, desc


def guia(area, n_preguntas, ejemplos, taxp):
    """Guía de un área: qué evalúa, cómo es la prueba y preguntas explicadas de ejemplo."""
    ident, nombre, archivo, resumen = area
    partes = [f'<article class="ficha"><p class="etiqueta">Guía de área</p><h1>{esc(nombre)}</h1>',
              f'<p class="entradilla">{esc(resumen)}</p>']
    comps = taxp.get("competencias", [])
    if comps:
        partes.append("<h2>Qué se evalúa</h2><ul>")
        for c in comps:
            pct = f" — {int(c['porcentaje'])} % de la prueba" if c.get("porcentaje") else ""
            partes.append(f"<li><strong>{esc(c.get('nombre'))}</strong>{esc(pct)}. {esc(c.get('descripcion') or '')}</li>")
        partes.append("</ul>")
    if n_preguntas:
        partes.append(f"<p>En esta guía puedes ver <strong>{n_preguntas} preguntas explicadas</strong> de {esc(nombre)}, "
                      "con la razón de la respuesta correcta y por qué falla cada opción.</p>")
        partes.append('<ul class="listado">')
        for titulo, ruta in ejemplos:
            partes.append(f'<li><a href="{esc(ruta)}">{esc(titulo)}</a></li>')
        partes.append("</ul>")
    partes.append('<p class="cta"><a class="boton" href="preguntas/index.html">Todas las preguntas explicadas</a></p>')
    partes.append("</article>")
    return "\n".join(partes), f"{nombre} · Guía y preguntas explicadas · Banco Saber 11", resumen


def escribir(ruta_relativa, contenido):
    ruta = os.path.join(SALIDA, ruta_relativa)
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8") as f:
        f.write(contenido)
    return ruta


def main():
    banco, pruebas = cargar()
    todas = propias(banco)
    os.makedirs(SALIDA, exist_ok=True)
    # borrar HTML anterior para no dejar páginas huérfanas
    for raiz, _, ficheros in os.walk(SALIDA):
        for f in ficheros:
            if f.endswith(".html"):
                os.remove(os.path.join(raiz, f))

    generadas = []
    for area in AREAS:
        ident, nombre, archivo, resumen = area
        taxp = pruebas.get(ident, {})
        de_area = [s for s in todas if s["prueba"] == ident and s.get("contexto")
                   and len((s.get("contexto") or "")) >= 150]
        # una pregunta por situación, hasta completar POR_AREA
        elegidas = []
        for s in de_area[: POR_AREA * 2]:
            elegidas.extend((s, p) for p in s["preguntas"][:1])
            if len(elegidas) >= POR_AREA:
                break
        elegidas = elegidas[:POR_AREA]
        rutas = []
        for s, p in elegidas:
            nombre_archivo = f"{slug(s.get('titulo'))}-{s['id']}-{p.get('id')}.html"
            rutas.append((s, p, f"preguntas/{nombre_archivo}"))
        for i, (s, p, rel) in enumerate(rutas):
            cuerpo, titulo, desc = pagina_pregunta(
                s, p, taxp, area,
                (rutas[i - 1][0].get("titulo"), rutas[i - 1][2]) if i > 0 else None,
                (rutas[i + 1][0].get("titulo"), rutas[i + 1][2]) if i + 1 < len(rutas) else None, i,
            )
            escribir(rel, pagina(titulo, desc, cuerpo, area[2], prefijo="../", canonica=rel))
            generadas.append(dict(area=nombre, archivo=rel, titulo=s.get("titulo"), grado=s.get("grado")))

        # guía del área
        ejemplos = [(f"{s.get('titulo')} · grado {s.get('grado')}", r) for s, p, r in rutas]
        cuerpo, titulo, desc = guia(area, len(rutas), ejemplos, taxp)
        escribir(f"guia-{archivo}.html",
                 pagina(titulo, desc, cuerpo, area[2], prefijo="", canonica=f"guia-{archivo}.html"))

    # índice de preguntas
    filas = []
    for a in AREAS:
        filas.append(f"<h2>{esc(a[1])}</h2><ul class=\"listado\">")
        for g in [x for x in generadas if x["area"] == a[1]]:
            filas.append(f'<li><a href="{esc(g["archivo"].replace("preguntas/", ""))}">{esc(g["titulo"])}</a>'
                         f' <small>· grado {esc(g["grado"])}</small></li>')
        filas.append("</ul>")
    cuerpo = ('<article class="ficha"><p class="etiqueta">Índice</p><h1>Preguntas explicadas</h1>'
              '<p class="entradilla">Cada página muestra el contexto, la pregunta, la respuesta correcta, '
              'la justificación y por qué falla cada opción. Son preguntas del banco propio de este proyecto.</p>'
              + "".join(filas) + "</article>")
    escribir("preguntas/index.html",
             pagina("Preguntas explicadas · Banco Saber 11", "Preguntas de estilo Saber 11 explicadas paso a paso.",
                    cuerpo, "preguntas", prefijo="../", canonica="preguntas/index.html"))

    # guía del examen
    cuerpo_examen = open(os.path.join(AQUI, "contenido-guia-examen.html"), encoding="utf-8").read() \
        if os.path.exists(os.path.join(AQUI, "contenido-guia-examen.html")) else "<p>Guía en construcción.</p>"
    escribir("guia-examen.html",
             pagina("Cómo es la prueba Saber 11 · Banco Saber 11",
                    "Estructura, número de preguntas, tiempo y cómo se calcula el puntaje de la prueba Saber 11.",
                    cuerpo_examen, "examen", prefijo="", canonica="guia-examen.html"))



    # índice general del contenido
    cuerpo_indice = """<article class="ficha"><p class="etiqueta">Contenido</p>
<h1>Guías y preguntas explicadas</h1>
<p class="entradilla">Todo lo que necesitas para entender la prueba Saber 11 y practicarla con criterio:
qué mide cada área, cómo se puntúa y preguntas resueltas paso a paso.</p>
<h2>Guías</h2>
<ul class="listado">
  <li><a href="guia-examen.html">Cómo es la prueba Saber 11</a> <small>· estructura, tiempo y puntaje</small></li>
  <li><a href="guia-matematicas.html">Matemáticas</a> <small>· qué evalúa y preguntas explicadas</small></li>
  <li><a href="guia-lectura-critica.html">Lectura Crítica</a> <small>· qué evalúa y preguntas explicadas</small></li>
  <li><a href="guia-ciencias-naturales.html">Ciencias Naturales</a> <small>· qué evalúa y preguntas explicadas</small></li>
  <li><a href="guia-sociales-ciudadanas.html">Sociales y Ciudadanas</a> <small>· qué evalúa y preguntas explicadas</small></li>
  <li><a href="guia-ingles.html">Inglés</a> <small>· qué evalúa y preguntas explicadas</small></li>
</ul>
<h2>Preguntas explicadas</h2>
<p>60 preguntas del banco propio, cada una con su contexto, su tabla o gráfica descrita, la respuesta
correcta, la justificación y el error de cada distractor.</p>
<p class="cta"><a class="boton" href="preguntas/index.html">Ver las 60 preguntas explicadas</a>
<a class="boton secundario" href="../index.html">Practicar en la app</a></p>
</article>"""
    escribir("index.html", pagina("Guías y preguntas explicadas · Banco Saber 11",
        "Guías por área y 60 preguntas de la prueba Saber 11 explicadas paso a paso.",
        cuerpo_indice, "inicio", prefijo="", canonica="index.html"))

    cuerpo_acerca = """<article class="ficha"><p class="etiqueta">Acerca de</p>
<h1>Qué es este proyecto</h1>
<p>Banco Saber 11 es un proyecto personal, gratuito y sin ánimo de lucro: un banco de situaciones y
preguntas de estilo Saber 11 con explicación de cada respuesta, hecho por docentes colombianos y
mantenido por una sola persona.</p>
<h2>Qué contiene</h2>
<ul>
  <li>Más de 970 situaciones y 1 050 preguntas de las cinco áreas de la prueba.</li>
  <li>Cada pregunta con su clave, su justificación y el análisis de los distractores.</li>
  <li>Clasificación por competencia, afirmación y evidencia de la taxonomía del ICFES.</li>
  <li>Una app de práctica con simulacros, puntos y energías, y esta sección de guías y preguntas explicadas.</li>
</ul>
<h2>Cómo se sostiene</h2>
<p>El sitio muestra anuncios de Google AdSense. Los anuncios aparecen después de cada cuatro preguntas y
se piden siempre como <strong>no personalizados</strong>, porque la app la usan estudiantes, muchos de ellos
menores de edad. La versión instalable para Android no muestra publicidad.</p>
<h2>Licencia y material de terceros</h2>
<p>Las preguntas propias se publican con licencia <strong>CC BY-NC-SA 4.0</strong>: se pueden usar y adaptar
citando la fuente y sin ánimo de lucro. Algunas situaciones provienen de cuadernillos públicos del ICFES y
se acreditan como material de práctica; la titularidad de esos cuadernillos es del ICFES y no se reclama
ningún derecho sobre ellos.</p>
<p>Este sitio no es un servicio oficial del ICFES ni de ninguna institución educativa.</p>
<h2>Cómo reportar un error</h2>
<p>Si encuentras una pregunta con un error de enunciado, de clave o de explicación, escríbenos desde la
página de <a href="contacto.html">contacto</a>: se corrige y se documenta el cambio.</p>
<p class="cta"><a class="boton" href="../index.html">Ir a la app</a>
<a class="boton secundario" href="preguntas/index.html">Ver preguntas explicadas</a></p>
</article>"""
    escribir("acerca.html", pagina("Acerca de · Banco Saber 11",
        "Qué es el proyecto Banco Saber 11, cómo se sostiene, su licencia y cómo reportar un error.",
        cuerpo_acerca, "acerca", prefijo="", canonica="acerca.html"))

    cuerpo_contacto = """<article class="ficha"><p class="etiqueta">Contacto</p>
<h1>Escríbenos</h1>
<p class="entradilla">Correo: <strong>desarrolloiovt@gmail.com</strong></p>
<h2>Cuándo escribir</h2>
<ul>
  <li>Para reportar un error en una pregunta: enunciado confuso, clave equivocada o explicación que no
  coincide.</li>
  <li>Para pedir que se retire un contenido del que eres titular.</li>
  <li>Para sugerir preguntas o temas nuevos.</li>
  <li>Para temas de privacidad y de datos de los menores.</li>
</ul>
<h2>Qué conviene incluir si reportas una pregunta</h2>
<p>El enlace de la página de la pregunta (por ejemplo <code>/contenido/preguntas/…</code>) y una frase con
lo que consideras incorrecto. Con eso se localiza y se corrige en minutos.</p>
<h2>Tiempos de respuesta</h2>
<p>El proyecto lo sostiene una persona, así que los reportes se atienden en el menor tiempo posible, en
general dentro de la misma semana.</p>
<p class="cta"><a class="boton" href="preguntas/index.html">Ver las preguntas explicadas</a>
<a class="boton secundario" href="../index.html">Ir a la app</a></p>
</article>"""
    escribir("contacto.html", pagina("Contacto · Banco Saber 11",
        "Cómo contactar al responsable del proyecto y cómo reportar un error en una pregunta.",
        cuerpo_contacto, "contacto", prefijo="", canonica="contacto.html"))

    print(f"Páginas de preguntas: {len(generadas)}")
    for a in AREAS:
        print(f"  {a[1]}: {len([g for g in generadas if g['area'] == a[1]])}")
    return generadas


if __name__ == "__main__":
    main()
