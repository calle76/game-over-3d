# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 1 gennaio 2027.*

**Versione 0.14.0, Ferrara con la planata su viale Cavour fra i grattacieli, senza ancora il boss:** https://calle76.github.io/game-over-3d/

- Giocabile: livello di circa quattro minuti e mezzo più l'assalto, tre cicli «raccogli in alto, spendi in basso», castello visto da dietro in mezzo alla città vera, rapporto finale, giri successivi più duri se si distrugge molto. Abitacolo coi monitor ai lati.
- Collaudi: 70 di regole e partite, 97 rotture, 67 controlli nel browser.
- Ale ha giocato la 0.6.0, anche con la grafica alta, che gli sembra fluida: esplosioni a mattoncini, avviso del castello non visto, scorte e pazzo abbattuti prima di agire, motore che pareva un'elica. Tutto rivisto nella 0.7.0, da riprovare. Idea sua: entrare da viale Cavour fra i due grattacieli (vista la prova, ha detto sì: fatta nella 0.8.0, da provare).
- Ale ha visto il castello (0.5.0): bello, mancavano i difensori e la fermata per chi è in alto; corretti nella 0.5.1, da riprovare. Monitor: bene per ora, da sistemare.
- Ale ha giocato la 0.4.1: avvisi visti, obiettivi colpiti, comandi a posto con le lettere (frecce non provate).
- Fluidità sul PC di Ale, tasto T sulla 0.11.0 (con l'aria calda che non si vedeva): bassa LISCIO a 60, **media LISCIO a 58 con gli altri programmi chiusi**, 55 con un video aperto, alta 31. Per la 0.10.0 solo misura senza finestra, qualità media: livello 6,8 ms, viale e castello 8,6 (limite 16,7). L'aria calda della 0.11.0 aggiunge 0,5 ms. Dalla 0.13.0 si misura a 768 di altezza come da Ale: campagna 7,3 ms, viale 10,0, castello 13,3 con gli alberi della 0.13.1 (il mondo vissuto costa da 0,1 a 0,9 ms). L'avvio è passato da 6 a 7,5 secondi.
- Tasto T di Ale sulla 0.13.1, media: **non liscio**, 55,8 al secondo, 95% a 33 ms. Alleggerita nella 0.13.2. Prova T automatica (`tests/prova_t.py`, segna meno di quella di Ale): 0.11.1 50, 0.13.1 49, 0.13.2 52. **Si aspetta il tasto T di Ale sulla 0.14.0.**
- Ale ha giocato la 0.13.1: il rallentamento dei danni ora si sente; alberi meglio ma un po' finti; fumo e slargo fatti nella 0.13.2. Nella 0.14.0: Z al posto di Q, subito; la navicella esplode fra una vita e l'altra. Da provare.
- Il pilota automatico abbatte il castello 20 volte su 20; con la SIMULAZIONE prende circa 3 colpi e ci mette 30 secondi invece di 23: il castello è diventato più difficile, si sente Ale. Chi sta fermo prende 14 colpi.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà (li ha provati solo il pilota automatico), suoni a orecchio, gamepad vero, Firefox e Safari. Le versioni dalla 0.2.0 in poi non sono passate dal revisore indipendente: da fare col boss, a Ferrara completa.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case e alberi distrutti sono solo spettacolo, non danno punti e non mettono in allerta la Terra; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
