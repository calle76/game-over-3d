"""Foto mirate sulla scheda vera, senza finestre, anche di due copie del gioco.
Uso, dalla cartella del gioco: .venv/bin/python strumenti/foto.py cartella nome=javascript ...
Esempio: a1="const G=__gioco;G.inizia(11);G.mondo.immortale=true;G.portaAlCastello(260);G.avanza(170,false)"
Con più foto le mette anche in fila in cartella/insieme.png, da guardare in un colpo solo."""
import functools,http.server,threading,sys
from playwright.sync_api import sync_playwright
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
import os
from PIL import Image
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
with sync_playwright() as p:
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory='.'));threading.Thread(target=s.serve_forever,daemon=True).start()
    b=p.chromium.launch(channel='chrome',args=['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu'],ignore_default_args=['--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':1360,'height':900}); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print(m.type,m.text[:600]) if m.type in('error',) else None)
    g.goto(f'http://127.0.0.1:{s.server_port}/#collaudo'); g.wait_for_function('window.__gioco',timeout=60000)
    g.evaluate('__gioco.ferma(true)')
    for a in sys.argv[2:]:
        n,js=a.split('=',1); r=g.evaluate('()=>{'+js+';return JSON.stringify(__gioco.vista.info())}'); print(n,r[:400]); g.locator('#tela').screenshot(path=f'{out}/{n}.png')
    b.close()
nomi=[a.split('=',1)[0] for a in sys.argv[2:]]
if len(nomi)>1:
    i=[Image.open(f'{out}/{n}.png') for n in nomi]; w,h=i[0].size; c=min(3,len(i)); o=Image.new('RGB',(w*c,h*((len(i)+c-1)//c)))
    for k,a in enumerate(i): o.paste(a,(k%c*w,k//c*h))
    o.save(f'{out}/insieme.png')
