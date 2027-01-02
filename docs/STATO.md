# Dove siamo

*Una pagina, riscritta a ogni fine lavoro. 2 gennaio 2027.*

**Versione 0.26.2, la Terra tiene conto di tutto:** https://calle76.github.io/game-over-3d/

- **Giocabile:** livello di circa quattro minuti e mezzo più l'assalto: tre cicli «raccogli in alto, spendi in basso», planata su viale Cavour fra i grattacieli, castello che crolla, palloni di sbarramento, bombardiere finale, rapporto. Poi si ricomincia sulla stessa Ferrara, con aerei più moderni se si è distrutto molto e il castello già abbattuto: il secondo schema sarà un'altra città.
- **Ultime cose fatte:** palloni di sbarramento (0.17.0); boss del 1946 (0.18.0), rifatto come duello a passaggi (0.19.0): carica di fronte, ci sfiora o ci si scontra, ci risupera col reattore scoperto, vira e torna. Dalla 0.21.0 ha tutte le armi: cannone e cannoncini davanti, due torrette e quattro razzi dietro. Radar, deposito e antenna distrutti lo depotenziano e si vede, ma non lo disarmano mai; chi non ha mai colpito nessuno lo vede ritirarsi dopo 3 minuti.
- **Persone (0.23.0):** passanti sul viale e in piazza, plotoni sul ciglio della strada, contadini nei campi. Spari, bombe in arrivo e scoppi li fanno scappare e buttare a terra; mai colpite. Solo spettacolo; nascoste durante il boss.
- **Aerei (0.23.1):** erano rovesciati, si vedeva l'interno; corretti tutti.
- **Chiarezza (0.24.0, 0.24.1):** contro il boss e al castello una scritta in cima dice che cosa fare (allineati, alzati, spara, schiva) e un cerchio giallo sottile segna la parte da cercare. Cerchio rosso acceso: il colpo centrale ci arriva sempre, anche sugli aerei del castello. Le torri dietro si prendono solo da sopra le mura; da bassi si colpisce il muro. Da bassi i palloni si vedono come ombra a terra.
- **Paesaggio (0.24.2):** contro il boss la campagna era una striscia su un piano vuoto: ora arriva all'orizzonte (ogni riquadro continua ai lati col disegno specchiato) e in fondo c'è nebbia, idea di Ale. Lontano, ai lati, i campi sono senza alberi né case.
- **La Terra impara (0.26.2), da provare:** conta tutto, di ogni cosa poco (`OFFESE` in `regole.js`). Un giro pieno arriva attorno a 70: un modello di aerei avanti; da 75 due. In una partita cadono circa 110 aerei, 60 case (chi precipita vicino a una casa ci finisce sopra, `versoUnaCasa` in `effetti.js`).
- **Giocare in locale:** `python3 strumenti/gioca.py`, o l'icona «Game Over 3D» sulla Scrivania di Ale (fuori dal progetto). Il doppio clic su `index.html` non può funzionare.
- **Mixer (0.20.0):** tasto R, anche in volo. Ogni canale si accende quando suona e dice quale suono è; i livelli si salvano nel browser e si copiano come testo.
- **Campanili (0.22.0-0.22.2):** otto in campagna; tre suonano, uno dopo ogni sito, e si zittiscono con una bomba. La Terra si offende. La campana è la prima registrazione vera del gioco (Nanno, CC0), scelta da Ale, con un Doppler leggero.
- **Suoni veri (0.25.0-0.25.2):** quasi tutto ciò che vola, scoppia, crolla o cade è una registrazione CC0 scelta da Ale caso per caso (38 file, più la campana). I tuoi spari sono un phaser anni 60 a volume basso, uno per livello. Aerei nemici muti: si sente solo chi spara grosso. Motore a volume costante, aerei a terra muti. Scudo che si rompe: scarica; colpi dopo: piccole esplosioni, che ad Ale non piacciono molto. Restano elettronici i segnali della cabina e le musichette.
- **Grafica (0.26.0):** castello rifatto dalle foto e approvato da Ale; boss sporco, nebbia che lo inghiotte, lampo bianco sul reattore, fuliggine dei motori e dei razzi. Provata da Ale: «direi che ci siamo», nebbia molto bella.
- **Correzioni (0.26.1), da provare:** i colpi del castello escono da cannoni visibili, che si arroventano 0,6 secondi prima; le auto seguono la curva accanto al fossato (strada in `viale.js`); macchie leggere anche al centro. Chi accosta per paura può finire col muso contro un muro: per Ale va bene.
- **Tasti di Ale per saltare:** N ai grattacieli, B ai palloni e al boss.
- **Durata del duello** mirando solo al reattore, boss intero (misura della 0.24.0, reattore da 120): un minuto e mezzo con l'arma 1, 50 secondi con la 2, 3 e 4, 35 con la 5. Chi resta immobile muore, anche col radar distrutto, ma più tardi.
- **Parere di Ale:** persone proporzionate, bello che si buttino a terra; piccioni belli, traffico giusto, 0.16.1 «carino, funziona bene».
- **Collaudi:** 131 di regole e partite, 219 rotture, 121 controlli nel browser, giro lungo da 200 partite. Revisione indipendente anche sul duello a passaggi: due difetti seri e i minori corretti; su quello con tutte le armi: nessuno grave, i minori corretti; sulle persone: due minori, corretti; su cerchi e castello (0.24.1): nessuno grave, quattro corretti.
- **Fluidità:** sulla scheda vera (0.26.1) campagna 7,6 ms, viale e castello 10,4, boss 8,7 (limite 16,7), come la 0.26.0. Triangoli nel duello: al massimo circa 89.000 su 90.000, quindi margine quasi finito. Prova T automatica: 52,4 al secondo sulla 0.23.0, non rifatta dopo. Ultimo tasto T di Ale: **LISCIO** sulla 0.23.0 (59,2 al secondo, boss compreso).
- **Difficoltà:** in SIMULAZIONE il pilota automatico che non spara arriva in fondo 18 volte su 40 (erano 25 prima dei palloni; 40 su 40 col volo semplice). Le partite perse finiscono prima del boss.
- **Prossimo passo:** via la parte senza sparare, poi le due torri che crollano. Ordine in `DA-FARE.md`.

**Da chiedere ad Ale sulla 0.24:** alzarsi per le torri dietro viene naturale o è difficile? Contro il boss si capisce sempre dove colpire?

**Da chiedere ad Ale:** l'esito del tasto T sulla 0.26.1, non ancora rifatto.

**Da sentire da Ale:** campana in volo; palloni e boss (facile? troppo lungo? visuale giusta?); suoni della 0.25.2; zona d'urto più larga della 0.15.2; castello che crolla della 0.15.0.

**Non verificato:** se i nemici nuovi sono divertenti e della giusta difficoltà, gamepad vero, Firefox e Safari.

**Semplificazioni:** case più basse del vero, per volarci sopra; isolati divisi in case a tavolino; case, alberi, mezzi, piccioni e persone sono solo spettacolo, non danno punti, ma se si rompono la Terra ne tiene conto; la cattedrale non crolla.

**Vecchio gioco:** `game_over` in Godot, privato e intatto. Si elimina solo quando lo dice Ale.
