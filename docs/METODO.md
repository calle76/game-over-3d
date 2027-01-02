# Lezioni

Una riga a ogni errore che costa tempo, con il cambio applicato subito.

| Data | Cosa è successo | Cosa cambia |
|---|---|---|
| 1 gen 2027 | Lo script delle rotture dava «tutte viste», ma un collaudo era già rosso a gioco sano: non dimostrava niente | `rotture.mjs` controlla prima che il gioco sano sia verde |
| 1 gen 2027 | Gli aerei si abbattevano fuori dallo schermo. Si è visto dalla misura dei buchi (7,9 s senza nemici) e dalle foto | Collaudo e rottura dedicati; il buco massimo è scritto nei collaudi |
| 1 gen 2027 | Una foto lenta faceva scadere l'attesa che il collaudo doveva misurare | Nei collaudi a tempo la foto si fa dopo il controllo |
| 1 gen 2027 | Revisore: 9 difetti che i miei collaudi non vedevano, fra cui il gioco più veloce del 25% a 75 Hz; 10 rotture su 13 sfuggivano | Ogni regola nasce con la sua rottura; il tempo sta in `tempo.js`, collaudato da 30 a 240 Hz |
| 1 gen 2027 | Ho disegnato un disco volante perché il codice 2D dice «UFO», senza guardare l'immagine: era una navicella | Prima di ridisegnare qualcosa del 2D si apre il suo disegno |
| 1 gen 2027 | Credevo che la fluidità si potesse misurare solo col tasto T | `tests/scheda.py` misura sulla Quadro vera, senza finestre; T resta la prova finale |
| 1 gen 2027 | Ombre dei nemici ferme, viste da Ale: aerei e terreno scorrevano quasi alla stessa velocità. Nelle foto ferme non si vede | Collaudo sulla differenza di velocità; il movimento si controlla con più foto in sequenza, non con una |
| 1 gen 2027 | L'aria calda era perfetta nel browser dei collaudi, che ha una scheda simulata, e da Ale non esisteva (`gl_FragCoord` sbagliato sulla sua scheda) | Un effetto grafico si guarda anche sulla scheda vera: `tests/scheda.py` conta i punti cambiati |
| 1 gen 2027 | Con gli alberi troppo fitti sulla scheda di Ale comparivano righe nere attraverso i campi, sparite alleggerendoli (probabile limite di 65 mila vertici per pezzo) | Collaudo sul pezzo più grande: meno di 60 mila vertici |
| 1 gen 2027 | Fumo ed esplosioni quasi invisibili sulla scheda di Ale da sempre: i `THREE.Points` leggono male `gl_PointCoord` | Niente `THREE.Points`: quadratini. Ogni effetto nuovo si fotografa sulla scheda vera accanto a SwiftShader |
| 1 gen 2027 | Le partite automatiche usavano quasi tutte il volo semplice, mentre Ale gioca in SIMULAZIONE | 20 partite in SIMULAZIONE a ogni `npm test` |
| 1 gen 2027 | Il revisore ha trovato difetti nei passaggi: fine livello, secondo giro, castello appena caduto | Ogni cosa nuova si prova anche nel momento in cui finisce e nel giro dopo |
| 1 gen 2027 | Il giro lungo non si lanciava da molte versioni, e un limite tarato su 3 partite falliva su 200 | Giro lungo a ogni versione che tocca le regole; i limiti di difficoltà si mettono sulla media |
| 1 gen 2027 | Il costo del solo disegno era nei limiti e il tasto T di Ale diceva «non liscio»: il margine era già finito | Dopo la grafica si confronta anche con `tests/prova_t.py`, e si tiene margine prima di aggiungere |
| 1 gen 2027 | Ali e tamponamenti non si sentivano: partivano, ma coperti da motore ed esplosioni. Abbassare di un terzo all'orecchio è quasi niente | I volumi si misurano in decibel (`VOLUMI` in `tests/browser.py`), uno rispetto all'altro |
| 1 gen 2027 | Le rotture, cresciute a 121, hanno superato i 5 minuti su GitHub e i controlli si sono annullati | Girano in tre gruppi; «annullato» non vale come verde |
| 2 gen 2027 | Il pilota pacifista moriva quasi sempre contro il boss in SIMULAZIONE: sembrava il boss troppo duro, era il pilota che non contava la propria inerzia | Prima di toccare la difficoltà si provano più modi di guidare (fermo, a caso, che schiva) e si confrontano |
| 2 gen 2027 | Due rotture del boss sfuggivano: nel collaudo mancavano i colpi in volo, e la navicella era appena esplosa | Un collaudo «non succede niente» prepara prima la situazione in cui potrebbe succedere |
| 2 gen 2027 | Le rotture duravano troppo: ognuna giocava anche le partite intere | Prima le regole (4 secondi), le partite solo se restano verdi |
| 2 gen 2027 | La prima misura sulla scheda dava 49 ms invece di 7: era aperto un altro Chrome | Si guarda che cosa gira sul PC, e si confrontano le due versioni alternandole |
| 2 gen 2027 | Il collaudo del ritiro toglieva a mano i colpi in volo: nascondeva che potevano uccidere a boss già ritirato. L'ha trovato il revisore | Un collaudo non sistema la scena al posto del gioco: se serve farlo, è il gioco che sbaglia |
| 2 gen 2027 | Pubblicata la 0.18.0 con una rottura diventata «non valida»: dopo le correzioni del revisore avevo riprovato solo quelle del boss | Dopo aver toccato righe vecchie si controlla che tutte le rotture trovino ancora il loro testo |
| 2 gen 2027 | Nel duello a passaggi il boss inseguiva solo al primo giro, e la protezione dopo un colpo spegneva lo scontro: i miei collaudi provavano il primo giro e azzeravano la protezione | Ciò che si ripete si prova anche al secondo giro, e con lo stato vero della navicella |
| 2 gen 2027 | Tutti gli aerei erano rovesciati come un guanto dalla 0.2.0: dall'alto l'interno, dipinto uguale, sembrava giusto. Se n'è accorto Ale guardandoli da dietro | Un modello si fotografa da vicino e da più lati, ingrandito; un collaudo controlla che le facce guardino fuori e che i corpi siano chiusi |
| 2 gen 2027 | Il cerchio rosso era acceso e fino a metà dei colpi mancava: il collaudo provava solo con la navicella perfettamente in linea. Se n'è accorto Ale | Ciò che lo schermo promette si misura guidando come una persona, spostandosi e ai bordi |
| 2 gen 2027 | Aggiunta una protezione nuova, tre rotture vecchie non rompevano più niente | Quando una regola ne copre un'altra si toglie il doppione, e la rottura si punta su ciò che protegge davvero |
| 2 gen 2027 | La campagna stretta contro il boss era in tutte le mie foto, e non l'ho segnalata: guardavo solo la cosa nuova. L'ha vista Ale | Nelle foto si guarda anche lo sfondo, fino ai bordi |
| 2 gen 2027 | Cercavo un suono e poi il posto dove metterlo; Ale ha chiesto il contrario. È venuto fuori che un suono solo serviva a una decina di casi | Prima l'elenco di ciò che succede nel gioco, poi un suono per ogni caso |
| 2 gen 2027 | L'urto col bombardiere c'era ma Ale non lo sentiva: il file cresceva piano e arrivava al massimo dopo 1,3 secondi | Di ogni suono si misura anche quando arriva al massimo, non solo quanto è forte |
| 2 gen 2027 | Collaudo lungo lanciato a metà della scelta dei suoni: Ale ha dovuto fermarlo | Si raccolgono tutte le scelte, poi una verifica lunga sola; prima bastano `npm test` e prove mirate |
| 2 gen 2027 | Tre file audio non creati per un errore nel comando: il gioco sarebbe stato muto in quei casi senza dirlo | Un collaudo controlla che ogni registrazione abbia il suo file e ogni nome di suono esista |
