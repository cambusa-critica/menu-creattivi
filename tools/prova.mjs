// Prova nel browser: usa l'app compilata in Chrome headless e salva le schermate.
// uso: npm run build && node tools/prova.mjs /cartella/schermate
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
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problemi.push(`console: ${m.params.entry.text} ${m.params.entry.url ?? ''}`)
}
const cdp = (method, params = {}) => new Promise((r) => { attese.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
const js = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception.description); return r.result.result.value }
const pausa = (ms = 250) => new Promise((r) => setTimeout(r, ms))
const controlla = (ok, cosa) => { console.log(ok ? 'ok  ' : 'NO  ', cosa); if (!ok) problemi.push(cosa) }
const foto = async (nome, intera = true) => { const r = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: intera }); await writeFile(join(uscita, `${nome}.png`), Buffer.from(r.result.data, 'base64')) }
const clic = async (testo) => { await js(`[...document.querySelectorAll('button')].find(b => b.textContent.includes(${JSON.stringify(testo)})).click()`); await pausa() }
const vai = async (p) => { await js(`location.hash = ${JSON.stringify(p)}`); await pausa() }

await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Page.enable')
for (const [nome, width, height] of [['telefono', 390, 844], ['computer', 1280, 900]]) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: nome === 'telefono' })
  await cdp('Page.navigate', { url: base }); await pausa(900)
  await js('localStorage.clear()'); await cdp('Page.navigate', { url: 'about:blank' }); await pausa(); await cdp('Page.navigate', { url: base }); await pausa(900)
  await foto(`${nome}-1-inizio`)
  await clic('Prepara la settimana')
  controlla(await js(`document.querySelectorAll('.pasto').length`) === 8, `${nome}: 8 pasti nella settimana iniziale`)
  await foto(`${nome}-2-settimana`)
  await clic('Blocca')
  const tenuto = await js(`document.querySelector('.pasto ul').innerText`)
  await clic('Rifai la settimana')
  controlla(await js(`document.querySelector('.pasto ul').innerText`) === tenuto, `${nome}: il pasto bloccato non cambia`)
  await foto(`${nome}-2b-bloccato`, false)
  const piatto = await js(`document.querySelectorAll('.pasto')[1].querySelector('li button').lastChild.textContent`)
  await js(`document.querySelectorAll('.pasto')[1].querySelector('li button').click()`); await pausa()
  controlla(await js(`document.querySelector('dialog').open`), `${nome}: la ricetta si apre`)
  await foto(`${nome}-3-ricetta`, false)
  await clic('Cambia a caso')
  controlla(await js(`document.querySelectorAll('.pasto')[1].querySelector('li button').lastChild.textContent`) !== piatto, `${nome}: il piatto si cambia`)
  const settimana = await js(`localStorage.getItem('mc:settimana')`)
  await vai('spesa')
  await js(`document.querySelector('.reparti input').click()`); await pausa()
  controlla(await js(`document.querySelectorAll('.reparti input:checked').length`) === 1, `${nome}: la spunta della spesa funziona`)
  await foto(`${nome}-4-spesa`)
  await vai('ricette'); await foto(`${nome}-5-ricette`, false)
  await vai('famiglia'); await js(`document.querySelector('[aria-label="Aggiungi: 1-3 anni"]').click()`); await pausa(); await foto(`${nome}-6-famiglia`)
  for (const p of ['settimana', 'spesa', 'ricette', 'famiglia']) { await vai(p); controlla(await js('document.documentElement.scrollWidth <= innerWidth'), `${nome}: ${p} non sborda`) }
  await cdp('Page.reload'); await pausa(900)
  controlla(await js(`localStorage.getItem('mc:settimana')`) === settimana, `${nome}: la settimana resta dopo il riavvio`)
  controlla(await js(`Object.keys(localStorage).every(k => k.startsWith('mc:'))`), `${nome}: si usa solo il prefisso mc:`)
}
ws.close(); chrome.kill(); server.close(); await pausa(500); await rm(profilo, { recursive: true, force: true, maxRetries: 5 })
console.log(problemi.length ? `PROBLEMI:\n${problemi.join('\n')}` : 'Tutto a posto'); process.exit(problemi.length ? 1 : 0)
