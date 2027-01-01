"""Quanto costa un fotogramma sulla scheda video vera di questo PC, senza aprire finestre.
Uso: python tests/scheda.py 1360 650   (larghezza e altezza)
Non sostituisce il tasto T: qui non c'è lo schermo di mezzo."""
import sys,pathlib,functools,http.server,threading,time
from playwright.sync_api import sync_playwright
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=str(pathlib.Path(__file__).resolve().parent.parent)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',args=['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu'],ignore_default_args=['--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':int(sys.argv[1]),'height':int(sys.argv[2])}); g.on('pageerror',lambda e:print('ERR',e))
    t=time.time(); g.goto(f'http://127.0.0.1:{s.server_port}/#collaudo'); g.wait_for_function('window.__gioco',timeout=60000); print('avvio',round(time.time()-t,1),'s')
    print(g.evaluate('''async()=>{const G=__gioco;G.ferma(true);G.inizia(11);const gl=document.querySelector('canvas').getContext('webgl2'),px=new Uint8Array(4);const fine=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      if(ARG) eval(ARG);
      G.avanza(60);fine();const t=[];G.mondo.t=0;const t0=performance.now();
      for(let i=0;i<1100&&performance.now()-t0<26000;i++){if(i%100==0){G.mondo.scorrimento+=25;G.mondo.t+=12;} const a=performance.now();G.avanza(1);const c=performance.now();fine();const e=performance.now();t.push([e-a,c-a,i,Math.round(G.mondo.scorrimento%480),G.vista.info().triangoli]);if(i%20==0)await new Promise(r=>setTimeout(r));}
      const q=t.slice().sort((a,b)=>a[0]-b[0]);const js=t.map(x=>x[1]).sort((a,b)=>a-b);
      return {n:t.length,mediana:q[t.length>>1][0],p95:q[Math.floor(t.length*.95)][0],soloCPU:js[t.length>>1],cpu95:js[Math.floor(t.length*.95)],peggiori:q.slice(-12).map(x=>x.map(v=>Math.round(v)).join('/')).join(' '),perTratto:Array.from({length:11},(_,k)=>{const z=t.slice(k*100,k*100+100).map(x=>x[0]).sort((a,b)=>a-b);return Math.round(z[z.length>>1])}).join(' '),disegno:G.vista.info().disegno}}'''.replace('ARG',repr(sys.argv[3] if len(sys.argv)>3 else ''))))
    b.close()
