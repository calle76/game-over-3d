# Da fare, in ordine

## Prossima sessione: le persone a Ferrara (0.23.0)
Chieste da Ale il 2 gennaio 2027: passanti sui marciapiedi in città, plotoni lungo le strade, contadini nei campi.
- **Deciso con Ale:** quando si spara o scoppia qualcosa vicino scappano e si buttano a terra; non vengono mai colpite. Solo spettacolo: niente punti, niente allerta.
- **Dove metterle:** come mezzi e piccioni, movimento in `vita.js` (senza grafica, gira in Node) e disegno in `comparse.js`. Il percorso del viale è `viale(s)` in `citta.js`. Nel codice non c'è niente che si chiami marciapiede: la prima cosa è guardare le foto della città e decidere dove camminano i passanti.
- **Attenzione ai triangoli:** il duello col boss arriva a 87.553 su 90.000. Figure semplicissime, disegnate tutte insieme, poche per volta; durante il boss si possono togliere.
- **Collaudi:** nessuno resta in piedi vicino a uno scoppio, nessuno viene colpito, nessuno cammina nei muri o nell'acqua; costo con `tests/scheda.py`.

## Poi (piano di Ale)
- A gioco finito: `SVILUPPO = false` in `gioco.js`, così spariscono i tasti N e B e la loro scritta.
- Da Ale: regolare i volumi col mixer (tasto R) e mandare il testo di «Copia i livelli»: vanno riportati in `CANALI` (`suoni.js`).
- Da Ale: provare palloni (0.17.0) e boss con tutte le armi (0.21.0), e il tasto T.
- La via pacifista in SIMULAZIONE: 18 su 40 col pilota automatico (25 prima dei palloni). Il boss non c'entra: lì un pilota che schiva bene non prende colpi. Probabile difetto del pilota nel resto del livello: dargli la stessa schivata del duello (`duello` in `pilota.js`).
- **Richieste di Ale del 2 gennaio 2027**, una versione per ciascuna:
  1. Boss con tutte le armi: fatto nella 0.21.0, da provare.
  2. Campanili in campagna, che suonano: fatti nella 0.22.0, campana vera nella 0.22.2. Da sentire in volo: il Doppler leggero (se sembra ancora finto si toglie: `doppler` in `regole.js`).
  3. Persone: la prossima sessione, qui sopra.
- **Suoni veri e musica.** Metodo deciso con la campana (0.22.2): registrazioni vere CC0 (Wikimedia Commons per categorie, BigSoundBank), spezzoni in `ascolto/`, Ale sceglie, poi `suoni/` e `FILE` in `suoni.js`. Palloni e boss usano per ora i suoni che c'erano già.
  - Lo scontro fra auto (`botta`) per Ale è decisamente da cambiare. Lo stesso suono serve anche per il cavo spezzato e l'urto col boss: separarli. Le ali dei piccioni non le ha sentite.
  - Per Ale le esplosioni sembrano tamburi (1 gennaio 2027). Causa: la nota `sine` che scende in fretta (150→34 Hz in `abbattuto`, simile in `schianto`, `scoppio`, `distrutto`, `crollo`) è la ricetta di una grancassa. Toglierla o nasconderla: schiocco iniziale, rumore grave irregolare, detriti, coda lunga con eco, ogni scoppio diverso dall'altro. I volumi si misurano con `VOLUMI` in `tests/browser.py`.

## Passo 1: fatto. Tasto T sulla 0.4.1: LISCIO, 60 al secondo, massimo 16,8 ms.

## Passo 2: Ferrara completa (trama in `FERRARA.md`)
Fatti nella 0.4.0: bombe, Trasportatore, radar, deposito, antenna, cannoni, elicotteri, scaletta, rapporto, fasce laterali.
Fatto nella 0.5.0: castello visto da dietro, centro di Ferrara, abitacolo coi monitor.
Fatto nella 0.6.0: caratteri dei nemici (pazzo, asso, cacciatore, scorte, coppie), case e alberi che crollano, schegge, periferia fra campagna e città.
Fatto nella 0.7.0: fuoco e rottami veri, avviso grande con la sirena, inerzia e virate, scorte e pazzo che fanno in tempo ad agire, motore a turbina.
Fatto nella 0.8.0: entrata da viale Cavour fra i grattacieli, castello, Giovecca, arco e mura.
Regola di Ale: prima le fondamenta, cioè ciò da cui dipende il resto; si va avanti solo col suo sì. L'idea completa è in `STORIA.md`.
1. Fondamenta, in quest'ordine: a) volo con il peso: fatto, Ale ha scelto la SIMULAZIONE, ora modo di partenza; a2) danni del pannello visibili sulla navicella: fatto nella 0.10.0, da provare; a3) aria calda dietro i motori: fatta nella 0.11.0, da provare; b) scorrimento più lento, meno nemici e più duri; c) spari, da vedere e da sentire; d) visuale e durata.
   Osservazioni di Ale sulla 0.11.0 (in raccolta):
   - Texture troppo perfette: fatto nella 0.13.0 (`invecchia` in `pitture.js`, `consuma` in `terreno.js`), da provare. Alberi rifatti nella 0.13.1: per Ale meglio, ma ancora un po' finti; da riprendere quando c'è margine di fluidità.
   - Cambio di quota con Z, subito, e navicella che esplode: fatti nella 0.14.0, da provare.
   - Fatti nella 0.12.0: via il puntino blu, cloche da dietro, muso dritto, pannello che dice da che parte si va piano. La frenata ora si sente.
   - Fluidità, tasto T: bassa LISCIO (60); media LISCIO (58) a programmi chiusi; alta 31, da alleggerire.
   Idee di Ale per l'aspetto (1 gennaio 2027), dopo mezzi, piccioni e alberi del viale già fatti nella 0.16.0:
   - Osservato da Ale: finito il livello si ricomincia sulla stessa Ferrara, con aerei più moderni e il castello già abbattuto. Va bene per ora: il secondo schema sarà un'altra città.
   - Livelli dopo: treno che deraglia (ora è il boss di Roma, diesel); un dirigibile a idrogeno al posto del monumento, che brucia, si piega e crolla (Ferrara ebbe un aeroscalo nella Grande Guerra e un dirigibile «Città di Ferrara»).
   - Aspetto: asfalto del viale con macchie ondulate poco credibili, facciate tutte uguali, luce più calda, elicotteri troppo moderni per il 1946.
2. Ferrara 1946: mezzi, difese ed edifici di una sola epoca. Boss fatto nella 0.18.0. Poi briefing. Piante che si piegano, vetri.
3. Formazione corazzata, missili da terra all'antenna.
4. Aiuto speciale: il disco volante della prima versione che arriva in soccorso, al posto dell'EMP (idea di Ale, non urgente).
   Suoni: da rivedere tutti, uno per uno.
5. Mettere ordine negli avvisi, quando ci sono tutti.
6. Da decidere con Ale: le case distrutte contano nella «Terra impara»?
7. Musica.

## Passo 3: il resto
8. Livelli nuovi, che usano la Terra che impara con nebbia, pioggia, notte e fulmini.
9. Boss diversi a ogni livello (elenco in `DISEGNO.md`): il prossimo è il treno corazzato di Roma.
   Ogni livello ha la stessa ricchezza di Ferrara, con cose sue (Ale, 2 gennaio 2027: Roma, Giappone, USA): un suo «campanile» (un dispetto sonoro da zittire, solo per soddisfazione), sfondi animati, situazioni. Prima di costruirne uno si fanno ricerche sul posto e sull'epoca e si porta ad Ale una scheda di una pagina con le stesse caselle: monumento, boss, dispetto, mezzi, animali, persone, difese, sfondo, suoni.
10. Negozio fra un livello e l'altro.
11. Finale pacifista.

## Alla fine
12. Eliminare il vecchio `game_over` da GitHub, solo quando lo dice Ale e dopo averlo salvato in un file unico sul PC.
