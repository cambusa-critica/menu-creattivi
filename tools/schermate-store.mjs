// Schermate per la scheda di Google Play, dalla versione per l'app (`npm run build:app`).
// uso: node tools/schermate-store.mjs telefono|tablet-7|tablet-10
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SEME, apri, casoFisso, pausa, scegli } from './chrome.mjs'

// sempre 16:9 o 9:16, come chiede Google Play
const FORMATI = {
  telefono: ['store/screenshots', 405, 720, 1080 / 405], // 1080×1920
  'tablet-7': ['store/screenshots-tablet-7', 960, 540, 2], // 1920×1080
  'tablet-10': ['store/screenshots-tablet-10', 1280, 720, 2], // 2560×1440
}
const nome = process.argv[2] ?? 'telefono'
const [uscita, larghezza, altezza, scala] = FORMATI[nome]
await mkdir(uscita, { recursive: true })
const { cdp, js, chiudi } = await apri({ larghezza, altezza, scala })
const foto = async (n) => { await pausa(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); await writeFile(join(uscita, `${n}.png`), Buffer.from(r.result.data, 'base64')); console.log(n) }
const vai = async (p) => { await js(`location.hash = ${JSON.stringify(p)}`); await pausa(450); if (await js(`!!document.querySelector('dialog')`)) throw new Error('finestra rimasta aperta su ' + p); await js('scrollTo(0, 0)') }
const inCima = (sel, sopra = 12) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('manca ' + ${JSON.stringify(sel)}); scrollTo(0, e.getBoundingClientRect().top + scrollY - ${sopra}) })()`)
const clic = async (testo) => { await js(`(() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(testo)}); if (!b) throw new Error('manca «' + ${JSON.stringify(testo)} + '»'); b.click() })()`); await pausa() }

try {
  // una famiglia di quattro persone, a maggio
  await js(`localStorage.setItem('mc:famiglia', JSON.stringify({ persone: { adulto: 2, '7-10': 1, '4-6': 1 }, vegetariana: false }))`)
  await cdp('Page.reload'); await pausa(900)
  await js(scegli('select[aria-label="Mese"]', 5)); await pausa()
  await js(casoFisso(SEME)); await clic('Crea il menù')
  await clic('Salva menù'); await clic('Salva')
  await vai('oggi'); await foto('1-oggi')
  await vai('settimana'); await foto('2-settimana')
  await vai('famiglia'); await foto('3-chi-mangia')
  await vai('settimana')
  await js(`[...document.querySelectorAll('.pasto')].find(b => b.innerText.includes('Dahl')).click()`); await pausa(); await js(`[...document.querySelectorAll('.foglio .piatti button')].find(b => b.innerText.includes('Dahl')).click()`); await foto('4-ricetta')
  await vai('spesa'); await js(`[...document.querySelectorAll('.reparti section:first-of-type input')].slice(0, 2).forEach(i => i.click())`); await foto('5-spesa')
  await vai('settimana'); await js(`document.querySelector('.voto').open = true`); await pausa(); await inCima('.voto'); await foto('6-voto')
  await vai('stagione'); await foto('7-stagione')
  await vai('ricette'); await foto('8-ricette')
  // nell'app la nota «da rivedere» non deve comparire da nessuna parte: si aprono tutte le ricette
  await clic('Di stagione')
  const aperte = await js(`(async () => { let n = 0
    for (const c of document.querySelectorAll('.categorie button')) { c.click(); await new Promise(r => setTimeout(r, 50)); const righe = [...document.querySelectorAll('.ricettario:not(.mie) li button')]
    if (/rivedere/i.test(document.body.innerText)) throw new Error('«da rivedere» nell’elenco')
    for (const b of righe) { b.click(); await new Promise(r => setTimeout(r, 0)); const d = document.querySelector('dialog'); if (!d) throw new Error('ricetta non aperta: ' + b.innerText)
      if (/rivedere|provare in cucina/i.test(d.innerText)) throw new Error('«da rivedere» in ' + b.innerText); n++; [...d.querySelectorAll('button')].find(x => x.textContent === 'Chiudi').click(); await new Promise(r => setTimeout(r, 0)) } } return n })()`)
  console.log(`${nome}: nessun «da rivedere» in ${aperte} ricette`)
} finally { await chiudi() }
