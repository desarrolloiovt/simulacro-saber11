/* imagen.js — compresión de imágenes en el navegador (ventana.Saber11Imagen)
   Reduce peso antes de guardar la imagen dentro del banco: escala el lado mayor y
   recodifica a WebP (o JPEG si el navegador no lo soporta). Si el resultado pesa
   más que el original, se conserva el original. */
window.Saber11Imagen = (function () {
  "use strict";

  var PERFILES = {
    equilibrada: { maxLado: 1400, calidad: 0.85 },
    maxima: { maxLado: 900, calidad: 0.72 },
    original: { maxLado: 0, calidad: 1 }
  };

  var soporteWebp = null;

  function hayWebp() {
    if (soporteWebp !== null) return soporteWebp;
    try {
      var c = document.createElement("canvas");
      c.width = 1; c.height = 1;
      soporteWebp = c.toDataURL("image/webp").indexOf("data:image/webp") === 0;
    } catch (e) {
      soporteWebp = false;
    }
    return soporteWebp;
  }

  function bytesDe(dataUrl) {
    var i = String(dataUrl).indexOf(",");
    var b64 = i >= 0 ? dataUrl.slice(i + 1) : String(dataUrl);
    return Math.round((b64.length * 3) / 4);
  }

  function formatoBytes(n) {
    var v = Number(n) || 0;
    if (v >= 1024 * 1024) return (v / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
    if (v >= 1024) return Math.round(v / 1024) + " KB";
    return v + " B";
  }

  function leerArchivo(archivo) {
    return new Promise(function (res, rej) {
      var lector = new FileReader();
      lector.onload = function () { res(String(lector.result)); };
      lector.onerror = function () { rej(new Error("no se pudo leer el archivo")); };
      lector.readAsDataURL(archivo);
    });
  }

  function cargarImagen(dataUrl) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = function () { rej(new Error("la imagen no se pudo decodificar")); };
      img.src = dataUrl;
    });
  }

  function nombreBase(nombre) {
    return String(nombre || "imagen").replace(/\.[^.]+$/, "");
  }

  /* Devuelve {datos, tipo, nombre, bytesOriginal, bytesFinal, ancho, alto, comprimido, perfil} */
  function comprimir(archivo, perfil) {
    var clave = PERFILES[perfil] ? perfil : "equilibrada";
    var cfg = PERFILES[clave];
    return leerArchivo(archivo).then(function (original) {
      var bytesOriginal = archivo.size || bytesDe(original);
      var salida = {
        datos: original,
        tipo: archivo.type || "image/png",
        nombre: archivo.name || "imagen",
        bytesOriginal: bytesOriginal,
        bytesFinal: bytesOriginal,
        ancho: 0,
        alto: 0,
        comprimido: false,
        perfil: clave
      };

      var vetorizado = /svg/i.test(archivo.type || "");
      var animado = /gif/i.test(archivo.type || "");
      if (vetorizado || animado || cfg.maxLado === 0) {
        return cargarImagen(original).then(function (img) {
          salida.ancho = img.naturalWidth;
          salida.alto = img.naturalHeight;
          return salida;
        }).catch(function () { return salida; });
      }

      return cargarImagen(original).then(function (img) {
        salida.ancho = img.naturalWidth;
        salida.alto = img.naturalHeight;
        var lado = Math.max(img.naturalWidth, img.naturalHeight);
        var escala = Math.min(1, cfg.maxLado / lado);
        var ancho = Math.max(1, Math.round(img.naturalWidth * escala));
        var alto = Math.max(1, Math.round(img.naturalHeight * escala));

        var lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        var ctx = lienzo.getContext("2d");
        if (!ctx) return salida;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, ancho, alto);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, ancho, alto);

        var tipo = hayWebp() ? "image/webp" : "image/jpeg";
        var datos = lienzo.toDataURL(tipo, cfg.calidad);
        var bytesFinal = bytesDe(datos);
        if (bytesFinal > 0 && bytesFinal < bytesOriginal) {
          salida.datos = datos;
          salida.tipo = tipo;
          salida.bytesFinal = bytesFinal;
          salida.comprimido = true;
          salida.ancho = ancho;
          salida.alto = alto;
          salida.nombre = nombreBase(archivo.name) + (tipo === "image/webp" ? ".webp" : ".jpg");
        }
        return salida;
      }).catch(function () { return salida; });
    });
  }

  function ahorroPorcentaje(bytesOriginal, bytesFinal) {
    if (!bytesOriginal || !bytesFinal || bytesFinal >= bytesOriginal) return 0;
    return Math.round(100 - (bytesFinal * 100) / bytesOriginal);
  }

  function resumen(imagen) {
    if (!imagen || !imagen.datos) return "sin imagen";
    var antes = imagen.bytesOriginal;
    var despues = imagen.bytesFinal || bytesDe(imagen.datos);
    var texto = imagen.comprimido && antes ? formatoBytes(antes) + " → " + formatoBytes(despues) : formatoBytes(despues);
    var ahorro = ahorroPorcentaje(antes, despues);
    if (imagen.comprimido && ahorro > 0) texto += " (−" + ahorro + " %)";
    if (imagen.ancho && imagen.alto) texto += " · " + imagen.ancho + "×" + imagen.alto + " px";
    return texto;
  }

  return {
    PERFILES: PERFILES,
    comprimir: comprimir,
    resumen: resumen,
    formatoBytes: formatoBytes,
    ahorroPorcentaje: ahorroPorcentaje,
    soportaWebp: hayWebp
  };
})();
