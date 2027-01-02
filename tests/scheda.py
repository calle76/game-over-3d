"""Quanto costa disegnare il livello intero sulla scheda video vera, senza aprire finestre (circa 30 secondi a cartella).
Ogni immagine si ridisegna 4 volte e vale la più veloce: così gli altri programmi aperti disturbano poco.
Uso: python tests/scheda.py . [altra cartella da confrontare]
La finestra è alta 768 come quella di Ale: con 650 si misurava il 40% di punti in meno.
Non sostituisce il tasto T: qui non c'è lo schermo di mezzo."""
import functools,http.server,threading,sys,pathlib
from playwright.sync_api import sync_playwright
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
with sync_playwright() as p:
  for cart in [str(pathlib.Path(a).resolve()) for a in sys.argv[1:] or ['.']]:
    s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(M,directory=cart));threading.Thread(target=s.serve_forever,daemon=True).start()
    b=p.chromium.launch(channel='chrome',args=['--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-gpu'],ignore_default_args=['--enable-unsafe-swiftshader'])
    g=b.new_page(viewport={'width':1360,'height':768}); g.on('pageerror',lambda e:print('ERR',e))
    g.goto(f'http://127.0.0.1:{s.server_port}/#collaudo'); g.wait_for_function('window.__gioco',timeout=60000)
    print(cart.split('/')[-1],g.evaluate('''async()=>{const G=__gioco;G.ferma(true);G.inizia(11);G.mondo.immortale=true;
     const gl=document.querySelector('canvas').getContext('webgl2'),px=new Uint8Array(4),fine=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
     const giro=async(nome,secondi,finche)=>{const t=[],t0=performance.now();
      while(!G.mondo.finita&&finche()&&performance.now()-t0<secondi*1000){G.avanza(20,true,undefined,true);fine();let m=1e9;for(let k=0;k<4;k++){const a=performance.now();G.vista.disegna();fine();m=Math.min(m,performance.now()-a);}t.push([m,Math.round(G.mondo.t),G.mondo.ufo.y|0]);await new Promise(r=>setTimeout(r));}
      const q=t.slice().sort((a,b)=>a[0]-b[0]),v=k=>q[Math.min(q.length-1,Math.floor(q.length*k))][0].toFixed(1);
      return `${nome}: ${t.length} immagini, mediana ${v(.5)} ms, 95% ${v(.95)}, max ${v(1)}; peggiori (ms@secondo/quota) `+q.slice(-5).map(x=>x[0].toFixed(0)+'@'+x[1]+'/'+x[2]).join(' ');};
     let r=await giro('livello',20,()=>true);
     if(G.portaAlCastello){G.inizia(11);G.mondo.immortale=true;G.portaAlCastello(410);G.avanza(1);r+=' || '+await giro('viale e castello',25,()=>!G.mondo.castello.fatto);}
     if(G.portaAlBoss){G.inizia(11);G.mondo.immortale=true;G.portaAlBoss();G.mondo.ufo.arma=1;r+=' || '+await giro('boss',15,()=>G.mondo.boss?.fase!=='cade');}
     return r}'''))
    print('  punti cambiati dall\'aria calda sulla scheda vera (0 = non si vede):',g.evaluate('''()=>{const G=__gioco,v=G.vista;if(!v.calore)return 'non c\\'è';G.inizia(11);G.mondo.immortale=true;G.avanza(60,false);
     const c=document.querySelector('#tela'),gl=c.getContext('webgl2'),W=c.width,H=c.height,foto=(si)=>{v.calore.velo.visible=si;v.disegna();const a=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,a);return a;};
     const a=foto(false),b=foto(true);let n=0;for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>6)n++;return n;}'''))
    b.close()
