"""Prova T automatica sulla scheda vera, senza finestra: python tests/prova_t.py . [altra copia]. Circa 70 secondi a versione.
Segna 6-8 fotogrammi meno di Chrome con la finestra: serve a confrontare due versioni, non a dire se è LISCIO."""
import functools,http.server,threading,sys
from playwright.sync_api import sync_playwright
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
with sync_playwright() as p:
    for d in sys.argv[1:]:
        s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=d));threading.Thread(target=s.serve_forever,daemon=True).start()
        b=p.chromium.launch(channel='chrome',args=['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu'],ignore_default_args=['--enable-unsafe-swiftshader'])
        g=b.new_page(viewport={'width':1360,'height':768}); g.goto(f'http://127.0.0.1:{s.server_port}/#collaudo'); g.wait_for_function('window.__gioco',timeout=40000); g.wait_for_timeout(1500)
        g.keyboard.press('KeyT'); g.wait_for_function("document.querySelector('#esito-misura').value||document.querySelector('#esito-misura').textContent",timeout=100000)
        print(g.evaluate("document.querySelector('#esito-misura').value"),'\n',flush=True); b.close()
