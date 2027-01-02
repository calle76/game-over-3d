# Da fare, in ordine

## Prossima sessione, in quest'ordine (parere di Ale sulla 0.26.0, 2 gennaio 2027)
Approvati: castello, nebbia («molto bella»), macchie sullo schermo («belle»). «Lo schema è già completo, non c'è bisogno d'altro»: in Ferrara entrano solo le voci qui sotto.
1. **Difetto: auto sull'acqua del castello.** In basso a sinistra la loro strada curva a sinistra, ma loro vanno dritte e finiscono sul fossato. Guardare `vita.js` (strada seguita) e `viale()` in `citta.js` vicino a `CASTELLO`; aggiungere un collaudo: nessun mezzo dentro `FOSSATO`.
2. **Colpi dal castello: non si capisce da dove partono.** Oggi nascono a mezz'aria davanti alla torre, a y 15 (corpo centrale: y 9), in `mondo.js`. Farli uscire da una finestra o da un cannone visibile, con vampata e fumo in quel punto, e forse un bagliore un attimo prima.
3. **Macchie anche al centro dello schermo:** Ale dice che vanno bene. Oggi `MACCHIE` in `fuliggine.js` sta solo sui bordi: aggiungerne di piccole e leggere, senza nascondere cerchi e colpi.
4. **Togliere il non sparare mai** (deciso): boss che si ritira, finale pacifista, comunicati, taratura e collaudi per chi non spara. Resta la Terra che impara.
5. **Le due torri che crollano addosso** (confermata). Si vedono da lontano, si spara, cedono e cadono addosso; ci si salva sempre, è solo spettacolo. Chi non spara le trova in piedi; restano a terra per tutta la partita. Oggi: due scatole alte 29 a x = ±15 (`grattacieli()` in `citta.js`, posto `GRATTACIELI` in `livelli.js`), ci si passa in mezzo dritti fino a `planata.da`. Regola in `mondo.js` senza grafica. Proposta di Claude, non ancora confermata: non contano per la Terra che impara. Ale è avvisato che il Grattacielo di Ferrara è vero e abitato, e che due torri che crollano possono ricordare l'11 settembre. Misurare polvere e macerie: il castello è a 98 passate di disegno su 100.
6. **Suono del colpo sulla cupola del reattore** (`ammaccato`): Ale pensa di cambiarlo, insieme agli altri suoni rimasti.

Messe da parte, non servono a Ferrara: Duomo con folla e piccioni, stadio col tifo, stazione col treno, Montedison di notte. Possono tornare utili come spunti: Ale vuole riempire gli schemi nuovi di idee piccole come il campanile.

## Grafica, dopo
- Luce più calda; elicotteri troppo moderni per il 1946.
Tolti da Ale: asfalto, facciate e alberi (già corretti), nebbia sul viale, Montedison di notte.

## Suoni: fatti (0.25.0-0.25.2)
Scelti da Ale uno per uno; spezzoni, originali e scartati in `ascolto/0.25` (fuori da git), chi fa che cosa in `suoni.js`.
- **Da rifare: il colpo ricevuto.** Ad Ale non piace molto, per ora resta così (`colpito-1`, `colpito-2`: piccole esplosioni). Già bocciati: lamiera con proiettili («sembra che partano, non che arrivino»).
- Non ha ancora detto la sua su: scarica dello scudo, folata del cambio di quota, bomba, razzi, acqua, bombardiere che sfiora, colpo a segno, massiccia per la navicella che esplode.
- Restano fatti dal computer: segnali della cabina (bip, allarme, messaggi, quota bloccata, disturbo) e musichette (raccolta, obiettivo, fine livello, sconfitta): queste insieme alla musica.
- **Musica:** rimandata, Ale è stanco. Da chiedergli: fantascienza anni 60, come i phaser, o film di guerra anni 40?
- Gusti di Ale: niente botti secchi («pistola al poligono», «bocca che imita un'esplosione»), niente fischi negli spari, niente lamiera che rotea, niente tuoni al posto degli scoppi, niente doppioni (gli aerei a terra sono muti), motore a volume costante, ciò che si ripete sempre va tenuto basso.

## Poi (piano di Ale)
- **Idea di Ale, da decidere:** scudo che regge più colpi nei livelli dopo. Cambia la difficoltà.
- A gioco finito: `SVILUPPO = false` in `gioco.js`, così spariscono i tasti N e B e la loro scritta.
- Da Ale: provare la 0.24: scritta e cerchi contro il boss, ombra dei palloni da bassi, torri dietro del castello da prendere alzandosi, campagna e nebbia. L'altezza per le torri dietro è `ASSALTO.sopra` in `regole.js`.
- Da Ale: regolare i volumi col mixer (tasto R) e mandare il testo di «Copia i livelli»: vanno riportati in `CANALI` (`suoni.js`).
- Da Ale: provare palloni (0.17.0) e boss con tutte le armi (0.21.0), e il tasto T.
- La via pacifista in SIMULAZIONE: 18 su 40 col pilota automatico (25 prima dei palloni). Il boss non c'entra: lì un pilota che schiva bene non prende colpi. Probabile difetto del pilota nel resto del livello: dargli la stessa schivata del duello (`duello` in `pilota.js`).
- **Richieste di Ale del 2 gennaio 2027**, una versione per ciascuna:
  1. Boss con tutte le armi: fatto nella 0.21.0, da provare.
  2. Campanili in campagna, che suonano: fatti nella 0.22.0, campana vera nella 0.22.2. Da sentire in volo: il Doppler leggero (se sembra ancora finto si toglie: `doppler` in `regole.js`).
  3. Persone: fatte nella 0.23.0, approvate.
- **Suoni, metodo:** registrazioni CC0 (Freesound, BigSoundBank, OpenGameArt, Wikimedia Commons), spezzoni in `ascolto/`, Ale associa il suono al caso, poi `suoni/` e `FILE` in `suoni.js`. I volumi si misurano con `VOLUMI` in `tests/browser.py`.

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
2. Ferrara 1946: mezzi, difese ed edifici di una sola epoca. Boss fatto nella 0.18.0. Poi briefing. Piante che si piegano, vetri.
3. Formazione corazzata, missili da terra all'antenna.
4. Aiuto speciale: il disco volante della prima versione che arriva in soccorso, al posto dell'EMP (idea di Ale, non urgente).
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
