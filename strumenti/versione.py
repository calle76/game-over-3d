"""Scrive in index.html la versione di ogni file del gioco, presa da js/gioco.js. Si lancia dalla cartella del progetto a ogni VERSIONE nuova; npm test controlla che sia fatto."""
import re,pathlib
p='index.html';s=open(p).read()
v=re.search(r"VERSIONE = '([^']+)'",open('js/gioco.js').read())[1]
mod=sorted(f.name for f in pathlib.Path('js').glob('*.js'))
righe=',\n'.join(f'  "./js/{m}": "./js/{m}?v={v}"' for m in mod)
s=re.sub(r'<script type="importmap">.*?</script>','<!-- ogni file porta la versione: così il browser non mescola pezzi vecchi e nuovi. Si aggiorna con strumenti/versione.py -->\n<script type="importmap">{ "imports": {\n  "three": "./lib/three.module.js",\n'+righe+'\n} }</script>',s,flags=re.S)
s=re.sub(r'(<!-- ogni file porta[^\n]*\n)+',lambda m:m[0].split('\n')[0]+'\n',s)
s=re.sub(r'src="js/avvio.js[^"]*"',f'src="js/avvio.js?v={v}"',s); s=re.sub(r'href="stile.css[^"]*"',f'href="stile.css?v={v}"',s)
open(p,'w').write(s); print(v,len(mod),'moduli')
