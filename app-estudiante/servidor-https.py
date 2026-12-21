#!/usr/bin/env python3
"""servidor-https.py — sirve la app de estudiantes por HTTPS en el equipo local.

¿Por qué? El acceso con Google (Google Identity Services) solo acepta orígenes
HTTPS autorizados. Con http://localhost el botón devuelve «Error 400:
origin_mismatch». El origen https://localhost:8443 ya está autorizado en el
cliente OAuth, así que este servidor es la forma de probar el acceso con Google
en casa.

Uso:
    python3 servidor-https.py            # https://localhost:8443
    python3 servidor-https.py 9443       # otro puerto (habría que autorizarlo)

La primera vez Chrome avisará que el certificado no es de confianza: es normal,
es un certificado local. Hay que entrar en «Configuración avanzada» →
«Continuar a localhost (no seguro)».
"""
import http.server
import os
import ssl
import sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "web")
CERT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cert", "localhost.crt")
LLAVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cert", "localhost.key")


class Manejador(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=RAIZ, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    puerto = int(sys.argv[1]) if len(sys.argv) > 1 else 8443
    if not (os.path.exists(CERT) and os.path.exists(LLAVE)):
        sys.exit("Falta el certificado en cert/. Genera uno con:\n"
                 "  openssl req -x509 -newkey rsa:2048 -nodes -keyout cert/localhost.key \\\n"
                 "    -out cert/localhost.crt -days 825 -subj '/CN=localhost' \\\n"
                 "    -addext 'subjectAltName=DNS:localhost,IP:127.0.0.1'")
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", puerto), Manejador)
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(certfile=CERT, keyfile=LLAVE)
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    print(f"App de estudiantes en https://localhost:{puerto}  (Ctrl+C para detener)")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nDetenido.")


if __name__ == "__main__":
    main()
