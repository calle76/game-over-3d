#!/usr/bin/env python3
"""Gioca dalla cartella locale: python3 strumenti/gioca.py
Con un doppio clic su index.html Chrome blocca i moduli: serve questo piccolo server, visibile solo da questo PC.
Apre il browser da solo; con --senza-browser scrive soltanto l'indirizzo. Si chiude con Ctrl+C."""
import functools, http.server, pathlib, sys, webbrowser

PORTA = 8123
INDIRIZZO = f'http://127.0.0.1:{PORTA}/'


class Pagine(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # sempre l'ultima versione dei file
        super().end_headers()

    def log_message(self, *a):
        pass


apri = '--senza-browser' not in sys.argv
try:
    server = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), functools.partial(Pagine, directory=pathlib.Path(__file__).parent.parent))
except OSError:  # già acceso
    print('Già acceso:', INDIRIZZO)
    if apri:
        webbrowser.open(INDIRIZZO)
    sys.exit()
print('Il gioco è qui:', INDIRIZZO, flush=True)
if apri:
    webbrowser.open(INDIRIZZO)
try:
    server.serve_forever()
except KeyboardInterrupt:
    pass
