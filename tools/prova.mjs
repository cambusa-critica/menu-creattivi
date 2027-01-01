// Prova nel browser: usa l'app compilata in Chrome headless e salva le schermate.
// uso: npm run build && node tools/prova.mjs /cartella/schermate
// con «telefono» o «computer» come secondo argomento prova solo quello (si possono lanciare insieme)
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'

const uscita = process.argv[2] ?? join(tmpdir(), 'mc-schermate')
await mkdir(uscita, { recursive: true })
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const server = createServer(async (q, r) => {
  let p = new URL(q.url, 'http://x').pathname
  if (p === '/') p = '/index.html'
  try { const b = await readFile(join('dist', normalize(p))); r.writeHead(200, { 'content-type': TIPI[extname(p)] ?? 'application/octet-stream' }).end(b) } catch { r.writeHead(404).end() }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = `http://127.0.0.1:${server.address().port}/`
const profilo = await mkdtemp(join(tmpdir(), 'mc-prova-'))
const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${profilo}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
const porta = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/[^:]+:(\d+)/); if (m) ok(m[1]) }); chrome.on('exit', () => no(new Error(b))) })
const scheda = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === 'page')
const ws = new WebSocket(scheda.webSocketDebuggerUrl)
await new Promise((r) => { ws.onopen = r })
let n = 0; const attese = new Map(); const problemi = []
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data)
  if (m.id) { attese.get(m.id)?.(m); attese.delete(m.id) }
  if (m.method === 'Runtime.exceptionThrown') problemi.push(`eccezione: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`)
  // una finestra vera del browser fermerebbe la prova: si chiude e si segnala
  if (m.method === 'Page.javascriptDialogOpening') { problemi.push(`finestra inattesa: ${m.params.message}`); void cdp('Page.handleJavaScriptDialog', { accept: false }) }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problemi.push(`console: ${m.params.entry.text} ${m.params.entry.url ?? ''}`)
}
const cdp = (method, params = {}) => new Promise((r) => { attese.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value }
const pausa = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const controlla = (ok, cosa) => { console.log(ok ? 'ok  ' : 'NO  ', cosa); if (!ok) problemi.push(cosa) }
const foto = async (nome, intera = true) => { const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: intera }); await writeFile(join(uscita, `${nome}.png`), Buffer.from(r.result.data, 'base64')) }
const clic = async (testo) => { await js(`[...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(testo)})).click()`); await pausa() }
const clicEsatto = async (testo) => { await js(`[...document.querySelectorAll('button')].find(b => b.textContent === ${JSON.stringify(testo)}).click()`); await pausa() }
const scrivi = async (sel, testo) => { await js(`document.querySelector(${JSON.stringify(sel)}).focus()`); await cdp('Input.insertText', { text: testo }); await pausa(60) }
/** apre un pasto dalla settimana (0 = il primo), e chiude tutto quello che è aperto */
const apriPasto = async (k) => { await js(`document.querySelectorAll('.pasto')[${k}].click()`); await pausa() }
const chiudiTutto = async () => { await js(`[...document.querySelectorAll('dialog[open]')].reverse().forEach(d => d.close())`); await pausa() }
const vai = async (p) => { await js(`location.hash = ${JSON.stringify(p)}`); await pausa() }

// testi con contrasto sotto 4,5:1 (3:1 se grandi), come chiedono le linee guida per l'accessibilità, nel tema chiaro e in quello scuro
const POCO_CONTRASTO = `(() => {
  const rgba = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m }
  const sopra = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]))
  const luce = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
  const dietro = (e) => { const t = []; for (; e; e = e.parentElement) { const b = rgba(getComputedStyle(e).backgroundColor); t.push(b); if (b[3] === 1) break } return t.reverse().reduce((u, b) => sopra(b, u), [255, 255, 255]) }
  const male = new Set(), testi = document.createTreeWalker(document.getElementById('root'), 4)
  while (testi.nextNode()) {
    const t = testi.currentNode.textContent.trim(), e = testi.currentNode.parentElement
    if (!t || !e.getClientRects().length || e.closest(':disabled, option, [aria-hidden=true]')) continue
    const s = getComputedStyle(e), b = dietro(e), [x, y] = [luce(sopra(rgba(s.color), b)), luce(b)].sort((p, q) => q - p), k = (x + .05) / (y + .05), l = parseFloat(s.fontSize)
    if (k < (l >= 24 || (l >= 18.6 && s.fontWeight >= 700) ? 3 : 4.45)) male.add((e.className || e.tagName) + ' «' + t.slice(0, 25) + '» ' + k.toFixed(2))
  }
  return [...male].slice(0, 6).join('; ') })()`
const contrasti = async (dove) => {
  for (const tema of ['scuro', 'chiaro']) { await js(`document.documentElement.dataset.tema = '${tema}'`); await pausa(60); const male = await js(POCO_CONTRASTO); if (tema === 'scuro') await foto(`${dove}-scuro`, false); controlla(!male, `${dove}: testi leggibili, tema ${tema} ${male}`) }
}

await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable')
for (const [nome, width, height] of [['telefono', 390, 844], ['computer', 1280, 900]].filter(([n]) => !process.argv[3] || n === process.argv[3])) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: nome === 'telefono' })
  await cdp('Page.navigate', { url: base }); await pausa(900)
  await js('localStorage.clear()'); await cdp('Page.navigate', { url: 'about:blank' }); await pausa(); await cdp('Page.navigate', { url: base }); await pausa(900)
  const marchio = () => js(`[...document.querySelectorAll('.marchio, .nome-app')].filter(e => e.offsetParent && e.textContent === 'Menù CreAttivi').length`)
  controlla(await marchio() === 1, `${nome}: al primo utilizzo il nome dell'app si legge, una volta sola`)
  await foto(`${nome}-1-inizio`)
  await contrasti(`${nome}-1-inizio`)
  // prima apertura: tre scelte già fatte e un solo comando pieno
  controlla(await js(`document.querySelectorAll('.principale').length === 1 && document.querySelector('.scelte').innerText.includes('2 adulti e 1 bambino') && document.querySelector('.scelte').innerText.includes('Ogni sera e la domenica a pranzo') && document.querySelector('.benvenuto .principale').getBoundingClientRect().bottom < innerHeight - 70`), `${nome}: alla prima apertura c'è tutto per creare il menù, senza scorrere`)
  await js(`document.querySelector('.scelte a[href="#ritmo"]').click()`); await pausa(); await foto(`${nome}-1c-quando`); await contrasti(`${nome}-1c-quando`)
  controlla(await js(`document.querySelectorAll('.ritmo select').length === 14 && [...document.querySelectorAll('.ritmo select')].every(s => s.scrollWidth <= s.clientWidth + 1)`), `${nome}: «Quando cucini» ha pranzi e cene di sette giorni`)
  await js(`document.querySelector('[aria-label=Indietro]').click()`); await pausa(); controlla(await js(`location.hash !== '#ritmo' && !!document.querySelector('.benvenuto')`), `${nome}: la freccia torna alla pagina di prima`)
  await clicEsatto('Crea il menù'); controlla(await js(`location.hash`) === '#settimana', `${nome}: creato il menù si va alla settimana`)
  await js('scrollTo(0, 99999)'); await pausa()
  controlla(await js(nome === 'telefono'
    ? `(() => { const n = document.querySelector('nav').getBoundingClientRect(), u = document.querySelector('main').lastElementChild.getBoundingClientRect(); return Math.abs(n.bottom - innerHeight) < 1 && u.bottom <= n.top })()`
    : `getComputedStyle(document.querySelector('nav')).position === 'static' && document.querySelector('.testata').offsetHeight < 80`), nome === 'telefono' ? 'telefono: le voci restano in basso e non coprono la fine della pagina' : 'computer: le voci sono nella testata')
  await foto(`${nome}-1b-fondo`, false); await js('scrollTo(0, 0)'); await pausa()
  controlla(await js(`document.querySelectorAll('.pasto').length`) === 8, `${nome}: 8 pasti nella settimana iniziale`)
  await foto(`${nome}-2-settimana`)
  await contrasti(`${nome}-2-settimana`)
  // con «indietro» del browser una ricetta aperta non resta sopra la pagina di prima
  await vai('settimana'); await js(`document.querySelector('.pasto').click()`); await pausa(); await js(`document.querySelector('.foglio .piatti button').click()`); await pausa()
  const aperteDentro = await js(`document.querySelectorAll('dialog').length`); await vai('ricette')
  controlla(aperteDentro === 2 && await js(`!document.querySelector('dialog')`), `${nome}: cambiando pagina le finestre si chiudono`)
  controlla(await js(`[...document.querySelectorAll('nav a')].some(a => a.textContent === 'I miei menù')`), `${nome}: «I miei menù» è tra le voci sempre in vista`)
  // oggi: i piatti sono quelli del giorno, e da qui si aprono ricette e pasti
  await vai('oggi'); controlla(await marchio() === 1, `${nome}: nella home si leggono logo e nome`); await foto(`${nome}-2h-oggi`); await contrasti(`${nome}-2h-oggi`)
  controlla(await js(`(() => { const g = (new Date().getDay() + 6) % 7, n = JSON.parse(localStorage.getItem('mc:settimana')).filter(p => p.giorno === g).flatMap(p => p.piatti).length; return n > 0 && document.querySelectorAll('.adesso .piatti li').length === n && [...document.querySelectorAll('.adesso .piatti li')].every(l => l.querySelector('.quadratino svg path')) })()`), `${nome}: «Oggi» mostra i piatti del giorno, con le icone`)
  controlla(await js(`[...document.images].filter(i => i.offsetParent).every(i => i.naturalWidth > 0)`), `${nome}: il logo si vede`)
  await js(`document.querySelector('.gruppo button').click()`); await pausa(); controlla(await js(`!!document.querySelector('.foglio[open] .blocca')`), `${nome}: da «Oggi» si apre un pasto dei prossimi giorni`); await chiudiTutto(); await vai('settimana')
  // la frutta: proposta con il menù, si sceglie quale e quanta, e conta nella spesa, nel voto e nei valori
  const rigaFrutta = () => js(`[...document.querySelectorAll('main .voce')].find(b => /la frutta|Frutta della/.test(b.innerText))?.innerText.replace(/\\n+/g, ' ')`)
  const apriFrutta = async () => { await js(`[...document.querySelectorAll('main .voce')].find(b => /la frutta|Frutta della/.test(b.innerText)).click()`); await pausa() }
  const votoFrutta = () => js(`[...document.querySelectorAll('.voto li')].find(l => l.textContent.startsWith('Frutta'))?.querySelector('em').textContent`)
  const fruttaInSpesa = () => js(`[...document.querySelectorAll('.reparti li')].filter(l => l.innerText.includes('Frutta della settimana')).length`)
  const nFrutti = await js(`JSON.parse(localStorage.getItem('mc:frutta')).scelte.length`)
  controlla(/^Frutta della settimana .+ e /.test(await rigaFrutta()) && nFrutti >= 3 && await votoFrutta() === '10/10', `${nome}: nel menù nuovo c'è la frutta, e vale nel voto (${await rigaFrutta()})`)
  await apriFrutta(); await foto(`${nome}-2k-frutta`, false); await contrasti(`${nome}-2k-frutta`)
  controlla(await js(`document.querySelectorAll('.scelta-frutta input:checked').length`) === nFrutti && await js(`document.querySelector('.porzioni [aria-pressed=true]').textContent`) === '2' && await js(`(() => { const d = document.querySelector('.foglio'), b = [...d.querySelectorAll('.porzioni button')].map(x => x.getBoundingClientRect().top); return d.scrollWidth <= d.clientWidth && b.every(t => t === b[0]) })()`), `${nome}: il pannello della frutta ha le scelte giuste e non sborda`)
  await js(`document.querySelector('.scelta-frutta input:checked').click()`); await pausa(); await clicEsatto('1'); await chiudiTutto()
  const scelta = await rigaFrutta(); controlla(await votoFrutta() === '5/10', `${nome}: con una porzione il voto della frutta è metà`)
  await vai('spesa'); controlla(await fruttaInSpesa() === nFrutti - 1 && !(await js(`document.querySelector('aside.frutta')`)), `${nome}: la frutta scelta è nella spesa`); await foto(`${nome}-2l-frutta-spesa`)
  await vai('settimana'); await clicEsatto('Ricrea il menù'); controlla(await rigaFrutta() === scelta, `${nome}: ricreando il menù la frutta scelta a mano resta`)
  await apriFrutta(); await clicEsatto('Niente'); await foto(`${nome}-2m-frutta-niente`, false); await chiudiTutto(); controlla(await votoFrutta() === '0/10' && (await rigaFrutta()).endsWith('Niente'), `${nome}: senza frutta il voto lo dice`)
  await vai('spesa'); controlla(await fruttaInSpesa() === 0, `${nome}: senza frutta la spesa non la mette`)
  // un menù fatto prima che ci fosse la frutta: il voto non cambia finché non la si aggiunge
  await js(`localStorage.removeItem('mc:frutta'); localStorage.removeItem('mc:porzioni-frutta')`); await cdp('Page.navigate', { url: 'about:blank' }); await pausa(); await cdp('Page.navigate', { url: base + '#settimana' }); await pausa(900)
  await js(`localStorage.setItem('mc:frutta', 'null')`); await cdp('Page.reload'); await pausa(900)
  controlla((await rigaFrutta()).startsWith('Aggiungi la frutta') && await votoFrutta() === undefined, `${nome}: in un menù di prima la frutta si può aggiungere`); await foto(`${nome}-2n-frutta-aggiungi`)
  await vai('spesa'); await js(`document.querySelector('.frutta').scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-20-frutta-spesa`, false); await contrasti(`${nome}-20-frutta-spesa`)
  await js(`document.querySelector('aside.frutta a').click()`); await pausa(); await apriFrutta(); controlla(await js(`document.querySelectorAll('.scelta-frutta input:checked').length`) >= 3, `${nome}: aggiungendola si apre la scelta`); await chiudiTutto(); controlla(await votoFrutta() === '10/10', `${nome}: aggiunta, conta nel voto`)
  // totali di giornata e settimana: si arriva dal menù, i conti tornano, si apre un piatto
  await js(`document.querySelector('[aria-label="Altro sul menù"]').click()`); await pausa(); await foto(`${nome}-2i-altro`, false); await contrasti(`${nome}-2i-altro`)
  await js(`document.querySelector('dialog a[href="#valori"]').click()`); await pausa(); controlla(await js(`!document.querySelector('dialog')`), `${nome}: cambiando pagina il pannello si chiude`)
  const kcal = (sel) => js(`[...document.querySelectorAll(${JSON.stringify(sel)})].map(e => Number(e.textContent.replace(/[^0-9]/g, '')))`)
  const [settimanaKcal, giorniKcal, piattiKcal] = [await kcal('.valori.totale dl div:first-child dd'), await kcal('.giorni .valori dl div:first-child dd'), await kcal('.giorni .valori .altre small, .frutta-giorno small')]
  const vicino = (a, b, n) => a.length > 0 && Math.abs(a.reduce((x, y) => x + y, 0) - b.reduce((x, y) => x + y, 0)) <= n * 5 + 10
  controlla(giorniKcal.length === 7 && settimanaKcal[0] > 1500 && vicino(giorniKcal, settimanaKcal, 7) && vicino(piattiKcal, settimanaKcal, piattiKcal.length), `${nome}: piatti, giorni e settimana danno lo stesso totale (${settimanaKcal} kcal)`)
  controlla(await js('document.documentElement.scrollWidth <= innerWidth') && await js(`document.querySelector('nav a[aria-current]').hash`) === '#settimana', `${nome}: la pagina dei totali non sborda`)
  await foto(`${nome}-2g-totali`); await contrasti(`${nome}-2g-totali`)
  await js(`document.querySelector('.giorni .valori .altre button').click()`); await pausa(); controlla(await js(`document.querySelector('dialog').open`), `${nome}: dai totali si apre un piatto`); await clicEsatto('Chiudi'); await vai('settimana')
  const testoPasto = (k) => js(`document.querySelectorAll('.pasto')[${k}].querySelector('.nome').textContent`)
  await apriPasto(0); await foto(`${nome}-2j-pasto`, false); await contrasti(`${nome}-2j-pasto`)
  await js(`document.querySelector('.foglio .blocca').click()`); await pausa(); controlla(await js(`document.querySelector('.foglio .blocca').getAttribute('aria-pressed')`) === 'true', `${nome}: il pasto si blocca`); await chiudiTutto()
  const tenuto = await testoPasto(0)
  if (nome === 'telefono') await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height, deviceScaleFactor: 1, mobile: true }) // anche sui telefoni stretti
  const affiancati = (a, b) => js(`(() => { const [x, y] = ${JSON.stringify([a, b])}.map(t => [...document.querySelectorAll('button')].find(b => b.textContent === t).getBoundingClientRect()); return Math.abs(x.top - y.top) < 2 && y.left > x.right && y.left - x.right < 30 && y.right <= innerWidth })()`)
  controlla(await affiancati('Ricrea il menù', 'Salva menù'), `${nome}: «Ricrea il menù» e «Salva menù» stanno affiancati`)
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: nome === 'telefono' })
  await clicEsatto('Ricrea il menù')
  controlla(await testoPasto(0) === tenuto, `${nome}: il pasto bloccato non cambia`)
  await foto(`${nome}-2b-bloccato`, false)
  const piatto = await testoPasto(1)
  await apriPasto(1); await js(`document.querySelector('.foglio .piatti button').click()`); await pausa()
  controlla(await js(`!!document.querySelector('.foglio[open]') && document.querySelectorAll('dialog[open]').length === 2`), `${nome}: la ricetta si apre sopra il pasto`)
  await foto(`${nome}-3-ricetta`, false)
  controlla(await js(`document.querySelector('dialog .valori') && !document.querySelector('dialog .valori').open`), `${nome}: i valori nutrizionali ci sono, chiusi`)
  controlla(!(await js(POCO_CONTRASTO)), `${nome}: testi della ricetta leggibili`)
  await js(`document.querySelector('dialog .valori summary').click(); document.querySelector('dialog .valori').scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-3b-valori`, false)
  await contrasti(`${nome}-3b-valori`)
  controlla(await js(`(() => { const v = document.querySelector('dialog .valori'), d = v.closest('dialog'); return /Energia\\s*[\\d.]+ kcal/.test(v.innerText) && ['Carboidrati', 'Grassi', 'Proteine'].every(t => v.innerText.includes(t)) && !v.innerText.includes('NaN') && d.scrollWidth <= d.clientWidth })()`), `${nome}: energia, carboidrati, grassi e proteine, senza sbordare`)
  await clic('Cambia a caso')
  controlla(await testoPasto(1) !== piatto && await js(`document.querySelectorAll('dialog[open]').length === 1`), `${nome}: il piatto si cambia e si torna al pasto`); controlla(await js(`document.querySelector('.foglio .salvato')?.innerText.includes('Pasto cambiato')`), `${nome}: il pasto dice che è cambiato`)
  await js(`document.querySelector('.foglio .piatti button').click()`); await pausa(); controlla(await affiancati('Cambia a caso', 'Togli dal pasto'), `${nome}: «Cambia a caso» e «Togli dal pasto» stanno affiancati`)
  await js(`document.querySelector('.sostituisci').scrollIntoView()`); await pausa(); await foto(`${nome}-3c-sostituisci`, false); await contrasti(`${nome}-3c-sostituisci`)
  await clic('Cerca fra tutte le ricette'); controlla(await js(`document.querySelectorAll('dialog').length === 1 && !!document.querySelector('.scegli input')`), `${nome}: dalla ricetta si passa alla ricerca`); await js(`document.querySelector('.foglio .tondo').click()`); await pausa(); await chiudiTutto()
  // un piatto scelto a mano, anche più lungo del tempo del pasto: la pizza nella cena veloce della domenica
  const ultimoPasto = await js(`document.querySelectorAll('.pasto').length - 1`), primaDellaPizza = await js(`localStorage.getItem('mc:settimana')`)
  await apriPasto(ultimoPasto); await clic('Scegli un piatto'); controlla(await js(`document.querySelectorAll('.scegli li').length > 100 && document.querySelector('.foglio').scrollWidth <= document.querySelector('.foglio').clientWidth`), `${nome}: si sceglie fra tutte le ricette`); await foto(`${nome}-2k-scegli`, false); await contrasti(`${nome}-2k-scegli`)
  await scrivi('.scegli input', 'margherita'); await foto(`${nome}-2l-pizza`, false); await js(`document.querySelector('.scegli li button').click()`); await pausa()
  controlla(await js(`(() => { const p = JSON.parse(localStorage.getItem('mc:settimana')).at(-1); return p.giorno === 6 && p.momento === 'cena' && p.tempo === 'veloce' && p.fisso && p.piatti[0] === 'pizza-margherita' && document.querySelector('.foglio .piatti').innerText.includes('Pizza Margherita') })()`), `${nome}: la pizza va nella cena della domenica, e il pasto si blocca`)
  await clic('Scegli un piatto'); await js(`document.querySelector('.foglio .tondo').click()`); await pausa(); controlla(await js(`!!document.querySelector('.foglio[open] .blocca')`), `${nome}: chiudendo la scelta si torna al pasto`); await chiudiTutto()
  await js(`localStorage.setItem('mc:settimana', ${JSON.stringify(primaDellaPizza)})`); await cdp('Page.reload'); await pausa(900)
  // struttura del pasto: si provano tutte sul terzo, poi si toglie e si rimette il contorno
  await apriPasto(2); const terzo = `document.querySelector('.foglio')`
  const tipi = () => js(`[...${terzo}.querySelectorAll('.piatti small')].map(s => s.textContent).join(', ')`)
  const scegliTipo = async (t) => { await js(`${terzo}.querySelector('.cambia').click()`); await pausa(); await js(`[...${terzo}.querySelectorAll('.tipi button')].find(b => b.textContent === ${JSON.stringify(t)}).click()`); await pausa() }
  for (const [t, atteso] of [['Primo e secondo', 'Primo, Secondo, Contorno'], ['Piatto unico', 'Piatto unico, Contorno'], ['Solo secondo', 'Secondo, Contorno, Pane'], ['Solo primo', 'Primo, Contorno']]) { await scegliTipo(t); const c = await tipi(); controlla(c.toLowerCase() === atteso.toLowerCase(), `${nome}: struttura «${t}» (${c})`) }
  controlla(await js(`${terzo}.querySelector('.blocca').getAttribute('aria-pressed')`) === 'true', `${nome}: cambiando struttura il pasto si blocca`)
  await js(`${terzo}.querySelectorAll('.piatti button')[1].click()`); await pausa(); await js(`[...document.querySelectorAll('dialog button')].find(b => b.textContent === 'Togli dal pasto').scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-2d-togli`, false)
  await clicEsatto('Togli dal pasto'); controlla((await tipi()).toLowerCase() === 'primo' && await js(`document.querySelectorAll('dialog').length === 1`), `${nome}: il contorno si toglie`)
  await js(`${terzo}.querySelector('.piatti button').click()`); await pausa(); controlla(await js(`[...document.querySelectorAll('dialog')].at(-1).innerText.includes('Togli il pasto')`), `${nome}: con un piatto solo si toglie il pasto`); await clicEsatto('Chiudi')
  await js(`${terzo}.querySelector('.cambia').click()`); await pausa(); controlla(await js('document.documentElement.scrollWidth <= innerWidth'), `${nome}: le scelte della struttura non sbordano`); await foto(`${nome}-2e-struttura`, false); await js(`${terzo}.querySelector('.cambia').click()`); await pausa()
  await scegliTipo('Aggiungi un contorno'); controlla((await tipi()).toLowerCase() === 'primo, contorno', `${nome}: il contorno si rimette`); await chiudiTutto()
  // si toglie un giorno senza ricreare, e si rimette
  const intera = await js(`localStorage.getItem('mc:settimana')`)
  const togliMartedi = async () => { await js(`[...document.querySelectorAll('.giorno')].find(g => g.querySelector('h2').textContent === 'Mar').querySelector('.pasto').click()`); await pausa(); await clicEsatto('Togli pasto') }
  await togliMartedi()
  controlla(await js(`JSON.stringify(JSON.parse(localStorage.getItem('mc:settimana'))) === ${JSON.stringify(JSON.stringify(JSON.parse(intera).filter((p) => p.giorno !== 1)))} && document.querySelector('.vuoto').innerText.includes('Niente in programma')`), `${nome}: martedì si toglie e gli altri giorni restano uguali`)
  await js(`document.querySelector('.vuoto').scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-2f-giorno-tolto`, false)
  await clicEsatto('Rimetti'); controlla(await js(`localStorage.getItem('mc:settimana')`) === intera, `${nome}: «Rimetti» lo riporta com'era`)
  await togliMartedi(); await cdp('Page.reload'); await pausa(900); await clicEsatto('Rimetti'); controlla(await js(`localStorage.getItem('mc:settimana')`) === intera, `${nome}: «Rimetti» funziona anche dopo aver chiuso l'app`)
  await togliMartedi(); await js(`localStorage.removeItem('mc:tolti')`); await cdp('Page.reload'); await pausa(900); await clicEsatto('Aggiungi')
  controlla(await js(`document.querySelectorAll('.pasto').length === 8 && !document.querySelector('.vuoto')`), `${nome}: se non si sa più com'era, si aggiunge con piatti nuovi`)
  const piena = await js(`localStorage.getItem('mc:settimana')`); await js(`localStorage.setItem('mc:settimana', JSON.stringify(JSON.parse(localStorage.getItem('mc:settimana')).slice(0, 2)))`); await cdp('Page.reload'); await pausa(900)
  const togliPrimo = async () => { await apriPasto(0); await clicEsatto('Togli pasto') }
  await js('window.chiesto = 0; window.confirm = () => { window.chiesto++; return false }'); await togliPrimo(); const chiesto = await js('window.chiesto'); await togliPrimo()
  controlla(chiesto === 0 && await js(`window.chiesto === 1 && document.querySelectorAll('.pasto').length === 1`), `${nome}: conferma solo per l'ultimo pasto rimasto`)
  await js(`localStorage.setItem('mc:settimana', ${JSON.stringify(piena)}); localStorage.removeItem('mc:tolti')`); await cdp('Page.reload'); await pausa(900)
  controlla(await js(`!!document.querySelector('.voto .numero')`), `${nome}: c'è il voto della settimana`)
  await js(`document.querySelector('.voto').open = true`); await pausa(); await foto(`${nome}-2c-voto`, false)

  // ricetta dell'utente, con un ingrediente fuori elenco
  await vai('ricette')
  const categoria = async (t) => { await js(`[...document.querySelectorAll('.categorie button')].find(b => b.textContent === ${JSON.stringify(t)}).click()`); await pausa() }
  const filtro = async (t) => { await js(`[...document.querySelectorAll('.filtro')].find(b => b.textContent === ${JSON.stringify(t)}).click()`); await pausa() }
  const quante = () => js(`document.querySelectorAll('.ricettario:not(.mie) li').length`)
  let tutte = 0; for (const t of ['Primi', 'Secondi', 'Contorni', 'Piatti unici', 'Salse e impasti', 'Dolci']) { await categoria(t); tutte += await quante() }
  controlla(tutte > 100, `${nome}: tutte le ricette di stagione si sfogliano per categoria (${tutte})`)
  await categoria('Secondi'); const secondi = await quante(); await filtro('Veloci'); const veloci = await quante(); await filtro('Vegetariane'); const veg = await quante(); controlla(secondi > veloci && veloci > veg && veg > 0, `${nome}: i filtri restringono l'elenco (${secondi}, ${veloci}, ${veg})`)
  await contrasti(`${nome}-5b-filtri`); await filtro('Veloci'); await filtro('Vegetariane'); await categoria('Primi')
  await js(`document.querySelector('[aria-label="Scrivi una ricetta"]').click()`); await pausa(); await clic('Salva la ricetta')
  controlla(await js(`document.querySelectorAll('.errori li').length`) > 0, `${nome}: il modulo vuoto non si salva`)
  await scrivi('.modulo label input', 'Ceci e tofu <b>di casa</b>'); await scrivi('.modulo input[inputmode=numeric]', '25')
  await scrivi('[aria-label="Ingrediente 1"]', 'ceci in scatola'); await scrivi('[aria-label="Quantità 1"]', '400')
  await clic('Aggiungi un ingrediente')
  await scrivi('[aria-label="Ingrediente 2"]', 'Tofu affumicato'); await scrivi('[aria-label="Quantità 2"]', '200')
  await scrivi('.modulo textarea', 'Scaldare tutto in padella.')
  await clic('Salva la ricetta'); controlla(await js(`location.hash === '#scrivi' && document.querySelector('.errori').innerText.includes('non è nell')`), `${nome}: un ingrediente fuori elenco non si accetta tra gli ingredienti`)
  await clic('Mettilo tra le aggiunte alla spesa')
  controlla(await js(`!document.querySelector('.stagione')`), `${nome}: niente domande sulla stagione se va bene tutto l'anno`)
  await scrivi('[aria-label="Ingrediente 1"]', ' '); await clic('Aggiungi un ingrediente'); await scrivi('[aria-label="Ingrediente 3"]', 'Zucchine')
  controlla(await js(`document.querySelector('.stagione')?.innerText.includes('maggio')`), `${nome}: con le zucchine l'app indica la stagione`)
  await foto(`${nome}-7-scrivi`)
  await contrasti(`${nome}-7-scrivi`)
  await clic('Aggiungi un ingrediente'); await scrivi('[aria-label="Ingrediente 4"]', 'Arancia'); await scrivi('[aria-label="Quantità 4"]', '1')
  await clic('Aggiungi un ingrediente'); await scrivi('[aria-label="Ingrediente 5"]', 'Asparagi');
  controlla(await js(`document.querySelector('.stagione.avviso')?.innerText.includes('mai di stagione insieme')`), `${nome}: avviso se le stagioni non si incontrano`)
  await foto(`${nome}-7b-stagioni`)
  for (const k of [5, 4]) { await js(`document.querySelector('[aria-label="Togli ingrediente ${k}"]').click()`); await pausa() }
  await js(`document.querySelector('[aria-label="Togli ingrediente 3"]').click()`); await pausa()
  controlla(await js('document.documentElement.scrollWidth <= innerWidth'), `${nome}: il modulo non sborda`)
  await clic('Salva la ricetta')
  controlla(await js(`document.querySelector('dialog h2').textContent`) === 'Ceci e tofu <b>di casa</b>', `${nome}: la ricetta si salva e si apre`)
  controlla(await js(`document.querySelector('dialog').innerText.includes('Allergeni non controllati: Tofu affumicato')`), `${nome}: allergeni non controllati segnalati`)
  await js(`document.querySelector('dialog .valori').open = true`); controlla(await js(`document.querySelector('dialog .valori .avviso')?.innerText.includes('Non contati: Tofu affumicato')`), `${nome}: i valori dicono quale ingrediente non è contato`)
  await js(`document.querySelector('dialog .valori').scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-8c-valori-tua`, false); await js(`document.querySelector('dialog .valori').open = false; document.querySelector('dialog').scrollTop = 0`)
  controlla(await js(`document.querySelector('dialog .salvata')?.innerText.includes('insieme alle altre') && localStorage.getItem('mc:ricette').includes('di casa')`), `${nome}: la scheda dice che la ricetta è salvata, ed è vero`)
  controlla(await js(`document.querySelector('dialog .tua-azioni a').href.startsWith('mailto:')`), `${nome}: si può mandare al team`)
  // menù del sistema finto: sul telefono si usa quello, sul computer le scelte nella scheda
  await js(`window.mandato = null; window.vecchio = window.matchMedia; window.matchMedia = () => ({ matches: ${nome === 'telefono'} }); Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { window.mandato = d } })`)
  await clicEsatto('Condividi')
  if (nome === 'telefono') {
    controlla(await js(`window.mandato?.text.includes('ceci in scatola') && !window.mandato.text.includes('{') && !document.querySelector('.condividi')`), `${nome}: Condividi apre il menù del sistema`)
    await js(`Object.defineProperty(navigator, 'share', { configurable: true, value: async () => { throw new DOMException('', 'AbortError') } })`); await clicEsatto('Condividi')
    controlla(await js(`!document.querySelector('.condividi')`), `${nome}: se si annulla, non succede niente`)
    await js(`Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })`); await clicEsatto('Condividi')
  }
  controlla(await js(`[...document.querySelectorAll('.condividi a')].map(a => new URL(a.href).host).join() === 'wa.me,t.me'`), `${nome}: senza menù del sistema si sceglie WhatsApp o Telegram`)
  await js('window.matchMedia = window.vecchio')
  await foto(`${nome}-8-ricetta-tua`, false);  await contrasti(`${nome}-8-ricetta-tua`); await js(`document.querySelector('dialog .tua-azioni').scrollIntoView({ block: 'end' })`); await pausa(); await foto(`${nome}-8b-proponi`, false)
  await clicEsatto('Metti')
  controlla(await js(`document.querySelectorAll('.pasto .piatto.mia').length`) === 1, `${nome}: la ricetta è nella settimana, segnata in viola`)
  await foto(`${nome}-9-settimana-tua`)
  await contrasti(`${nome}-9-settimana-tua`)
  await vai('spesa'); controlla(await js(`document.querySelector('.reparti').innerText.includes('Tofu affumicato')`), `${nome}: l'ingrediente fuori elenco è nella spesa`)
  await vai('ricette'); await foto(`${nome}-10-ricette-tue`, false); controlla(await js(`document.querySelector('.mie').innerText.includes('Salva tutte in un file')`), `${nome}: le ricette si possono mettere in un file`)
  await categoria('Secondi'); controlla(await js(`document.querySelectorAll('.ricettario li.mia').length`) === 1 && await quante() === secondi + 1, `${nome}: la ricetta dell'utente è insieme alle altre, in viola`)
  await scrivi('input[type=search]', 'tofu affumicato'); controlla(await js(`document.querySelectorAll('.ricettario li').length === 1 && !!document.querySelector('.ricettario li.mia')`), `${nome}: la ricerca trova la ricetta dell'utente`)
  await foto(`${nome}-10b-cerca`, false)
  await js(`document.querySelector('input[type=search]').select()`); await cdp('Input.insertText', { text: '' }); await pausa()
  await filtro('Le mie'); controlla(await quante() === 1, `${nome}: «Le mie» mostra solo quelle`)
  await js('window.confirm = () => true'); await js(`document.querySelector('.ricettario li.mia button').click()`); await pausa()
  controlla(await js(`!document.querySelector('dialog .salvata')`), `${nome}: riaprendola, niente messaggio di salvataggio`)
  await clicEsatto('Modifica'); await js(`Storage.prototype.vero = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('piena') }`)
  await clic('Salva la ricetta'); controlla(await js(`!document.querySelector('dialog .salvata') && document.querySelector('dialog [role=alert]').innerText.includes('Ricetta non salvata') && !!document.querySelector('dialog [role=alert] button')`), `${nome}: se la memoria è piena, lo dice`)
  await js(`Storage.prototype.setItem = Storage.prototype.vero; delete Storage.prototype.vero`)
  await clicEsatto('Cancella'); await categoria('Secondi')
  controlla(await js(`document.querySelectorAll('.ricettario li.mia').length === 0 && document.querySelectorAll('.ricettario:not(.mie) li').length === ${secondi} && JSON.parse(localStorage.getItem('mc:ricette')).length === 0 && !localStorage.getItem('mc:settimana').includes('mia-')`), `${nome}: la ricetta si cancella dappertutto`)
  const settimana = await js(`localStorage.getItem('mc:settimana')`)
  await vai('spesa')
  await js(`document.querySelector('.reparti input').click()`); await pausa()
  controlla(await js(`document.querySelectorAll('.reparti input:checked').length`) === 1, `${nome}: la spunta della spesa funziona`)
  await foto(`${nome}-4-spesa`)
  await contrasti(`${nome}-4-spesa`)
  await vai('ricette'); await foto(`${nome}-5-ricette`, false)
  await vai('famiglia'); await js(`document.querySelector('[aria-label="Aggiungi: 1-3 anni"]').click()`); await pausa(); await foto(`${nome}-6-famiglia`)
  await contrasti(`${nome}-6-famiglia`)
  // aspetto: di partenza chiaro anche se il sistema è scuro; la scelta vale subito e resta alla riapertura; «Automatico» segue il sistema
  const tema = () => js('document.documentElement.dataset.tema')
  const sistema = async (value) => { await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }); await pausa() }
  await sistema('dark'); await cdp('Page.reload'); await pausa(900); controlla(await tema() === 'chiaro', `${nome}: di partenza è chiara anche con il sistema scuro`); await sistema('light')
  await clicEsatto('Scuro'); controlla(await tema() === 'scuro' && await js(`getComputedStyle(document.body).backgroundColor`) === 'rgb(23, 17, 11)', `${nome}: si sceglie il tema scuro`)
  await cdp('Page.reload'); await pausa(900); controlla(await tema() === 'scuro' && await js(`[...document.querySelectorAll('.aspetto button')].find(b => b.textContent === 'Scuro').getAttribute('aria-pressed')`) === 'true', `${nome}: il tema scelto resta`)
  await clicEsatto('Automatico'); controlla(await tema() === 'chiaro', `${nome}: «Automatico» torna come il sistema`)
  await sistema('dark'); controlla(await tema() === 'scuro', `${nome}: se il sistema diventa scuro, anche l'app`)
  await cdp('Page.reload'); await pausa(900); controlla(await tema() === 'scuro', `${nome}: «Automatico» resta alla riapertura`); await sistema('light')
  // senza glutine: il menù già fatto si segnala, poi si ricrea
  const prima = await js(`localStorage.getItem('mc:settimana')`)
  const finto = JSON.parse(prima); finto[0] = { ...finto[0], piatti: ['cous-cous-con-verdure', 'pane-integrale'], fisso: false }; finto[1] = { ...finto[1], piatti: ['ceci-al-curry', 'pasta-al-pomodoro'], fisso: true }
  await js(`localStorage.setItem('mc:settimana', ${JSON.stringify(JSON.stringify(finto))})`); await cdp('Page.reload'); await pausa(900)
  const casella = `[...document.querySelectorAll('label.scelta')].find(l => l.textContent.includes('Filtro glutine')).querySelector('input')`
  await js(`${casella}.click()`); await pausa(); controlla(await js(`document.querySelector('.glutine')?.innerText.includes('Associazione Italiana Celiachia')`), `${nome}: attivando il filtro glutine compaiono le regole`)
  await foto(`${nome}-11-glutine-famiglia`)
  await vai('settimana'); controlla(await js(`document.querySelector('[role=alert]')?.innerText.includes('Cous cous con verdure, Pane integrale') && document.querySelectorAll('mark.no').length >= 2 && [...document.querySelectorAll('.piatto')].every(l => !/cous|Pane integrale/i.test(l.innerText) || l.querySelector('mark.no'))`), `${nome}: i piatti con glutine già in menù sono segnalati`)
  await foto(`${nome}-12-glutine-avviso`)
  await contrasti(`${nome}-12-glutine-avviso`)
  await clicEsatto('Ricrea il menù'); controlla(await js(`!document.querySelector('[role=alert]') && !document.querySelector('mark.no')`), `${nome}: ricreando il menù spariscono`)
  await js(`[...document.querySelectorAll('.pasto')].find(b => b.textContent.includes('Pasta al pomodoro')).click()`); await pausa(); await js(`[...document.querySelectorAll('.piatti button')].find(b => b.textContent.includes('Pasta al pomodoro')).click()`); await pausa()
  controlla(await js(`document.querySelector('dialog .ingredienti').innerText.includes('pasta senza glutine')`), `${nome}: nella ricetta c'è la pasta senza glutine`); await foto(`${nome}-13-glutine-ricetta`, false); await chiudiTutto()
  await vai('spesa'); controlla(await js(`[...document.querySelectorAll('.reparti li')].find(l => l.innerText.includes('Curry'))?.innerText.includes('Solo con la scritta') && document.querySelector('.reparti').innerText.includes('Pasta senza glutine')`), `${nome}: nella spesa si dice quali prodotti vogliono la scritta`)
  await foto(`${nome}-14-glutine-spesa`)
  for (const p of ['oggi', 'settimana', 'menu', 'spesa', 'ricette', 'stagione', 'famiglia']) { await vai(p); controlla(await js('document.documentElement.scrollWidth <= innerWidth'), `${nome}: filtro glutine, ${p} non sborda`); controlla(await js(`document.querySelector('main').innerText.includes('non sono pensati per celiaci')`), `${nome}: filtro glutine, in ${p} c'è l'avviso`) }
  await js(`document.querySelector('.avvertenze summary').click()`); await pausa(); await foto(`${nome}-15-avvertenze`); await js(`document.querySelector('.avvertenze summary').click()`)
  await js(`${casella}.click()`); await pausa(); await js(`localStorage.setItem('mc:settimana', ${JSON.stringify(prima)})`); await cdp('Page.reload'); await pausa(900)

  // di stagione: si arriva da due pagine, si sfogliano i mesi senza toccare il menù, si apre una ricetta
  for (const p of ['oggi', 'ricette']) { await vai(p); controlla(await js(`!!document.querySelector('main a[href="#stagione"]')`), `${nome}: da ${p} si va a frutta e verdura di stagione`) }
  await vai('ricette'); await foto(`${nome}-21-ricette`, false); await vai('settimana'); const meseMenu = await js(`document.querySelector('.titolo p').innerText`); await vai('oggi')
  await js(`document.querySelector('main a[href="#stagione"]').click()`); await pausa(); await foto(`${nome}-22-stagione`)
  await contrasti(`${nome}-22-stagione`)
  await js(`(() => { const s = document.querySelector('[aria-label="Mese da vedere"]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '7'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`); await pausa()
  controlla(await js(`(() => { const t = document.querySelector('.stagioni').innerText; return t.includes('Melanzane') && t.includes('Pesche') && !t.includes('Cavolfiore') && !t.includes('Arance') })()`), `${nome}: a luglio melanzane e pesche, niente cavolfiore e arance`)
  await js(`[...document.querySelectorAll('.prodotti summary')].find(s => s.textContent.includes('Zucchine')).click()`); await pausa(); await js(`[...document.querySelectorAll('.prodotti details[open]')][0].scrollIntoView({ block: 'center' })`); await pausa(); await foto(`${nome}-23-zucchine`, false)
  await js(`document.querySelector('.prodotti details[open] li button').click()`); await pausa(); controlla(await js(`/zucchin/i.test(document.querySelector('dialog').innerText)`), `${nome}: dalla verdura si apre una ricetta che la usa`); await clicEsatto('Chiudi')
  await vai('settimana'); controlla(await js(`document.querySelector('.titolo p').innerText`) === meseMenu, `${nome}: sfogliare i mesi non cambia il menù`)
  // menù salvati: si salva, si cambia, si richiama; poi uno d'inverno usato a luglio
  await vai('menu'); controlla(await js(`document.querySelector('main').innerText.includes('Non ne hai ancora salvata nessuna')`), `${nome}: I miei menù, da vuoto, dice come fare`)
  await vai('settimana'); await clicEsatto('Salva menù'); await foto(`${nome}-16-salva-menu`, false); await clicEsatto('Salva')
  controlla(await js(`document.querySelector('.titolo').innerText.includes('Settimana di') && document.querySelector('.stato')?.innerText.includes('Salvato in') && JSON.parse(localStorage.getItem('mc:menu')).length === 1`), `${nome}: il menù si salva`)
  await apriPasto(0); await js(`document.querySelector('.piatti button').click()`); await pausa(); await clic('Cambia a caso'); await chiudiTutto()
  controlla(await js(`document.querySelector('.modificato')?.innerText.includes('Modifiche non salvate')`) && await affiancati('Salva modifiche', 'Salva come nuovo'), `${nome}: se cambi un piatto lo dice`); await foto(`${nome}-17-cambiato`, false)
  await vai('menu'); await js('window.confirm = () => false'); await clicEsatto('Usa questo menù'); controlla(await js(`location.hash === '#menu' && localStorage.getItem('mc:settimana') !== ${JSON.stringify(prima)}`), `${nome}: prima di perdere un menù non salvato, chiede`)
  await js('window.confirm = () => true'); await clicEsatto('Usa questo menù'); controlla(await js(`location.hash === '#settimana' && document.querySelector('.stato')?.innerText.includes('Salvato in') && localStorage.getItem('mc:settimana') === ${JSON.stringify(prima)}`), `${nome}: il menù salvato torna com'era`)
  const inverno = { id: 'menu-prova', nome: 'Settimana con i nonni', quando: '2026-01-10', pasti: [{ giorno: 0, momento: 'cena', tempo: 'calma', piatti: ['quinoa-con-zucca-arrosto-ceci-e-cavolo-nero'] }, { giorno: 1, momento: 'cena', tempo: 'veloce', piatti: ['pasta-al-pomodoro', 'mia-tolta'] }] }
  await js(`localStorage.setItem('mc:menu', JSON.stringify([...JSON.parse(localStorage.getItem('mc:menu')), ${JSON.stringify(inverno)}]))`); await cdp('Page.reload'); await pausa(900)
  await js('window.confirm = () => true')
  const mese = async (m) => { await js(`document.querySelector('[aria-label="Altro sul menù"]').click()`); await pausa(); await js(`(() => { const s = document.querySelector('[aria-label=Mese]'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, '${m}'); s.dispatchEvent(new Event('change', { bubbles: true })) })()`); await pausa(); await chiudiTutto() }
  await vai('settimana'); await mese(7); await vai('menu'); await js(`document.querySelectorAll('.salvati details').forEach(d => { d.open = true })`); await foto(`${nome}-18-miei-menu`)
  for (const [w, cosa] of [[width, ''], [360, ' a 360 px']]) { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height, deviceScaleFactor: 1, mobile: nome === 'telefono' }); await pausa(); controlla(await js(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('nav a')].every(a => a.scrollWidth <= a.clientWidth + 1 && a.getBoundingClientRect().right <= innerWidth)`), `${nome}: le voci in alto ci stanno${cosa}`); if (cosa && nome === 'telefono') await foto(`${nome}-18b-stretto`, false); if (nome !== 'telefono') break }
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: nome === 'telefono' })
  if (await js(`document.querySelector('.salvati > li .nota')?.innerText.includes('luglio') ?? false`)) { await clicEsatto('Vai alla settimana'); controlla(await js(`!!document.querySelector('.da-sostituire .principale')`), `${nome}: anche il menù già in uso si può adattare al mese`); await vai('menu') }
  await js(`[...document.querySelectorAll('.salvati > li')].find(l => l.innerText.includes('nonni')).querySelector('.principale').click()`); await pausa()
  controlla(await js(`document.querySelector('.da-sostituire')?.innerText.includes('cavolo nero: fuori stagione') && document.querySelector('.da-sostituire').innerText.includes('una ricetta tua')`), `${nome}: un menù d'inverno a luglio: dice che cosa non va e che cosa manca`); await foto(`${nome}-19-da-sostituire`, false)
  await clicEsatto('Sostituisci solo questo'); controlla(await js(`!document.querySelector('.da-sostituire') && !document.querySelector('.settimana.carta').innerText.includes('cavolo nero') && document.querySelector('.settimana.carta').innerText.includes('Pasta al pomodoro')`), `${nome}: si cambia solo quel piatto`)
  await clicEsatto('Salva modifiche'); controlla(await js(`document.querySelector('.stato')?.innerText.includes('Salvato in') && !JSON.stringify(JSON.parse(localStorage.getItem('mc:menu')).find(m => m.id === 'menu-prova')).includes('cavolo-nero')`), `${nome}: il menù salvato si aggiorna`)
  await vai('menu'); await clicEsatto('Rinomina'); await cdp('Input.insertText', { text: 'Con i nonni' }); await pausa(); await clicEsatto('Salva'); controlla(await js(`[...document.querySelectorAll('.salvati h2')].some(h => h.innerText.includes('Con i nonni'))`), `${nome}: il menù si rinomina`)
  await clicEsatto('Usa questo menù'); await vai('menu'); await js(`[...document.querySelectorAll('.salvati > li')].find(l => l.innerText.includes('Con i nonni')).querySelector('.testo').click()`); await pausa(); controlla(await js(`document.querySelectorAll('.salvati > li').length`) === 1, `${nome}: il menù si cancella`)

  for (const p of ['oggi', 'ritmo', 'scrivi', 'settimana', 'valori', 'menu', 'spesa', 'ricette', 'stagione', 'famiglia']) { await vai(p); controlla(await js('document.documentElement.scrollWidth <= innerWidth'), `${nome}: ${p} non sborda`) }
  await cdp('Page.reload'); await pausa(900)
  controlla(await js(`localStorage.getItem('mc:settimana')`) === settimana, `${nome}: la settimana resta dopo il riavvio`)
  controlla(await js(`Object.keys(localStorage).every(k => k.startsWith('mc:'))`), `${nome}: si usa solo il prefisso mc:`)
}
ws.close(); chrome.kill(); server.close(); await pausa(500); await rm(profilo, { recursive: true, force: true, maxRetries: 5 })
console.log(problemi.length ? `PROBLEMI:\n${problemi.join('\n')}` : 'Tutto a posto'); process.exit(problemi.length ? 1 : 0)
