// Rompe il gioco apposta, una cosa alla volta, in una copia: i collaudi devono accorgersene tutti.
// Uso: node tests/rotture.mjs
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROTTURE = [
  ['regole.js', "d.applicati.push('quota'); return 'quota'", "d.applicati.push('quota'); return 'nucleo'", 'la quota non si blocca, si perde una vita'],
  ['regole.js', 'i >= 0 ? d.applicati.splice(i, 1)[0] : d.applicati.pop()', 'd.applicati.pop()', 'la quota non si ripara per prima'],
  ['regole.js', 'd.daColpire.push(nome);', '', 'il danno riparato non torna più'],
  ['regole.js', 'angolo: 0, danno: 2', 'angolo: 0, danno: 1', 'arma 5 debole'],
  ['mondo.js', "if (R.haDanno(u.danni, 'quota')) evento(m, 'quotaBloccata');\n    else if", 'if', 'Q funziona anche bloccata'],
  ['mondo.js', "if (danno === 'quota' && u.attesa !== null) {", 'if (false) {', 'il danno non annulla la prenotazione'],
  ['mondo.js', ' && Math.abs(a.y - b.y) < 2;', ';', 'ci si colpisce fra quote diverse'],
  ['mondo.js', 'u.passaggio || u.invulnerabile > 0', 'u.passaggio', 'niente invulnerabilità'],
  ['mondo.js', 'u.arma + u.armaPersa', 'u.arma', 'l\'arma non torna'],
  ['mondo.js', 'const quota = u.passaggio ? u.passaggio.a : u.quota;', "const quota = 'alta';", 'quota bassa vuota'],
  ['mondo.js', 'u.attesa = R.ATTESA_QUOTA;', 'u.attesa = 0;', 'il cambio parte subito'],
  ['mondo.js', '    u.arma++;\n', '', 'il potenziamento non alza l\'arma'],
  ['mondo.js', 'm.abbattuti % 10 === 0', 'false', 'i potenziamenti non cadono'],
  ['mondo.js', 'm.caso() < R.probabilitaRiparazione(m.ufo.danni)', 'false', 'le riparazioni non cadono'],
  ['regole.js', "haDanno(d, 'quota') ? 0.5 : 0.15", '0.15', 'con la quota bloccata le riparazioni non aumentano'],
  ['mondo.js', 'abbatti(m, n, true); colpisciUfo(m);', 'abbatti(m, n, true);', 'lo scontro non fa danno'],
  ['mondo.js', 'u.passaggio || u.invulnerabile > 0', 'u.invulnerabile > 0', 'vulnerabili nel passaggio'],
  ['mondo.js', 'Math.sign(u.vx) === lato ? 0.4 : 1', 'false ? 0.4 : 1', 'stabilizzatori senza effetto'],
  ['mondo.js', 'Math.sign(u.vf) === verso ? 0.4 : 1', 'false ? 0.4 : 1', 'motore senza effetto'],
  ['mondo.js', 'Math.atan2(u.x - n.x, n.f - u.f)', '0', 'i nemici non mirano'],
  ['mondo.js', 'm.punti += n.punti;', '', 'nessun punto per gli abbattimenti'],
  ['mondo.js', 'm.punti += 300;', '', 'la medaglia non dà punti'],
  ['mondo.js', 'u.armaPersa = 0;  //', 'u.arma += u.armaPersa; u.armaPersa = 0;  //', 'perdere la vita ridà l\'arma'],
  ['tempo.js', 'resto -= PASSO; n++;', 'resto = 0; n++;', 'velocità diversa su schermi diversi'],
  ['mondo.js', 'k.f < R.CAMPO.fVisibile &&', '', 'si abbatte fuori dallo schermo'],
  ['regole.js', 'Math.floor(t / DURATA_GENERAZIONE)', '0', 'i nemici non si evolvono'],
  ['regole.js', 'VELOCITA_TERRENO = 5.5;', 'VELOCITA_TERRENO = 15;', 'nemici fermi rispetto al terreno'],
  ['regole.js', 'COLPO_NEMICO = 21;', 'COLPO_NEMICO = 15;', 'i jet superano i loro proiettili'],
  ['mondo.js', 'n.hp -= c.danno;', 'n.hp = 0;', 'la corazza non conta'],
];

// Copia il gioco, lo rompe (se richiesto) e lancia i collaudi. Restituisce true se sono verdi.
function collauda(file, da, a) {
  const copia = mkdtempSync(join(tmpdir(), 'rotto-'));
  for (const c of ['js', 'tests', 'package.json']) cpSync(new URL('../' + c, import.meta.url), join(copia, c), { recursive: true });
  if (file) {
    const dove = join(copia, 'js', file), testo = readFileSync(dove, 'utf8');
    if (testo.split(da).length !== 2) { rmSync(copia, { recursive: true }); return Promise.resolve('non valida'); }
    writeFileSync(dove, testo.replace(da, a));
  }
  return new Promise((fatto) => {
    spawn(process.execPath, ['--test', join(copia, 'tests/')], { env: { ...process.env, SEMI: '5' }, stdio: 'ignore' })
      .on('close', (codice) => { rmSync(copia, { recursive: true }); fatto(codice === 0 ? 'verde' : 'rosso'); });
  });
}

// Prima di tutto il gioco sano deve essere verde, altrimenti "rosso" non dimostra niente.
if ((await collauda()) !== 'verde') { console.log('I collaudi sono rossi già a gioco sano: rotture non provate'); process.exit(1); }

let sfuggite = 0;
const coda = ROTTURE.slice();
async function operaio() {
  for (let r; (r = coda.shift());) {
    const esito = await collauda(...r);
    if (esito !== 'rosso') sfuggite++;
    console.log(`${{ rosso: 'vista     ', verde: 'SFUGGITA  ', 'non valida': 'NON VALIDA' }[esito]} ${r[3]}`);
  }
}
await Promise.all([operaio(), operaio(), operaio()]);
console.log(`${ROTTURE.length} rotture, ${sfuggite} sfuggite`);
process.exit(sfuggite ? 1 : 0);
