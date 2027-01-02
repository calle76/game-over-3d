# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 2 gennaio 2027.*

**Versione 0.20.0, col mixer dei suoni:** https://calle76.github.io/game-over-3d/

- **Giocabile:** livello di circa quattro minuti e mezzo più l'assalto: tre cicli «raccogli in alto, spendi in basso», planata su viale Cavour fra i grattacieli, castello che crolla, palloni di sbarramento, bombardiere finale, rapporto. Poi si ricomincia sulla stessa Ferrara, con aerei più moderni se si è distrutto molto e il castello già abbattuto: il secondo schema sarà un'altra città.
- **Ultime cose fatte:** palloni di sbarramento (0.17.0); boss del 1946 (0.18.0), rifatto come duello a passaggi (0.19.0): carica di fronte, ci sfiora o ci si scontra, ci risupera col reattore scoperto, vira e torna. Radar e antenna distrutti lo indeboliscono e si vede; chi non ha mai colpito nessuno lo vede ritirarsi dopo 3 minuti.
- **Mixer (0.20.0):** tasto R, anche in volo. Ogni canale si accende quando suona e dice quale suono è; i livelli si salvano nel browser e si copiano come testo.
- **Tasti di Ale per saltare:** N ai grattacieli, B ai palloni e al boss.
- **Durata del duello** col pilota automatico: circa un minuto con l'arma 3 o 5, un minuto e mezzo con l'arma 1, 40 secondi se è indebolito. Chi resta immobile prende due danni a giro.
- **Parere di Ale:** piccioni belli, traffico giusto, 0.16.1 «carino, funziona bene». Le esplosioni sembrano tamburi: si rifanno nella sessione dei suoni.
- **Collaudi:** 104 di regole e partite, 162 rotture, 100 controlli nel browser, giro lungo da 200 partite. Revisione indipendente anche sul duello a passaggi: due difetti seri e i minori corretti.
- **Fluidità:** sulla scheda vera campagna coi palloni 7,3 ms (6,5 prima), castello 11,7, boss 7-8 (limite 16,7), anche quando riempie lo schermo. Triangoli nel duello: al massimo 84.348 su 90.000; durante il boss le case lontane non fanno ombra. Prova T automatica: 53,7 al secondo, come la 0.16.3. Ultimo tasto T di Ale: **LISCIO** sulla 0.16.2 (58,3 al secondo); va rifatto, ora dura 80 secondi e comprende il boss.
- **Difficoltà:** in SIMULAZIONE il pilota automatico che non spara arriva in fondo 18 volte su 40 (erano 25 prima dei palloni; 40 su 40 col volo semplice). Le partite perse finiscono prima del boss.
- **Poi:** boss con tutte le armi, campanili, persone, suoni e musica. Ordine in `DA-FARE.md`.

**Da sentire da Ale:** palloni e boss (facile? troppo lungo? visuale giusta?); suoni della 0.16.3, e se il motore ora è troppo basso; zona d'urto più larga della 0.15.2; castello che crolla della 0.15.0.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà, gamepad vero, Firefox e Safari.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case, alberi, mezzi e piccioni sono solo spettacolo, non danno punti e non mettono in allerta la Terra; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
