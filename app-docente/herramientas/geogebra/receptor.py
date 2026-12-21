#!/usr/bin/env python3
"""Receptor local: recibe PNG en base64 desde la página de GeoGebra y los guarda.
Uso: python3 herramientas/geogebra/receptor.py  (escucha en 127.0.0.1:8799)"""
import base64, json, os, urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

def limpiar_plano(ruta):
    """El visor 3D de GeoGebra pinta el plano xy en gris; se reemplaza por blanco.
    Solo actúa si el gris ocupa una porción grande (plano presente)."""
    try:
        from PIL import Image
        import numpy as np
    except Exception:
        return None
    im = Image.open(ruta).convert("RGB")
    a = np.asarray(im).astype(int)
    neutro = (np.abs(a[:, :, 0] - a[:, :, 1]) < 6) & (np.abs(a[:, :, 1] - a[:, :, 2]) < 6)
    banda = neutro & (a[:, :, 0] > 150) & (a[:, :, 0] < 252)
    if banda.sum() < 20000:
        return 0
    a[banda] = [255, 255, 255]
    Image.fromarray(a.astype("uint8")).save(ruta)
    return int(banda.sum())


DESTINO = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "imagenes", "geogebra")

class Man( BaseHTTPRequestHandler ):
    def _cabeceras(self, codigo, cuerpo=b""):
        self.send_response(codigo)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(cuerpo)))
        self.end_headers()
        if cuerpo: self.wfile.write(cuerpo)
    def do_OPTIONS(self): self._cabeceras(204)
    def do_POST(self):
        partes = urllib.parse.urlparse(self.path)
        if partes.path != "/guardar":
            return self._cabeceras(404, b'{"ok":false}')
        params = urllib.parse.parse_qs(partes.query)
        nombre = os.path.basename(params.get("nombre", ["salida.png"])[0])
        largo = int(self.headers.get("Content-Length", "0"))
        datos = self.rfile.read(largo).decode("utf-8", "ignore")
        if "," in datos: datos = datos.split(",", 1)[1]
        try:
            crudo = base64.b64decode(datos)
        except Exception as e:
            return self._cabeceras(400, json.dumps({"ok": False, "error": str(e)}).encode())
        os.makedirs(DESTINO, exist_ok=True)
        ruta = os.path.join(DESTINO, nombre)
        with open(ruta, "wb") as f: f.write(crudo)
        limpiados = limpiar_plano(ruta)
        print("guardado", ruta, len(crudo), "bytes", flush=True)
        self._cabeceras(200, json.dumps({"ok": True, "bytes": len(crudo), "ruta": ruta,
                                        "plano_limpio": limpiados}).encode())
    def log_message(self, *a): pass

if __name__ == "__main__":
    print("receptor escuchando en http://127.0.0.1:8799 -> ", DESTINO, flush=True)
    ThreadingHTTPServer(("127.0.0.1", 8799), Man).serve_forever()
