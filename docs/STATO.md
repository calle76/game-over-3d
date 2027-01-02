# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 2 gennaio 2027.*

**Versione 0.24.2, boss, palloni e castello più chiari, campagna fino all'orizzonte:** https://calle76.github.io/game-over-3d/

- **Giocabile:** livello di circa quattro minuti e mezzo più l'assalto: tre cicli «raccogli in alto, spendi in basso», planata su viale Cavour fra i grattacieli, castello che crolla, palloni di sbarramento, bombardiere finale, rapporto. Poi si ricomincia sulla stessa Ferrara, con aerei più moderni se si è distrutto molto e il castello già abbattuto: il secondo schema sarà un'altra città.
- **Ultime cose fatte:** palloni di sbarramento (0.17.0); boss del 1946 (0.18.0), rifatto come duello a passaggi (0.19.0): carica di fronte, ci sfiora o ci si scontra, ci risupera col reattore scoperto, vira e torna. Dalla 0.21.0 ha tutte le armi: cannone e cannoncini davanti, due torrette e quattro razzi dietro. Radar, deposito e antenna distrutti lo depotenziano e si vede, ma non lo disarmano mai; chi non ha mai colpito nessuno lo vede ritirarsi dopo 3 minuti.
- **Persone (0.23.0):** passanti sul viale e in piazza, plotoni sul ciglio della strada, contadini nei campi. Spari, bombe in arrivo e scoppi li fanno scappare e buttare a terra; mai colpite. Solo spettacolo; nascoste durante il boss.
- **Aerei (0.23.1):** erano rovesciati, si vedeva l'interno; corretti tutti.
- **Chiarezza (0.24.0):** contro il boss una scritta dice che cosa fare e un cerchio sottile segna la parte da colpire; col cerchio rosso i colpi arrivano sempre, anche al castello, dove le torri dietro si prendono solo da sopra le mura (0.24.1); da bassi i palloni si vedono come ombra a terra.
- **Mixer (0.20.0):** tasto R, anche in volo. Ogni canale si accende quando suona e dice quale suono è; i livelli si salvano nel browser e si copiano come testo.
- **Campanili (0.22.0-0.22.2):** otto in campagna; tre suonano, uno dopo ogni sito, e si zittiscono con una bomba. La Terra si offende: tre campanili bastano, da soli, a far arrivare aerei più moderni al giro dopo. La campana è la prima registrazione vera del gioco (Nanno, CC0), scelta da Ale, con un Doppler leggero.
- **Suoni, metodo nuovo:** Claude cerca registrazioni CC0, mette gli spezzoni in `ascolto/` (fuori da git), Ale sceglie, poi entrano in `suoni/`.
- **Tasti di Ale per saltare:** N ai grattacieli, B ai palloni e al boss.
- **Durata del duello** col pilota automatico: tre giri (un minuto scarso) con l'arma 5, tre o quattro con l'arma 3, due minuti e mezzo con l'arma 1; con l'arma 3 e il boss indebolito tre giri. Distruggere torrette e lanciarazzi ridà l'arma fino alla terza (il pilota non lo fa apposta). Chi resta immobile muore, anche col radar distrutto, ma più tardi.
- **Parere di Ale:** persone proporzionate, bello che si buttino a terra; piccioni belli, traffico giusto, 0.16.1 «carino, funziona bene». Le esplosioni sembrano tamburi: si rifanno nella sessione dei suoni.
- **Collaudi:** 126 di regole e partite, 206 rotture, 120 controlli nel browser, giro lungo da 200 partite. Revisione indipendente anche sul duello a passaggi: due difetti seri e i minori corretti; su quello con tutte le armi: nessuno grave, i minori corretti; sulle persone: due minori, corretti.
- **Fluidità:** sulla scheda vera campagna coi palloni 7,3 ms (6,5 prima), castello 11,7, boss 8,1-8,3 (0,3 più della 0.20.0; limite 16,7), anche quando riempie lo schermo. Triangoli nel duello: al massimo 88.989 su 90.000; durante il boss le case lontane non fanno ombra. Prova T automatica: 52,4 al secondo (53,8 la 0.22.2, 54,0 la 0.18.0), un fotogramma in meno per le persone. Persone: 0,1-0,2 ms a immagine. Ultimo tasto T di Ale: **LISCIO** sulla 0.23.0 (59,2 al secondo, boss compreso).
- **Difficoltà:** in SIMULAZIONE il pilota automatico che non spara arriva in fondo 18 volte su 40 (erano 25 prima dei palloni; 40 su 40 col volo semplice). Le partite perse finiscono prima del boss.
- **Prossima sessione:** suoni veri (esplosioni, scontri fra auto, ali) e musica, quando Ale può ascoltare. Ordine in `DA-FARE.md`.

**Da sentire da Ale:** campana in volo; palloni e boss (facile? troppo lungo? visuale giusta?); suoni della 0.16.3, e se il motore ora è troppo basso; zona d'urto più larga della 0.15.2; castello che crolla della 0.15.0.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà, gamepad vero, Firefox e Safari.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case, alberi, mezzi, piccioni e persone sono solo spettacolo, non danno punti e non mettono in allerta la Terra; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
