# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 1 gennaio 2027.*

**Versione 0.17.0, palloni di sbarramento; manca il boss:** https://calle76.github.io/game-over-3d/

- **Giocabile:** livello di circa quattro minuti e mezzo più l'assalto: tre cicli «raccogli in alto, spendi in basso», planata su viale Cavour fra i grattacieli, castello che crolla, rapporto finale. Poi si ricomincia sulla stessa Ferrara, con aerei più moderni se si è distrutto molto e il castello già abbattuto: il secondo schema sarà un'altra città.
- **Ultime cose fatte:** mezzi sulle strade che scappano, accostano storti o si tamponano; piccioni; alberi del viale (0.16.0 e 0.16.1); motore molto più basso (0.16.2); ali e tamponamenti alzati, meno tamburo negli aerei abbattuti (0.16.3).
- **Nuovi, da provare:** palloni di sbarramento dopo l'antenna (0.17.0): il cavo si schiva, il pallone si incendia. Costano 0,8 ms (da 6,5 a 7,3 in campagna).
- **Parere di Ale:** piccioni belli, traffico giusto, 0.16.1 «carino, funziona bene». Le esplosioni sembrano tamburi: si rifanno nella sessione dei suoni.
- **Collaudi:** 84 di regole e partite, 121 rotture, 76 controlli nel browser, giro lungo da 200 partite. Tutti verdi.
- **Fluidità:** tasto T di Ale in qualità media sulla 0.16.2: **LISCIO** (58,3 al secondo, 95% a 16,8 ms, massimo 50), con un altro programma al lavoro. La 0.16.0 non lo era (54,9). Sulla scheda vera, misurata sulla 0.16.1: campagna 7,6 ms, viale e castello 10,4 (limite 16,7); il crollo costa di più per un paio di secondi (19-21 ms nella 0.15.0). Circa 80.000 triangoli su 90.000: per il boss il margine è poco. La qualità alta è lenta (31 al secondo sulla 0.11.0).
- **Difficoltà:** in SIMULAZIONE il pilota automatico che non spara arriva in fondo 25 volte su 40 (40 su 40 col volo semplice): mezzo pesante o pilota che schiva male, non si sa.
- **Poi:** boss di Ferrara coi palloni frenati, quindi suoni e musica. Ordine in `DA-FARE.md`.

**Da sentire da Ale:** suoni della 0.16.3, e se il motore ora è troppo basso; zona d'urto più larga della 0.15.2; castello che crolla della 0.15.0.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà, gamepad vero, Firefox e Safari.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case, alberi, mezzi e piccioni sono solo spettacolo, non danno punti e non mettono in allerta la Terra; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
