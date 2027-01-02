# GAME OVER 3D: istruzioni per Claude Code

Sparatutto 3D nel browser: il giocatore guida la navicella degli invasori sopra Ferrara (nel codice si chiama `ufo`, ma è un caccia, non un disco). Riscrittura da zero del gioco 2D in Godot. Three.js, nessuna compilazione: la pagina si apre così com'è.
Ale decide gusto e priorità e non è un programmatore: italiano semplice, rapporti brevi, errori e risultati sgraditi detti per primi. Le scelte tecniche le fa Claude e le dichiara.

## Da leggere all'inizio
`docs/STATO.md` (dove siamo), poi `docs/DA-FARE.md` (si prende la prima voce). Il resto solo se serve: `docs/DISEGNO.md` (com'è il gioco), `docs/DECISIONI.md`, `docs/METODO.md` (lezioni).

## Mappa del codice
| File | Cosa contiene |
|---|---|
| `js/regole.js` | numeri e regole pure: danni, armi, quota |
| `js/livelli.js` | la scaletta: che cosa arriva, quando, a che quota; i siti a terra |
| `js/mondo.js` | la partita, senza grafica; gira anche in Node |
| `js/tempo.js` | passi per fotogramma: stessa velocità a ogni frequenza di schermo |
| `js/pilota.js` | giocatore automatico (collaudi, titolo, Misura) |
| `js/vista.js` | disegno, telecamera, luci; legge lo stato, non decide nulla |
| `js/modelli.js`, `terreno.js`, `effetti.js` | forme, campagna e nuvole, esplosioni |
| `js/citta.js`, `castello.js` | centro di Ferrara e Castello Estense; `pianta.js` è generato da `strumenti/pianta.py` (OpenStreetMap, ODbL: l'attribuzione nel titolo non si toglie) |
| `js/vita.js`, `comparse.js` | mezzi sulle strade e piccioni: come si muovono (senza grafica, gira in Node) e come si disegnano. Solo spettacolo, la partita non ne sa nulla |
| `js/persone.js` | passanti, plotoni e contadini: come si muovono e scappano (gira in Node). Dove possono camminare lo dicono `creaPassi` in `terreno.js` e `PASSEGGIO`, `PIAZZA` in `citta.js`; li disegna `comparse.js` |
| `js/viale.js` | la linea di strada seguita da mezzi e passanti in città (gira in Node) |
| `js/palloni.js`, `palloni-disegno.js` | palloni di sbarramento: regole (gira in Node) e disegno |
| `js/campane.js` | campanili che suonano e si zittiscono con una bomba: regole (gira in Node). Le torri le costruisce `terreno.js` |
| `js/boss.js`, `boss-disegno.js` | boss di Ferrara: regole (gira in Node) e disegno |
| `js/calore.js` | aria calda dietro i motori: ricopia un pezzo dell'immagine già disegnata e lo sposta |
| `js/fuliggine.js` | sporco sui bordi della visuale da dietro: motori e razzi del boss |
| `js/rovine.js` | case e alberi che crollano se colpiti, e tornano interi fuori dallo schermo |
| `js/pitture.js` | tutte le immagini (livree, campi, tetti, nuvole), calcolate all'avvio. I fogli vanno aperti con `willReadFrequently`, altrimenti la scheda di Ale rallenta di 2,5 ms ovunque |
| `js/suoni.js` | suoni sintetizzati e registrazioni (`suoni/`, solo CC0, provenienza in `README.md`), una voce sola per raffica. `CANALI`: in che canale del mixer sta ogni suono e i volumi di partenza |
| `js/mixer.js` | pannello dei volumi (tasto R) |
| `js/gioco.js` | fasi, ciclo, tasti. `VERSIONE` sta qui |
| `lib/` | three.js r188, non si apre e non si modifica |

Regola di fondo: `mondo.js` non importa mai grafica o suoni. Comunica solo con lo stato e con `m.eventi`.

## Collaudi
- `npm test`: regole e partite intere (secondi). Sempre prima di un commit.
- `node tests/rotture.mjs`: rompe il gioco apposta; una regola nuova porta la sua rottura.
- `tests/browser.py`: tasti veri e foto in `tests/uscite/`. Le foto **si guardano**.
- Il giro lungo (200 semi) sta su GitHub: `gh workflow run collaudi.yml`.
- Python dei collaudi: `.venv/bin/python` (playwright 1.60.0, fuori da git). Chrome non parte dentro il recinto di sicurezza dei comandi: questi collaudi si lanciano fuori.
- `strumenti/ascolta.py`: registra i suoni del gioco in `ascolto/`, da far sentire ad Ale.
- `python3 strumenti/gioca.py`: il gioco dalla cartella locale, su http://127.0.0.1:8123 (con un doppio clic su `index.html` Chrome blocca i moduli).
- `strumenti/foto.py`: foto di un momento scelto, sulla scheda vera.
- `tests/scheda.py . [altra copia]`: costo di un'immagine sulla scheda vera, confrontabile fra due versioni (ultimi valori in `docs/STATO.md`; il limite è 16,7). Si rifà quando cambia la grafica.
- `tests/prova_t.py . [altra copia]`: il tasto T in automatico sulla scheda vera, per confrontare due versioni (segna meno di quello di Ale).
- La prova finale della fluidità è il tasto T sul PC di Ale (Quadro FX 4800 del 2008, Chrome): mediana sotto 17,5 ms, 95% sotto 25. Limite: 90.000 triangoli.
- Il PC scalda: un collaudo del browser per volta.
- Quando Ale sta scegliendo (suoni, colori, forme) si raccolgono tutte le scelte e il giro lungo del browser si fa una volta sola, alla fine.
- Revisore indipendente a fine passo e sul codice delicato; non per testi e colori.

## Git
- Commit e push li fa Claude, a collaudi verdi: solo `main` e tag, mai `--force`.
- File aggiunti uno per uno, mai `git add -A`. Il progetto è pubblico: niente email, nomi veri o file personali.
- A ogni versione: `VERSIONE`, poi `python3 strumenti/versione.py` (scrive la versione in `index.html`), `CHANGELOG.md`, tag `vX.Y.Z`, `docs/STATO.md` riscritto (una pagina).
- Dopo il push si guarda l'esito dei controlli.
