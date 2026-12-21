/* Aplicación — router, vistas y lógica de la plataforma Saber 11 (cinco pruebas) */
(function () {
  "use strict";

  var TAXDATA = window.SABER11_TAXONOMIA || { pruebas: [], representaciones: [], dificultades: [], estados: [], reglas_calidad: [] };
  var TX = window.Saber11Tax;
  var VAL = window.Saber11Validacion;
  var ALM = window.Saber11Almacen;
  var INSTITUCION = (window.SABER11_CONFIG && window.SABER11_CONFIG.institucion) || "";
  var GRADOS = ((window.SABER11_CONFIG && window.SABER11_CONFIG.grados) || [5, 6, 7, 8, 9, 10, 11]);
  var pruebaActiva = (window.SABER11_CONFIG && window.SABER11_CONFIG.pruebaPorDefecto) || "matematicas";

  function gradoDe(situacion) {
    var g = Number(situacion && situacion.grado);
    return isFinite(g) && g > 0 ? g : ((window.SABER11_CONFIG && window.SABER11_CONFIG.gradoPorDefecto) || 11);
  }

  function taxDe(pid) {
    return TX ? TX.prueba(pid || pruebaActiva) : null;
  }

  function fijarPrueba(pid) {
    if (pid && TX && TX.prueba(pid)) pruebaActiva = pid;
    return pruebaActiva;
  }

  /* Vista de la taxonomía de la prueba activa (mantiene el código de las vistas) */
  var TAX = {
    get prueba() { return taxDe(); },
    get competencias() { var p = taxDe(); return (p && p.competencias) || []; },
    get categorias() { var p = taxDe(); return (p && p.categorias) || []; },
    get contextos() { var p = taxDe(); return (p && p.contextos) || []; },
    get categoriasEtiqueta() { return TX ? TX.categoriasEtiqueta(pruebaActiva) : "Contenido"; },
    get representaciones() { return TAXDATA.representaciones || ["texto"]; },
    get dificultades() { return TAXDATA.dificultades || ["baja", "media", "alta"]; },
    get estados() { return TAXDATA.estados || ["borrador", "revision", "publicado", "archivado"]; },
    get reglas_calidad() { return TAXDATA.reglas_calidad || []; },
    get estructura() { return (taxDe() && taxDe().estructura) || TAXDATA.estructura || {}; }
  };

  var estado = {
    banco: null,
    filtros: { texto: "", prueba: "", grado: "", competencia: "", categoria: "", contexto: "", evidencia: "", estado: "" },
    editor: null,
    editorSucio: false,
    practica: null,
    panelAbierto: {}
  };

  /* ---------------- utilidades ---------------- */

  function el(id) { return document.getElementById(id); }

  function esc(valor) {
    return String(valor == null ? "" : valor)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function texto(valor) { return (valor == null ? "" : String(valor)).trim(); }

  function ahora() { return new Date().toISOString(); }

  function fechaCorta(valor) {
    if (!valor) return "—";
    var d = new Date(valor);
    if (isNaN(d.getTime())) return "—";
    try {
      return d.toLocaleString("es-CO", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return d.toISOString().slice(0, 16).replace("T", " ");
    }
  }

  function nuevoId(pid) {
    var usados = {};
    (estado.banco ? estado.banco.situaciones : []).forEach(function (s) { usados[s.id] = true; });
    if (estado.editor && estado.editor.id) usados[estado.editor.id] = true;
    var prefijo = "sit-" + String(pid || pruebaActiva || "matematicas").replace(/_/g, "-") + "-";
    var maximo = 0;
    Object.keys(usados).forEach(function (id) {
      if (String(id).indexOf(prefijo) !== 0) return;
      var m = /-(\d+)$/.exec(String(id));
      if (m) maximo = Math.max(maximo, Number(m[1]));
    });
    return prefijo + String(maximo + 1).padStart(4, "0");
  }

  function tieneContenido(situacion) {
    if (!situacion) return false;
    if (texto(situacion.titulo) || texto(situacion.contexto)) return true;
    return (situacion.preguntas || []).some(function (p) {
      return texto(p.enunciado) || texto((p.opciones || {}).A);
    });
  }

  function confirmarDescarte() {
    var guardada = estado.editor && (estado.banco.situaciones || []).some(function (s) { return s.id === estado.editor.id; });
    if (estado.editor && (estado.editorSucio || (!guardada && tieneContenido(estado.editor)))) {
      return window.confirm("Hay cambios sin guardar en la situación " + estado.editor.id + ". ¿Descartarlos?");
    }
    return true;
  }

  function nombre(de, id) {
    if (TX) return TX.nombre(de, id);
    var lista = (TAX[de] || []).filter(function (x) { return x.id === id; })[0];
    return lista ? lista.nombre : (id || "—");
  }

  function nombrePrueba(id) {
    return TX ? TX.nombrePrueba(id) : (id || "—");
  }

  function evidenciaTexto(id) {
    var salida = "";
    if (TX) {
      var lista = TX.pruebas();
      for (var i = 0; i < lista.length && !salida; i++) {
        var ev = TX.evidencia(lista[i].id, id);
        if (ev) salida = ev.texto;
      }
      if (salida) return salida;
    }
    (TAX.competencias || []).forEach(function (c) {
      (c.afirmaciones || []).forEach(function (a) {
        (a.evidencias || []).forEach(function (e) {
          if (String(e.id) === String(id)) salida = e.texto;
        });
      });
    });
    return salida;
  }

  function afirmacionTexto(id) {
    var salida = "";
    var lista = TX ? TX.pruebas() : [taxDe()];
    lista.forEach(function (p) {
      if (!p) return;
      (p.competencias || []).forEach(function (c) {
        (c.afirmaciones || []).forEach(function (a) {
          if (String(a.id) === String(id) && !salida) salida = a.texto;
        });
      });
    });
    return salida;
  }

  function insigniaCompetencia(id) {
    var clase = id === "interpretacion" ? "" : (id === "formulacion" ? "verde" : "ambar");
    return '<span class="chip ' + clase + '">' + esc(nombre("competencias", id)) + "</span>";
  }

  /* Convierte texto plano con tablas Markdown a HTML seguro */
  /* Fracciones: convierte \frac{a}{b} en numerador sobre la línea y denominador debajo. */
  /* Letras de opción realmente presentes (Inglés puede traer tres). */
  function letrasDePregunta(p) {
    var l = Object.keys((p && p.opciones) || {}).filter(function (k) { return /^[A-D]$/.test(k); }).sort();
    return l.length >= 2 ? l : ["A", "B", "C", "D"];
  }

  function mat(htmlEscapado) {
    var s = String(htmlEscapado == null ? "" : htmlEscapado);
    s = s.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, function (_, a, b) {
      return '<span class="frac"><span class="fnum">' + a + '</span><span class="fden">' + b + "</span></span>";
    });
    s = s.replace(/\^\{([^{}]{1,40})\}/g, "<sup>$1</sup>");
    s = s.replace(/\^\(([^()]{1,60})\)/g, "<sup>$1</sup>");
    s = s.replace(/\^([A-Za-z0-9]{1,2})(?![\w])/g, "<sup>$1</sup>");
    return s;
  }

  function bloques(textoCrudo) {
    var lineas = String(textoCrudo || "").replace(/\r\n/g, "\n").split("\n");
    var salida = [];
    var tabla = [];
    var parrafo = [];

    function cerrarParrafo() {
      if (!parrafo.length) return;
      var html = parrafo.join(" ")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, " ");
      salida.push("<p>" + mat(html) + "</p>");
      parrafo = [];
    }

    function cerrarTabla() {
      if (!tabla.length) return;
      var filas = tabla.filter(function (f) { return !/^[\s|:\-]+$/.test(f); });
      var html = ['<div class="desplazable"><table class="datos">'];
      filas.forEach(function (fila, i) {
        var celdas = fila.split("|").map(function (c) { return c.trim(); });
        if (celdas[0] === "") celdas.shift();
        if (celdas[celdas.length - 1] === "") celdas.pop();
        var etiqueta = i === 0 ? "th" : "td";
        html.push("<tr>" + celdas.map(function (c) { return "<" + etiqueta + ">" + mat(c) + "</" + etiqueta + ">"; }).join("") + "</tr>");
      });
      html.push("</table></div>");
      salida.push(html.join(""));
      tabla = [];
    }

    lineas.forEach(function (linea) {
      var esFilaTabla = linea.trim().indexOf("|") === 0 || /^\s*\|/.test(linea);
      if (esFilaTabla) { cerrarParrafo(); tabla.push(esc(linea.trim())); return; }
      if (tabla.length) cerrarTabla();
      if (!linea.trim()) { cerrarParrafo(); return; }
      parrafo.push(esc(linea));
    });
    cerrarParrafo();
    if (tabla.length) cerrarTabla();
    return salida.join("");
  }

  /* Envuelve enlaces si el texto pegó HTML ya escapado: revertir entidades básicas de tabla */
  function desescaparTablas(html) {
    return html;
  }

  function descargar(nombreArchivo, contenido, tipo) {
    var blob = new Blob([contenido], { type: (tipo || "text/plain") + ";charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function aviso(tipo, mensaje) {
    return '<div class="aviso ' + tipo + '">' + mensaje + "</div>";
  }

  function listaAvisos(items, tipo) {
    if (!items || !items.length) return "";
    return '<div class="aviso ' + tipo + '"><ul class="lista-avisos">' +
      items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
  }

  /* ---------------- navegación ---------------- */

  var RUTAS = [
    { hash: "#/panel", texto: "Panel" },
    { hash: "#/banco", texto: "Banco de ítems" },
    { hash: "#/editor", texto: "Nueva situación" },
    { hash: "#/practica", texto: "Simulacro" },
    { hash: "#/taxonomia", texto: "Taxonomía ICFES" },
    { hash: "#/ajustes", texto: "Ajustes" }
  ];

  function pintarMenu() {
    var hashActual = (location.hash || "#/panel");
    var actual = hashActual.split("/").slice(0, 2).join("/");
    var enEditorExistente = /^#\/editor\/.+/.test(hashActual);
    el("menu").innerHTML = RUTAS.map(function (r) {
      var activo = r.hash === "#/editor"
        ? (actual === "#/editor" && !enEditorExistente)
        : (r.hash === "#/panel" ? (actual === "#/panel" || actual === "#") : r.hash === actual);
      return '<a href="' + r.hash + '" class="' + (activo ? "activo" : "") + '">' + r.texto + "</a>";
    }).join("");
    var enlaceNuevo = el("menu").querySelector('a[href="#/editor"]');
    if (enlaceNuevo) {
      enlaceNuevo.addEventListener("click", function (ev) {
        if (location.hash === "#/editor") return;
        if (!confirmarDescarte()) { ev.preventDefault(); return; }
        estado.editor = null;
      });
    }
    var modoActual = ALM.modoAlmacen();
    var sesNube = window.Saber11Nube && window.Saber11Nube.sesionActual ? window.Saber11Nube.sesionActual() : null;
    el("modo").textContent = modoActual === "nube"
      ? "Supabase · " + ((sesNube && (sesNube.correo || sesNube.uid)) || "sesión activa")
      : modoActual === "servidor"
        ? "Modo servidor · guardado en datos/banco.json"
        : "Modo navegador · guardado en este equipo (localStorage)";
  }

  function ir(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  var rutaPrevia = null;       /* ruta de la última pintura */
  var scrollPrevio = 0;        /* posición vertical antes de repintar */

  function render(conservarScroll) {
    if (!estado.banco) return;
    var ruta = (location.hash || "#/panel").replace(/^#\/?/, "");
    var partes = ruta.split("/");
    var vista = partes[0] || "panel";
    /* Si seguimos en la misma vista se respeta la posición del usuario:
       abrir o cerrar una pregunta del banco no debe saltar al primer ítem. */
    var mantener = conservarScroll !== false && rutaPrevia === ruta;
    if (mantener) scrollPrevio = window.scrollY || window.pageYOffset || 0;
    pintarMenu();
    var contenido = el("contenido");

    if (vista === "panel") contenido.innerHTML = vistaPanel();
    else if (vista === "banco") contenido.innerHTML = vistaBanco();
    else if (vista === "editor") { contenido.innerHTML = vistaEditor(partes[1]); }
    else if (vista === "practica") contenido.innerHTML = vistaPractica();
    else if (vista === "taxonomia") contenido.innerHTML = vistaTaxonomia();
    else if (vista === "ajustes") contenido.innerHTML = vistaAjustes();
    else contenido.innerHTML = aviso("info", "Ruta no encontrada. <a href=\"#/panel\">Volver al panel</a>.");

    if (vista === "editor") {
      if (!suscripcionSucio) {
        suscripcionSucio = true;
        var marcarSucio = function () { if (estado.editor && el("e-titulo")) estado.editorSucio = true; };
        contenido.addEventListener("input", marcarSucio);
        contenido.addEventListener("change", marcarSucio);
      }
    }

    conectarEventos(vista);
    mostrarFlash();
    rutaPrevia = ruta;
    if (mantener) {
      var volver = function () { window.scrollTo({ top: scrollPrevio, behavior: "instant" in window ? "instant" : "auto" }); };
      volver();
      requestAnimationFrame(volver);
      setTimeout(volver, 60);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    }
  }

  var flash = null;
  var suscripcionSucio = false;

  function mostrarFlash() {
    if (!flash) return;
    var contenedor = el("contenido");
    contenedor.insertAdjacentHTML("afterbegin", '<div data-flash="1">' + aviso(flash.tipo, flash.texto) + "</div>");
    flash = null;
    setTimeout(function () {
      var nodo = contenedor.querySelector("[data-flash]");
      if (nodo) nodo.remove();
    }, 5000);
  }

  /* ---------------- vista: panel ---------------- */

  function situacionesDe(pid) {
    return (estado.banco.situaciones || []).filter(function (s) {
      return (s.prueba || (window.SABER11_CONFIG && window.SABER11_CONFIG.pruebaPorDefecto) || "matematicas") === pid;
    });
  }

  function coberturaDe(pid) {
    var p = taxDe(pid || pruebaActiva);
    return VAL.resumenCobertura({ situaciones: situacionesDe(pid || pruebaActiva) }, p || {});
  }

  function vistaPanel() {
    var cov = coberturaDe(pruebaActiva);
    var prueba = taxDe(pruebaActiva) || {};
    var resumenPruebas = (TX ? TX.pruebas() : []).map(function (p) {
      var sit = situacionesDe(p.id);
      var preg = sit.reduce(function (n, s) { return n + (s.preguntas || []).length; }, 0);
      var activa = p.id === pruebaActiva;
      return '<tr' + (activa ? ' style="background:#f2f7ff"' : "") + "><td>" +
        (activa ? "<b>" + esc(p.nombre) + "</b>" : '<a href="#" data-prueba-panel="' + esc(p.id) + '">' + esc(p.nombre) + "</a>") +
        "</td><td class=\"num\">" + sit.length + "</td><td class=\"num\">" + preg + "</td><td class=\"num\">" + esc(p.preguntas || "—") + "</td></tr>";
    }).join("");

    var bloquesDistribucion = cov.distribucion.map(function (d) {
      var ancho = Math.min(100, d.real);
      var clase = Math.abs(d.desviacion) > 8 && cov.total >= 20 ? "bajo" : "ok";
      return '<div class="mt8"><div class="flex"><strong style="font-size:13px">' + esc(d.nombre) + "</strong>" +
        '<span class="crecer"></span><span class="silencio">' + d.n + " ítems · " + d.real.toFixed(0) + " % (oficial " + d.oficial + " %)</span></div>" +
        '<div class="barra ' + clase + '"><span style="width:' + ancho + '%"></span></div></div>';
    }).join("");

    var matriz = (TAX.contextos || []).map(function (cx) {
      var celdas = (TAX.categorias || []).map(function (cat) {
        var n = 0;
        situacionesDe(pruebaActiva).forEach(function (s) {
          if (s.tipo_contexto !== cx.id) return;
          (s.preguntas || []).forEach(function (p) { if (p.categoria === cat.id) n++; });
        });
        return "<td class=\"num\">" + (n || "·") + "</td>";
      }).join("");
      return "<tr><td>" + esc(cx.nombre) + "</td>" + celdas + "</tr>";
    }).join("");

    var matrizCategorias = (TAX.categorias || []).length ? matriz :
      '<p class="ayuda">Esta prueba no usa el eje de contextos; la cobertura por ' + esc(String(TAX.categoriasEtiqueta).toLowerCase()) +
      " se ve en la tabla anterior y en el banco.</p>";

    var evidencias = (TAX.competencias || []).map(function (c) {
      return (c.afirmaciones || []).map(function (a) {
        return (a.evidencias || []).map(function (e) {
          var n = cov.porEvidencia[e.id] || 0;
          return '<span class="chip ' + (n ? "" : "contorno") + '" title="' + esc(e.texto) + '">' + esc(e.id) + " · " + n + "</span>";
        }).join(" ");
      }).join(" ");
    }).join(" ") || '<span class="silencio">Esta prueba no se desagrega en evidencias; se evalúa por partes (' + esc(TAX.categoriasEtiqueta) + ").</span>";

    var alertas = [];
    cov.desviaciones.forEach(function (d) { alertas.push(d); });
    if (cov.evidenciasVacias.length) alertas.push("Evidencias sin ítems: " + cov.evidenciasVacias.join(", ") + ".");
    if (cov.errores) alertas.push(cov.errores + " errores de calidad acumulados en el banco (ver detalle en cada situación).");

    return [
      '<div class="tarjeta"><h2>Cobertura del banco por prueba</h2>',
      '<p class="ayuda">Estás viendo el detalle de <b>' + esc(prueba.nombre || pruebaActiva) + "</b>. Pulsa otra prueba para cambiar el detalle.</p>",
      '<div class="desplazable"><table class="tabla"><thead><tr><th>Prueba</th><th class="num">Situaciones</th><th class="num">Preguntas</th><th class="num">Preguntas del examen</th></tr></thead><tbody>',
      resumenPruebas, "</tbody></table></div></div>",

      '<div class="rejilla cols-4 mt16">',
      metrica(cov.situaciones, "Situaciones · " + (prueba.nombre || "")),
      metrica(cov.total, "Preguntas"),
      metrica(cov.errores, "Errores de calidad"),
      metrica(cov.advertencias, "Advertencias"),
      "</div>",

      '<div class="tarjeta mt16"><h2>Distribución por competencia</h2>',
      '<p class="ayuda">Meta oficial de la prueba (guía ICFES 2026-1): ' +
      (TAX.competencias || []).map(function (c) { return esc(c.nombre) + " " + (c.porcentaje != null ? c.porcentaje + " %" : "s/d"); }).join(" · ") + ".</p>",
      bloquesDistribucion || '<p class="ayuda">Sin competencias desagregadas para esta prueba.</p>', "</div>",

      '<div class="rejilla cols-2 mt16">',
      '<div class="tarjeta"><h2>Cobertura por ' + esc(String(TAX.categoriasEtiqueta).toLowerCase()) + " y contexto</h2>",
      (TAX.contextos || []).length
        ? '<div class="desplazable"><table class="tabla"><thead><tr><th>Contexto</th>' +
          (TAX.categorias || []).map(function (c) { return '<th class="num">' + esc(c.nombre) + "</th>"; }).join("") +
          '</tr></thead><tbody>' + matriz + "</tbody></table></div>"
        : matrizCategorias,
      "</div>",
      '<div class="tarjeta"><h2>Evidencias cubiertas</h2>',
      '<p class="ayuda">Cada ítem debe declarar la evidencia que observa. Las evidencias en gris aún no tienen ítems.</p>',
      '<div class="flex mt8">' + evidencias + "</div>",
      '<h3>Dificultad</h3><div class="flex">',
      Object.keys(cov.porDificultad).map(function (k) {
        return '<span class="chip gris">' + esc(k) + " · " + cov.porDificultad[k] + "</span>";
      }).join(" "),
      "</div></div></div>",

      alertas.length ? '<div class="tarjeta mt16"><h2>Alertas del banco</h2>' + listaAvisos(alertas, "advertencia") + "</div>" : "",

      '<div class="tarjeta mt16"><h2>Flujo de trabajo</h2>',
      '<ol class="ayuda" style="font-size:13px;color:var(--tinta)">',
      "<li>El docente crea una <b>situación</b> (contexto) y una o más <b>preguntas</b> en el editor.</li>",
      "<li>El sistema valida las 10 reglas de calidad ICFES y etiqueta competencia, afirmación, evidencia, categoría y contexto.</li>",
      "<li>La situación pasa de <b>borrador</b> a <b>revisión</b> y luego a <b>publicado</b>.</li>",
      "<li>Los ítems publicados alimentan el <b>simulacro</b>, que respeta la distribución oficial de la prueba.</li>",
      "</ol>",
      '<div class="fila-acciones"><a class="boton primario" href="#/editor">Crear situación</a>',
      '<a class="boton" href="#/banco">Ver banco</a><a class="boton" href="#/practica">Iniciar simulacro</a>',
      '<a class="boton" href="doc/guia-docente.md">Guía del docente</a></div></div>'
    ].join("");
  }

  function metrica(valor, etiqueta) {
    return '<div class="metrica"><div class="valor">' + esc(valor) + '</div><div class="etiqueta">' + esc(etiqueta) + "</div></div>";
  }

  /* ---------------- vista: banco ---------------- */

  function situacionesFiltradas() {
    var f = estado.filtros;
    return (estado.banco.situaciones || []).filter(function (s) {
      var pruebaSit = s.prueba || (window.SABER11_CONFIG && window.SABER11_CONFIG.pruebaPorDefecto) || "matematicas";
      if (f.prueba && pruebaSit !== f.prueba) return false;
      if (f.grado && Number(f.grado) !== gradoDe(s)) return false;
      if (f.competencia && !(s.preguntas || []).some(function (p) { return p.competencia === f.competencia; })) return false;
      if (f.categoria && !(s.preguntas || []).some(function (p) { return p.categoria === f.categoria; })) return false;
      if (f.contexto && s.tipo_contexto !== f.contexto) return false;
      if (f.evidencia && !(s.preguntas || []).some(function (p) { return String(p.evidencia) === String(f.evidencia); })) return false;
      if (f.estado && (s.estado || "borrador") !== f.estado) return false;
      if (f.texto) {
        var consulta = f.texto.toLowerCase();
        var heno = [s.titulo, s.contexto, s.autor, s.id].concat(
          (s.preguntas || []).map(function (p) { return (p.enunciado || "") + " " + (p.contenido || ""); })
        ).join(" ").toLowerCase();
        if (heno.indexOf(consulta) === -1) return false;
      }
      return true;
    });
  }

  function selector(id, etiqueta, opciones, valor, vacio) {
    var clave = id.indexOf("f-") === 0 ? id.slice(2) : id;
    return '<div><label for="' + id + '">' + esc(etiqueta) + '</label><select id="' + id + '" data-filtro="' + clave + '">' +
      '<option value="">' + esc(vacio || "Todos") + "</option>" +
      opciones.map(function (o) {
        return '<option value="' + esc(o.id) + '"' + (String(valor) === String(o.id) ? " selected" : "") + ">" + esc(o.nombre) + "</option>";
      }).join("") + "</select></div>";
  }

  function vistaBanco() {
    var f = estado.filtros;
    var lista = situacionesFiltradas();
    var evidencias = [];
    (TAX.competencias || []).forEach(function (c) {
      (c.afirmaciones || []).forEach(function (a) {
        (a.evidencias || []).forEach(function (e) { evidencias.push({ id: e.id, nombre: e.id }); });
      });
    });

    var filas = lista.map(function (s) {
      var preguntas = s.preguntas || [];
      var comps = {};
      preguntas.forEach(function (p) { comps[p.competencia] = true; });
      var abierta = estado.panelAbierto[s.id];
      return "<tr>" +
        '<td><strong>' + esc(s.titulo) + '</strong><div class="silencio mono">' + esc(s.id) + " · " + esc(nombrePrueba(s.prueba)) + "</div></td>" +
        "<td>" + esc((TAX.contextos || []).length ? nombre("contextos", s.tipo_contexto) : "—") + "</td>" +
        "<td>" + Object.keys(comps).map(insigniaCompetencia).join(" ") + "</td>" +
        '<td class="num">' + preguntas.length + "</td>" +
        "<td>" + chipEstado(s.estado) + "</td>" +
        "<td>" + esc(s.autor || "—") + "</td>" +
        '<td class="silencio">' + esc(fechaCorta(s.actualizado || s.creado)) + "</td>" +
        '<td class="der"><div class="flex" style="justify-content:flex-end">' +
        '<button class="pequeno" data-ver="' + esc(s.id) + '">' + (abierta ? "Ocultar" : "Ver") + "</button>" +
        '<button class="pequeno" data-editar="' + esc(s.id) + '">Editar</button>' +
        '<button class="pequeno" data-clonar="' + esc(s.id) + '">Clonar</button>' +
        '<button class="pequeno peligro" data-eliminar="' + esc(s.id) + '">Eliminar</button>' +
        "</div></td></tr>" +
        (abierta ? '<tr><td colspan="8">' + previsualizar(s) + "</td></tr>" : "");
    }).join("");

    return [
      '<div class="tarjeta"><h2>Banco de ítems</h2>',
      '<p class="ayuda">' + lista.length + " de " + (estado.banco.situaciones || []).length + " situaciones · " +
      lista.reduce(function (n, s) { return n + (s.preguntas || []).length; }, 0) + " preguntas visibles.</p>",
      '<div class="rejilla cols-4 mt8">',
      '<div><label for="f-texto">Buscar</label><input id="f-texto" data-filtro="texto" type="search" placeholder="título, contexto, contenido…" value="' + esc(f.texto) + '"></div>',
      selector("f-prueba", "Prueba", TX ? TX.opcionesPrueba() : [], f.prueba),
      selector("f-grado", "Grado", GRADOS.map(function (g) { return { id: String(g), nombre: "Grado " + g }; }), f.grado),
      selector("f-competencia", "Competencia", TAX.competencias, f.competencia),
      selector("f-categoria", TAX.categoriasEtiqueta || "Categoría", TAX.categorias, f.categoria),
      selector("f-contexto", "Contexto", TAX.contextos, f.contexto),
      selector("f-evidencia", "Evidencia", evidencias, f.evidencia),
      selector("f-estado", "Estado", TAX.estados.map(function (e) { return { id: e, nombre: e }; }), f.estado),
      "</div>",
      '<div class="fila-acciones"><button class="primario" id="nueva-situacion">Nueva situación</button>',
      '<button id="limpiar-filtros">Limpiar filtros</button></div>',
      '<p class="ayuda">Los filtros de competencia, ' + esc(String(TAX.categoriasEtiqueta).toLowerCase()) + ', evidencia y contexto corresponden a la prueba seleccionada en «Prueba»; si ese filtro está vacío se muestran todas.</p>',
      '<div class="desplazable mt16">',
      lista.length
        ? '<table class="tabla"><thead><tr><th>Situación</th><th>Contexto</th><th>Competencias</th><th class="num">Preg.</th><th>Estado</th><th>Autor</th><th>Actualizado</th><th></th></tr></thead><tbody>' + filas + "</tbody></table>"
        : '<div class="vacio">No hay situaciones con estos filtros. <a href="#/editor">Crea la primera</a>.</div>',
      "</div></div>"
    ].join("");
  }

  function chipEstado(valor) {
    var mapa = { borrador: "gris", revision: "ambar", publicado: "verde", archivado: "gris" };
    return '<span class="chip ' + (mapa[valor] || "gris") + '">' + esc(valor || "borrador") + "</span>";
  }

  function htmlImagen(s) {
    if (!s || !s.imagen || !s.imagen.datos) return "";
    var pie = s.imagen.pie || s.imagen.nombre || "";
    return '<figure style="margin:10px 0">' +
      '<img class="imagen-problema" src="' + esc(s.imagen.datos) + '" alt="' + esc(s.imagen.nombre || "Imagen de la situación") + '">' +
      (pie ? '<figcaption class="pie-imagen">' + esc(pie) + "</figcaption>" : "") +
      "</figure>";
  }

  function htmlImagenPregunta(p) {
    if (!p || !p.imagen || !p.imagen.datos) return "";
    var pie = p.imagen.pie || "";
    return '<figure style="margin:8px 0">' +
      '<img class="imagen-problema" style="max-width:100%;height:auto" src="' + esc(p.imagen.datos) + '" alt="' + esc(pie || "Imagen de la pregunta") + '">' +
      (pie ? '<figcaption class="pie-imagen">' + esc(pie) + "</figcaption>" : "") +
      "</figure>";
  }

  function bloqueImagenPregunta(p, i) {
    var img = p.imagen && p.imagen.datos ? p.imagen : null;
    var resumen = img
      ? (window.Saber11Imagen ? window.Saber11Imagen.resumen(img) : Math.round((String(img.datos).length * 3) / 4 / 1024) + " KB")
      : "sin imagen";
    return '<div class="zona-imagen" style="margin-top:8px">' +
      '<div class="flex">' +
      '<input type="file" id="e-imagen-p' + i + '" data-imagen-pregunta-archivo="' + i + '" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" class="oculto">' +
      '<label class="boton" for="e-imagen-p' + i + '">' + (img ? "Cambiar imagen de esta pregunta" : "Adjuntar imagen de esta pregunta") + "</label>" +
      (img ? '<button type="button" class="pequeno peligro" data-quitar-imagen-pregunta="' + i + '">Quitar imagen</button>' : "") +
      '<span class="chip ' + (img ? "verde" : "gris") + '">' + esc(resumen) + "</span>" +
      "</div>" +
      (img ? '<img class="imagen-problema" style="max-width:100%;height:auto" src="' + esc(img.datos) + '" alt="Imagen de la pregunta ' + (i + 1) + '">' : "") +
      '<label for="e-imagen-pie-' + i + '" style="margin-top:8px">Pie de imagen de esta pregunta (opcional)</label>' +
      '<input type="text" id="e-imagen-pie-' + i + '" data-imagen-pregunta-pie="' + i + '" value="' + esc(img && img.pie ? img.pie : "") + '" placeholder="Ej.: Tabla de consumo mensual de agua">' +
      "</div>";
  }

  function bloqueImagen(s) {
    var img = s.imagen && s.imagen.datos ? s.imagen : null;
    var perfilActual = (img && img.perfil) || "equilibrada";
    var resumenTamano = window.Saber11Imagen
      ? window.Saber11Imagen.resumen(img)
      : (img ? Math.round((String(img.datos).length * 3) / 4 / 1024) + " KB" : "sin imagen");
    var opcionesPerfil = [
      { id: "equilibrada", texto: "equilibrada (recomendada)" },
      { id: "maxima", texto: "máxima compresión" },
      { id: "original", texto: "sin recomprimir" }
    ].map(function (o) {
      return '<option value="' + o.id + '"' + (perfilActual === o.id ? " selected" : "") + ">" + o.texto + "</option>";
    }).join("");
    return '<div class="zona-imagen">' +
      '<div class="flex">' +
      '<input type="file" id="e-imagen" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" class="oculto">' +
      '<label class="boton" for="e-imagen">' + (img ? "Cambiar imagen" : "Adjuntar imagen") + "</label>" +
      (img ? '<button type="button" id="quitar-imagen">Quitar imagen</button>' : "") +
      '<label for="e-imagen-perfil" style="margin:0;font-weight:600">Compresión</label>' +
      '<select id="e-imagen-perfil" data-imagen-perfil="1" style="width:auto">' + opcionesPerfil + "</select>" +
      '<span class="chip ' + (img && img.comprimido ? "verde" : "gris") + '">' + esc(resumenTamano) + "</span>" +
      "</div>" +
      '<p class="ayuda" style="margin-top:6px">La imagen se reduce en tu equipo antes de guardarse: se limita el lado mayor a 1400 px (o 900 px) y se recodifica a WebP. SVG y GIF se conservan tal cual, y si el archivo comprimido pesara más que el original se guarda el original.</p>' +
      (img ? '<img class="imagen-problema" src="' + esc(img.datos) + '" alt="' + esc(img.nombre || "Imagen del problema") + '">' : "") +
      '<label for="e-imagen-pie">Pie de imagen (opcional)</label>' +
      '<input type="text" id="e-imagen-pie" data-imagen="pie" value="' + esc(img && img.pie ? img.pie : "") + '" placeholder="Ej.: Plano del lote con las medidas en metros">' +
      "</div>";
  }

  function previsualizar(s) {
    var validacion = VAL.validarSituacion(s, taxDe(s.prueba) || TAX);
    var recurso = "";
    if (s.recurso && s.recurso.tipo && s.recurso.tipo !== "ninguna") {
      recurso = '<div class="retro"><b>Recurso (' + esc(s.recurso.tipo) + ")</b>" + bloques(s.recurso.contenido) +
        (s.recurso.pie ? '<div class="silencio">' + esc(s.recurso.pie) + "</div>" : "") + "</div>";
    }
    var preguntas = (s.preguntas || []).map(function (p, i) {
      var opciones = letrasDePregunta(p).map(function (l) {
        var esClave = l === p.clave;
        return '<div class="opcion ' + (esClave ? "correcta" : "") + '"><span class="letra">' + l + ".</span><span>" +
          mat(esc((p.opciones || {})[l] || "")) + (esClave ? ' <span class="chip verde">clave</span>' : "") + "</span></div>";
      }).join("");
      var distractores = Object.keys(p.distractores || {}).map(function (l) {
        return "<li><b>" + l + ":</b> " + esc(p.distractores[l]) + "</li>";
      }).join("");
      return '<div class="item"><div class="flex"><span class="chip gris">Pregunta ' + (i + 1) + " · " + esc(p.id) + "</span>" +
        insigniaCompetencia(p.competencia) +
        '<span class="chip contorno">Evidencia ' + esc(p.evidencia) + "</span>" +
        '<span class="chip contorno">' + esc(nombre("categorias", p.categoria)) + "</span>" +
        '<span class="chip ' + (p.tipo_contenido === "no_generico" ? "ambar" : "gris") + '">' + esc(p.tipo_contenido === "no_generico" ? "no genérico" : "genérico") + "</span></div>" +
        '<div class="enunciado">' + esc(p.enunciado) + "</div>" + htmlImagenPregunta(p) +
        '<div class="opciones">' + opciones + "</div>" +
        '<div class="retro"><b>Justificación de la clave:</b> ' + esc(p.justificacion) + "</div>" +
        (distractores ? '<div class="retro"><b>Distractores documentados:</b><ul class="lista-avisos">' + distractores + "</ul></div>" : "") +
        '<div class="silencio mt8">Contenido: ' + esc(p.contenido) + " · tiempo estimado " + esc(p.tiempo_estimado || "?") + " min · dificultad " + esc(p.dificultad || "—") + "</div>" +
        "</div>";
    }).join("");

    return '<div style="padding:8px 4px">' +
      '<div class="flex">' + chipEstado(s.estado) + '<span class="chip">' + esc(nombre("contextos", s.tipo_contexto)) + "</span>" +
      (s.representacion || []).map(function (r) { return '<span class="chip contorno">' + esc(r) + "</span>"; }).join(" ") +
      '<span class="crecer"></span><span class="chip ' + (validacion.puntaje >= 80 ? "verde" : validacion.puntaje >= 50 ? "ambar" : "rojo") + '">Calidad ' + validacion.puntaje + "/100</span></div>" +
      '<div class="fila-acciones" style="margin:10px 0"><a class="boton primario" href="#/editor/' + encodeURIComponent(s.id) + '">Corregir esta situación</a>' +
      '<button class="pequeno" data-ver="' + esc(s.id) + '">Cerrar</button></div>' +
      '<div class="contexto mt8">' + bloques(s.contexto) + "</div>" + htmlImagen(s) + recurso + preguntas +
      (validacion.errores.length ? listaAvisos(validacion.errores, "error") : "") +
      (validacion.advertencias.length ? listaAvisos(validacion.advertencias, "advertencia") : "") +
      '<div class="fila-acciones"><a class="boton" href="#/editor/' + encodeURIComponent(s.id) + '">Editar situación</a></div></div>';
  }

  /* ---------------- vista: editor ---------------- */

  function situacionVacia(pid) {
    var prueba = fijarPrueba(pid || pruebaActiva);
    var contextos = TAX.contextos || [];
    var compe = (TAX.competencias || [])[0] || {};
    var categoria = (TAX.categorias || [])[0] || {};
    return {
      id: nuevoId(prueba),
      prueba: prueba,
      titulo: "",
      contexto: "",
      tipo_contexto: contextos.length ? contextos[0].id : "",
      representacion: ["texto"],
      recurso: null,
      grado: (window.SABER11_CONFIG && window.SABER11_CONFIG.gradoPorDefecto) || 11,
      dificultad: "media",
      autor: "",
      institucion: INSTITUCION,
      licencia: "CC BY-NC-SA 4.0",
      estado: "borrador",
      creado: ahora(),
      actualizado: ahora(),
      preguntas: [preguntaVacia("p01", prueba, compe, categoria)]
    };
  }

  function preguntaVacia(id, pid, compe, categoria) {
    var prueba = pid || pruebaActiva;
    var c = compe || (TX ? TX.competencias(prueba)[0] : null) || {};
    var cat = categoria || (TX ? TX.categorias(prueba)[0] : null) || {};
    var af = (c.afirmaciones || [])[0] || {};
    var ev = (af.evidencias || [])[0] || {};
    return {
      id: id || "p01",
      prueba: prueba,
      enunciado: "",
      opciones: { A: "", B: "", C: "", D: "" },
      clave: "A",
      competencia: c.id || "",
      afirmacion: af.id != null ? String(af.id) : "",
      evidencia: ev.id != null ? String(ev.id) : "",
      categoria: cat.id || "",
      tipo_contenido: (cat.genericos ? "generico" : ""),
      contenido: "",
      justificacion: "",
      distractores: {},
      imagen: null,
      tiempo_estimado: 2,
      dificultad: "media"
    };
  }

  function vistaEditor(id) {
    if (id) {
      var encontrada = estado.banco.situaciones.filter(function (s) { return s.id === id; })[0];
      if (!encontrada) {
        estado.editor = null;
        return aviso("error", "La situación " + esc(id) + " no existe. <a href=\"#/banco\">Volver al banco</a>.");
      }
      if (!estado.editor || estado.editor.id !== id) {
        estado.editor = JSON.parse(JSON.stringify(encontrada));
        estado.editorSucio = false;
      }
    } else {
      var borradorEnCurso = estado.editor && !estado.banco.situaciones.some(function (s) { return s.id === estado.editor.id; });
      if (!borradorEnCurso) {
        estado.editor = situacionVacia();
        estado.editorSucio = false;
      }
    }

    var s = estado.editor;
    fijarPrueba(s.prueba);
    var validacion = VAL.validarSituacion(s, taxDe(s.prueba) || TAX);

    var opcionesPrueba = (TX ? TX.pruebas() : []).map(function (p) {
      return '<option value="' + esc(p.id) + '"' + (s.prueba === p.id ? " selected" : "") + ">" + esc(p.nombre) + "</option>";
    }).join("");

    var selectoresRepresentacion = (TAX.representaciones || []).map(function (r) {
      var marcado = (s.representacion || []).indexOf(r) !== -1;
      return '<label style="display:inline-flex;gap:6px;align-items:center;font-weight:500;margin:4px 12px 4px 0">' +
        '<input type="checkbox" data-rep="' + esc(r) + '"' + (marcado ? " checked" : "") + "> " + esc(r) + "</label>";
    }).join("");

    var editorPreguntas = (s.preguntas || []).map(function (p, i) {
      return bloquePregunta(p, i);
    }).join("");

    return [
      '<div class="tarjeta"><div class="flex"><h2 style="margin:0">' + (id ? "Editar situación existente" : "Nueva situación") + "</h2>",
      '<span class="crecer"></span>',
      '<span class="chip mono">' + esc(s.id) + "</span>",
      id ? '<span class="chip ambar">editando</span>' : '<span class="chip contorno">borrador nuevo</span>',
      '<span class="chip ' + (validacion.puntaje >= 80 ? "verde" : validacion.puntaje >= 50 ? "ambar" : "rojo") + '">Calidad ' + validacion.puntaje + "/100</span></div>",
      '<p class="ayuda">Los campos marcados con <span class="req">*</span> son obligatorios. La situación es el contexto; cada pregunta declara la competencia, la evidencia y el contenido que evalúa.</p>',

      '<fieldset><legend>1. Situación (contexto)</legend>',
      '<label for="e-prueba">Prueba <span class="req">*</span></label>',
      '<select id="e-prueba" data-ruta="prueba">' + opcionesPrueba + "</select>",
      (id ? '<p class="ayuda">Cambiar la prueba reinicia las etiquetas de las preguntas: vuelve a marcar competencia, evidencia y ' + esc(String(TAX.categoriasEtiqueta).toLowerCase()) + ".</p>" : ""),
      '<label for="e-titulo">Título <span class="req">*</span></label>',
      '<input type="text" id="e-titulo" data-ruta="titulo" value="' + esc(s.titulo) + '" placeholder="Ej.: Consumo de energía en el hogar">',

      '<label for="e-contexto">Contexto <span class="req">*</span></label>',
      '<textarea id="e-contexto" data-ruta="contexto" placeholder="Presenta la situación completa: datos, hechos y condiciones que el estudiante necesita. Mínimo 90 caracteres.">' + esc(s.contexto) + "</textarea>",
      '<p class="ayuda">Puedes pegar tablas en formato Markdown (con barras |); se mostrarán como tablas. Para las fracciones escribe <code>\frac{3}{2}</code>: el numerador queda sobre la línea y el denominador debajo.</p>',

      '<div class="campo-doble">',
      '<div><label for="e-tipo-contexto">Tipo de contexto <span class="req">*</span></label><select id="e-tipo-contexto" data-ruta="tipo_contexto">' +
      (TAX.contextos || []).map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (s.tipo_contexto === c.id ? " selected" : "") + ">" + esc(c.nombre) + "</option>";
      }).join("") + "</select></div>",
      '<div><label for="e-dificultad">Dificultad</label><select id="e-dificultad" data-ruta="dificultad">' +
      (TAX.dificultades || []).map(function (d) {
        return '<option value="' + d + '"' + (s.dificultad === d ? " selected" : "") + ">" + d + "</option>";
      }).join("") + "</select></div>",
      "</div>",
      '<p class="ayuda">' + esc((TAX.contextos || []).map(function (c) { return c.nombre + ": " + c.descripcion; }).join(" · ")) + "</p>",

      '<label>Representaciones presentes</label><div>' + selectoresRepresentacion + "</div>",

      '<label for="e-recurso-tipo">Recurso complementario</label>',
      '<div class="campo-doble">',
      '<select id="e-recurso-tipo" data-recurso="tipo">' +
      ["ninguna"].concat(TAX.representaciones || []).map(function (r) {
        var actual = s.recurso && s.recurso.tipo ? s.recurso.tipo : "ninguna";
        return '<option value="' + r + '"' + (actual === r ? " selected" : "") + ">" + (r === "ninguna" ? "sin recurso" : r) + "</option>";
      }).join("") + "</select>",
      '<input type="text" id="e-recurso-pie" data-recurso="pie" value="' + esc(s.recurso && s.recurso.pie ? s.recurso.pie : "") + '" placeholder="Pie o descripción del recurso (opcional)">',
      "</div>",
      '<textarea id="e-recurso-contenido" data-recurso="contenido" placeholder="Contenido del recurso: tabla Markdown, fórmula o descripción del esquema.">' + esc(s.recurso && s.recurso.contenido ? s.recurso.contenido : "") + "</textarea>",

      '<label for="e-imagen" style="margin-top:16px">Imagen asociada al problema</label>',
      bloqueImagen(s),
      "</fieldset>",

      '<fieldset><legend>2. Metadatos</legend><div class="campo-doble">',
      '<div><label for="e-autor">Docente autor <span class="req">*</span></label><input type="text" id="e-autor" data-ruta="autor" value="' + esc(s.autor) + '" placeholder="Nombre completo"></div>',
      (INSTITUCION
        ? '<div><label>Institución educativa</label><div class="chip">' + esc(INSTITUCION) + "</div>" +
          '<p class="ayuda" style="margin-top:4px">Se toma de assets/js/config-app.js.</p></div>'
        : '<div><label>Institución educativa</label><div class="chip">sin institución</div>' +
          '<p class="ayuda" style="margin-top:4px">Banco abierto de uso personal. Se puede fijar en assets/js/config-app.js.</p></div>'),
      '<div><label for="e-grado">Grado que puede resolverlo <span class="req">*</span></label><select id="e-grado" data-ruta="grado">' +
      GRADOS.map(function (g) {
        return '<option value="' + g + '"' + (Number(s.grado || 11) === Number(g) ? " selected" : "") + ">Grado " + g + "</option>";
      }).join("") + "</select>" +
      '<div class="ayuda">Quinto a once. El simulacro de un grado solo ofrece ítems de ese grado.</div></div>',
      '<div><label for="e-estado">Estado</label><select id="e-estado" data-ruta="estado">' +
      (TAX.estados || []).map(function (e) {
        return '<option value="' + e + '"' + (s.estado === e ? " selected" : "") + ">" + e + "</option>";
      }).join("") + "</select></div>",
      '<div><label for="e-licencia">Licencia</label><input type="text" id="e-licencia" data-ruta="licencia" value="' + esc(s.licencia) + '"></div>',
      "</div></fieldset>",

      '<fieldset><legend>3. Preguntas</legend>' + editorPreguntas,
      '<div class="fila-acciones"><button type="button" id="agregar-pregunta">Agregar pregunta</button></div></fieldset>',

      '<div id="resultado-validacion" class="mt16">' +
      (validacion.errores.length ? listaAvisos(validacion.errores, "error") : "") +
      (validacion.advertencias.length ? listaAvisos(validacion.advertencias, "advertencia") : "") +
      (!validacion.errores.length && !validacion.advertencias.length ? aviso("ok", "La situación cumple todas las reglas de calidad verificadas.") : "") +
      "</div>",

      '<div class="fila-acciones"><button class="primario" id="guardar-situacion">' + (id ? "Guardar cambios" : "Guardar situación") + "</button>",
      '<button id="validar-situacion">Validar</button>',
      '<a class="boton" href="#/banco">Cancelar</a>',
      id ? '<button class="peligro" id="eliminar-situacion">Eliminar</button>' : "",
      "</div></div>"
    ].join("");
  }

  function bloquePregunta(p, i) {
    var contenidos = [];
    var cat = (TAX.categorias || []).filter(function (c) { return c.id === p.categoria; })[0];
    if (cat) {
      contenidos = (cat.genericos || cat.no_genericos)
        ? (p.tipo_contenido === "no_generico" ? cat.no_genericos : cat.genericos)
        : (cat.items || []);
    }
    var usaGenericos = !!(cat && (cat.genericos || cat.no_genericos));
    var tieneEvidencias = (TAX.competencias || []).some(function (c) {
      return (c.afirmaciones || []).some(function (a) { return (a.evidencias || []).length; });
    });

    var evidencias = [];
    (TAX.competencias || []).forEach(function (c) {
      (c.afirmaciones || []).forEach(function (a) {
        (a.evidencias || []).forEach(function (e) { evidencias.push({ id: e.id, comp: c.id, af: a.id, texto: e.texto }); });
      });
    });
    var disponibles = evidencias.filter(function (e) { return e.comp === p.competencia; });

    return [
      '<div class="item" data-pregunta="' + i + '">',
      '<div class="flex"><strong>Pregunta ' + (i + 1) + '</strong><span class="chip mono">' + esc(p.id) + "</span>",
      '<span class="crecer"></span><button type="button" class="pequeno peligro" data-quitar-pregunta="' + i + '">Quitar</button></div>',

      '<label>Enunciado / tarea de evaluación <span class="req">*</span></label>',
      '<textarea data-ruta-pregunta="enunciado" data-i="' + i + '" placeholder="¿Cuál es el valor que debe pagar la familia por 180 kWh?">' + esc(p.enunciado) + "</textarea>",
      bloqueImagenPregunta(p, i),

      '<div class="rejilla cols-2">',
      letrasDePregunta(p).map(function (l) {
        return '<div><label>Opción ' + l + (l === p.clave ? " (clave)" : "") + "</label>" +
          '<input type="text" data-ruta-pregunta="opciones.' + l + '" data-i="' + i + '" value="' + esc((p.opciones || {})[l] || "") + '"></div>';
      }).join(" "),
      "</div>",

      '<div class="campo-doble">',
      '<div><label>Clave correcta <span class="req">*</span></label><select data-ruta-pregunta="clave" data-i="' + i + '">' +
        letrasDePregunta(p).map(function (l) {
          return '<option value="' + l + '"' + (p.clave === l ? " selected" : "") + ">" + l + "</option>";
        }).join("") + "</select></div>",

      '<div><label>Competencia <span class="req">*</span></label><select data-ruta-pregunta="competencia" data-i="' + i + '">' +
        (TAX.competencias || []).map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (p.competencia === c.id ? " selected" : "") + ">" + esc(c.nombre) + (c.porcentaje != null ? " (" + c.porcentaje + " %)" : "") + "</option>";
        }).join("") + "</select></div>",

      (tieneEvidencias
        ? '<div><label>Evidencia <span class="req">*</span></label><select data-ruta-pregunta="evidencia" data-i="' + i + '">' +
          disponibles.map(function (e) {
            var corto = String(e.texto || "").replace(/\s+/g, " ").trim();
            if (corto.length > 85) corto = corto.slice(0, 82) + "…";
            return '<option value="' + esc(e.id) + '" title="' + esc(e.texto || "") + '"' + (String(p.evidencia) === String(e.id) ? " selected" : "") + ">" +
              esc(e.id) + " · " + esc(corto) + "</option>";
          }).join("") + "</select>" +
          '<div class="ayuda" style="display:block">' + esc(evidenciaTexto(p.evidencia) || "—") + "</div></div>"
        : '<div><label>Evidencia</label><div class="chip gris">esta prueba no se desagrega en evidencias</div></div>'),

      '<div><label>' + esc(TAX.categoriasEtiqueta || "Categoría") + ' <span class="req">*</span></label><select data-ruta-pregunta="categoria" data-i="' + i + '">' +
        (TAX.categorias || []).map(function (c) {
          return '<option value="' + esc(c.id) + '"' + (p.categoria === c.id ? " selected" : "") + ">" + esc(c.nombre) + "</option>";
        }).join("") + "</select></div>",

      (usaGenericos
        ? '<div><label>Tipo de contenido</label><select data-ruta-pregunta="tipo_contenido" data-i="' + i + '">' +
          '<option value="generico"' + (p.tipo_contenido === "generico" ? " selected" : "") + ">genérico</option>" +
          '<option value="no_generico"' + (p.tipo_contenido === "no_generico" ? " selected" : "") + ">no genérico</option>" +
          "</select></div>"
        : ""),

      '<div><label>' + esc(TAX.categoriasEtiqueta === "Componentes" ? "Contenido del componente" : "Contenido específico") + ' <span class="req">*</span></label><select data-ruta-pregunta="contenido" data-i="' + i + '">' +
        '<option value="">Selecciona…</option>' +
        contenidos.map(function (c) {
          return '<option value="' + esc(c) + '"' + (p.contenido === c ? " selected" : "") + ">" + esc(c) + "</option>";
        }).join("") + "</select></div>",

      '<div><label>Tiempo estimado (min)</label><input type="number" min="1" max="6" data-ruta-pregunta="tiempo_estimado" data-i="' + i + '" value="' + esc(p.tiempo_estimado || 2) + '"></div>',

      '<div><label>Dificultad</label><select data-ruta-pregunta="dificultad" data-i="' + i + '">' +
        (TAX.dificultades || []).map(function (d) {
          return '<option value="' + d + '"' + (p.dificultad === d ? " selected" : "") + ">" + d + "</option>";
        }).join("") + "</select></div>",
      "</div>",

      '<label>Justificación de la clave <span class="req">*</span></label>',
      '<textarea data-ruta-pregunta="justificacion" data-i="' + i + '" placeholder="Procedimiento completo que demuestra por qué la clave es correcta.">' + esc(p.justificacion) + "</textarea>",

      '<label>Distractores (error típico que produce cada opción incorrecta)</label>',
      '<div class="rejilla cols-2">',
      letrasDePregunta(p).filter(function (l) { return l !== p.clave; }).map(function (l) {
        return '<div><label>Opción ' + l + '</label><input type="text" data-distractor="' + l + '" data-i="' + i + '" value="' + esc((p.distractores || {})[l] || "") + '"></div>';
      }).join(" "),
      "</div>",
      '<div class="flex mt8"><span class="silencio">Afirmación ' + esc(p.afirmacion) + ": " + esc(afirmacionTexto(p.afirmacion) || "—") + "</span></div>",
      "</div>"
    ].join("");
  }

  /* ---------------- vista: práctica ---------------- */

  function poolItems(pid) {
    var items = [];
    (estado.banco.situaciones || []).forEach(function (s) {
      if ((s.estado || "borrador") !== "publicado") return;
      var pruebaSit = s.prueba || (window.SABER11_CONFIG && window.SABER11_CONFIG.pruebaPorDefecto) || "matematicas";
      if (pid && pruebaSit !== pid) return;
      (s.preguntas || []).forEach(function (p) {
        items.push({ situacion: s, pregunta: p });
      });
    });
    return items;
  }

  function vistaPractica() {
    if (estado.practica && estado.practica.items) return vistaPracticaActiva();
    var total = poolItems(pruebaActiva).length;
    var meta = (TAX.competencias || []).map(function (c) {
      return esc(c.nombre) + " " + (c.porcentaje != null ? c.porcentaje + " %" : "s/d");
    }).join(" · ");
    var gradoInicial = Number((window.SABER11_CONFIG && window.SABER11_CONFIG.gradoPorDefecto) || 11);
    return [
      '<div class="tarjeta"><h2>Simulacro · ' + esc(nombrePrueba(pruebaActiva)) + "</h2>",
      '<p class="ayuda">Toma preguntas publicadas del banco respetando la distribución oficial de la prueba' +
      (meta ? " (" + meta + ")" : "") + ". Disponibles: " + total + " preguntas de " + esc(nombrePrueba(pruebaActiva)) + ".</p>",
      '<div class="rejilla cols-3 mt8">',
      '<div><label for="p-prueba">Prueba</label><select id="p-prueba">' +
      (TX ? TX.pruebas().map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === pruebaActiva ? " selected" : "") + ">" + esc(p.nombre) + "</option>";
      }).join("") : "") + "</select></div>",
      '<div><label for="p-grado">Grado del examen</label><select id="p-grado">' +
      GRADOS.map(function (g) { return '<option value="' + g + '"' + (g === gradoInicial ? " selected" : "") + ">Grado " + g + "</option>"; }).join("") + "</select>" +
      '<div class="ayuda">Solo entran ítems de este grado: un estudiante de 8.º resuelve lo de 8.º. «Todos» sirve para revisar el banco completo.</div></div>',
      '<div><label for="p-cantidad">Número de preguntas</label><input type="number" id="p-cantidad" value="' + Math.max(1, Math.min(15, total)) + '" min="1" max="' + Math.max(1, total) + '"></div>',
      selector("p-competencia", "Limitar a una competencia", TAX.competencias, ""),
      selector("p-categoria", "Limitar a " + String(TAX.categoriasEtiqueta).toLowerCase(), TAX.categorias, ""),
      (TAX.contextos || []).length ? selector("p-contexto", "Limitar a un contexto", TAX.contextos, "") : "",
      '<div><label for="p-modo">Modo de selección</label><select id="p-modo"><option value="balanceado">Balanceado según ICFES</option><option value="aleatorio">Aleatorio</option></select></div>',
      "</div>",
      '<div class="fila-acciones"><button class="primario" id="iniciar-practica"' + (total ? "" : " disabled") + ">Iniciar simulacro</button></div>",
      total ? "" : aviso("advertencia", "No hay preguntas publicadas de esta prueba. Crea o publica situaciones en el editor para poder practicar."),
      "</div>"
    ].join("");
  }

  function generarPractica() {
    var cantidad = Math.max(1, Number(el("p-cantidad").value) || 10);
    var competencia = el("p-competencia").value;
    var categoria = el("p-categoria").value;
    var contexto = el("p-contexto") ? el("p-contexto").value : "";
    var modo = el("p-modo").value;
    var gradoSel = el("p-grado") ? el("p-grado").value : "";
    var pruebaSel = el("p-prueba") ? el("p-prueba").value : pruebaActiva;
    fijarPrueba(pruebaSel);

    var pool = poolItems(pruebaSel).filter(function (it) {
      if (competencia && it.pregunta.competencia !== competencia) return false;
      if (categoria && it.pregunta.categoria !== categoria) return false;
      if (contexto && it.situacion.tipo_contexto !== contexto) return false;
      if (gradoSel && Number(gradoSel) !== gradoDe(it.situacion)) return false;
      return true;
    });

    if (!pool.length) {
      el("contenido").insertAdjacentHTML("afterbegin", aviso("error", "No hay preguntas de ese grado que cumplan los filtros."));
      return;
    }

    var seleccion = [];
    if (modo === "aleatorio") {
      seleccion = mezclar(pool).slice(0, cantidad);
    } else {
      (TAX.competencias || []).forEach(function (c) {
        var cupo = c.porcentaje != null ? Math.round((cantidad * c.porcentaje) / 100) : Math.ceil(cantidad / Math.max(1, (TAX.competencias || []).length));
        var disponibles = mezclar(pool.filter(function (it) { return it.pregunta.competencia === c.id; }));
        seleccion = seleccion.concat(disponibles.slice(0, cupo));
      });
      var usados = {};
      seleccion.forEach(function (it) { usados[it.situacion.id + "|" + it.pregunta.id] = true; });
      var restantes = mezclar(pool.filter(function (it) { return !usados[it.situacion.id + "|" + it.pregunta.id]; }));
      seleccion = seleccion.concat(restantes.slice(0, Math.max(0, cantidad - seleccion.length)));
      seleccion = mezclar(seleccion).slice(0, cantidad);
    }

    estado.practica = {
      items: seleccion,
      respuestas: {},
      finalizado: false,
      inicio: Date.now(),
      prueba: pruebaSel,
      grado: gradoSel ? Number(gradoSel) : null,
      competencia: competencia,
      categoria: categoria,
      contexto: contexto
    };
    render();
  }

  function mezclar(lista) {
    var copia = lista.slice();
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copia[i]; copia[i] = copia[j]; copia[j] = tmp;
    }
    return copia;
  }

  function vistaPracticaActiva() {
    var pr = estado.practica;
    if (pr.finalizado) return vistaResultados(pr);

    var items = pr.items.map(function (it, i) {
      var s = it.situacion;
      var p = it.pregunta;
      var recurso = "";
      if (s.recurso && s.recurso.tipo && s.recurso.tipo !== "ninguna") {
        recurso = '<div class="retro">' + bloques(s.recurso.contenido) + "</div>";
      }
      var claveItem = s.id + "|" + p.id;
      var opciones = letrasDePregunta(p).map(function (l) {
        var marcado = pr.respuestas[claveItem] === l;
        return '<label class="opcion"><input type="radio" name="r_' + i + '" value="' + l + '" data-item="' + esc(claveItem) + '"' + (marcado ? " checked" : "") + ">" +
          '<span class="letra">' + l + ".</span><span>" + mat(esc((p.opciones || {})[l] || "")) + "</span></label>";
      }).join("");
      return '<div class="item"><div class="flex"><span class="chip gris">Pregunta ' + (i + 1) + "</span>" +
        ((TAX.contextos || []).length ? '<span class="chip">' + esc(nombre("contextos", s.tipo_contexto)) + "</span>" : "") +
        '<span class="chip contorno">' + esc(nombre("categorias", p.categoria)) + "</span></div>" +
        '<div class="contexto">' + bloques(s.contexto) + "</div>" + htmlImagen(s) + recurso +
        '<div class="enunciado">' + esc(p.enunciado) + "</div>" + htmlImagenPregunta(p) +
        '<div class="opciones">' + opciones + "</div></div>";
    }).join("");

    var respondidas = Object.keys(pr.respuestas).length;
    return [
      '<div class="tarjeta" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center">',
      "<div><h2 style='margin:0'>Simulacro en curso · " + esc(nombrePrueba(pr.prueba || pruebaActiva)) +
      (pr.grado ? " · Grado " + esc(pr.grado) : "") +
      "</h2><p class='ayuda' style='margin:0'>" + pr.items.length + " preguntas · marcadas " + respondidas + "</p></div>",
      '<span class="crecer"></span>',
      '<button class="primario" id="finalizar-practica">Calificar</button>',
      '<button id="abandonar-practica">Abandonar</button>',
      "</div>",
      '<div class="mt16">' + items + "</div>",
      '<div class="tarjeta"><div class="fila-acciones"><button class="primario" id="finalizar-practica-2">Calificar simulacro</button>',
      '<button onclick="window.print()">Imprimir</button></div></div>'
    ].join("");
  }

  function vistaResultados(pr) {
    var aciertos = 0;
    var porCompetencia = {};
    var porEvidencia = {};
    (TAX.competencias || []).forEach(function (c) { porCompetencia[c.id] = { ok: 0, total: 0 }; });

    var detalle = pr.items.map(function (it, i) {
      var s = it.situacion;
      var p = it.pregunta;
      var claveItem = s.id + "|" + p.id;
      var respuesta = pr.respuestas[claveItem] || null;
      var correcta = respuesta === p.clave;
      if (correcta) aciertos++;
      var reg = porCompetencia[p.competencia] || { ok: 0, total: 0 };
      reg.total++;
      if (correcta) reg.ok++;
      porCompetencia[p.competencia] = reg;

      var regEv = porEvidencia[p.evidencia] || { ok: 0, total: 0 };
      regEv.total++;
      if (correcta) regEv.ok++;
      porEvidencia[p.evidencia] = regEv;

      var opciones = letrasDePregunta(p).map(function (l) {
        var clases = "opcion";
        if (l === p.clave) clases += " correcta";
        else if (l === respuesta) clases += " incorrecta";
        return '<div class="' + clases + '"><span class="letra">' + l + ".</span><span>" + mat(esc((p.opciones || {})[l] || "")) +
          (l === respuesta ? ' <span class="chip rojo">tu respuesta</span>' : "") +
          (l === p.clave ? ' <span class="chip verde">clave</span>' : "") + "</span></div>";
      }).join("");

      return '<div class="item" style="border-left-color:' + (correcta ? "var(--acento)" : "var(--rojo)") + '">' +
        '<div class="flex"><span class="chip ' + (correcta ? "verde" : "rojo") + '">' + (correcta ? "Correcta" : "Incorrecta") + "</span>" +
        '<span class="chip gris">Pregunta ' + (i + 1) + "</span>" + insigniaCompetencia(p.competencia) +
        '<span class="chip contorno">' + esc(p.evidencia) + "</span></div>" +
        '<div class="contexto">' + bloques(s.contexto) + "</div>" + htmlImagen(s) +
        '<div class="enunciado">' + esc(p.enunciado) + "</div>" + htmlImagenPregunta(p) +
        '<div class="opciones">' + opciones + "</div>" +
        '<div class="retro"><b>Justificación:</b> ' + esc(p.justificacion) + "</div></div>";
    }).join("");

    var porcentaje = pr.items.length ? Math.round((aciertos * 100) / pr.items.length) : 0;
    var barras = (TAX.competencias || []).map(function (c) {
      var r = porCompetencia[c.id] || { ok: 0, total: 0 };
      var pct = r.total ? Math.round((r.ok * 100) / r.total) : 0;
      return '<div class="mt8"><div class="flex"><strong style="font-size:13px">' + esc(c.nombre) + "</strong>" +
        '<span class="crecer"></span><span class="silencio">' + r.ok + "/" + r.total + " · " + pct + " %</span></div>" +
        '<div class="barra ' + (pct >= 60 ? "ok" : "bajo") + '"><span style="width:' + pct + '%"></span></div></div>';
    }).join("");

    var barrasEvidencia = Object.keys(porEvidencia).sort().map(function (k) {
      var r = porEvidencia[k];
      var pct = r.total ? Math.round((r.ok * 100) / r.total) : 0;
      return '<div class="mt8" title="' + esc(evidenciaTexto(k)) + '"><div class="flex"><strong style="font-size:13px">Evidencia ' + esc(k) + "</strong>" +
        '<span class="crecer"></span><span class="silencio">' + r.ok + "/" + r.total + " · " + pct + " %</span></div>" +
        '<div class="barra ' + (pct >= 60 ? "ok" : "bajo") + '"><span style="width:' + pct + '%"></span></div></div>';
    }).join("");

    return [
      '<div class="tarjeta"><div class="flex"><h2 style="margin:0">Resultados · ' + esc(nombrePrueba(pr.prueba || pruebaActiva)) +
      (pr.grado ? " · Grado " + esc(pr.grado) : "") + '</h2><span class="crecer"></span>',
      '<span class="chip ' + (porcentaje >= 60 ? "verde" : "ambar") + '">' + aciertos + " de " + pr.items.length + " · " + porcentaje + " %</span></div>",
      '<div class="rejilla cols-3 mt16">', metrica(aciertos, "Aciertos"), metrica(pr.items.length - aciertos, "Errores"), metrica(porcentaje + " %", "Puntaje"),
      "</div>", '<h3>Desempeño por competencia</h3>', barras,
      (barrasEvidencia ? '<h3>Desempeño por evidencia</h3>' + barrasEvidencia : ""),
      '<div class="fila-acciones"><button class="primario" id="nueva-practica">Nuevo simulacro</button>',
      '<button onclick="window.print()">Imprimir resultados</button><a class="boton" href="#/banco">Ir al banco</a></div></div>',
      '<h2 class="mt16">Revisión pregunta por pregunta</h2>', detalle
    ].join("");
  }

  /* ---------------- vista: taxonomía ---------------- */

  function vistaTaxonomia() {
    var competencias = (TAX.competencias || []).map(function (c) {
      var af = (c.afirmaciones || []).map(function (a) {
        var ev = (a.evidencias || []).map(function (e) {
          return '<li><span class="chip contorno">' + esc(e.id) + "</span> " + esc(e.texto) + "</li>";
        }).join("");
        return "<h3>Afirmación " + esc(a.id) + "</h3><p>" + esc(a.texto) + '</p><ul class="lista-avisos">' + ev + "</ul>";
      }).join("");
      return '<div class="tarjeta"><h2>' + esc(c.nombre) + " " + (c.porcentaje != null ? '<span class="chip">' + c.porcentaje + " % de la prueba</span>" : "") + "</h2>" +
        '<p class="ayuda">' + esc(c.descripcion) + "</p>" + af + "</div>";
    }).join("");

    var categorias = (TAX.categorias || []).map(function (c) {
      var items = (c.genericos || c.no_genericos)
        ? null
        : (c.items || []);
      var cuerpo = items
        ? '<ul class="lista-avisos">' + items.map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>"
        : "<h3>Contenidos genéricos</h3><ul class=\"lista-avisos\">" +
          (c.genericos || []).map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>" +
          "<h3>Contenidos no genéricos</h3><ul class=\"lista-avisos\">" +
          (c.no_genericos || []).map(function (g) { return "<li>" + esc(g) + "</li>"; }).join("") + "</ul>";
      return '<div class="tarjeta"><h2>' + esc(c.nombre) + "</h2>" +
        (c.descripcion ? '<p class="ayuda">' + esc(c.descripcion) + "</p>" : "") + cuerpo + "</div>";
    }).join("");

    var contextos = (TAX.contextos || []).map(function (c) {
      return '<div class="tarjeta"><h3 style="margin-top:0">' + esc(c.nombre) + "</h3><p class=\"ayuda\">" + esc(c.descripcion) + "</p></div>";
    }).join("");

    var reglas = (TAX.reglas_calidad || []).map(function (r) {
      return '<tr><td class="mono">' + esc(r.id) + "</td><td>" + '<span class="chip ' + (r.nivel === "error" ? "rojo" : "ambar") + '">' + esc(r.nivel) + "</span></td><td>" + esc(r.texto) + "</td></tr>";
    }).join("");

    var pruebaObj = taxDe(pruebaActiva) || {};
    var estructura = pruebaObj.estructura || {};
    var selectorPrueba = '<select id="t-prueba" style="width:auto">' +
      (TX ? TX.pruebas().map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === pruebaActiva ? " selected" : "") + ">" + esc(p.nombre) + "</option>";
      }).join("") : "") + "</select>";

    return [
      '<div class="tarjeta"><div class="flex"><h2 style="margin:0">Taxonomía ICFES</h2><span class="crecer"></span>' + selectorPrueba + "</div>",
      '<p class="ayuda">' + esc(pruebaObj.descripcion || "") + "</p>",
      '<p class="ayuda">' + esc(TAXDATA.fuente || "") + " · " + esc(TAXDATA.marco || "") + "</p>",
      '<div class="rejilla cols-4 mt16">',
      metrica(pruebaObj.preguntas || "—", "Preguntas de la prueba"),
      metrica(pruebaObj.sesiones || estructura.tiempo_por_sesion || "—", "Sesiones"),
      metrica((TAX.competencias || []).length, "Competencias"),
      metrica((TAX.categorias || []).length || "—", TAX.categoriasEtiqueta || "Ejes"),
      "</div></div>",
      competencias || "",
      categorias,
      (TAX.contextos || []).length ? '<h2 class="mt16">Situaciones o contextos</h2><div class="rejilla cols-2">' + contextos + "</div>" : "",
      '<div class="tarjeta mt16"><h2>Reglas de calidad verificadas por la plataforma</h2>',
      '<div class="desplazable"><table class="tabla"><thead><tr><th>ID</th><th>Nivel</th><th>Regla</th></tr></thead><tbody>' + reglas + "</tbody></table></div></div>"
    ].join("");
  }

  /* ---------------- nube (Supabase) ---------------- */

  function tarjetaNube() {
    var n = window.Saber11Nube;
    if (!n || !n.configurado()) {
      return '<div class="tarjeta"><h2>Base de datos en la nube (Supabase)</h2>' +
        aviso("advertencia", "No se encontró la configuración del cliente (supabase/config-cliente.js).") + "</div>";
    }
    var ses = n.sesionActual ? n.sesionActual() : null;
    var activo = ALM.modoPreferido() === "nube";
    var cfg = window.SABER11_SUPABASE || {};
    var estadoSesion = ses && ses.autenticado
      ? '<span class="chip verde">sesión: ' + esc(ses.correo || ses.uid) + "</span>" +
        (ses.rol ? '<span class="chip azul">rol: ' + esc(ses.rol) + "</span>" : '<span class="chip ambar">sin perfil asignado</span>')
      : '<span class="chip gris">sin sesión</span>';
    var formulario = ses && ses.autenticado ? "" :
      '<div class="rejilla cols-3 mt8">' +
      '<div><label for="n-correo">Correo</label><input type="text" id="n-correo" placeholder="docente@colegio.edu.co" autocomplete="username"></div>' +
      '<div><label for="n-clave">Contraseña</label><input type="password" id="n-clave" placeholder="mínimo 6 caracteres" autocomplete="current-password"></div>' +
      '<div><label for="n-nombre">Nombre (al crear cuenta)</label><input type="text" id="n-nombre" placeholder="Nombre y apellidos"></div>' +
      "</div>" +
      '<div class="fila-acciones"><button class="primario" id="n-entrar">Entrar</button>' +
      '<button id="n-crear">Crear cuenta</button></div>';
    return '<div class="tarjeta"><h2>Base de datos en la nube (Supabase)</h2>' +
      '<p class="ayuda">Proyecto <span class="mono">' + esc(cfg.ref || "") + "</span> · " + esc(cfg.region || "") + " · " + estadoSesion + "</p>" +
      formulario +
      (ses && ses.autenticado ? '<div class="fila-acciones"><button id="n-salir">Cerrar sesión</button></div>' : "") +
      '<hr>' +
      '<div class="flex"><label for="n-modo" style="margin:0">Dónde se guarda el banco</label>' +
      '<select id="n-modo" style="width:auto">' +
      '<option value="local"' + (!activo ? " selected" : "") + ">este equipo (JSON local)</option>" +
      '<option value="nube"' + (activo ? " selected" : "") + ">Supabase (nube)</option></select>" +
      (activo ? '<span class="chip verde">usando Supabase</span>' : '<span class="chip gris">usando JSON local</span>') +
      "</div>" +
      '<div class="fila-acciones"><button id="n-subir">Subir banco local a la nube</button>' +
      '<button id="n-traer">Traer banco de la nube</button></div>' +
      '<p class="ayuda">«Subir» copia las situaciones de este equipo a Supabase sin borrar lo que ya está allá. «Traer» reemplaza el banco de este equipo con el de la nube (el servidor deja respaldo antes de escribir).</p>' +
      "</div>";
  }

  function conectarNube() {
    var n = window.Saber11Nube;
    if (!n || !n.configurado()) return;
    var ses = n.sesionActual ? n.sesionActual() : null;
    var autenticado = !!(ses && ses.autenticado);

    if (el("n-entrar")) {
      el("n-entrar").addEventListener("click", function () {
        var correo = el("n-correo").value.trim();
        var clave = el("n-clave").value;
        if (!correo || !clave) { window.alert("Escribe correo y contraseña."); return; }
        n.iniciarSesion(correo, clave).then(function (s) {
          flash = { tipo: "ok", texto: "Sesión iniciada como " + esc(s.correo || s.uid) + ". Activa «Supabase (nube)» para usar la base de datos en la nube." };
          render();
        }).catch(function (e) {
          flash = { tipo: "error", texto: "No se pudo entrar: " + esc(e.message || e) };
          render();
        });
      });
    }

    if (el("n-crear")) {
      el("n-crear").addEventListener("click", function () {
        var correo = el("n-correo").value.trim();
        var clave = el("n-clave").value;
        var nombre = el("n-nombre").value.trim();
        if (!correo || !clave) { window.alert("Escribe correo y contraseña para crear la cuenta."); return; }
        if (clave.length < 6) { window.alert("La contraseña debe tener al menos 6 caracteres."); return; }
        n.registrar(correo, clave, nombre).then(function (r) {
          flash = r.requiereConfirmacion
            ? { tipo: "advertencia", texto: "Cuenta creada. Revisa el correo para confirmarla y luego entra." }
            : { tipo: "ok", texto: "Cuenta creada y sesión iniciada como " + esc(correo) + "." };
          render();
        }).catch(function (e) {
          flash = { tipo: "error", texto: "No se pudo crear la cuenta: " + esc(e.message || e) };
          render();
        });
      });
    }

    if (el("n-salir")) {
      el("n-salir").addEventListener("click", function () {
        n.cerrarSesion().then(function () {
          ALM.fijarModoNube(false);
          flash = { tipo: "info", texto: "Sesión cerrada. El banco vuelve al almacenamiento local." };
          render();
        });
      });
    }

    if (el("n-modo")) {
      el("n-modo").addEventListener("change", function () {
        var quiereNube = el("n-modo").value === "nube";
        if (quiereNube && !autenticado) {
          window.alert("Inicia sesión en la nube antes de activar ese almacenamiento.");
          render();
          return;
        }
        ALM.fijarModoNube(quiereNube);
        recargar(quiereNube ? "Ahora el banco se guarda en Supabase." : "Ahora el banco se guarda en el JSON local.");
      });
    }

    if (el("n-subir")) {
      el("n-subir").addEventListener("click", function () {
        if (!autenticado) { window.alert("Inicia sesión en la nube primero."); return; }
        if (!window.confirm("¿Subir el banco de este equipo a Supabase? Se crearán o actualizarán las situaciones existentes.")) return;
        var preferido = ALM.modoPreferido();
        ALM.fijarModoNube(false);
        ALM.cargarBanco().then(function (local) {
          return n.guardarBanco(local);
        }).then(function (r) {
          ALM.fijarModoNube(preferido === "nube");
          flash = {
            tipo: r.ok ? "ok" : "advertencia",
            texto: "Subidas " + r.subidas + " situaciones a Supabase." + (r.fallos.length ? " Fallos: " + esc(r.fallos.slice(0, 3).join(" | ")) : "")
          };
          render();
        }).catch(function (e) {
          ALM.fijarModoNube(preferido === "nube");
          flash = { tipo: "error", texto: "No se pudo subir: " + esc(e.message || e) };
          render();
        });
      });
    }

    if (el("n-traer")) {
      el("n-traer").addEventListener("click", function () {
        if (!autenticado) { window.alert("Inicia sesión en la nube primero."); return; }
        if (!window.confirm("¿Reemplazar el banco de este equipo con el de Supabase?")) return;
        var preferido = ALM.modoPreferido();
        n.cargarBanco().then(function (nube) {
          ALM.fijarModoNube(false);
          return ALM.guardarBanco(nube).then(function () {
            ALM.fijarModoNube(preferido === "nube");
            return nube;
          });
        }).then(function (nube) {
          flash = { tipo: "ok", texto: "Banco traído de la nube: " + (nube.situaciones || []).length + " situaciones." };
          render();
        }).catch(function (e) {
          ALM.fijarModoNube(preferido === "nube");
          flash = { tipo: "error", texto: "No se pudo traer: " + esc(e.message || e) };
          render();
        });
      });
    }
  }

  /* ---------------- vista: ajustes ---------------- */

  function vistaAjustes() {
    var cov = coberturaDe(pruebaActiva);
    return [
      tarjetaNube(),
      '<div class="tarjeta"><h2>Almacenamiento</h2>',
      "<p>Modo actual: <b>" + esc(ALM.modoAlmacen()) + "</b>. " +
      (ALM.modoAlmacen() === "nube"
        ? "El banco se lee y se escribe en <span class='mono'>Supabase</span>; tu equipo solo actúa como cliente."
        : ALM.modoAlmacen() === "servidor"
          ? "El banco se guarda en <span class='mono'>datos/banco.json</span> con respaldos automáticos."
          : "El banco se guarda en este navegador (localStorage). Para trabajar en red y con respaldos, inicia <span class='mono'>python3 servidor.py</span> y abre la URL que muestra la consola.") + "</p>",
      '<div class="rejilla cols-4 mt16">', metrica(cov.situaciones, "Situaciones"), metrica(cov.total, "Preguntas"),
      metrica(cov.errores, "Errores"), metrica(cov.advertencias, "Advertencias"), "</div></div>",

      '<div class="tarjeta"><h2>Respaldo y transferencia</h2>',
      '<div class="fila-acciones">',
      '<button id="exportar-json">Exportar banco (JSON)</button>',
      '<button id="exportar-csv">Exportar banco (CSV)</button>',
      '<label class="boton" for="archivo-json">Importar JSON</label><input type="file" id="archivo-json" accept=".json,application/json" class="oculto">',
      '<label class="boton" for="archivo-csv">Importar CSV</label><input type="file" id="archivo-csv" accept=".csv,text/csv" class="oculto">',
      '<button class="peligro" id="reiniciar-banco">Reiniciar banco</button>',
      "</div>",
      '<p class="ayuda">La importación agrega o reemplaza situaciones por id. La exportación CSV genera una fila por pregunta, liste para trabajar en hoja de cálculo.</p>',
      '<div id="zona-importacion"></div>',
      '<h3>Columnas del CSV</h3><p class="mono" style="word-break:break-all">' + esc(ALM.COLUMNAS.join(", ")) + "</p>",
      '<p class="ayuda">Plantilla descargable: <a href="datos/plantilla-docente.csv">datos/plantilla-docente.csv</a></p></div>',

      '<div class="tarjeta"><h2>Documentación</h2>',
      '<ul class="lista-avisos"><li><a href="doc/guia-docente.md">Guía del docente</a></li>',
      '<li><a href="datos/taxonomia.json">Taxonomía ICFES (JSON)</a></li>',
      '<li><a href="datos/banco.json">Banco (JSON)</a></li></ul></div>'
    ].join("");
  }

  /* ---------------- eventos ---------------- */

  function conectarEventos(vista) {
    if (vista === "panel") {
      document.querySelectorAll("[data-prueba-panel]").forEach(function (enlace) {
        enlace.addEventListener("click", function (ev) {
          ev.preventDefault();
          fijarPrueba(enlace.getAttribute("data-prueba-panel"));
          render();
        });
      });
    }

    if (vista === "taxonomia") {
      var selTax = el("t-prueba");
      if (selTax) selTax.addEventListener("change", function () {
        fijarPrueba(selTax.value);
        render();
      });
    }

    if (vista === "banco") {
      Array.prototype.forEach.call(document.querySelectorAll("[data-filtro]"), function (control) {
        var nombreFiltro = control.getAttribute("data-filtro");
        var evento = control.tagName === "INPUT" ? "input" : "change";
        control.addEventListener(evento, function () {
          estado.filtros[nombreFiltro] = control.value;
          var foco = document.activeElement && document.activeElement.id;
          render();
          if (foco) {
            var nuevo = el(foco);
            if (nuevo && nuevo.focus) nuevo.focus();
          }
        });
      });

      el("nueva-situacion").addEventListener("click", function () {
        if (!confirmarDescarte()) return;
        estado.editor = null;
        ir("#/editor");
      });
      el("limpiar-filtros").addEventListener("click", function () {
        estado.filtros = { texto: "", prueba: "", grado: "", competencia: "", categoria: "", contexto: "", evidencia: "", estado: "" };
        render();
      });

      document.querySelectorAll("[data-ver]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-ver");
          estado.panelAbierto[id] = !estado.panelAbierto[id];
          render();
        });
      });
      document.querySelectorAll("[data-editar]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (!confirmarDescarte()) return;
          estado.editor = null;
          estado.editorSucio = false;
          ir("#/editor/" + b.getAttribute("data-editar"));
        });
      });
      document.querySelectorAll("[data-clonar]").forEach(function (b) {
        b.addEventListener("click", function () {
          var original = estado.banco.situaciones.filter(function (s) { return s.id === b.getAttribute("data-clonar"); })[0];
          if (!original) return;
          var copia = JSON.parse(JSON.stringify(original));
          copia.id = nuevoId();
          copia.titulo = original.titulo + " (copia)";
          copia.estado = "borrador";
          copia.creado = ahora();
          copia.actualizado = ahora();
          ALM.guardarSituacion(copia).then(function () { return recargar("Situación clonada como " + copia.id + "."); });
        });
      });
      document.querySelectorAll("[data-eliminar]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.getAttribute("data-eliminar");
          if (!window.confirm("¿Eliminar la situación " + id + "? Esta acción no se puede deshacer.")) return;
          ALM.eliminarSituacion(id).then(function () {
            delete estado.panelAbierto[id];
            return recargar("Situación eliminada.");
          });
        });
      });
    }

    if (vista === "editor") { if (estado.editor) conectarEditor(); }

    if (vista === "practica") {
      var selPrueba = el("p-prueba");
      if (selPrueba) selPrueba.addEventListener("change", function () {
        fijarPrueba(selPrueba.value);
        render();
      });
      var selGrado = el("p-grado");
      if (selGrado) selGrado.addEventListener("change", function () {
        /* el grado filtra el pool al iniciar: no hace falta re-renderizar */
      });
      var iniciar = el("iniciar-practica");
      if (iniciar) iniciar.addEventListener("click", generarPractica);
      ["finalizar-practica", "finalizar-practica-2"].forEach(function (id) {
        var b = el(id);
        if (b) b.addEventListener("click", function () {
          if (!estado.practica) return;
          var faltan = estado.practica.items.length - Object.keys(estado.practica.respuestas).length;
          if (faltan > 0 && !window.confirm("Quedan " + faltan + " preguntas sin responder. ¿Calificar de todos modos?")) return;
          estado.practica.finalizado = true;
          render();
        });
      });
      var abandonar = el("abandonar-practica");
      if (abandonar) abandonar.addEventListener("click", function () {
        if (!window.confirm("¿Abandonar el simulacro? Se perderán las respuestas.")) return;
        estado.practica = null;
        render();
      });
      document.querySelectorAll("input[data-item]").forEach(function (radio) {
        radio.addEventListener("change", function () {
          estado.practica.respuestas[radio.getAttribute("data-item")] = radio.value;
          var p = document.querySelector(".tarjeta p.ayuda");
          if (p) p.textContent = estado.practica.items.length + " preguntas · marcadas " + Object.keys(estado.practica.respuestas).length;
        });
      });
      var nueva = el("nueva-practica");
      if (nueva) nueva.addEventListener("click", function () { estado.practica = null; render(); });
    }

    if (vista === "ajustes") {
      el("exportar-json").addEventListener("click", function () {
        descargar("banco-saber11-matematicas.json", ALM.exportarJSON(estado.banco), "application/json");
      });
      el("exportar-csv").addEventListener("click", function () {
        descargar("banco-saber11-matematicas.csv", ALM.exportarCSV(estado.banco), "text/csv");
      });
      el("archivo-json").addEventListener("change", function (ev) { leerArchivo(ev, "json"); });
      el("archivo-csv").addEventListener("change", function (ev) { leerArchivo(ev, "csv"); });
      el("reiniciar-banco").addEventListener("click", function () {
        if (!window.confirm("¿Reiniciar el banco a su estado inicial? Se perderán los cambios locales.")) return;
        var base = ALM.semilla();
        ALM.guardarBanco(base).then(function () { return recargar("Banco reiniciado con la semilla."); });
      });
      conectarNube();
    }
  }

  function leerArchivo(ev, tipo) {
    var archivo = ev.target.files && ev.target.files[0];
    if (!archivo) return;
    var lector = new FileReader();
    lector.onload = function () {
      var resultado = tipo === "json"
        ? ALM.importarJSON(String(lector.result), estado.banco)
        : ALM.importarCSV(String(lector.result), estado.banco);
      var zona = el("zona-importacion");
      if (!resultado.ok) {
        zona.innerHTML = listaAvisos(resultado.errores.length ? resultado.errores : ["No se importó ningún registro."], "error");
        return;
      }
      ALM.guardarBanco(resultado.banco).then(function () {
        estado.banco = resultado.banco;
        estado.practica = null;
        flash = {
          tipo: resultado.errores.length ? "advertencia" : "ok",
          texto: "Importación completada: " + resultado.importadas + " situaciones." +
            (resultado.errores.length ? listaAvisos(resultado.errores, "advertencia") : "")
        };
        render();
      });
    };
    lector.readAsText(archivo, "UTF-8");
    ev.target.value = "";
  }

  function recargar(mensaje) {
    return ALM.cargarBanco().then(function (banco) {
      estado.banco = banco;
      estado.practica = null;
      estado.editor = null;
      estado.editorSucio = false;
      if (mensaje) flash = { tipo: "ok", texto: esc(mensaje) };
      render();
    });
  }

  /* ---------------- editor: interacción ---------------- */

  function fijarRuta(objeto, ruta, valor) {
    var partes = ruta.split(".");
    var actual = objeto;
    for (var i = 0; i < partes.length - 1; i++) {
      var clave = partes[i];
      if (actual[clave] == null || typeof actual[clave] !== "object") actual[clave] = {};
      actual = actual[clave];
    }
    actual[partes[partes.length - 1]] = valor;
  }

  function conectarEditor() {
    var s = estado.editor;
    if (!s) return;
    s.institucion = INSTITUCION;
    s.licencia = s.licencia || (window.SABER11_CONFIG && window.SABER11_CONFIG.licenciaPorDefecto) || "CC BY-NC-SA 4.0";

    var entradaImagen = el("e-imagen");
    if (entradaImagen) {
      entradaImagen.addEventListener("change", function () {
        var archivo = entradaImagen.files && entradaImagen.files[0];
        entradaImagen.value = "";
        if (!archivo) return;
        if (!/^image\//.test(archivo.type)) {
          window.alert("El archivo debe ser una imagen (PNG, JPG, WebP, GIF o SVG).");
          return;
        }
        if (archivo.size > 25 * 1024 * 1024) {
          window.alert("La imagen original pesa " + Math.round(archivo.size / 1024 / 1024) + " MB y el máximo de entrada es 25 MB.");
          return;
        }
        var compresor = window.Saber11Imagen;
        if (!compresor) {
          window.alert("No se cargó el compresor de imágenes (assets/js/imagen.js).");
          return;
        }
        var perfil = (el("e-imagen-perfil") && el("e-imagen-perfil").value) || "equilibrada";
        compresor.comprimir(archivo, perfil).then(function (r) {
          if (!r || !r.datos) return;
          s.imagen = {
            nombre: r.nombre || archivo.name,
            tipo: r.tipo || archivo.type,
            datos: r.datos,
            pie: (s.imagen && s.imagen.pie) || "",
            bytesOriginal: r.bytesOriginal,
            bytesFinal: r.bytesFinal,
            comprimido: !!r.comprimido,
            ancho: r.ancho,
            alto: r.alto,
            perfil: r.perfil || perfil
          };
          var marcas = s.representacion || [];
          if (marcas.indexOf("figura") === -1 && marcas.indexOf("grafica") === -1) s.representacion = marcas.concat(["figura"]);
          estado.editorSucio = true;
          render();
        }).catch(function (e) {
          window.alert("No se pudo procesar la imagen: " + (e && e.message ? e.message : e));
        });
      });
    }

    document.querySelectorAll("[data-imagen-perfil]").forEach(function (control) {
      control.addEventListener("change", function () {
        if (!s.imagen) return;
        s.imagen.perfil = control.value;
        estado.editorSucio = true;
      });
    });

    var quitarImagen = el("quitar-imagen");
    if (quitarImagen) {
      quitarImagen.addEventListener("click", function () {
        s.imagen = null;
        estado.editorSucio = true;
        render();
      });
    }

    document.querySelectorAll("[data-imagen]").forEach(function (control) {
      control.addEventListener("input", function () {
        if (!s.imagen) s.imagen = { nombre: "", tipo: "", datos: "", pie: "" };
        s.imagen[control.getAttribute("data-imagen")] = control.value;
        estado.editorSucio = true;
      });
    });

    document.querySelectorAll("[data-imagen-pregunta-archivo]").forEach(function (control) {
      control.addEventListener("change", function () {
        var i = Number(control.getAttribute("data-imagen-pregunta-archivo"));
        var archivo = control.files && control.files[0];
        control.value = "";
        if (!archivo || !s.preguntas[i]) return;
        if (!/^image\//.test(archivo.type)) {
          window.alert("El archivo debe ser una imagen (PNG, JPG, WebP, GIF o SVG).");
          return;
        }
        if (archivo.size > 25 * 1024 * 1024) {
          window.alert("La imagen original supera el máximo de 25 MB.");
          return;
        }
        var compresor = window.Saber11Imagen;
        if (!compresor) {
          window.alert("No se cargó el compresor de imágenes (assets/js/imagen.js).");
          return;
        }
        compresor.comprimir(archivo, "equilibrada").then(function (r) {
          if (!r || !r.datos) return;
          var p = s.preguntas[i];
          p.imagen = {
            nombre: r.nombre || archivo.name,
            tipo: r.tipo || archivo.type,
            datos: r.datos,
            pie: (p.imagen && p.imagen.pie) || "",
            bytesOriginal: r.bytesOriginal,
            bytesFinal: r.bytesFinal,
            comprimido: !!r.comprimido,
            ancho: r.ancho,
            alto: r.alto,
            perfil: r.perfil || "equilibrada"
          };
          var marcas = s.representacion || [];
          if (marcas.indexOf("figura") === -1 && marcas.indexOf("grafica") === -1) s.representacion = marcas.concat(["figura"]);
          estado.editorSucio = true;
          render();
        }).catch(function (e) {
          window.alert("No se pudo procesar la imagen: " + ((e && e.message) || e));
        });
      });
    });

    document.querySelectorAll("[data-imagen-pregunta-pie]").forEach(function (control) {
      control.addEventListener("input", function () {
        var i = Number(control.getAttribute("data-imagen-pregunta-pie"));
        var p = s.preguntas[i];
        if (!p || !p.imagen) return;
        p.imagen.pie = control.value;
        estado.editorSucio = true;
      });
    });

    document.querySelectorAll("[data-quitar-imagen-pregunta]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        var i = Number(boton.getAttribute("data-quitar-imagen-pregunta"));
        if (!s.preguntas[i]) return;
        s.preguntas[i].imagen = null;
        estado.editorSucio = true;
        render();
      });
    });

    document.querySelectorAll("[data-ruta]").forEach(function (control) {
      control.addEventListener("input", function () {
        fijarRuta(s, control.getAttribute("data-ruta"), control.value);
      });
      control.addEventListener("change", function () {
        var ruta = control.getAttribute("data-ruta");
        fijarRuta(s, ruta, control.value);
        if (ruta === "prueba") {
          /* Al cambiar la prueba se reinician las etiquetas de cada pregunta */
          fijarPrueba(control.value);
          var yaGuardada = (estado.banco.situaciones || []).some(function (x) { return x.id === s.id; });
          if (!yaGuardada) s.id = nuevoId(control.value);
          var compe = (TAX.competencias || [])[0] || {};
          var cat = (TAX.categorias || [])[0] || {};
          (s.preguntas || []).forEach(function (p) {
            var base = preguntaVacia(p.id, control.value, compe, cat);
            p.prueba = control.value;
            p.competencia = base.competencia;
            p.afirmacion = base.afirmacion;
            p.evidencia = base.evidencia;
            p.categoria = base.categoria;
            p.tipo_contenido = base.tipo_contenido;
            p.contenido = "";
          });
          estado.editorSucio = true;
          render();
        }
      });
    });

    document.querySelectorAll("[data-rep]").forEach(function (casilla) {
      casilla.addEventListener("change", function () {
        var valor = casilla.getAttribute("data-rep");
        var lista = s.representacion || [];
        if (casilla.checked && lista.indexOf(valor) === -1) lista.push(valor);
        if (!casilla.checked) lista = lista.filter(function (x) { return x !== valor; });
        s.representacion = lista;
      });
    });

    document.querySelectorAll("[data-recurso]").forEach(function (control) {
      var evento = control.tagName === "SELECT" ? "change" : "input";
      control.addEventListener(evento, function () {
        var campo = control.getAttribute("data-recurso");
        if (!s.recurso) s.recurso = { tipo: "ninguna", contenido: "", pie: "" };
        s.recurso[campo] = control.value;
        if (campo === "tipo" && control.value === "ninguna") s.recurso = null;
      });
    });

    document.querySelectorAll("[data-ruta-pregunta]").forEach(function (control) {
      var indice = Number(control.getAttribute("data-i"));
      var ruta = control.getAttribute("data-ruta-pregunta");
      var evento = control.tagName === "SELECT" || control.getAttribute("type") === "number" ? "change" : "input";
      control.addEventListener(evento, function () {
        var p = s.preguntas[indice];
        var valor = control.value;
        if (ruta === "tiempo_estimado") valor = Number(valor);
        if (ruta.indexOf("opciones.") === 0) {
          p.opciones = p.opciones || {};
          p.opciones[ruta.split(".")[1]] = valor;
          return;
        }
        fijarRuta(p, ruta, valor);
        if (ruta === "competencia" || ruta === "categoria" || ruta === "tipo_contenido" || ruta === "clave" || ruta === "evidencia") {
          if (ruta === "competencia") {
            var primera = (TAX.competencias.filter(function (c) { return c.id === valor; })[0] || {}).afirmaciones;
            if (primera && primera[0]) {
              p.afirmacion = primera[0].id;
              p.evidencia = (primera[0].evidencias || [])[0] ? primera[0].evidencias[0].id : p.evidencia;
            }
          }
          if (ruta === "categoria" || ruta === "tipo_contenido") {
            var cat = (TAX.categorias || []).filter(function (c) { return c.id === p.categoria; })[0];
            var lista = cat ? (p.tipo_contenido === "no_generico" ? cat.no_genericos : cat.genericos) : [];
            if (lista.indexOf(p.contenido) === -1) p.contenido = "";
          }
          if (ruta === "clave") {
            if (p.distractores && p.distractores[p.clave]) delete p.distractores[p.clave];
          }
          var posicion = document.activeElement ? document.activeElement.getAttribute("data-i") : null;
          render();
          if (posicion !== null) {
            var sel = document.querySelector('[data-ruta-pregunta="' + ruta + '"][data-i="' + posicion + '"]');
            if (sel && sel.focus) sel.focus();
          }
        }
      });
    });

    document.querySelectorAll("[data-distractor]").forEach(function (control) {
      var indice = Number(control.getAttribute("data-i"));
      var letra = control.getAttribute("data-distractor");
      control.addEventListener("input", function () {
        var p = s.preguntas[indice];
        p.distractores = p.distractores || {};
        if (control.value.trim()) p.distractores[letra] = control.value;
        else delete p.distractores[letra];
      });
    });

    document.querySelectorAll("[data-quitar-pregunta]").forEach(function (boton) {
      boton.addEventListener("click", function () {
        var indice = Number(boton.getAttribute("data-quitar-pregunta"));
        if (s.preguntas.length === 1) { window.alert("La situación debe conservar al menos una pregunta."); return; }
        s.preguntas.splice(indice, 1);
        render();
      });
    });

    el("agregar-pregunta").addEventListener("click", function () {
      var maximo = 0;
      (s.preguntas || []).forEach(function (p) {
        var m = /^p(\d+)$/.exec(String(p.id || ""));
        if (m) maximo = Math.max(maximo, Number(m[1]));
      });
      s.preguntas.push(preguntaVacia("p" + String(maximo + 1).padStart(2, "0")));
      render();
    });

    el("validar-situacion").addEventListener("click", function () {
      var r = VAL.validarSituacion(s, taxDe(s.prueba) || TAX);
      var zona = el("resultado-validacion");
      zona.innerHTML =
        (r.errores.length ? listaAvisos(r.errores, "error") : aviso("ok", "Sin errores: la situación cumple las reglas verificables.")) +
        (r.advertencias.length ? listaAvisos(r.advertencias, "advertencia") : "");
      zona.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    el("guardar-situacion").addEventListener("click", function () {
      s.institucion = INSTITUCION;
      var r = VAL.validarSituacion(s, taxDe(s.prueba) || TAX);
      var zona = el("resultado-validacion");
      zona.innerHTML =
        (r.errores.length ? listaAvisos(r.errores, "error") : "") +
        (r.advertencias.length ? listaAvisos(r.advertencias, "advertencia") : "");
      if (r.errores.length) {
        zona.innerHTML = aviso("error", "No se guardó: corrige los errores señalados.") + zona.innerHTML;
        zona.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      ALM.guardarSituacion(s).then(function (res) {
        if (!res.ok) {
          zona.innerHTML = aviso("error", "Error al guardar: " + esc(res.error || "desconocido"));
          return;
        }
        estado.editor = null;
        if (location.hash !== "#/editor/" + encodeURIComponent(res.situacion.id)) {
          location.hash = "#/editor/" + encodeURIComponent(res.situacion.id);
        }
        return recargar("Situación " + res.situacion.id + " guardada (" + res.modo + ")." +
          (res.avisoRevision ? " Se devolvió a revisión porque estaba publicada: solo coordinación puede publicar." : ""));
      }).catch(function (e) {
        var zonaError = el("resultado-validacion");
        if (zonaError) {
          zonaError.innerHTML = aviso("error", "No se pudo guardar: " + esc((e && e.message) || e)) + zonaError.innerHTML;
          zonaError.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          window.alert("No se pudo guardar: " + ((e && e.message) || e));
        }
      });
    });

    var eliminar = el("eliminar-situacion");
    if (eliminar) eliminar.addEventListener("click", function () {
      if (!window.confirm("¿Eliminar la situación " + s.id + "?")) return;
      ALM.eliminarSituacion(s.id).then(function () {
        estado.editor = null;
        estado.banco.situaciones = estado.banco.situaciones.filter(function (x) { return x.id !== s.id; });
        ir("#/banco");
        recargar();
      });
    });
  }

  /* ---------------- arranque ---------------- */

  var arrancado = false;

  function iniciar() {
    if (arrancado) return;
    arrancado = true;
    /* La nube se restaura en paralelo: si no hay red, el banco local abre igual. */
    var restaurar = (window.Saber11Nube && window.Saber11Nube.restaurarSesion)
      ? window.Saber11Nube.restaurarSesion().catch(function () { return null; })
      : Promise.resolve(null);
    restaurar.then(function () {
      if (location.hash.indexOf("#/ajustes") === 0) render();
    });
    Promise.resolve()
      .then(function () { return ALM.detectarModo(); })
      .then(function () { return ALM.cargarBanco(); })
      .then(function (banco) {
        estado.banco = banco;
        el("cargando").classList.add("oculto");
        render();
      })
      .catch(function (e) {
        el("cargando").innerHTML = aviso("error", "No fue posible cargar el banco: " + esc(e.message) + ".");
      });
  }

  window.addEventListener("hashchange", render);
  document.addEventListener("DOMContentLoaded", iniciar);
  if (document.readyState !== "loading") iniciar();
})();
