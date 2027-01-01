# Da fare, in ordine

## Prossime sessioni (piano di Ale)
- **Adesso: il boss di Ferrara** (trama e regole in `FERRARA.md`, aspetto in `DISEGNO.md`). In un file suo, non dentro `mondo.js`.
  a) Prima del suo arrivo, palloni di sbarramento frenati da cavi: il cavo si schiva, il pallone si incendia.
  b) Boss del 1946: bombardiere a elica col reattore rosso, facile e con poche armi, senza torrette.
  c) Radar distrutto: cannone più lento, e non mira più. Antenna: tutte le parti il 30% più fragili. Deposito: a Ferrara dà solo punti e bonus. All'arrivo si deve vedere che cosa gli manca.
  d) Chi non spara mai: dopo 3 minuti il boss si ritira.
  e) Alla fine: tasto T di Ale, e revisore indipendente.
- La via pacifista in SIMULAZIONE: 25 su 40 col pilota automatico. Capire se è troppo difficile o se è il pilota.
- **Terza sessione:** suoni veri e musica.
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
   - Con il boss: palloni di sbarramento frenati da cavi, che si incendiano; il cavo va schivato.
   - Osservato da Ale: finito il livello si ricomincia sulla stessa Ferrara, con aerei più moderni e il castello già abbattuto. Va bene per ora: il secondo schema sarà un'altra città.
   - Livelli dopo: treno a vapore che deraglia; un dirigibile a idrogeno al posto del monumento, che brucia, si piega e crolla (Ferrara ebbe un aeroscalo nella Grande Guerra e un dirigibile «Città di Ferrara»).
   - Aspetto: asfalto del viale con macchie ondulate poco credibili, facciate tutte uguali, luce più calda, elicotteri troppo moderni per il 1946.
2. Ferrara 1946: mezzi, difese ed edifici di una sola epoca. Poi boss del 1946 indebolito dai bersagli colpiti, ritiro pacifista, briefing. Piante che si piegano, vetri.
3. Formazione corazzata, missili da terra all'antenna.
4. Aiuto speciale: il disco volante della prima versione che arriva in soccorso, al posto dell'EMP (idea di Ale, non urgente).
   Suoni: da rivedere tutti, uno per uno.
5. Mettere ordine negli avvisi, quando ci sono tutti.
6. Da decidere con Ale: le case distrutte contano nella «Terra impara»?
7. Musica.

## Passo 3: il resto
8. Livelli nuovi, che usano la Terra che impara con nebbia, pioggia, notte e fulmini.
9. Boss di seconda e terza generazione.
10. Negozio fra un livello e l'altro.
11. Finale pacifista.

## Alla fine
12. Eliminare il vecchio `game_over` da GitHub, solo quando lo dice Ale e dopo averlo salvato in un file unico sul PC.
