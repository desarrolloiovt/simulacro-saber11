#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Plataforma Saber 11 · Banco de ítems de Matemáticas — servidor local.

Solo biblioteca estándar (Python 3.8 o superior). No requiere paquetes externos.

Uso:
    python3 servidor.py
    python3 servidor.py --puerto 8080 --host 127.0.0.1

Sirve los archivos estáticos del directorio de este script (index.html,
assets/, datos/, doc/) y expone la API JSON que consume la aplicación:

    GET    /api/estado   estado, versión y número de situaciones del banco
    GET    /api/banco    banco completo (lo crea vacío si no existe)
    PUT    /api/banco    reemplaza el banco completo (respalda el anterior)
    DELETE /api/banco    respalda el banco y lo reinicia vacío

Banco: datos/banco.json. Respaldos: datos/respaldos/banco-AAAAMMDD-HHMMSS.json.
Cuerpo máximo en PUT: 20 MB. Rutas del API y de los estáticos son relativas a
este directorio; el path traversal está bloqueado.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit

BASE = os.path.dirname(os.path.abspath(__file__))
DIR_DATOS = os.path.join(BASE, "datos")
RUTA_BANCO = os.path.join(DIR_DATOS, "banco.json")
DIR_RESPALDOS = os.path.join(DIR_DATOS, "respaldos")
MAX_CUERPO = 20 * 1024 * 1024
VERSION_INICIAL = 1

TIPOS_MIME = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".md": "text/markdown; charset=utf-8",
    ".markdown": "text/markdown; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
    ".csv": "text/csv; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".pdf": "application/pdf",
    ".xml": "application/xml; charset=utf-8",
}


class ErrorCliente(Exception):
    """Solicitud inválida: se responde con 400 y un mensaje en español."""


class ErrorGrande(Exception):
    """Cuerpo mayor al límite permitido: se responde con 413."""


# --------------------------------------------------------------------------
# Banco de datos
# --------------------------------------------------------------------------

def ahora_iso():
    """Marca de tiempo local en ISO-8601 con zona horaria."""
    return datetime.now().astimezone().replace(microsecond=0).isoformat()


def banco_vacio():
    """Banco mínimo válido según el contrato."""
    return {"version": VERSION_INICIAL, "actualizado": ahora_iso(), "situaciones": []}


def serializar(objeto):
    """Serializa a UTF-8 con indentación legible y salto de línea final."""
    texto = json.dumps(objeto, ensure_ascii=False, indent=2) + "\n"
    return texto.encode("utf-8")


def escribir_atomico(ruta, contenido):
    """Escribe el archivo en uno temporal del mismo directorio y lo reemplaza.

    os.replace es atómico dentro del mismo sistema de archivos, así que un
    corte de energía o un error de disco no deja un banco a medio escribir.
    """
    directorio = os.path.dirname(ruta) or "."
    os.makedirs(directorio, exist_ok=True)
    descriptor, temporal = tempfile.mkstemp(prefix=".banco-", suffix=".tmp", dir=directorio)
    try:
        with os.fdopen(descriptor, "wb") as archivo:
            archivo.write(contenido)
            archivo.flush()
            os.fsync(archivo.fileno())
        os.replace(temporal, ruta)
    except BaseException:
        try:
            os.unlink(temporal)
        except OSError:
            pass
        raise


def respaldar_banco():
    """Copia el banco actual a datos/respaldos/. Devuelve la ruta o None."""
    if not os.path.isfile(RUTA_BANCO):
        return None
    os.makedirs(DIR_RESPALDOS, exist_ok=True)
    marca = time.strftime("%Y%m%d-%H%M%S")
    destino = os.path.join(DIR_RESPALDOS, "banco-%s.json" % marca)
    consecutivo = 1
    while os.path.exists(destino):
        consecutivo += 1
        destino = os.path.join(DIR_RESPALDOS, "banco-%s-%d.json" % (marca, consecutivo))
    shutil.copy2(RUTA_BANCO, destino)
    return destino


def cargar_banco():
    """Lee datos/banco.json y lo crea vacío si aún no existe."""
    if not os.path.isfile(RUTA_BANCO):
        banco = banco_vacio()
        escribir_atomico(RUTA_BANCO, serializar(banco))
        return banco
    with open(RUTA_BANCO, "rb") as archivo:
        crudo = archivo.read()
    try:
        datos = json.loads(crudo.decode("utf-8"))
    except UnicodeDecodeError:
        raise ValueError("datos/banco.json no está codificado en UTF-8")
    except json.JSONDecodeError as exc:
        raise ValueError("datos/banco.json no es un JSON válido: %s" % exc)
    if not isinstance(datos, dict):
        raise ValueError("datos/banco.json debe contener un objeto JSON")
    return datos


def validar_banco(datos):
    """Valida la estructura mínima del banco y devuelve la lista de situaciones."""
    if not isinstance(datos, dict):
        raise ErrorCliente("El cuerpo debe ser un objeto JSON con los campos version y situaciones.")
    version = datos.get("version")
    if not isinstance(version, int) or isinstance(version, bool):
        raise ErrorCliente("El campo version debe ser un número entero.")
    situaciones = datos.get("situaciones")
    if not isinstance(situaciones, list):
        raise ErrorCliente("El campo situaciones debe ser una lista.")
    for posicion, situacion in enumerate(situaciones, start=1):
        if not isinstance(situacion, dict):
            raise ErrorCliente(
                "La situación %d debe ser un objeto JSON con los campos del contrato." % posicion
            )
    return situaciones


# --------------------------------------------------------------------------
# Manejador HTTP
# --------------------------------------------------------------------------

class Manejador(BaseHTTPRequestHandler):
    """Atención de estáticos y de la API JSON del banco."""

    server_version = "Saber11/1.0"
    protocol_version = "HTTP/1.1"
    enviar_cuerpo = True

    # ------------------------------ rutas ------------------------------

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET, HEAD, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "86400")
        self.send_header("Content-Length", "0")
        self._sin_cache()
        self.end_headers()

    def do_GET(self):
        self._despachar("GET")

    def do_HEAD(self):
        self._despachar("HEAD")

    def do_PUT(self):
        self._despachar("PUT")

    def do_DELETE(self):
        self._despachar("DELETE")

    def _despachar(self, metodo):
        self.enviar_cuerpo = metodo != "HEAD"
        ruta = urlsplit(self.path).path or "/"
        ruta_api = unquote(ruta).rstrip("/") or "/"
        try:
            if ruta_api == "/api" or ruta_api.startswith("/api/"):
                self._api(metodo, ruta_api)
            elif metodo in ("GET", "HEAD"):
                self._estatico(ruta)
            else:
                self._json(
                    405,
                    {"ok": False, "error": "Método no permitido en esta ruta; use GET, HEAD, PUT o DELETE."},
                    cabeceras={"Allow": "GET, HEAD, PUT, DELETE, OPTIONS"},
                )
        except ErrorCliente as exc:
            self._json(400, {"ok": False, "error": str(exc)})
        except ErrorGrande as exc:
            self.close_connection = True
            self._json(413, {"ok": False, "error": str(exc)})
        except (BrokenPipeError, ConnectionResetError):
            raise
        except Exception as exc:  # noqa: BLE001 - toda falla interna se reporta como 500
            self._json(500, {"ok": False, "error": "Error interno del servidor: %s" % exc})

    # ------------------------------- API -------------------------------

    def _api(self, metodo, ruta):
        if ruta == "/api/estado":
            self._exigir(metodo, ("GET", "HEAD"))
            banco = cargar_banco()
            situaciones = banco.get("situaciones")
            total = len(situaciones) if isinstance(situaciones, list) else 0
            version = banco.get("version")
            self._json(200, {"ok": True, "version": version if version is not None else 1, "situaciones": total})
            return

        if ruta == "/api/banco":
            if metodo in ("GET", "HEAD"):
                banco = cargar_banco()
                self._json(200, banco)
            elif metodo == "PUT":
                self._guardar()
            elif metodo == "DELETE":
                self._reiniciar()
            else:
                self._json(405, {"ok": False, "error": "Método no permitido en /api/banco."},
                           cabeceras={"Allow": "GET, HEAD, PUT, DELETE, OPTIONS"})
            return

        self._json(404, {"ok": False, "error": "Ruta de API no encontrada: %s" % ruta})

    def _guardar(self):
        crudo = self._leer_cuerpo()
        try:
            datos = json.loads(crudo.decode("utf-8"))
        except UnicodeDecodeError:
            raise ErrorCliente("El cuerpo de la solicitud debe estar codificado en UTF-8.")
        except json.JSONDecodeError as exc:
            raise ErrorCliente("El cuerpo no es un JSON válido: %s" % exc)
        situaciones = validar_banco(datos)
        if not isinstance(datos.get("actualizado"), str) or not datos["actualizado"].strip():
            datos["actualizado"] = ahora_iso()
        respaldar_banco()
        escribir_atomico(RUTA_BANCO, serializar(datos))
        self._json(200, {"ok": True, "situaciones": len(situaciones)})
        self.log_message("banco guardado con %d situaciones", len(situaciones))

    def _reiniciar(self):
        respaldar_banco()
        escribir_atomico(RUTA_BANCO, serializar(banco_vacio()))
        self._json(200, {"ok": True})
        self.log_message("banco reiniciado; el anterior quedó respaldado en datos/respaldos/")

    def _exigir(self, metodo, permitidos):
        if metodo not in permitidos:
            raise ErrorCliente("Método %s no permitido en esta ruta." % metodo)

    def _leer_cuerpo(self):
        """Lee el cuerpo completo respetando el límite de 20 MB."""
        largo = self.headers.get("Content-Length")
        if largo is None:
            raise ErrorCliente("Falta la cabecera Content-Length en la solicitud.")
        try:
            total = int(largo)
        except (TypeError, ValueError):
            raise ErrorCliente("La cabecera Content-Length no es un número entero válido.")
        if total < 0:
            raise ErrorCliente("La cabecera Content-Length no puede ser negativa.")
        if total > MAX_CUERPO:
            raise ErrorGrande(
                "El cuerpo supera el máximo permitido de 20 MB (%d bytes recibidos)." % total
            )
        if total == 0:
            raise ErrorCliente("El cuerpo de la solicitud está vacío.")
        partes = []
        pendiente = total
        while pendiente > 0:
            trozo = self.rfile.read(min(pendiente, 65536))
            if not trozo:
                raise ErrorCliente("El cuerpo de la solicitud llegó incompleto.")
            partes.append(trozo)
            pendiente -= len(trozo)
        return b"".join(partes)

    # ---------------------------- estáticos ----------------------------

    def _estatico(self, ruta_url):
        destino = self._resolver_estatico(ruta_url)
        if destino is None:
            self._json(404, {"ok": False, "error": "Recurso no encontrado."})
            return
        try:
            with open(destino, "rb") as archivo:
                contenido = archivo.read()
        except OSError:
            self._json(500, {"ok": False, "error": "No fue posible leer el archivo solicitado."})
            return
        extension = os.path.splitext(destino)[1].lower()
        tipo = TIPOS_MIME.get(extension, "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(contenido)))
        self._sin_cache()
        self._cors()
        self.end_headers()
        if self.enviar_cuerpo:
            self.wfile.write(contenido)

    @staticmethod
    def _resolver_estatico(ruta_url):
        """Traduce la URL a una ruta real dentro del proyecto o devuelve None."""
        ruta = unquote(urlsplit(ruta_url).path or "/")
        if "\x00" in ruta:
            return None
        relativa = ruta.lstrip("/")
        partes = [parte for parte in relativa.replace("\\", "/").split("/") if parte not in ("", ".")]
        if any(parte == ".." for parte in partes):
            return None
        destino = os.path.normpath(os.path.join(BASE, *partes)) if partes else BASE
        base_real = os.path.realpath(BASE)
        destino_real = os.path.realpath(destino)
        if destino_real != base_real and not destino_real.startswith(base_real + os.sep):
            return None
        if os.path.isdir(destino_real):
            indice = os.path.join(destino_real, "index.html")
            return indice if os.path.isfile(indice) else None
        if not os.path.isfile(destino_real):
            return None
        return destino_real

    # --------------------------- utilidades ----------------------------

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")

    def _sin_cache(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")

    def _json(self, codigo, datos, cabeceras=None):
        cuerpo = (json.dumps(datos, ensure_ascii=False) + "\n").encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(cuerpo)))
        self._sin_cache()
        self._cors()
        for nombre, valor in (cabeceras or {}).items():
            self.send_header(nombre, valor)
        self.end_headers()
        if self.enviar_cuerpo:
            self.wfile.write(cuerpo)

    def log_message(self, formato, *args):
        """Registro compacto en español sobre stderr."""
        sys.stderr.write("[%s] %s %s\n" % (self.log_date_time_string(), self.address_string(), formato % args))


# --------------------------------------------------------------------------
# Arranque
# --------------------------------------------------------------------------

def principal(argv=None):
    analizador = argparse.ArgumentParser(
        prog="servidor.py",
        description="Servidor local de la Plataforma Saber 11 · Banco de ítems de Matemáticas.",
        epilog="Ejemplo: python3 servidor.py --puerto 8080",
    )
    analizador.add_argument("--puerto", type=int, default=8000,
                            help="puerto de escucha (por defecto 8000)")
    analizador.add_argument("--host", default="127.0.0.1",
                            help="interfaz de escucha (por defecto 127.0.0.1)")
    opciones = analizador.parse_args(argv)

    if not 0 <= opciones.puerto <= 65535:
        print("Error: el puerto debe estar entre 0 y 65535.", file=sys.stderr)
        return 2

    os.makedirs(DIR_DATOS, exist_ok=True)
    escribible = os.access(DIR_DATOS, os.W_OK)
    if escribible:
        modo = "servidor (guardado en datos/banco.json más respaldos en datos/respaldos/)"
    else:
        modo = "navegador (datos/ no es escribible: la aplicación usará localStorage)"

    try:
        servidor = ThreadingHTTPServer((opciones.host, opciones.puerto), Manejador)
    except OSError as exc:
        print("Error: no fue posible abrir el puerto %d en %s: %s" % (opciones.puerto, opciones.host, exc),
              file=sys.stderr)
        print("Sugerencia: use otro puerto con --puerto 8080 o cierre el programa que ocupa ese puerto.",
              file=sys.stderr)
        return 1

    servidor.daemon_threads = True
    puerto_real = servidor.server_address[1]
    anfitrion = "127.0.0.1" if opciones.host in ("0.0.0.0", "") else opciones.host
    url = "http://%s:%d" % (anfitrion, puerto_real)

    print("Plataforma Saber 11 · Banco de ítems de Matemáticas")
    print("Directorio del proyecto: %s" % BASE)
    print("URL: %s" % url)
    print("Modo de almacenamiento: %s" % modo)
    if not os.path.isfile(os.path.join(BASE, "index.html")):
        print("Aviso: no se encontró index.html en el directorio del proyecto.")
    if os.path.isfile(RUTA_BANCO):
        print("Banco existente: datos/banco.json")
    else:
        print("Banco: se creará datos/banco.json vacío en la primera consulta.")
    print("Presione Ctrl+C para detener el servidor.")
    sys.stdout.flush()

    try:
        servidor.serve_forever(poll_interval=0.3)
    except KeyboardInterrupt:
        print("\nDeteniendo el servidor...")
    finally:
        servidor.shutdown()
        servidor.server_close()
    print("Servidor detenido.")
    return 0


if __name__ == "__main__":
    sys.exit(principal())
