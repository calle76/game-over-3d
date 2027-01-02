# Ferrara: la trama del livello

*Studiata il 1 gennaio 2027 su `Level1.gd`, `DESIGN_INCONTRI.md` e il briefing del gioco 2D. Confermata da Ale. La scaletta vera, coi tempi esatti, è in `js/livelli.js`.*

## La catena che regge tutto
1. Il **briefing** chiede obiettivi a terra.
2. I bersagli a terra si distruggono solo con le **bombe** (X), e solo in quota **bassa**.
3. Le bombe le porta il **Trasportatore**, che vola solo in quota **alta**: 5 per aereo, se ne tengono 10.
4. Quindi: in alto per **raccogliere**, in basso per **spendere**, poi di nuovo su.
5. Ogni obiettivo raggiunto toglie qualcosa al **boss**.

| | Quota alta | Quota bassa |
|---|---|---|
| Ci si va per | bombe (Trasportatore), EMP | bersagli a terra, castello |
| Nemici | pattuglie, scorte, kamikaze, formazione | elicotteri, cannoni, missili |
| Armi | proiettili, EMP (E) | proiettili, bombe (X) |
| Rischio | essere colpiti prima di avere le bombe | fuoco da terra, e le bombe finiscono |

## Gli obiettivi e il boss
| Obiettivo | Quanti | Nel 2D | Nel 3D (proposta) |
|---|---|---|---|
| Radar | 3 su 4 | cannone centrale più lento | cannone più lento e impreciso, insegue piano, i razzi curvano meno |
| Deposito | 3 su 4 | torrette più lente (il boss di Ferrara non le aveva) | torrette e cannoncini più lenti, metà razzi |
| Antenna | 3 su 4 | tutte le parti del boss con il 30% di resistenza in meno | uguale |
| Totale a terra | 4, 7, 10 | riparazione, bombe, una vita in più | uguale |
| Castello | 60 colpi d'arma aerea | punti | punti, e resta distrutto per tutta la partita |

Regola di Ale: i bersagli distrutti **depotenziano** il boss, non lo **disarmano** mai. Ogni arma spara ancora, finché non la si abbatte in volo.

Lo schermo mostra gli obiettivi spuntati, e all'arrivo del boss si vede che cosa gli manca: nel 2D l'effetto c'era ma era invisibile.

## Il dilemma al centro del gioco (Ale, 1 gennaio 2027)
Distruggere aiuta adesso e costa dopo: il boss si indebolisce, ma la Terra impara e il livello seguente è più duro. Tre strade, tutte valide:
- **Tutto:** punti, bonus e boss debole; la Terra si arma in fretta.
- **Il necessario:** solo ciò che serve contro quel boss, per non far diventare troppo forte la Terra.
- **Niente:** schivare tutto e aspettare che il boss si ritiri, in ogni livello, fino a «la Terra ti accoglie». Difficile apposta.

## La scaletta (circa 3 minuti)
| Tempo | In alto | In basso | A cosa serve |
|---|---|---|---|
| 0:00 | pattuglie, in gruppi che si riconoscono | | sparare e schivare |
| 0:20 | **Trasportatore 1** con 3 scorte | | le casse arancioni sono bombe; «scendi con Z» |
| 0:35 | base leggera | **Radar**: 4 bersagli, 3 cannoni | prima discesa |
| 0:55 | pattuglie, poi kamikaze | base leggera | risalire conviene: le bombe sono finite |
| 1:15 | **Trasportatore 2**, kamikaze in avanguardia | | scegliere: ripulire o puntare al grosso |
| 1:30 | base leggera | **Deposito**: 4 bersagli, 3 elicotteri | si resta giù per il castello |
| 1:45 | castello perso | **Castello Estense** | il momento forte |
| 2:10 | **Formazione** corazzata | base leggera | il rompicapo |
| 2:25 | **Trasportatore 3** | | ultime bombe |
| 2:40 | base leggera | **Antenna**: 4 bersagli, 3 cannoni, elicottero, missili | la prova finale |
| 3:00 | crescendo, poi **boss** | si viene riportati in alto | qui si vede quanto si è lavorato bene |

## Regole che restano
- «Dove sto, gioco»: in tutte e due le quote c'è sempre uno strato leggero di nemici. Con la quota bloccata si perdono gli obiettivi, non la partita, e cadono più riparazioni.
- Chi non spara mai deve poter arrivare in fondo: dopo 3 minuti il boss si ritira.
- Cinque bombe per quattro bersagli: un solo errore concesso. Saltare un Trasportatore costa un obiettivo.
- Il Trasportatore e i siti aspettano qualche secondo chi è in arrivo dall'altra quota, così nessuno li perde per un soffio. Nel 2D sparivano.

## I nemici nel tempo
Dentro Ferrara la generazione resta la prima, con l'elica; i jet della 0.3 diventano i nemici dei livelli dopo. Finché c'è un livello solo, arrivano nel giro successivo, secondo quanto si è distrutto.

## I caratteri (0.6.0, rivisti nella 0.7.0)
Ognuno si riconosce da colore e volo, e avvisa prima di fare male.
| Chi | Come si riconosce | Cosa fa | Come si batte |
|---|---|---|---|
| Pattuglia | verde, in gruppo | scende e spara; le coppie poi si aprono ai lati | sparare presto |
| Pazzo | rosso, dondola le ali | si butta dove eri | spostarsi dopo la sirena; regge 3 colpi, e se lo ferisci parte subito |
| Asso | bianco e blu | ti resta davanti, scarta un colpo ogni 1,7 secondi | insistere: il secondo colpo arriva |
| Scorta | dietro al Trasportatore | al primo colpo sul convoglio una si butta, due si allargano e attaccano; se il capo muore prima, due scappano | schivare appena si è sparato |
| Elicottero | attraversa | spara un colpo, innocuo: è il primo incontro | |
| Cacciatore | si ferma a mezz'aria | tre colpi in fila, ferito scappa | spostarsi e finirlo in fretta |

## Viale Cavour (0.8.0)
Sulla pianta vera viale Cavour, castello, corso Giovecca e mura stanno su una linea sola: la rotta la segue. Grattacieli a s 718, castello 1060, arco 1158, mura 1182; la città va da 680 a 1200, l'antenna è a 1250.
Licenze: viale accorciato (mancano circa 300 metri fra i grattacieli e l'ultimo tratto, e quasi tutta la Giovecca); grattacieli messi ai due lati della strada e più bassi del vero, perché in quota alta ci si passa sopra; il viale si scosta di 58 metri solo vicino al castello. L'arco e le mura sono disegnati a occhio, non misurati.
Fino a 265 dal castello l'altezza la tiene il mezzo (planata); poi comanda il giocatore.

## Il castello visto da dietro
In quota bassa, arrivati al castello, la telecamera scende dietro la navicella in 2 secondi. Le mura crescono davanti; si vola e si spara in quella direzione per circa 20 secondi, fra cannoni sulle torri e missili. Le quattro torri crollano una per volta, poi il mastio. Poi la telecamera risale e si torna al gioco normale.
Rischi: mirare in profondità è diverso, serve un mirino e colpi che si agganciano un po'; il castello va modellato bene perché si vede da vicino; il fondo fino all'orizzonte pesa di più sulla scheda.

## Ordine dei lavori
1. Fatto (0.4.0): Trasportatore, bombe, tre siti, cannoni, elicotteri, tasto X, scaletta intera. Da provare se il ciclo diverte.
2. In parte (0.6.0): kamikaze («il pazzo»), asso, elicottero cacciatore. Mancano missili e formazione.
3. Fatto (0.5.0): castello con la visuale da dietro.
4. Fatto (0.17.0 e 0.18.0): palloni di sbarramento, boss che si indebolisce, rapporto finale. Manca il briefing.
