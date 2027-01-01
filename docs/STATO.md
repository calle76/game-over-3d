# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 1 gennaio 2027.*

**Versione 0.16.3, Ferrara con la planata su viale Cavour fra i grattacieli, senza ancora il boss:** https://calle76.github.io/game-over-3d/

- Giocabile: livello di circa quattro minuti e mezzo più l'assalto, tre cicli «raccogli in alto, spendi in basso», castello visto da dietro in mezzo alla città vera, rapporto finale, giri successivi più duri se si distrugge molto. Abitacolo coi monitor ai lati.
- Collaudi: 84 di regole e partite, 121 rotture, 76 controlli nel browser.
- Ale ha giocato la 0.6.0, anche con la grafica alta, che gli sembra fluida: esplosioni a mattoncini, avviso del castello non visto, scorte e pazzo abbattuti prima di agire, motore che pareva un'elica. Tutto rivisto nella 0.7.0, da riprovare. Idea sua: entrare da viale Cavour fra i due grattacieli (vista la prova, ha detto sì: fatta nella 0.8.0, da provare).
- Ale ha visto il castello (0.5.0): bello, mancavano i difensori e la fermata per chi è in alto; corretti nella 0.5.1, da riprovare. Monitor: bene per ora, da sistemare.
- Ale ha giocato la 0.4.1: avvisi visti, obiettivi colpiti, comandi a posto con le lettere (frecce non provate).
- Fluidità sul PC di Ale, tasto T sulla 0.11.0 (con l'aria calda che non si vedeva): bassa LISCIO a 60, **media LISCIO a 58 con gli altri programmi chiusi**, 55 con un video aperto, alta 31. Per la 0.10.0 solo misura senza finestra, qualità media: livello 6,8 ms, viale e castello 8,6 (limite 16,7). L'aria calda della 0.11.0 aggiunge 0,5 ms. Dalla 0.13.0 si misura a 768 di altezza come da Ale: campagna 7,3 ms, viale 10,0, castello 13,3 con gli alberi della 0.13.1 (il mondo vissuto costa da 0,1 a 0,9 ms). L'avvio è passato da 6 a 7,5 secondi.
- Tasto T di Ale in media: 0.13.1 **non liscio** (55,8 al secondo, 95% a 33 ms); **0.14.0 LISCIO** (58,4, 95% a 16,8 ms).
- Ale ha giocato la 0.14.0: dopo i grattacieli i comandi restavano bloccati troppo; il castello che crollava sembrava di cartone. Rifatti nella 0.15.0, da provare. Il crollo costa 19-21 ms per un paio di secondi sulla scheda vera a grandezza di Ale (prima 17-18), 17,7 a macerie ferme: **tasto T di Ale sulla 0.15.0: LISCIO** (57,9, 95% a 16,8 ms, massimo 50).
- Revisione indipendente fatta su tutto il codice dalla 0.2.0: 10 difetti, nessuno che bloccasse la partita, corretti nella 0.15.1. Ale non capiva se il pazzo gli avesse fatto danno: ora lo scontro si vede, si sente e si legge, e dalla 0.15.2 la zona d'urto è più larga (3,6 fra i centri invece di 2,7); da provare.
- In SIMULAZIONE il pilota automatico che non spara arriva in fondo 25 volte su 40 (col volo semplice 40 su 40). Era già così nella 0.15.0: mezzo pesante o pilota che schiva male, non si sa.
- 0.16.0: mezzi sulle strade, piccioni, alberi del viale. Ad Ale piacciono i piccioni, il traffico sul viale è giusto; le sbandate no, e il motore copriva tutto. **Tasto T di Ale sulla 0.16.0: NON LISCIO** (54,9, mediana 16,7, 95% a 33,3 ms).
- 0.16.1: mezzi che accostano storti o si tamponano, motore più basso, ombre da 2048 a 1536 e disegno da 1,35 a 1,27 in media. Sulla scheda vera, a confronto con la 0.16.0: campagna da 8,5 a 7,6 ms, viale e castello da 11,9 a 10,4; tasto T automatico da 43 a 47 al secondo (segna meno di quello di Ale). Da provare, col tasto T.
- Ale sulla 0.16.1: carina, funziona bene (tasto T non mandato), ma il motore copriva ancora tutto. 0.16.2: motore da 13 a 15 decibel più basso e che cede il passo agli altri suoni. **Tasto T di Ale sulla 0.16.2: LISCIO** (58,3, 95% a 16,8 ms, massimo 50). Il motore ora è molto basso; ali e tamponamenti restavano coperti: alzati nella 0.16.3, da riascoltare.
- Piano delle prossime sessioni: boss di Ferrara e migliorie; suoni e musica in una terza sessione.
- Il pilota automatico abbatte il castello 20 volte su 20; con la SIMULAZIONE prende circa 3 colpi e ci mette 30 secondi invece di 23: il castello è diventato più difficile, si sente Ale. Chi sta fermo prende 14 colpi.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà (li ha provati solo il pilota automatico), suoni a orecchio, gamepad vero, Firefox e Safari.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case e alberi distrutti sono solo spettacolo, non danno punti e non mettono in allerta la Terra; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
