"""Registra i suoni del gioco in file WAV, da far ascoltare ad Ale senza giocare. Finiscono in ascolto/ (fuori da git).
Uso, dalla cartella del gioco: .venv/bin/python strumenti/ascolta.py nome=javascript ...
Il javascript restituisce l'elenco dei suoni: [[secondo, 'nome', {dati}], ...]. Esempio: sparo="[[0,'sparo',{livello:1}],[0.2,'sparo',{livello:1}]]" """
import array, base64, functools, http.server, os, sys, threading, wave
from playwright.sync_api import sync_playwright
class M(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
REGISTRA = '''async (js) => {
  const Vero = window.OfflineAudioContext, Prima = window.AudioContext, F = 44100;
  const [{ creaSuoni }, mondo, R] = await Promise.all(['suoni', 'mondo', 'regole'].map((n) => import(new URL(`js/${n}.js`, location.href).href)));
  const elenco = new Function('mondo', 'R', 'return (' + js + ')')(mondo, R), tutto = new Float32Array(Math.ceil((Math.max(...elenco.map((e) => e[0])) + 4) * F));
  // un contesto per suono: il gioco li fa partire "adesso", qui l'adesso e' sempre zero e si sommano dopo
  for (const [t, nome, e = {}] of elenco) {
    let c; window.AudioContext = function () { c = new Vero(1, F * 4, F); Object.defineProperty(c, 'state', { value: 'running' }); return c; };
    const s = creaSuoni(); s.avvia(); await s.pronti; s.suona(nome, e);
    const x = (await c.startRendering()).getChannelData(0), da = Math.round(t * F); for (let i = 0; i < x.length && da + i < tutto.length; i++) tutto[da + i] += x[i];
  }
  window.AudioContext = Prima;
  const picco = tutto.reduce((m, v) => Math.max(m, Math.abs(v)), 0), b = new Uint8Array(Int16Array.from(tutto, (v) => v / picco * 26000).buffer);
  let q = ''; for (let i = 0; i < b.length; i += 32768) q += String.fromCharCode(...b.subarray(i, i + 32768)); return [picco, btoa(q)];
}'''
os.makedirs('ascolto', exist_ok=True)
with sync_playwright() as p:
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(M, directory='.')); threading.Thread(target=s.serve_forever, daemon=True).start()
    b = p.chromium.launch(channel='chrome'); g = b.new_page(); g.on('pageerror', lambda e: print('ERRORE', e))
    g.goto(f'http://127.0.0.1:{s.server_port}/LICENSE') if os.path.exists('LICENSE') else g.goto(f'http://127.0.0.1:{s.server_port}/package.json')
    for a in sys.argv[1:]:
        nome, js = a.split('=', 1); picco, dati = g.evaluate(REGISTRA, js); dati = base64.b64decode(dati)
        with wave.open(f'ascolto/{nome}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(44100); w.writeframes(dati)
        print(nome, f'{len(dati) / 88200:.1f} s, picco nel gioco {picco:.2f}')
    b.close()
