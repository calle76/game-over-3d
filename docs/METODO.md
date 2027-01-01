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
