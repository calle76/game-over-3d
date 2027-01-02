// Rompe il gioco apposta, una cosa alla volta, in una copia: i collaudi devono accorgersene tutti.
// Uso: node tests/rotture.mjs [parola: solo le rotture che la contengono nella descrizione o nel nome del file]
//      node tests/rotture.mjs 2/3  (solo il secondo di tre gruppi: su GitHub girano insieme)
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROTTURE = [
  ['regole.js', "d.applicati.push('quota'); return 'quota'", "d.applicati.push('quota'); return 'nucleo'", 'la quota non si blocca, si perde una vita'],
  ['regole.js', 'i >= 0 ? d.applicati.splice(i, 1)[0] : d.applicati.pop()', 'd.applicati.pop()', 'la quota non si ripara per prima'],
  ['regole.js', 'd.daColpire.push(nome);', '', 'il danno riparato non torna più'],
  ['regole.js', 'angolo: 0, danno: 2', 'angolo: 0, danno: 1', 'arma 5 debole'],
  ['mondo.js', "if (R.haDanno(u.danni, 'quota')) evento(m, 'quotaBloccata');\n    else if", 'if', 'Z funziona anche bloccata'],
  ['mondo.js', 'else if (u.riposoQuota > 0)', 'else if (false)', 'Z si usa di continuo per schivare'],
  ['mondo.js', 'if (m.ufo.esploso > 0) {', 'if (false) {', 'la navicella esplosa continua a sparare'],
  ['mondo.js', 'u.invulnerabile = R.RINASCITA + 2.5;', 'u.invulnerabile = R.RINASCITA;', 'si rinasce senza protezione'],
  ['mondo.js', ' && Math.abs(a.y - b.y) < ly;', ';', 'ci si colpisce fra quote diverse'],
  ['mondo.js', 'u.passaggio || u.invulnerabile > 0', 'u.passaggio', 'niente invulnerabilità'],
  ['mondo.js', "if (nome === 'arma') { u.arma = Math.min(R.LIVELLO_ARMA_MAX, u.arma + u.armaPersa)", "if (nome === 'arma') { u.arma = u.arma", 'l\'arma non torna'],
  ['mondo.js', "const quota = quotaDi(m.ufo), g", "const quota = 'alta', g", 'quota bassa vuota'],
  ['mondo.js', '    u.arma++;\n', '', 'il potenziamento non alza l\'arma'],
  ['mondo.js', 'if (m.abbattuti % 10 === 0) m.raccolte', 'if (false) m.raccolte', 'i potenziamenti non cadono'],
  ['mondo.js', 'm.caso() < R.probabilitaRiparazione(m.ufo.danni)', 'false', 'le riparazioni non cadono'],
  ['regole.js', "haDanno(d, 'quota') ? 0.5 : 0.15", '0.15', 'con la quota bloccata le riparazioni non aumentano'],
  ['mondo.js', 'abbatti(m, n, true); colpisciUfo(m, true);', 'abbatti(m, n, true);', 'lo scontro non fa danno'],
  ['mondo.js', 'u.passaggio || u.invulnerabile > 0', 'u.invulnerabile > 0', 'vulnerabili nel passaggio'],
  ['mondo.js', 'Math.sign(u.vx) === lato ? R.LENTO_SE_ROTTO : 1', '1', 'stabilizzatori senza effetto'],
  ['mondo.js', 'Math.sign(u.vf) === spinge ? R.LENTO_SE_ROTTO : 1', '1', 'motore senza effetto'],
  ['mondo.js', 'Math.atan2(u.x - n.x, n.f - u.f)', '0', 'i nemici non mirano'],
  ['mondo.js', 'm.punti += n.punti;', '', 'nessun punto per gli abbattimenti'],
  ['mondo.js', 'm.punti += 300;', '', 'la medaglia non dà punti'],
  ['mondo.js', 'u.armaPersa = 0;  //', 'u.arma += u.armaPersa; u.armaPersa = 0;  //', 'perdere la vita ridà l\'arma'],
  ['tempo.js', 'resto -= PASSO; n++;', 'resto = 0; n++;', 'velocità diversa su schermi diversi'],
  ['mondo.js', 'k.f < R.CAMPO.fVisibile &&', '', 'si abbatte fuori dallo schermo'],
  ['regole.js', 'allertaFinale >= 20 ? 1 : 0', '0', 'la Terra non impara'],
  ['regole.js', 'VELOCITA_TERRENO = 5.5;', 'VELOCITA_TERRENO = 15;', 'nemici fermi rispetto al terreno'],
  ['regole.js', 'COLPO_NEMICO = 21;', 'COLPO_NEMICO = 15;', 'i jet superano i loro proiettili'],
  ['mondo.js', "if (u.quota !== 'bassa' || u.passaggio) return null;", '', 'si aggancia anche dall\'alto'],
  ['mondo.js', "if (u.quota === 'alta') evento", 'if (false) evento', 'le bombe cadono anche dall\'alto'],
  ['mondo.js', 'u.bombe--; ', '', 'le bombe non finiscono mai'],
  ['mondo.js', ' && !presi.has(b)', '', 'due bombe sullo stesso bersaglio'],
  ['mondo.js', 'Math.min(R.BOMBE_MAX, u.bombe + 1)', 'u.bombe + 1', 'bombe senza limite'],
  ['mondo.js', 'i < R.BOMBE_PER_CONVOGLIO', 'i < 1', 'il Trasportatore lascia una bomba sola'],
  ['mondo.js', "|| b.distrutto || !sotto ||", '|| b.distrutto ||', 'i cannoni sparano a chi è in alto'],
  ['mondo.js', "|| b.distrutto || !sotto ||", '|| !sotto ||', 'i cannoni distrutti sparano ancora'],
  ['mondo.js', '(o.finestra || 4)', '4', 'le ondate non aspettano'],
  ['mondo.js', 'if (m.t > o.t + (o.finestra || 4)) m.fatte.add(i);', 'if (false) ;', 'le ondate perse si accumulano'],
  ['mondo.js', '  m.base = 2.6;', '  return;', 'niente strato di base'],
  ['mondo.js', "m.esito = 'compiuta';", '', 'il livello finisce senza esito'],
  ['regole.js', "bersagli >= 7 ? 'bombe10'", "bersagli >= 8 ? 'bombe10'", 'premio sbagliato'],
  ['livelli.js', "richiesti: 3", "richiesti: 4", 'obiettivi più difficili del detto'],
  ['mondo.js', '(u[asse] <= min && c.df < 0)', 'false', 'sul bordo la diagonale rallenta'],
  ['mondo.js', 'const corre = fermo ? 0 :', 'const corre =', 'davanti al castello il mondo non si ferma'],
  ['mondo.js', ': k.aspetta !== null)', ': false)', 'non aspetta chi è in alto'],
  ['mondo.js', 'for (const q of m.raccolte.splice(0)) if', 'for (const q of []) if', 'i bonus restano in mezzo alla scena'],
  ['mondo.js', 'c.durata < R.ASSALTO.torri', 'false', 'le torri sparano subito'],
  ['mondo.js', 'f: Math.min(c.f - 8, 125), y: 17', 'f: 40, y: 17', 'i difensori compaiono dal nulla'],
  ['mondo.js', 'if (inBasso && c.f <= A.entra)', 'if (c.f <= A.entra)', 'assalto anche dall\'alto'],
  ['mondo.js', "const p = (torri.length ? torri : c.parti", 'const p = (false ? torri : c.parti', 'il corpo crolla prima delle torri'],
  ['mondo.js', 'if (comandi.quota && u.riposoQuota <= 0) { lasciaCastello(m); return; }', '', 'dall\'assalto non si esce con Z'],
  ['mondo.js', 'if (c.resta <= 0) lasciaCastello(m);', '', 'l\'assalto non finisce mai'],
  ['mondo.js', 'vy: (u.y - y) / t', 'vy: 0', 'le torri non mirano in altezza'],
  ['mondo.js', '!!seguito.castello?.includes(p.nome)', 'false', 'il castello rinasce'],
  ['mondo.js', 'm.castello.f > 5 && m.castello.f < 90', 'false', 'si scende dentro il castello'],
  ['regole.js', '(castello ? 10 : 0)', '0', 'il castello non mette in allerta la Terra'],
  ['mondo.js', 'n.f > 70 ? 24 : u.y', 'u.y', 'i difensori si confondono con le mura'],
  ['mondo.js', 'm.castello?.dentro && m.castello.mira?.rotta ?', 'false ?', 'i colpi laterali passano sotto i difensori'],
  ['mondo.js', 'if (n.aspetta > 0) return -3;', '', 'il pazzo si butta senza avvisare'],
  ['mondo.js', 'n.x += n.tuffo[0] * n.slancio * dt;', 'n.x += (u.x - n.x) * 3 * dt;', 'il pazzo insegue'],
  ['mondo.js', 'n.schiva = A.pausaSchivata;', '', 'l\'asso non scarta'],
  ['mondo.js', "if (n.resta <= 0) { n.x += (n.x < u.x", "if (false) { n.x += (n.x < u.x", 'l\'asso non se ne va mai'],
  ['mondo.js', 'if (n.hp <= 1 && n.resta > 0)', 'if (false)', 'il cacciatore ferito resta'],
  ['mondo.js', 'if (n.raffica) n.spara = 0.2;', '', 'il cacciatore spara un colpo solo'],
  ['mondo.js', "if (n.ox) { n.rotta = 'fuga';", "if (false) { n.rotta = 'fuga';", 'le scorte si buttano tutte insieme'],
  ['mondo.js', "n.aspetta > 0.1) n.aspetta = 0.1;", 'false) ;', 'il pazzo si fa abbattere mentre dondola'],
  ['mondo.js', 'if (n.capo) n.capo.allarme = true; else', '', 'colpire una scorta non allarma le altre'],
  ['mondo.js', "n.aspetto === 'trasportatore') n.allarme = true;", 'false) ;', 'le scorte non reagiscono ai colpi sul capo'],
  ['mondo.js', 'f: ox ? 10 : 15, rotta', 'f: 0, rotta', 'le scorte fanno da bersaglio davanti al capo'],
  ['mondo.js', ': verso(n.vx, voluta, scatto)', ': voluta', 'gli aerei scattano di lato'],
  ['regole.js', 'INERZIA_UFO = 0.15', 'INERZIA_UFO = 0.01', 'la navicella non ha peso'],
  ['regole.js', 'INERZIA_UFO = 0.15', 'INERZIA_UFO = 0.5', 'la navicella risponde tardi'],
  ['mondo.js', "aspetto: 'asso', hp: 4 + m.generazione", "aspetto: 'asso', hp: 4", 'gli assi non si rinforzano'],
  ['mondo.js', "c.sirena = 5; evento(m, 'allarme'); }", '}', 'la sirena suona una volta sola'],
  ['mondo.js', "if (R.haDanno(u.danni, 'quota')) return di(", 'if (false) return di(', 'si ordina di scendere a chi ha la quota bloccata'],
  ['mondo.js', "if (u.quota === 'alta' && vialeSotto(m)) {", 'if (false) {', 'dall\'alto si scende dentro i grattacieli'],
  ['mondo.js', 'Math.max(c.f > P.da ? P.stretto : 0,', 'Math.max(c.f > P.da ? 21 : 0,', 'si vola attraverso i grattacieli'],
  ['mondo.js', 'm.castello.libero = true;', 'm.castello.libero = false;', 'dopo i grattacieli i comandi restano bloccati'],
  ['regole.js', 'alta: 20, bassa: 9', 'alta: 9, bassa: 9', 'niente planata'],
  ['mondo.js', 'c.fatto = c.f <= R.ASSALTO.ultima + 15;', 'c.fatto = true;', 'chi risale a metà viale perde il castello'],
  ['mondo.js', 'if (c.atteso && c.f > R.ASSALTO.ultima + 50) return null;', '', 'l\'avviso assilla per tutto il viale'],
  ['mondo.js', 'if (macerie) { if (c.f <= A.ferma + 12) lasciaCastello(m); return; }', '', 'davanti alle rovine ci si ferma'],
  ['regole.js', 'difesa: [305, 255, 205, 150, 100]', 'difesa: [150, 100]', 'viale Cavour deserto'],
  ['livelli.js', "s: 960 + 290", "s: 960 + 25", 'l\'antenna sta in mezzo alla città'],
  ['mondo.js', '.sort((a, b) => storto(a) - storto(b))[0]', '[0]', 'si aggancia un nemico a caso'],
  ['mondo.js', 'n.f < 95 && storto(n) < 1', 'storto(n) < 1', 'il mirino aggancia chi è fuori tiro'],
  ['mondo.js', 'n === m.castello.mira ? M.tiene : 1', '1', 'il mirino salta da un aereo all\'altro'],
  ['mondo.js', 'R.VELOCITA_COLPO + vx, vf', 'R.VELOCITA_COLPO, vf', 'a cerchio acceso i laterali non si aprono attorno al bersaglio'],
  ['regole.js', 'da: 3.5, apre: 0.09', 'da: 2.8, apre: 0', 'il mirino aggancia solo a mano fermissima'],
  ['regole.js', "aria: 2.4, piega", "aria: 0, piega", 'la simulazione vola in un\'aria ferma'],
  ['mondo.js', 't = u.orologio;', 't = m.t;', 'davanti al castello l\'aria si blocca e spinge di lato'],
  ['mondo.js', 'fitte = A ? 0 : 0.3', 'fitte = 0.3', 'da dietro la navicella vibra'],
  ['regole.js', 'slancio: 0.45', 'slancio: 0.1', 'la simulazione non scivola'],
  ['mondo.js', 'u.vx += (u.ala * V - u.vx)', 'u.vx += (dx * k * V - u.vx)', 'si vira senza inclinarsi'],
  ['rovine.js', ' || y > v.h ||', ' ||', 'una casa crolla per un aereo che le passa sopra'],
  ['rovine.js', 'rete.geometry.attributes.position.array.set(v.prima.p, v.da * 3);', '', 'le macerie restano per sempre'],
  ['mondo.js', 'colpisciUfo(m, true); }', 'colpisciUfo(m); }', 'lo scontro sembra un proiettile'],
  ['mondo.js', "n.parato = true; evento(m, 'parato');", '', 'l\'urto a navicella protetta non si capisce'],
  ['mondo.js', "!k.parato && addosso(k)", 'addosso(k)', 'l\'avviso di urto parato si ripete'],
  ['mondo.js', "evento(m, 'parato'); return;", "evento(m, 'colpito', { danno: 'scudo' }); return;", 'nella misura si annunciano danni finti'],
  ['mondo.js', 'arma: Math.min(R.LIVELLO_ARMA_MAX, u.arma + u.armaPersa)', 'arma: u.arma', 'il danno all\'arma dura per sempre'],
  ['mondo.js', 'c.fatto = c.f <= R.ASSALTO.ultima + 15;', 'c.fatto = castelloGiu(m) || c.f <= R.ASSALTO.ultima + 15;', 'sulle rovine si scende fra i grattacieli'],
  ['mondo.js', 'c.mira = null; m.colpiNemici = [];', 'm.colpiNemici = [];', 'il mirino resta acceso a castello caduto'],
  ['mondo.js', "      for (const n of m.nemici) { n.rotta = 'via'; n.lato = n.x < m.ufo.x ? -1 : 1; n.spara = 1e9; }", '', 'a castello caduto i difensori sparano ancora'],
  ['mondo.js', 'if (m.castello?.dentro) evento(', 'if (false) evento(', 'sul viale le bombe si sprecano'],
  ['mondo.js', 'if (u.esploso || !vicini(', 'if (!vicini(', 'la navicella esplosa raccoglie le casse'],
  ['mondo.js', ' && b.f < R.MIRA_BOMBA.fino', '', 'si aggancia fuori dallo schermo'],
  ['mondo.js', 'if (n.resta > 0 && n.f > A.lontano + 8)', 'if (n.f > A.lontano + 8)', 'l\'asso non risale'],
  ['regole.js', 'URTO = { lato: 1.6', 'URTO = { lato: 0.7', 'le ali si sovrappongono senza danno'],
  ['regole.js', 'URTO = { lato: 1.6', 'URTO = { lato: 3.5', 'ci si scontra senza toccarsi davvero'],
  ['vita.js', 'if (inCampagna(s)) nuovo(\'campagna\', s); }\n\n', 'nuovo(\'campagna\', s); }\n\n', 'i mezzi di campagna nascono dentro la città'],
  ['viale.js', ': l > 4 && q.every(alFossato) ? q : []', ': []', 'le auto passano sull\'acqua del castello'],
  ['vita.js', 'if (!(s + 4 > posti.tratto.stretto)) nuovo(', 'nuovo(', 'accanto al castello le auto parcheggiano nel muro'],
  ['mondo.js', "const { x, y, f } = cannoneCastello(m, p).bocca,", 'const x = p.x, y = 15, f = c.f + p.avanti - 3,', 'i colpi del castello nascono a mezz\'aria'],
  ['mondo.js', 'Math.max(R.ASSALTO.cannone.arriva, (f - u.f) / R.VELOCITA_COLPO_NEMICO)', '(f - u.f) / R.VELOCITA_COLPO_NEMICO', 'il cannone dell\'ingresso non lascia il tempo di schivare'],
  ['mondo.js', '1 - p.spara / A.avvisa', '0', 'il cannone del castello non avvisa'],
  ['vita.js', 'if (d <= 0) continue;', 'continue;', 'i mezzi si attraversano'],
  ['vita.js', "if (!m.fa && u.bassa &&", "if (!m.fa &&", 'i mezzi si spaventano anche se si passa in alto'],
  ['vita.js', "m.tipo === 'bici' || m.capo ? 'niente'", "m.capo ? 'niente'", 'le bici sbandano'],
  ['vita.js', 'm.storto = m.traverso * Math.min(1, m.da * 1.6);', '', 'i mezzi parcheggiano dritti'],
  ['vita.js', "q.fa === 'inchioda' ? tocca - 0.4 : tocca + 0.8", 'tocca + 0.8', 'nessuno tampona'],
  ['vita.js', '.filter((q) => !q.rotto)', '', 'una carcassa esplode di nuovo'],
  ['campane.js', 'if (!c.distrutto && c.f', 'if (c.f', 'un campanile abbattuto suona ancora'],
  ['livelli.js', '{ x: -9, s: 661 }', '{ x: -9, s: 690 }', 'suona un campanile coperto dalla città'],
  ['campane.js', 'if (!vicina || zitte) return;', 'if (!vicina) return;', 'le campane suonano anche col boss'],
  ['campane.js', 'C.doppler * davanti', '0 * davanti', 'le campane perdono l\'effetto Doppler'],
  ['campane.js', 'C.doppler * davanti', '-C.doppler * davanti', 'effetto Doppler alla rovescia'],
  ['campane.js', '+= C.cadenza', '+= C.cadenza * (1.5 - k)', 'la campana cambia cadenza avvicinandosi'],
  ['mondo.js', 'Math.hypot(c.x - b.x, c.f - b.f) < 3.5)', 'false)', 'una bomba vicina non tocca il campanile'],
  ['pilota.js', "['cannone', 'campanile']", "['cannone']", 'il pilota spreca bombe sui campanili'],
  ['mondo.js', "(p.tipo === 'campanile') - (q.tipo === 'campanile') || ", '', 'un campanile ruba la bomba al radar'],
  ['regole.js', ' + campanili * CAMPANE.offesa', '', 'la Terra non si offende per i campanili'],
  ['livelli.js', 'x: 1, s: 100.6, h: 6.9', 'x: 1, s: 100.6, h: 11', 'un campanile sbuca attraverso la navicella'],
  ['suoni.js', "['ali', 'stormo che si alza']", '', 'un suono resta fuori dal mixer'],
  ['mondo.js', "colpisciUfo(m, 'boss')", 'colpisciUfo(m, true)', 'l\'urto col bombardiere suona come un aereo qualunque'],
  ['vista.js', "effetti.suoni.push('campanile'); } }", "effetti.suoni.push('campanilee'); } }", 'un suono col nome sbagliato tace'],
  ['suoni.js', "torre: 'torre.mp3'", "torre: 'torri.mp3'", 'una registrazione che non esiste'],
  ['suoni.js', 'scelti[n] ?? c.livello', 'c.livello', 'il mixer dimentica le scelte salvate'],
  ['vita.js', 'if (q.t === null && f < u.f + (u.bassa ? q.fuga : 12))', 'if (false)', 'i piccioni non si alzano'],
  ['vita.js', '(f < -14 || f > 260)) { mezzi.splice(i, 1); continue; }', 'false) ;', 'i mezzi passati restano in memoria'],
  ['mondo.js', 'n.hp -= c.danno;', 'n.hp = 0;', 'la corazza non conta'],
  ['palloni.js', "else colpisci('cavo');", 'else ;', 'il cavo non taglia'],
  ['palloni.js', "p.stato = 'via';", '', 'il cavo taglia di continuo'],
  ['palloni.js', 'if (p.stato) { p.da += dt; continue; }', 'if (p.stato) p.da += dt;', 'il pallone bruciato taglia ancora'],
  ['palloni.js', 'Math.abs(k.y - QUOTA_ALTA) < 2', 'true', 'i palloni si colpiscono dal basso'],
  ['palloni.js', 'c.usato = true; m.attiOstili++;', 'c.usato = true;', 'incendiare un pallone non è un atto ostile'],
  ['palloni.js', 'm.avvisoPalloni[quota] = true; evento', 'evento', 'l\'avviso dei palloni si ripete'],
  ['regole.js', 'cavo: { lato: 2.1', 'cavo: { lato: 4.5', 'il cavo taglia a distanza'],
  ['mondo.js', "m.palloni.map((p) => p.s)) - 85", "m.palloni.map((p) => p.s)) + 85", 'il tasto B salta oltre i palloni'],
  ['boss.js', "p.nome === 'reattore' || p.dietro ? b.passo === 'sorpasso' && b.f > B.sorpasso.scoperto", "p.nome === 'reattore' || p.dietro ? true", 'il reattore si colpisce anche di fronte'],
  ['boss.js', "nucleo: p.nome === 'reattore'", 'nucleo: false', 'colpo sul reattore senza la sua scintilla'],
  ['boss.js', 'b.urtato = true; urta();', 'b.urtato = true;', 'il boss ci attraversa senza danno'],
  ['boss.js', 'b.urtato = true; urta();', 'urta();', 'uno scontro col boss vale tanti danni'],
  ['boss.js', '!(u.rinata && u.invulnerabile > 0)', 'u.invulnerabile <= 0', 'appena colpiti, il boss ci passa attraverso'],
  ['boss.js', '!(u.rinata && u.invulnerabile > 0)', 'true', 'chi è appena tornato si scontra subito'],
  ['boss.js', 'Math.sign(m.ufo.x);', '1;', 'dal secondo giro il boss non insegue a sinistra'],
  ['boss.js', 'slancio: { vx: b.vx, vy: b.vy, vf: b.vf }', 'slancio: { vx: 0, vy: 0, vf: 4 }', 'il boss abbattuto si ferma di colpo'],
  ['mondo.js', 'if (m.boss) prosegui(m.boss, dt);', '', 'a partita persa il boss resta appeso'],
  ['boss.js', 'insegue = b.f > C.fissa', 'insegue = true', 'il boss insegue fino all\'ultimo'],
  ['boss.js', 'lx = C.laterale * cieco', 'lx = C.laterale', 'senza radar il boss insegue come prima'],
  ['boss.js', 'b.giro = -b.lato * b.arco;', '', 'il boss vola all\'indietro'],
  ['boss.js', 'b.f < B.spara.da && b.f > B.spara.a', 'b.f < B.spara.da', 'il boss spara a bruciapelo'],
  ['boss.js', "if (b.arco >= Math.PI) cambia(b, 'carica');", '', 'il boss non torna alla carica'],
  ['boss.js', 'senzaAntenna ? B.fragile : 1', '1', 'l\'antenna distrutta non indebolisce il boss'],
  ['boss.js', 'centrale && b.senzaRadar ? B.lento : 1', '1', 'senza radar il cannone non rallenta'],
  ['boss.js', '(centrale && b.senzaRadar ? (m.caso()', '(false ? (m.caso()', 'senza radar il cannone mira ancora'],
  ['boss.js', 'p.spara < B.avviso;', 'false;', 'il boss mira senza avvisare'],
  ['boss.js', 'if (m.attiOstili === 0 && b.ritiro <= 0) {', 'if (b.tp && (b.ritiro -= 20) <= 0) {', 'il boss si ritira anche da chi spara'],
  ['boss.js', 'if (m.attiOstili === 0 && b.ritiro <= 0) {', 'if (false) {', 'il boss non si ritira mai'],
  ['boss.js', 'B.raffica - p.preso', '99', 'con l\'arma 5 il boss cade subito'],
  ['boss.js', '!centrale && b.senzaDeposito ? B.scarso : 1', '1', 'il deposito distrutto non rallenta le torrette'],
  ['boss.js', 'b.senzaDeposito ? 1 : B.razzi.colonna', 'b.senzaDeposito ? 0 : B.razzi.colonna', 'senza deposito il boss resta senza razzi: disarmato'],
  ['boss.js', 'b.senzaDeposito ? 1 : B.razzi.colonna', 'B.razzi.colonna', 'senza deposito i razzi sono quelli di prima'],
  ['boss.js', "b.passo === 'sorpasso' && b.f > B.coda.da", "b.passo === 'sorpasso'", 'le torrette sparano a bruciapelo'],
  ['boss.js', 'if (resta > Z.fissa) {', 'if (true) {', 'i razzi inseguono fino all\'ultimo'],
  ['boss.js', 'Z.sterza * (b.senzaRadar ? B.cieco : 1)', 'Z.sterza', 'senza radar i razzi curvano come prima'],
  ['boss.js', 'parti.length ? parti : m.colpiNemici.filter', 'parti.length ? parti : [].filter', 'i razzi non si agganciano'],
  ['boss.js', 'if (k) { k.usato', 'if (false) { k.usato', 'i razzi non si abbattono'],
  ['boss.js', "if (p.dietro && m.ufo.arma < 3) raccogli({ tipo: 'arma' });", '', 'chi ha l\'arma 1 resta con l\'arma 1'],
  ['boss.js', 'if (b.t >= B.dopo) b.finito = true;', '', 'abbattuto il boss il livello non finisce'],
  ['boss.js', "m.colpiNemici = [];  // se ne va", '// se ne va', 'il boss che si ritira colpisce ancora'],
  ['mondo.js', 'centro ? R.BOSS.centro : r.danno', 'r.danno', 'col boss le armi 3 e 4 valgono meno della 2'],
  ['mondo.js', 'vx: Math.sin(r.angolo)', 'vx: Math.sin(r.angolo * (m.boss?.mira ? 0.08 : 1))', 'col boss il ventaglio si chiude'],
  ['boss.js', 'if (b.y <= 1.5) {', 'if (false) {', 'il boss sprofonda senza schianto'],
  ['boss.js', "m.colpiNemici = [];\n", '\n', 'il boss morto colpisce ancora'],
  ['boss.js', 'c.usato = true; m.attiOstili++;', 'c.usato = true;', 'sparare al boss non è un atto ostile'],
  ['mondo.js', 'const a = m.boss?.mira ||', 'const a =', 'contro il boss i laterali non salgono alla sua altezza'],
  ['mondo.js', "if (m.castello?.dentro || m.boss) return;", "if (m.castello?.dentro) return;", 'durante il boss arrivano altri aerei'],
  ['mondo.js', "if (c.quota && !u.passaggio && m.boss)", "if (false)", 'col boss si scende di quota'],
  ['mondo.js', "if (u.passaggio ? u.passaggio.a === 'bassa' : u.quota === 'bassa')", 'if (false)', 'chi è in basso non incontra mai il boss'],
  ['palloni.js', "quota === 'bassa' ? 'PALLONI SOPRA", "false ? 'PALLONI SOPRA", 'da bassi si legge l\'avviso sbagliato'],
  ['mondo.js', 'if (c.su) segui(c, m, dt);', ';', 'col cerchio rosso acceso i colpi mancano il boss'],
  ['boss.js', '(c.su === q || esposto(b, q))', 'esposto(b, q)', 'un colpo sparato in tempo attraversa il boss che si chiude'],
  ['mondo.js', 'R.ASSALTO.largo && !coperta(p, u.y + (p === presa ? R.ASSALTO.tiene : 0))', 'R.ASSALTO.largo', 'il cerchio rosso si accende sulle torri dietro anche da bassi'],
  ['mondo.js', '!k.su && k.y < R.ASSALTO.sopra &&', 'false &&', 'da bassi si colpiscono le torri dietro attraverso il muro'],
  ['mondo.js', 'm.boss?.mira || m.castello?.dentro && m.castello.mira || null,', 'm.boss?.mira || null,', 'al castello i colpi non vanno nel cerchio'],
  ['mondo.js', 'R.ASSALTO.largo && coperta(p, m.ufo.y) ?', 'R.ASSALTO.largo ?', 'si dice di alzarsi davanti a una torre che si prende da bassi'],
  ['mondo.js', '(p === presa ? R.ASSALTO.tiene : 0)', '0', 'al confine delle mura il cerchio lampeggia'],
  ['boss.js', '.filter((p) => Math.abs(p.x) < B.campo.xMax + p.largo /* solo dove si può arrivare */)', '', 'il cerchio giallo sta su un pezzo irraggiungibile'],
  ['boss.js', "!b.mira ? { testo: 'ALLINEATI '", "false ? { testo: 'ALLINEATI '", 'si dice di sparare anche fuori linea'],
  ['boss.js', "if (b.f <= B.carica.fissa || !p)", 'if (!p)', 'non si dice di schivare'],
  ['boss.js', "const parti = daColpire(b), u = m.ufo;", "const parti = b.parti.filter((p) => p.nome === 'reattore'), u = m.ufo;", 'si dice di sparare al reattore quando è riparato'],
  ['persone.js', "if (p.t > p.corre) cambia(p, 'terra');", '', 'chi scappa non si butta a terra'],
  ['persone.js', "if (d > raggio) continue;", '', 'si spaventa anche chi è lontano'],
  ['persone.js', "if (scoppio && d < GENTE.salvo)", 'if (false)', 'chi è sotto uno scoppio ci resta'],
  ['persone.js', "{ p.resta = Math.max(p.resta, p.t + 2 + caso() * 2); continue; }", 'continue;', 'ci si rialza mentre si spara ancora'],
  ['persone.js', 'if (puo(p, p.x + dx, p.s + ds)) {', 'if (true) {', 'scappando si entra nei muri'],
  ['persone.js', 'p.o = Math.max(p.corsia[0], Math.min(p.corsia[1], p.o + dx * p.lato));', 'p.o += dx * p.lato;', 'i passanti scappano in mezzo alla strada o nelle case'],
  ['persone.js', "let dx = p.x - x, ds = p.s - s;", 'let dx = x - p.x, ds = s - p.s;', 'si scappa verso il pericolo'],
  ['persone.js', 'const sdraiato = p.giu > 0.5;', 'const sdraiato = false;', 'chi si rialza striscia da sdraiato'],
  ['persone.js', "if (z.marcia) z.s = s;", 'z.s = s;', 'il plotone marcia senza i suoi uomini'],
  ['persone.js', "if (p.t > p.resta) { cambia(p, 'calma');", "if (false) { cambia(p, 'calma');", 'chi è a terra non si rialza più'],
  ['vita.js', 'k < 0.5 && !occupato && !gente ?', 'k < 0.5 && !occupato ?', 'i mezzi accostano sul plotone'],
  ['livelli.js', '[-14, 1416], [8, 1414]', '[-14, 1416], [-21, 1416], [-4, 1416], [17, 1416], [8, 1414]', 'fra i cavi non si passa'],
];

// Copia il gioco, lo rompe (se richiesto) e lancia i collaudi. Restituisce true se sono verdi.
async function collauda(file, da, a) {
  const copia = mkdtempSync(join(tmpdir(), 'rotto-'));
  for (const c of ['js', 'suoni', 'tests', 'package.json', 'index.html']) cpSync(new URL('../' + c, import.meta.url), join(copia, c), { recursive: true });
  if (file) {
    const dove = join(copia, 'js', file), testo = readFileSync(dove, 'utf8');
    if (testo.split(da).length !== 2) { rmSync(copia, { recursive: true }); return 'non valida'; }
    writeFileSync(dove, testo.replace(da, a));
  }
  // prima le regole, che durano pochi secondi; le partite intere solo se quelle restano verdi: un rosso basta
  const lancia = (prova) => new Promise((fatto) => {
    // una rottura può mandare il gioco in un ciclo senza fine: dopo un minuto si ferma e vale come vista
    const figlio = spawn(process.execPath, ['--test', join(copia, 'tests', prova)], { env: { ...process.env, SEMI: '5' }, stdio: 'ignore', detached: true });
    const limite = setTimeout(() => { try { process.kill(-figlio.pid, 'SIGKILL'); } catch { /* già finito */ } }, 60000);
    figlio.on('close', (codice) => { clearTimeout(limite); fatto(codice === 0); });
  });
  const verde = await lancia('regole.test.js') && await lancia('partite.test.js');
  rmSync(copia, { recursive: true });
  return verde ? 'verde' : 'rosso';
}

// Una rottura che non trova più la sua riga non prova niente: `npm test` lo controlla in un attimo, prima del commit.
const perse = ROTTURE.filter(([file, da]) => readFileSync(new URL('../js/' + file, import.meta.url), 'utf8').split(da).length !== 2);
for (const r of perse) console.log(`NON VALIDA ${r[3]}`);
if (process.argv[2] === 'valide') process.exit(perse.length ? 1 : 0);

// Prima di tutto il gioco sano deve essere verde, altrimenti "rosso" non dimostra niente.
if ((await collauda()) !== 'verde') { console.log('I collaudi sono rossi già a gioco sano: rotture non provate'); process.exit(1); }

let sfuggite = 0;
const scelta = process.argv[2] || '', gruppo = scelta.match(/^([1-9])\/([1-9])$/);
const coda = ROTTURE.filter((r, i) => (gruppo ? i % gruppo[2] === gruppo[1] - 1 : (r[3] + ' ' + r[0]).includes(scelta))), provate = coda.length;
async function operaio() {
  for (let r; (r = coda.shift());) {
    const esito = await collauda(...r);
    if (esito !== 'rosso') sfuggite++;
    console.log(`${{ rosso: 'vista     ', verde: 'SFUGGITA  ', 'non valida': 'NON VALIDA' }[esito]} ${r[3]}`);
  }
}
await Promise.all([operaio(), operaio(), operaio()]);
console.log(`${provate} rotture provate su ${ROTTURE.length}, ${sfuggite} sfuggite`);
process.exit(sfuggite ? 1 : 0);
