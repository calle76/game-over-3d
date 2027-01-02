#!/usr/bin/env python3
"""Apre il gioco in Chrome, lo gioca coi tasti veri e fa le foto in tests/uscite/.
Uso: python3 tests/browser.py [comandi|foto|livelli]   (senza parola: tutto; foto e livelli si possono lanciare insieme; serve playwright; su GitHub lo installa il giro)"""
import functools, http.server, pathlib, sys, threading
from playwright.sync_api import sync_playwright

RADICE = pathlib.Path(__file__).resolve().parent.parent
FOTO = RADICE / 'tests' / 'uscite'
FOTO.mkdir(exist_ok=True)


class Muto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Muto, directory=str(RADICE)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
PARTE = sys.argv[1] if len(sys.argv) > 1 else 'tutto'
errori, prove = [], 0


# Quanto è forte ogni suono all'orecchio, in decibel, calcolato senza altoparlanti
VOLUMI = '''async()=>{
 const Vero=window.OfflineAudioContext,Prima=window.AudioContext;
 const {creaSuoni}=await import(new URL('js/suoni.js', location.href).href);
 const rendi=async(nome,e,gas,acceso)=>{let c;window.AudioContext=function(){c=new Vero(1,44100*3,44100);Object.defineProperty(c,'state',{value:'running'});return c;};
  const s=creaSuoni();s.avvia();await s.pronti;s.motore({ufo:{vx:gas*28,vf:0,gas,ala:0}},acceso);if(nome)s.suona(nome,e);
  const b=await c.startRendering();
  // orecchio: pesatura K (toglie i bassi profondi, alza gli acuti)
  const d=new Vero(1,b.length,44100),q=d.createBufferSource(),h=d.createBiquadFilter(),k=d.createBiquadFilter();q.buffer=b;h.type='highpass';h.frequency.value=60;k.type='highshelf';k.frequency.value=1500;k.gain.value=4;q.connect(h).connect(k).connect(d.destination);q.start();
  const x=(await d.startRendering()).getChannelData(0),n=4410;let max=0,coda=0;
  for(let i=0;i+n<=x.length;i+=n){let t=0;for(let j=0;j<n;j++)t+=x[i+j]**2;t=Math.sqrt(t/n);max=Math.max(max,t);if(i>=44100*1.5)coda=Math.max(coda,t);}
  const db=v=>+(20*Math.log10(v+1e-9)).toFixed(1);return [db(max),db(coda)];};
 const r={fermo:(await rendi(null,{},0,true))[1],spinta:(await rendi(null,{},1,true))[1]};
 for(const v of [['sparo',{livello:1}],['sparo5','sparo',{livello:5}],['sparoNemico',{grosso:true}],['urto','colpito',{danno:'motore',scontro:'boss'}],['ali'],['botta'],['rintocco',{vicino:1}],['campaneLontane'],['mira'],['bomba'],['razzo'],['spruzzo'],['colonna'],['bossPassa'],['passaggio',{a:'bassa'}],['scudo','colpito',{danno:'scudo'}],['colpito',{danno:'motore'}],['abbattuto'],['trasportatore'],['palloneBrucia'],['casa'],['sassi'],['campanile'],['clacson'],['scoppio'],['distrutto',{cosa:'radar'}],['crollo',{nome:'torre'}],['bossCade']]){const [k,n,e]=typeof v[1]==='string'?v:[v[0],...v];r[k]=(await rendi(n,e||{},0,false))[0];}
 r.smorza=await rendi('rintocco',{vicino:1},0,false);
 window.AudioContext=Prima;return r;}'''

def controlla(vero, cosa):
    global prove
    prove += 1
    print(('ok      ' if vero else 'FALLITO ') + cosa)
    if not vero:
        errori.append(cosa)


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    # Senza aggancio, come la apre un giocatore
    pagina = b.new_page(viewport={'width': 1360, 'height': 650})
    guai = []

    def ascolta(pag):
        pag.on('pageerror', lambda e: guai.append('errore: ' + str(e)))
        pagina.on('console', lambda m: guai.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'GL Driver' not in m.text else None)
    ascolta(pagina)
    if PARTE in ('tutto', 'comandi'):
        pagina.goto(base)
        pagina.wait_for_timeout(2500)
        controlla(pagina.locator('#titolo').is_visible(), 'si vede il titolo')
        controlla(pagina.evaluate('!window.__gioco'), "senza #collaudo l'aggancio non c'è")
        pagina.screenshot(path=FOTO / '1-titolo.png')
        pagina.keyboard.press('Space')
        pagina.wait_for_timeout(800)
        controlla(not pagina.locator('#titolo').is_visible() and pagina.locator('#hud').is_visible(), 'SPAZIO fa partire la partita')
    pagina.close()

    pagina = b.new_page(viewport={'width': 1360, 'height': 650})
    ascolta(pagina)
    pagina.goto(base + '#collaudo')
    pagina.wait_for_function('window.__gioco')
    stato = lambda e: pagina.evaluate('(() => { const g = __gioco, m = g.mondo, u = m.ufo; return ' + e + '; })()')

    if PARTE in ('tutto', 'comandi'):
        # Tasti veri. Si aspetta in secondi di gioco, non d'orologio: su un PC carico il gioco rallenta
        def passa(secondi):
            pagina.wait_for_function(f'__gioco.mondo.t > {stato("m.t") + secondi}', timeout=20000)
        pagina.keyboard.press('Space')
        pagina.evaluate('__gioco.inizia(3)')
        for tasto, asse, verso in (('KeyL', 'u.x', 1), ('KeyJ', 'u.x', -1), ('KeyW', 'u.f', 1), ('ArrowDown', 'u.f', -1)):
            pagina.evaluate('Object.assign(__gioco.mondo.ufo, { vx: 0, vf: 0, ala: 0 })'); prima = stato(asse)
            pagina.keyboard.down(tasto); passa(0.5); pagina.keyboard.up(tasto)
            controlla((stato(asse) - prima) * verso > 0.3, f'il tasto {tasto} muove l\'UFO')
        pagina.keyboard.down('Space'); pagina.wait_for_timeout(500)
        controlla(stato('m.colpi.length') > 0, 'SPAZIO spara')
        # V cambia il modo di volare e dopo tre si torna al primo
        voli = []
        for _ in range(3):
            pagina.keyboard.press('KeyV'); pagina.wait_for_timeout(200); voli.append(stato('m.volo'))
        controlla(voli == [0, 1, 2] and pagina.locator('#volo').text_content() == '3 SIMULAZIONE', f'V cambia il modo di volare {voli}')
        # diagonali, mentre si spara
        for v, o, sv, so in (('KeyK', 'KeyJ', -1, -1), ('KeyI', 'KeyL', 1, 1), ('ArrowDown', 'ArrowLeft', -1, -1), ('KeyS', 'KeyA', -1, -1)):
            pagina.evaluate('Object.assign(__gioco.mondo.ufo, { f: 35, x: 0, vx: 0, vf: 0, ala: 0 })'); pagina.keyboard.down(v); passa(0.15); pagina.keyboard.down(o); passa(0.35)
            controlla(stato('u.vf') * sv > 5 and stato('u.vx') * so > 5, f'{v} e poi {o}: si va in diagonale')
            pagina.keyboard.up(v); pagina.keyboard.up(o)
        pagina.keyboard.up('Space')
        # da dietro comanda la cloche: giù per salire
        pagina.evaluate('__gioco.portaAlCastello(200); __gioco.mondo.immortale = true'); passa(0.5)
        for tasto, verso in (('ArrowDown', 1), ('ArrowUp', -1)):
            pagina.evaluate('Object.assign(__gioco.mondo.ufo, { y: 10, vf: 0 })'); pagina.keyboard.down(tasto); passa(0.9); pagina.keyboard.up(tasto)
            controlla((stato('u.y') - 10) * verso > 1, f'sul viale {tasto} fa {"salire" if verso > 0 else "scendere"}')
        pagina.evaluate('__gioco.inizia(3)'); passa(0.1)
        pagina.keyboard.press('KeyZ')
        pagina.wait_for_function('__gioco.mondo.ufo.passaggio !== null', timeout=5000)
        controlla('DISCESA' in pagina.locator('#quota').inner_text(), 'Z fa partire subito il cambio di quota')
        pagina.keyboard.press('KeyP'); pagina.wait_for_timeout(300)
        t1 = stato('m.t'); pagina.wait_for_timeout(400)
        controlla(stato('m.t') == t1 and pagina.locator('#pausa').is_visible(), 'P mette in pausa')
        pagina.keyboard.down('KeyK'); pagina.keyboard.down('KeyJ'); pagina.wait_for_timeout(250)
        controlla(pagina.locator('#tasti').inner_text() == 'K + J', 'in pausa si vedono i tasti tenuti premuti')
        pagina.keyboard.up('KeyK'); pagina.keyboard.up('KeyJ')
        pagina.keyboard.press('KeyP'); pagina.wait_for_timeout(300)
        controlla(stato('m.t') > t1, 'P riprende')
        pagina.evaluate('__gioco.suoni.pronti'); controlla(stato('Object.keys(g.suoni.registrati).length') == 39, 'le registrazioni sono arrivate')
        controlla(stato("g.suoni.contesto && g.suoni.contesto.state") == 'running', 'i suoni sono accesi')
        forti = pagina.evaluate(VOLUMI); spinta = forti.pop('spinta'); forti.pop('fermo'); colpo, coda = forti.pop('smorza')
        controlla(12 < colpo - coda < 45, f'un rintocco si smorza piano, non di colpo ({colpo} dB, dopo un secondo e mezzo {coda})')
        controlla(all(x > spinta for x in forti.values()), f'il motore sta sotto agli altri suoni ({spinta} dB; {forti})')
        controlla(min(forti['ali'], forti['botta']) > forti['abbattuto'] - 6, 'ali e tamponamenti si sentono anche fra le esplosioni')

        # Mixer: R lo apre in volo, il cursore cambia il volume vero, si salva, e dopo i clic i tasti guidano ancora
        pagina.evaluate('__gioco.inizia(3)'); pagina.keyboard.press('KeyR'); pagina.wait_for_timeout(200)
        controlla(pagina.locator('#mixer').is_visible() and stato('g.fase') == 'partita', 'R apre il mixer senza fermare la partita')
        riga = pagina.locator('#mixer li', has_text='piccioni'); cursore = riga.locator('input'); q = cursore.bounding_box()
        pagina.mouse.click(q['x'] + q['width'] - 3, q['y'] + q['height'] / 2); pagina.wait_for_timeout(100)
        controlla(stato('g.suoni.volumi.piccioni') == 300 and '"piccioni":300' in pagina.evaluate("localStorage.getItem('go3d-volumi')"), 'il cursore cambia il volume e lo salva')
        riga.locator('button').click(); pagina.wait_for_timeout(200)
        controlla('suona' in (riga.get_attribute('class') or '') and 'stormo' in riga.inner_text(), 'il tasto di ascolto suona e accende il canale')
        pagina.evaluate('Object.assign(__gioco.mondo.ufo, { vx: 0 })'); prima = stato('u.x')
        pagina.keyboard.down('ArrowRight'); passa(0.5); pagina.keyboard.up('ArrowRight')
        controlla(stato('u.x') - prima > 0.3 and stato('g.suoni.volumi.piccioni') == 300, 'dopo un clic sul mixer le frecce guidano la navicella')
        pagina.screenshot(path=FOTO / '38-mixer.png')
        pagina.get_by_text('Copia i livelli').click(); pagina.wait_for_timeout(200)
        controlla('piccioni 300' in pagina.locator('#mixer textarea').input_value(), 'i livelli si copiano come testo')
        pagina.get_by_text('Come prima', exact=True).click(); pagina.wait_for_timeout(100)
        controlla(stato('g.suoni.volumi.piccioni') == 100, 'Come prima rimette i livelli di partenza')
        pagina.keyboard.press('KeyR'); pagina.wait_for_timeout(200)
        controlla(not pagina.locator('#mixer').is_visible(), 'R chiude il mixer')

        # Bombe: X in basso sgancia, e le fasce laterali lo mostrano
        pagina.evaluate("__gioco.inizia(3); Object.assign(__gioco.mondo.ufo, { quota: 'bassa', y: 8, bombe: 5 })"); pagina.wait_for_timeout(300)
        controlla(pagina.locator('#bombe').inner_text().count('●') == 5, 'le bombe si leggono di lato')
        pagina.keyboard.press('KeyX'); pagina.wait_for_timeout(500)
        controlla(stato('u.bombe') == 4, 'X sgancia una bomba')
        fuori = pagina.evaluate('''() => { const t = document.getElementById('tela').getBoundingClientRect();
          return [...document.querySelectorAll('.lato')].every((l) => { const r = l.getBoundingClientRect(); return r.right <= t.left || r.left >= t.right || t.width > 1000; }); }''')
        controlla(fuori, 'le scritte non coprono il gioco')

        # Un tocco brevissimo, giù e su nello stesso fotogramma
        pagina.evaluate('__gioco.inizia(3)'); pagina.wait_for_timeout(300)
        pagina.evaluate("for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'Space' }))")
        pagina.wait_for_timeout(250)
        controlla(stato('m.colpi.length') == 1, 'un tocco brevissimo di SPAZIO spara un colpo')
        # Riprendere con SPAZIO non spara (conta per il pacifista)
        pagina.evaluate('__gioco.mondo.colpi.length = 0')
        pagina.keyboard.press('KeyP'); pagina.wait_for_timeout(200)
        pagina.keyboard.down('Space'); pagina.wait_for_timeout(500)
        controlla(stato('g.fase') == 'partita' and stato('m.colpi.length') == 0, 'riprendere con SPAZIO non spara')
        pagina.keyboard.up('Space')
        # Pagina nascosta: pausa e silenzio
        nascondi = lambda v: pagina.evaluate("v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }", v)
        nascondi(True); pagina.wait_for_timeout(300)
        controlla(stato('g.fase') == 'pausa' and not stato('g.suoni.attivo'), 'a pagina nascosta: pausa e audio fermo')
        nascondi(False); pagina.wait_for_timeout(300)
        controlla(stato('g.suoni.attivo'), 'tornando alla pagina l\'audio riparte')
        # Finestra visibile ma senza fuoco: i tasti non arrivano, quindi pausa
        pagina.keyboard.press('KeyP'); pagina.wait_for_timeout(200); prima = stato('g.fase')
        pagina.evaluate("window.dispatchEvent(new Event('blur'))"); pagina.wait_for_timeout(200)
        controlla(prima == 'partita' and stato('g.fase') == 'pausa', 'se la finestra perde il fuoco il gioco va in pausa')
        # Fine della misura: Invio sul bottone chiude e basta
        pagina.evaluate("__gioco.mostraEsito('prova')"); pagina.wait_for_timeout(200)
        pagina.keyboard.press('Enter'); pagina.wait_for_timeout(300)
        controlla(stato('g.fase') == 'titolo', 'Invio su Chiudi torna al titolo senza far partire la partita')
        pagina.evaluate("__gioco.mostraEsito('prova')"); pagina.wait_for_timeout(200)
        pagina.keyboard.press('Space'); pagina.wait_for_timeout(300)
        controlla(stato('g.fase') == 'titolo', 'anche SPAZIO su Chiudi')
        pagina.keyboard.press('KeyT'); pagina.wait_for_timeout(500)
        controlla('PILOTA AUTOMATICO' in pagina.locator('#avviso').inner_text(), 'durante la misura si legge che guida il pilota')
        pagina.screenshot(path=FOTO / '17-misura.png')
        pagina.keyboard.press('Escape'); pagina.wait_for_timeout(300)
        controlla(stato('g.fase') == 'titolo' and pagina.locator('#avviso').inner_text() == '', 'ESC chiude la misura')
        # Salti dello sviluppatore
        dove = lambda: (stato('g.fase'), stato('m.scorrimento'), stato('m.ufo.quota'))
        pagina.keyboard.press('KeyN'); pagina.wait_for_timeout(500); d = dove()
        controlla(d[0] == 'partita' and 590 < d[1] < 645 and d[2] == 'bassa', f'N dal titolo porta ai grattacieli {d}')
        pagina.screenshot(path=FOTO / '36-salto-grattacieli.png')
        pagina.evaluate('__gioco.mondo.obiettivi.radar = 3; __gioco.mondo.ufo.arma = 5')
        pagina.keyboard.press('KeyB'); pagina.wait_for_timeout(500); d = dove()
        controlla(1290 < d[1] < 1382 and d[2] == 'alta' and stato('m.obiettivi.radar') == 3 and stato('m.ufo.arma') == 5, f'B in volo porta ai palloni, con arma e siti di prima {d}')
        pagina.keyboard.press('KeyN'); pagina.wait_for_timeout(300)
        controlla(dove()[1] < 645, 'in volo N porta ai grattacieli')

    def foto(nome):
        pagina.screenshot(path=FOTO / f'{nome}.png')
    if PARTE in ('tutto', 'foto'):
        # Foto dei momenti chiave, a tempo fermo
        pagina.evaluate('__gioco.ferma(true); __gioco.inizia(11)')
        avanza = lambda n: pagina.evaluate(f'__gioco.avanza({n})')
        avanza(330); foto('2-quota-alta')
        for cosa, x, f in (('navicella nell\'angolo basso', 27, 13), ('navicella in alto', -27, 57), ('nemico appena colpibile', 0, 72)):
            sx, sy = pagina.evaluate(f'(() => {{ const g = __gioco, u = g.mondo.ufo, p = [u.x, u.f]; for (let k = 0; k < 40; k++) {{ u.x = {x}; u.f = Math.min({f}, 57); g.avanza(1, false, undefined, false, k < 39); }} const r = g.vista.sulloSchermo({x}, u.y, {f}); [u.x, u.f] = p; return r; }})()')
            controlla(abs(sx) < 0.95 and abs(sy) < 1, f'{cosa} sta nello schermo ({sx:.2f}, {sy:.2f})')
        passi = 0
        while stato('m.abbattuti') < 3 and passi < 2400:
            avanza(6); passi += 6
        avanza(5); foto('3-abbattuto')
        avanza(45); foto('4-caduta')
        pagina.evaluate('__gioco.mondo.ufo.arma = 4'); avanza(200); foto('5-arma-4')
        pagina.evaluate("__gioco.mondo.raccolte.push({tipo:'riparazione',x:-10,f:34,y:34,t:0},{tipo:'arma',x:10,f:34,y:34,t:0})"); avanza(2); foto('6-raccolte')
        pagina.evaluate('__gioco.avanza(1, false, {dx:0,df:0,fuoco:false,quota:true})')
        avanza(235); foto('7-discesa')
        pagina.evaluate('__gioco.mondo.colpiNemici.push({x:0,f:20,y:34,vx:0,vf:0})')
        avanza(50)
        controlla(stato('m.colpiNemici.some((c) => c.y > 30)') and stato('g.vista.info().colpiNemici') == stato('m.colpiNemici.filter((c) => c.y < 14).length'), 'i proiettili rimasti in alto non si disegnano')
        avanza(260); foto('8-quota-bassa')
        controlla(stato('u.quota') == 'bassa', 'si arriva in quota bassa')
        avanza(300); foto('9-quota-bassa-2')
        avanza(700); foto('10-quota-bassa-3')
        # I tre siti, con una bomba in volo e una andata a segno
        for nome, scorri, x in (('radar', 245, -7.5), ('deposito', 600, -7.5), ('antenna', 1205, -5.5)):
            pagina.evaluate(f"__gioco.inizia(11); Object.assign(__gioco.mondo.ufo, {{ quota: 'bassa', y: 8, bombe: 9, x: {x} }}); __gioco.mondo.scorrimento = {scorri}; __gioco.mondo.immortale = true; __gioco.mondo.castello.fatto = {str(scorri > 960).lower()}")
            pagina.evaluate('__gioco.avanza(20, false)'); foto(f'12-{nome}')
            pagina.evaluate('__gioco.avanza(1, false, {dx:0,df:0,fuoco:false,quota:false,bomba:true})')
            pagina.evaluate('__gioco.avanza(75, false)'); foto(f'13-{nome}-colpito')
            controlla(stato('m.bersagli') == 1, f'{nome}: una bomba, un bersaglio')
        pagina.evaluate('__gioco.inizia(11); __gioco.mondo.immortale = true; __gioco.mondo.t = 12.9'); pagina.evaluate('__gioco.avanza(215, false)'); foto('14-convoglio')
        pagina.evaluate("__gioco.inizia(11); __gioco.mondo.immortale = true; Object.assign(__gioco.mondo.ufo, { quota: 'bassa', y: 8 }); __gioco.mondo.t = 102.9; __gioco.mondo.scorrimento = 380"); pagina.evaluate('__gioco.avanza(150, false)'); foto('14-elicotteri')
        for g in (1, 2, 3):
            pagina.evaluate(f'__gioco.inizia(11, {{ generazione: {g}, giro: {g + 1} }})'); avanza(260); foto(f'15-giro-{g + 1}')
        # Ogni danno del pannello cambia la navicella, e riparando torna identica
        pagina.evaluate("__gioco.inizia(11); __gioco.mondo.immortale = true; window.__impronta = () => { const g = __gioco.vista.ufo.scafo.geometry.attributes; let h = 0; for (const a of [g.position.array, g.color.array]) for (let i = 0; i < a.length; i++) h = (h * 31 + Math.round(a[i] * 1000)) | 0; return h; }; window.__danni = (a) => { const d = __gioco.mondo.ufo.danni; d.applicati = a; d.dettagli = Object.fromEntries(a.map((n) => [n, 1])); __gioco.avanza(2, false); return __impronta(); }; 0")
        danni = lambda *a: pagina.evaluate('(a) => __danni(a)', list(a))
        sana, rotte = danni(), {n: danni('scudo', n) for n in ('stabilizzatori', 'motore', 'arma', 'quota')}
        controlla(len({sana, *rotte.values()}) == 5, 'ogni danno del pannello si vede sulla navicella')
        danni('scudo', 'stabilizzatori', 'motore', 'arma', 'quota'); pagina.evaluate('__gioco.avanza(40, false); __gioco.mondo.ufo.invulnerabile = 0; __gioco.avanza(1, false)'); foto('27-danni')
        controlla(danni() == sana, 'riparata, la navicella torna come nuova')
        # Con pezzi troppo grandi la scheda di Ale tirava righe nere attraverso la campagna (probabile limite: 65 mila vertici)
        grosso = pagina.evaluate('() => { let g = __gioco.vista.ufo.gruppo, m = 0; while (g.parent) g = g.parent; g.traverse((o) => { const p = o.geometry?.attributes?.position; if (p) m = Math.max(m, p.count); }); return m; }')
        controlla(1000 < grosso < 60000, f'nessun pezzo è troppo grande per la scheda ({grosso} vertici)')
        # Aria calda: cambia l'immagine dietro la navicella e non altrove
        caldo = pagina.evaluate('''() => { const v = __gioco.vista, c = document.querySelector('#tela'), gl = c.getContext('webgl2'), W = c.width, H = c.height;
          const foto = (si) => { v.calore.velo.visible = si; v.disegna(); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
          const a = foto(false), b = foto(true), u = __gioco.mondo.ufo, y0 = (v.sulloSchermo(u.x, u.y, u.f)[1] + 1) / 2 * H; let sotto = 0, sopra = 0;
          for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 6) (i / 4 / W < y0 ? sotto++ : sopra++);
          return [sotto, sopra, gl.getError()]; }''')
        controlla(caldo[0] > 300 and caldo[1] == 0 and caldo[2] == 0, f'l\'aria calda trema solo dietro i motori {caldo}')
        # Il pannello dice da che parte si va piano, e si accende mentre ci si va
        controlla(pagina.evaluate("() => { __danni(['scudo', 'stabilizzatori', 'motore']); __gioco.avanza(30, false, { dx: 1, df: 0, fuoco: false, quota: false, bomba: false }); const d = document.querySelector('#d-stabilizzatori'); return d.innerText.includes('PIANO A DESTRA') && d.classList.contains('frena') && document.querySelector('#d-motore').innerText.includes('IN AVANTI'); }"), 'il pannello dice da che parte si va piano'); foto('28-frenata'); danni()
        # Palloni: cavi da schivare in tutte e due le quote, involucro che brucia
        pagina.evaluate("__gioco.inizia(11); { const m = __gioco.mondo; m.immortale = true; m.castello.fatto = true; m.base = 1e9; m.livello.scaletta.forEach((o, i) => m.fatte.add(i)); m.t = 245; m.scorrimento = 245 * 5.5; } __gioco.avanza(30, false)"); foto('31-palloni')
        controlla(0 < stato('g.vista.info().triangoli') < 90000, f"peso dei palloni nei limiti ({stato('g.vista.info().triangoli')})")
        pagina.evaluate("{ const m = __gioco.mondo, p = m.palloni.find((q) => q.f > 35 && q.f < 60); m.colpi.push({ x: p.x + p.vento, f: p.f * 1.134, y: 34, vx: 0, vf: 0, danno: 2 }); } __gioco.avanza(35, false)"); foto('32-pallone-brucia')
        controlla(stato("m.palloni.some((p) => p.stato === 'brucia')"), 'il pallone colpito brucia')
        pagina.evaluate("{ const m = __gioco.mondo; m.immortale = false; Object.assign(m.ufo, { quota: 'bassa', y: 8, invulnerabile: 0 }); const p = m.palloni.find((q) => !q.stato); m.ufo.x = p.x; m.ufo.f = p.f; } __gioco.avanza(3, false)"); foto('33-cavo')
        pagina.evaluate("{ const m = __gioco.mondo; m.ufo.x = 24; } __gioco.avanza(1, false)"); foto('33-palloni-da-sotto')
        controlla('CAVO!' in pagina.locator('#messaggi').inner_text(), 'il cavo si riconosce da uno scontro')
        # Campanili: quelli che suonano esistono davvero, e una bomba li butta giù
        controlla(pagina.evaluate("__gioco.mondo.campane.every((c) => __gioco.vista.torri.some((t) => Math.abs(t.x - c.x) < 0.01 && Math.abs(t.s - c.s % 480) < 0.01))") and stato('m.campane.length') == 3, 'ogni campana che suona ha la sua torre')
        pagina.evaluate("{ __gioco.inizia(11); const m = __gioco.mondo, c = m.campane[1]; m.immortale = true; m.terra.forEach((b) => { b.distrutto = true; }); Object.assign(m.ufo, { quota: 'bassa', y: 8, bombe: 1, x: c.x }); m.scorrimento = c.s - 56; } __gioco.avanza(20, false)"); foto('39-campanile')
        pagina.evaluate("__gioco.avanza(1, false, { dx: 0, df: 0, fuoco: false, quota: false, bomba: true }); __gioco.avanza(75, false)"); foto('39-campanile-colpito')
        controlla(stato('m.campanili') == 1 and 'SI OFFENDE' in pagina.locator('#messaggi').inner_text(), 'il campanile si abbatte e la Terra si offende')
        # Quelli muti crollano lo stesso, ma non contano
        pagina.evaluate("{ __gioco.inizia(11); const m = __gioco.mondo; m.immortale = true; m.terra.forEach((b) => { b.distrutto = true; }); Object.assign(m.ufo, { quota: 'bassa', y: 8, bombe: 1, x: 6 }); m.scorrimento = 447 - 26 - m.ufo.f; window.__cadute = 0; const fila = __gioco.vista.effetti.suoni; fila.push = function (...v) { if (v.includes('campanile')) window.__cadute++; return Array.prototype.push.apply(this, v); }; __gioco.avanza(1, false, { dx: 0, df: 0, fuoco: false, quota: false, bomba: true }); __gioco.avanza(75, false); delete fila.push; }"); foto('39-campanile-muto')
        controlla(stato('m.campanili') == 0 and pagina.evaluate('window.__cadute') == 1, 'un campanile muto crolla sotto una bomba, senza contare')
        # Le forme hanno le facce verso fuori e non sono tubi aperti: per venti versioni gli aerei erano rovesciati e si vedeva l'interno
        forme = pagina.evaluate('''async () => { const M = await import(new URL('js/modelli.js', location.href).href), prova = (g) => { const p = g.toNonIndexed().attributes.position.array, lati = new Map(); let v = 0;
            const k = (i) => [0, 1, 2].map((n) => Math.round(p[i + n] * 1e4)).join();
            for (let i = 0; i < p.length; i += 9) { const [a, b, c, d, e, f, x, y, z] = p.slice(i, i + 9); v += a * (e * z - f * y) - b * (d * z - f * x) + c * (d * y - e * x);
              const q = [k(i), k(i + 3), k(i + 6)]; for (let n = 0; n < 3; n++) { const m = q[n], o = q[(n + 1) % 3]; if (m === o) continue; lati.set(m + '|' + o, (lati.get(m + '|' + o) || 0) + 1); } }
            let aperti = 0; for (const [l, n] of lati) { const [m, o] = l.split('|'); if ((lati.get(o + '|' + m) || 0) !== n) aperti++; } return [v > 0, aperti]; };
          return { corpo: prova(M.fusoliera([[-1, 0.3, 0.3], [0, 0.6, 0.5], [1, 0.4, 0.3, 0.1, 0.2]])), destra: prova(M.ala([[0.5, 0, 1, 0.2], [2, 0, 1, 0.2]], 1))[0], sinistra: prova(M.ala([[0.5, 0, 1, 0.2], [2, 0, 1, 0.2]], -1))[0] }; }''')
        controlla(forme == {'corpo': [True, 0], 'destra': True, 'sinistra': True}, f'aerei con le facce verso fuori, e chiusi {forme}')
        # Persone: sui marciapiedi veri, lontano dai muri; una bomba le fa scappare e buttare a terra
        muri = pagina.evaluate('''async () => { const q = (n) => import(new URL('js/' + n, location.href).href), [{ viale, PASSEGGIO }, { CASE }, { CITTA, CASTELLO, GRATTACIELI }] = await Promise.all(['citta.js', 'pianta.js', 'livelli.js'].map(q)); let m = 99;
          for (const [, , c] of CASE) for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; for (let k = 0; k < 1; k += 0.05) { const x = (c[i] + (c[j] - c[i]) * k) / 10, s = (c[i + 1] + (c[j + 1] - c[i + 1]) * k) / 10 + CASTELLO.s; if (s > PASSEGGIO.da - 1 && s < PASSEGGIO.a + 1 && Math.abs(s - GRATTACIELI) > 30) m = Math.min(m, Math.abs(x - viale(s))); } } return m; }''')
        controlla(muri > 7.9, f'fra i marciapiedi e le case c\'è spazio ({muri:.1f})')
        pagina.evaluate("__gioco.inizia(11); __gioco.avanza(2, false)")
        conta = lambda t: stato(f"g.vista.persone.gente.filter((p) => p.tipo === '{t}').length")
        controlla(conta('passante') > 30 and conta('soldato') >= 24 and conta('contadino') > 40, 'passanti, soldati e contadini ci sono')
        controlla(stato("g.vista.persone.gente.every((p) => p.luogo === 'viale' || g.vista.libero(p.x, p.s))"), 'nessuno nasce in un muro, in un albero o nell\'acqua')
        pagina.evaluate("{ const g = __gioco, m = g.mondo, c = g.vista.persone.gente.find((p) => p.tipo === 'contadino' && Math.abs(p.x) < 20 && p.s > 90); m.immortale = true; m.base = 1e9; Object.assign(m.ufo, { quota: 'bassa', y: 8, bombe: 1, x: c.x }); m.scorrimento = c.s - 27 - m.ufo.f; window.__dove = [c.x, c.s]; m.campane.forEach((q) => { q.distrutto = true; }); m.terra.forEach((q) => { q.distrutto = true; }); g.avanza(1, false, { dx: 0, df: 0, fuoco: false, quota: false, bomba: true }); g.avanza(30, false); }"); foto('40-persone-fuga')
        pagina.evaluate("__gioco.avanza(110, false)"); foto('40-persone-terra')
        controlla(pagina.evaluate("(() => { const [x, s] = __dove, v = __gioco.vista.persone.gente.filter((p) => Math.hypot(p.x - x, p.s - s) < 11); return v.length > 0 && v.every((p) => p.fa === 'terra' && Math.hypot(p.x - x, p.s - s) > 2.6 && __gioco.vista.libero(p.x, p.s)); })()"), 'dopo la bomba sono tutti a terra, e nessuno è sotto lo scoppio')
        # Il boss: spunta in fondo, si vede che cosa gli manca, carica di fronte, ci supera, vira, cade
        scheletro = lambda: pagina.evaluate("() => { let g = __gioco.vista.ufo.gruppo, n = 0; while (g.parent) g = g.parent; g.traverseVisible((o) => { if (o.isMesh) n = (n * 31 + (o.geometry.attributes.position?.count || 0)) | 0; }); return n; }")
        fino = lambda quando: pagina.evaluate("() => { const g = __gioco, m = g.mondo; for (let i = 0; i < 3000 && !(m.boss && (%s)); i++) g.avanza(1, false, undefined, false, true); g.avanza(1, false); }" % quando)
        aspetti = []
        for nome, siti in (('intatto', '{}'), ('senza-radar', '{ radar: 3 }'), ('senza-deposito', '{ deposito: 3 }'), ('senza-antenna', '{ antenna: 3 }')):
            pagina.evaluate(f"__gioco.inizia(11); __gioco.mondo.immortale = true; __gioco.portaAlBoss({siti}); __gioco.mondo.ufo.y = 40"); fino("m.boss.fase === 'arriva' && m.boss.f < 165")
            if nome != 'intatto': controlla('INDEBOLITO' in pagina.locator('#allarme').inner_text(), f'boss {nome}: lo schermo dice che cosa gli manca')
            fino("m.boss.passo === 'carica' && m.boss.f < 55"); foto(f'34-boss-{nome}'); aspetti.append(scheletro())
        controlla(len(set(aspetti)) == 4, 'radar, deposito e antenna distrutti si vedono sul boss')
        # anche fuori linea si vede dov'è la parte da colpire, e l'ordine scritto cambia col momento
        fino("m.boss.passo === 'sorpasso' && m.boss.f > 50"); pagina.evaluate("{ for (let i = 0; i < 20; i++) { __gioco.mondo.ufo.x = __gioco.mondo.boss.x + 5.2; __gioco.avanza(1, false, undefined, false, i < 19); } }"); foto('34-boss-guida')
        fuori = pagina.evaluate("(() => { const g = __gioco, m = g.mondo, p = m.boss.parti[3], v = g.vista.guida; return [!!m.boss.mira, v ? Math.hypot(v.x - p.x, v.y - p.y, v.z + p.f) : 99]; })()")
        controlla(not fuori[0] and fuori[1] < 0.5, f'fuori linea un cerchio sottile segna il reattore {fuori}')
        scarto = pagina.evaluate("(() => { const g = __gioco, m = g.mondo, p = m.boss.parti[3]; for (let i = 0; i < 9 && !m.boss.mira; i++) { m.ufo.x = p.x; g.avanza(1, false); } const v = g.vista.mirino; return m.boss.mira === p ? Math.hypot(v.x - p.x, v.y - p.y, v.z + p.f) : 99; })()")
        controlla(scarto < 1.5, f'in linea il cerchio rosso si accende subito al suo posto (scarto {scarto:.2f})')
        controlla(pagina.locator('#ordine').is_visible() and 'REATTORE' in pagina.locator('#ordine').inner_text(), 'e si legge che cosa fare')
        for nome, quando in (('sorpasso', "m.boss.passo === 'sorpasso' && m.boss.f > 50"), ('virata', "m.boss.passo === 'virata' && m.boss.arco > 1")):
            fino(quando); foto(f'34-boss-{nome}')
            sx, sy = pagina.evaluate('(() => { const g = __gioco, b = g.mondo.boss; return g.vista.sulloSchermo(b.x, b.y, b.f); })()')
            controlla(abs(sx) < 1 and abs(sy) < 0.95, f'{nome}: il boss sta nello schermo ({sx:.2f}, {sy:.2f})')
        fino("m.boss.passo === 'virata' && m.colpiNemici.filter((c) => c.razzo).length > 3"); foto('34-boss-razzi')
        controlla(stato("m.colpiNemici.filter((c) => c.razzo).length") == 4, 'nella virata volano quattro razzi')
        for x, y in ((0, 35), (21, 41), (-21, 30)):
            sx, sy = pagina.evaluate(f'(() => {{ const g = __gioco, u = g.mondo.ufo; for (let k = 0; k < 40; k++) {{ u.x = {x}; u.y = {y}; g.avanza(1, false, undefined, false, k < 39); }} return g.vista.sulloSchermo(u.x, u.y, u.f); }})()')
            controlla(abs(sx) < 0.8 and abs(sy) < 0.9, f'contro il boss la navicella sta nello schermo ({sx:.2f}, {sy:.2f})')
        fino("m.boss.passo === 'sorpasso' && m.boss.f > 50")
        scarto = pagina.evaluate("() => { const g = __gioco, m = g.mondo, p = m.boss.parti[3]; for (let i = 0; i < 20; i++) { m.ufo.x = p.x; g.avanza(1, false, undefined, false, i < 19); } const v = g.vista.mirino; return Math.hypot(v.x - p.x, v.y - p.y, v.z + p.f); }")
        controlla(scarto < 1.5, f'il mirino sta sul reattore (scarto {scarto:.2f})')
        # un duello intero col pilota: i triangoli si guardano in ogni momento, non in uno solo
        pagina.evaluate("__gioco.inizia(11); __gioco.mondo.immortale = true; __gioco.portaAlBoss(); __gioco.mondo.ufo.arma = 5")
        picco = pagina.evaluate("() => { const g = __gioco, m = g.mondo; let n = 0; for (let i = 0; i < 400 && m.boss?.fase !== 'cade'; i++) { g.avanza(12, true); n = Math.max(n, g.vista.info().triangoli); } return n; }")
        controlla(0 < picco < 90000, f'peso del boss nei limiti per tutto il duello ({picco})')
        controlla(stato("m.boss.fase === 'cade'"), 'il pilota abbatte il boss')
        esteso = pagina.evaluate('__gioco.vista.esteso()')
        controlla(esteso[0] >= 300 and esteso[1] >= 320, f'col boss la campagna arriva alla foschia, di lato e in fondo {esteso}')
        pagina.evaluate("__gioco.avanza(110)"); foto('35-boss-cade')
        # Chi è in alto trova il mondo fermo e il conto alla rovescia
        pagina.evaluate("__gioco.inizia(11); __gioco.portaAlCastello(425); Object.assign(__gioco.mondo.ufo, { quota: 'alta', y: 34 }); __gioco.mondo.immortale = true; __gioco.avanza(200, false)"); foto('17-attesa-in-alto')
        controlla('SCENDI CON Z' in pagina.locator('#attesa').inner_text(), 'in alto si legge quanto tempo resta per scendere')
        controlla(pagina.locator('#allarme').is_visible() and 'PREMI Z' in pagina.locator('#allarme').inner_text(), 'e l\'avviso grande sta sopra il gioco')
        # Viale Cavour: planata fra i grattacieli, poi il viale
        pagina.evaluate("__gioco.avanza(1, false, { dx: 0, df: 0, fuoco: false, quota: true, bomba: false })")
        pesi = []
        for f, nome in ((380, 'grattacieli'), (300, 'planata'), (200, 'viale')):
            pagina.evaluate(f'for (let i = 0; i < 99 && __gioco.mondo.castello.f > {f} + 4; i++) __gioco.avanza(60, false)'); foto(f'25-{nome}')
            pesi.append(stato('g.vista.info().triangoli'))
        sx, sy = pagina.evaluate('__gioco.vista.sulloSchermo(__gioco.mondo.ufo.x, __gioco.mondo.ufo.y, __gioco.mondo.ufo.f)')
        controlla(stato('m.castello.dentro') and abs(sx) < 0.5 and abs(sy) < 0.9, 'si percorre viale Cavour')
        print('viale:', pesi)
        controlla(0 < min(pesi) and max(pesi) < 95000, 'peso del viale nei limiti')
        scarto = pagina.evaluate('''() => { const g = __gioco, m = g.mondo; for (let i = 0; i < 90; i++) { const n = m.nemici.find((q) => q.rotta === 'difesa' && q.f < 90 && q.f > 40); if (n) m.ufo.x = n.x; g.avanza(6, false); if (m.castello.mira?.rotta && n === m.castello.mira) { m.ufo.x = n.x; g.avanza(20, false); const q = m.castello.mira; if (q?.rotta) return Math.hypot(g.vista.mirino.x - q.x, g.vista.mirino.y - q.y, g.vista.mirino.z + q.f); } } return 99; }''')
        foto('26-mirino'); controlla(scarto < 1, f'il mirino sta sul nemico agganciato (scarto {scarto:.2f})')
        # Castello: arrivo, assalto, torri a terra, rovine dall'alto
        pagina.evaluate('__gioco.inizia(11); __gioco.portaAlCastello(); __gioco.mondo.immortale = true; __gioco.avanza(60, false)'); foto('18-castello-arrivo')
        pagina.evaluate('__gioco.avanza(225, false)'); foto('18-difensori'); pagina.evaluate('__gioco.avanza(130, false)'); foto('18-difensori-2')
        controlla(stato("m.nemici.filter((n) => n.rotta === 'difesa').length") >= 3, 'i difensori arrivano dal castello')
        for x, y in ((0, 8), (21, 15), (-21, 6.5)):
            sx, sy = pagina.evaluate(f'(() => {{ const g = __gioco, u = g.mondo.ufo; g.avanza(90, false); for (let k = 0; k < 40; k++) {{ u.x = {x}; u.y = {y}; g.avanza(1, false, undefined, false, k < 39); }} return g.vista.sulloSchermo(u.x, u.y, u.f); }})()')
            controlla(abs(sx) < 0.75 and abs(sy) < 0.9, f'da dietro la navicella sta nello schermo ({sx:.2f}, {sy:.2f})')
        pagina.evaluate('__gioco.mondo.ufo.x = 0; __gioco.avanza(200)'); foto('19-castello')
        # torri dietro: da bassi cerchio giallo e «alzati», da sopra le mura cerchio rosso. Si rimette tutto com'era
        metti = lambda y: pagina.evaluate("(y) => { const g = __gioco, m = g.mondo; m.nemici = []; for (let i = 0; i < 20; i++) { Object.assign(m.ufo, { x: -14, y }); m.castello.parti[0].giu = m.castello.parti[1].giu = true; g.avanza(1, false); } return [!!m.castello.mira, !!g.vista.guida, document.getElementById('ordine').innerText]; }", y)
        basso = metti(7.5); foto('35-castello-alzati'); alto = metti(13); foto('36-castello-a-segno')
        controlla(basso[:2] == [False, True] and 'ALZATI' in basso[2], f'da bassi la torre dietro ha il cerchio giallo {basso}')
        controlla(alto[:2] == [True, False] and 'SPARA' in alto[2], f'da sopra le mura il cerchio è rosso {alto}')
        pagina.evaluate("__gioco.mondo.castello.parti[0].giu = __gioco.mondo.castello.parti[1].giu = false; __gioco.avanza(1, false)")
        castello = stato('g.vista.info()')
        print('castello:', castello['triangoli'], 'triangoli,', castello['chiamate'], 'chiamate')
        controlla(castello['triangoli'] < 95000 and castello['chiamate'] < 100, 'peso del castello nei limiti')
        # le prove di prima hanno consumato parte del tempo dell'assalto: lo si ridà intero
        pagina.evaluate('__gioco.mondo.castello.resta = 26; for (let i = 0; i < 200 && __gioco.mondo.castello.chiude === null; i++) __gioco.avanza(12)'); pagina.evaluate('__gioco.avanza(60)'); foto('20-castello-crollo')
        controlla(stato('m.castello.parti.every((p) => p.giu)') and pagina.locator('#o-castello').get_attribute('class') == 'fatto', 'il castello crolla e l\'obiettivo si accende')
        pagina.evaluate('__gioco.avanza(420)'); foto('21-rovine')
        controlla(stato('u.quota') == 'alta' and abs(pagina.evaluate('__gioco.vista.sulloSchermo(0, 34, 72)')[1]) < 1, 'dopo il castello la visuale torna dall\'alto')
        # I caratteri, e una casa di città centrata da un elicottero
        pagina.evaluate("__gioco.inizia(11); __gioco.mondo.immortale = true; __gioco.mondo.t = 30.4; __gioco.avanza(5, false); for (let i = 0; i < 20 && !__gioco.mondo.nemici.some((n) => n.aspetta !== undefined); i++) __gioco.avanza(15, false); __gioco.avanza(10, false)"); foto('22-pazzo')
        controlla(stato("m.nemici.some((n) => n.aspetto === 'pazzo')"), 'arriva il pazzo')
        # una bomba sulla strada fa saltare un mezzo, e lo sanno anche quelli dopo: la partita nuova riparte intera
        pagina.evaluate("__gioco.inizia(11); Object.assign(__gioco.mondo.ufo, { quota: 'bassa', y: 8 }); __gioco.mondo.base = 1e9; __gioco.avanza(5, false); { const v = __gioco.vista.vita, m = v.mezzi.find((q) => q.via === 'campagna' && q.s > 30 && q.s < 110) || v.mezzi.find((q) => q.via === 'campagna'); __gioco.vista.effetti.abbatte(m.x, 0, __gioco.mondo.scorrimento - m.s, 2, 1); } __gioco.avanza(20, false)"); foto('30-mezzo-colpito')
        controlla(stato('g.vista.vita.mezzi.some((q) => q.rotto > 0)'), 'una bomba in strada fa saltare un mezzo')
        controlla(stato('m.danni.mezzo') == 1, 'il mezzo distrutto conta per la Terra che impara')
        pagina.evaluate('__gioco.inizia(11); __gioco.avanza(5, false)'); controlla(stato('g.vista.vita.mezzi.length > 20 && !g.vista.vita.mezzi.some((q) => q.rotto)'), 'partita nuova, strade intere')
        # travolti: si legge, e si distingue da un aereo abbattuto
        pagina.evaluate("__gioco.inizia(11); { const m = __gioco.mondo; m.base = 1e9; m.ufo.invulnerabile = 0; m.nemici = [{ id: 9, tipo: 'caccia', x: m.ufo.x, x0: m.ufo.x, f: m.ufo.f + 2, y: m.ufo.y, vx: 0, vf: -20, velocita: 20, pausa: 9, punti: 1, aspetto: 'pazzo', hp: 3, rotta: 'dritta', lato: 1, t: 0, spara: 99, morto: false }]; } __gioco.avanza(5, false)"); foto('29-scontro')
        controlla('SCONTRO! SCUDO PERSO' in pagina.locator('#messaggi').inner_text(), 'lo scontro si legge')
        # chi arriva in fondo non vede sparire la navicella
        pagina.evaluate("__gioco.inizia(11); __gioco.mondo.ufo.invulnerabile = 0; __gioco.portaAlBoss(); __gioco.avanza(240, false, undefined, false, true); Object.assign(__gioco.mondo.boss, { fase: 'ritira', t: 99 }); __gioco.avanza(3, false)")
        controlla(stato("m.esito === 'compiuta' && g.vista.ufo.gruppo.visible"), 'a livello compiuto la navicella resta in volo')
        pagina.evaluate("__gioco.inizia(11); __gioco.portaAlCastello(); __gioco.mondo.castello.fatto = true; __gioco.mondo.base = 1e9; __gioco.mondo.scorrimento = 860; __gioco.avanza(1, false); __gioco.vista.effetti.rotte = 0; const q = __gioco.vista.effetti.urta; __gioco.vista.effetti.urta = (...a) => { const r = q(...a); __gioco.vista.effetti.rotte += r.length; return r; }; for (const x of [-22, -17, -12, -7, 7, 12, 17, 22]) __gioco.vista.effetti.precipita({ x, y: 14, f: 45, vx: 0, vf: -9, aspetto: 'elicottero' }); __gioco.avanza(95, false)"); foto('23-casa-colpita')
        # la caduta ha del caso: una fila di aerei dove le case sono fitte, così qualcuna è colpita sempre
        controlla(stato('g.vista.effetti.rotte') > 0, 'un aereo caduto sulle case le fa crollare')
        controlla(stato('m.danni.casa + m.danni.albero') > 0, 'le case crollate contano per la Terra che impara')
        pagina.evaluate("__gioco.inizia(11); { const m = __gioco.mondo; m.base = 1e9; m.livello.scaletta.forEach((o, i) => m.fatte.add(i)); __gioco.avanza(5, false); const e = __gioco.vista.effetti, c = e.casaVicina(0, -55, 40); window.__casa = !!c; e.precipita({ x: c.x + 8, y: 14, f: 2 - c.z, vx: 0, vf: -9, aspetto: 'elicottero' }); } __gioco.avanza(110, false)")
        controlla(pagina.evaluate('window.__casa') and stato('m.danni.casa') == 1, 'chi precipita vicino a una casa ci finisce sopra')
        for s, q, y in ((650, 'alta', 34), (1165, 'alta', 34)):
            pagina.evaluate(f"__gioco.inizia(11); __gioco.mondo.base = 1e9; __gioco.mondo.castello.fatto = true; __gioco.mondo.scorrimento = {s}; __gioco.avanza(1, false)"); foto(f'24-confine-{s}')
        # Aereo caduto nel fiume: affonda
        pagina.evaluate("__gioco.inizia(11); __gioco.vista.effetti.acqua = () => true; Object.assign(__gioco.mondo.ufo, { quota: 'bassa', y: 8 }); __gioco.avanza(1, false); __gioco.vista.effetti.precipita({ x: 6, y: 12, f: 45, vx: 0, vf: -13, aspetto: 'elica' })")
        pagina.evaluate('__gioco.avanza(70, false)'); foto('16-acqua')
        i = stato('g.vista.info()')
        print('disegno:', i)
        lato = lambda x: pagina.evaluate(f'(() => {{ const g = __gioco, u = g.mondo.ufo, p = u.x; for (let k = 0; k < 40; k++) {{ u.x = {x}; u.vx = 0; g.avanza(1, false, undefined, false, k < 39); }} const r = g.vista.sulloSchermo(u.x, u.y, u.f)[0]; u.x = p; return r; }})()')
        controlla(all(abs(lato(x)) < 0.05 for x in (-8, 0, 8)), 'di lato la visuale segue la navicella')
        controlla(lato(27) > 0.5 and lato(-27) < -0.5, 'e si ferma ai bordi del campo')
        pesi = pagina.evaluate("Array.from({ length: 24 }, (_, k) => { __gioco.mondo.scorrimento = k * 20; __gioco.avanza(1, false); return __gioco.vista.info().triangoli; })")
        print('triangoli lungo il giro:', min(pesi), '-', max(pesi))
        controlla(0 < min(pesi) and max(pesi) < 95000 and i['chiamate'] < 90, 'peso del disegno nei limiti su tutto il giro')
    if PARTE in ('tutto', 'livelli'):
        pagina.evaluate('__gioco.ferma(true); __gioco.vista.effetti.acqua = () => false')
        # memoria: tante entrate e uscite non devono accumulare oggetti
        giro = 'for (let n = 0; n < 1; n++) { __gioco.inizia(11 + n); __gioco.mondo.immortale = true; while (!__gioco.mondo.finita) __gioco.avanza(600, true, null, true); }'
        # le prime due partite caricano le forme al primo uso (provato: da 119 a 127, poi ferme per altre tre)
        pagina.evaluate(giro.replace('11 + n', '13 + n')); pagina.evaluate(giro); i = stato('g.vista.info()'); memoria = (i['geometrie'], i['immagini'])
        pagina.evaluate(giro.replace('11 + n', '12 + n'))
        controlla(stato('m.bersagli') > 6, 'il pilota gioca il livello intero anche nel browser')
        c = stato('g.vista.info().chiamate')
        i = stato('g.vista.info()')
        controlla(i['geometrie'] <= memoria[0] + 4 and i['immagini'] <= memoria[1] + 1, f"la memoria video non cresce ({memoria} -> {i['geometrie']}, {i['immagini']})")
        controlla(c < 120, f'dopo livelli interi il disegno non cresce ({c} chiamate)')
        pagina.evaluate('__gioco.ferma(false); __gioco.inizia(1); __gioco.mondo.ufo.vite = 0; __gioco.mondo.finita = true')
        # SPAZIO premuto da dentro la pagina appena compare il rapporto: da fuori, a PC carico, arriverebbe dopo il secondo di protezione
        pagina.evaluate('''() => new Promise((fatto) => { const tasto = (t) => window.dispatchEvent(new KeyboardEvent(t, { code: 'Space', key: ' ', bubbles: true }));
            const guarda = () => { if (__gioco.fase !== 'fine') return requestAnimationFrame(guarda); tasto('keydown'); window.__premuto = true; setTimeout(() => { tasto('keyup'); fatto(); }, 300); }; guarda(); })''')
        controlla(stato('g.fase') == 'fine', 'il rapporto finale non si salta subito')
        foto('11-fine')
        pagina.wait_for_timeout(1200); pagina.keyboard.press('Space'); pagina.wait_for_timeout(500)
        controlla(stato('g.fase') == 'partita', 'SPAZIO dopo la fine ricomincia')
    b.close()

controlla(not guai, 'nessun errore o avviso del browser' + (': ' + ' | '.join(guai[:4]) if guai else ''))
print(f'{prove} controlli, {len(errori)} falliti')
sys.exit(1 if errori or prove < 6 else 0)
