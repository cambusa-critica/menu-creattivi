// Apre l'app compilata in Chrome senza finestra, per le schermate e il video dello Store.
// Serve Node ≥ 22 e Google Chrome (o CHROME=/percorso/del/browser).
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, normalize } from 'node:path'

const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
export const pausa = (ms = 300) => new Promise((r) => setTimeout(r, ms))

export async function apri({ cartella = 'dist-app', larghezza, altezza, scala }) {
  const server = createServer(async (q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (p === '/') p = '/index.html'
    try { r.writeHead(200, { 'content-type': TIPI[extname(p)] ?? 'application/octet-stream' }).end(await readFile(join(cartella, normalize(p)))) } catch { r.writeHead(404).end() }
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}/`
  const profilo = await mkdtemp(join(tmpdir(), 'mc-store-'))
  const chrome = spawn(process.env.CHROME ?? 'google-chrome', ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--lang=it',
    '--remote-debugging-port=0', `--user-data-dir=${profilo}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, LANGUAGE: 'it', LANG: 'it_IT.UTF-8' } })
  const porta = await new Promise((ok, no) => {
    let b = ''
    chrome.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/[^:]+:(\d+)/); if (m) ok(m[1]) })
    chrome.on('exit', () => no(new Error(`Chrome non è partito:\n${b}`)))
  })
  const scheda = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find((t) => t.type === 'page')
  const ws = new WebSocket(scheda.webSocketDebuggerUrl)
  await new Promise((r) => { ws.onopen = r })
  let n = 0
  const attese = new Map()
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) { attese.get(m.id)?.(m); attese.delete(m.id) } }
  const cdp = (method, params = {}) => new Promise((r) => { attese.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const js = async (e) => {
    const { result: r } = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await cdp('Page.enable'); await cdp('Runtime.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width: larghezza, height: altezza, deviceScaleFactor: scala, mobile: true })
  await cdp('Page.navigate', { url: base }); await pausa(900)
  const chiudi = async () => { ws.close(); chrome.kill(); server.close(); await pausa(200); await rm(profilo, { recursive: true, force: true }).catch(() => {}) }
  return { cdp, js, chiudi }
}

/** Sceglie una voce in una tendina di React. */
export const scegli = (sel, valore) => `(() => { const s = document.querySelector(${JSON.stringify(sel)}); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(s, ${JSON.stringify(String(valore))}); s.dispatchEvent(new Event('change', { bubbles: true })) })()`

/** Fissa il caso (mulberry32), da dare a js() subito prima di «Crea il menù»: a ogni giro esce lo stesso menù. */
export const casoFisso = (seme) => `{ let s = ${seme}; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }`
/** Il menù d'esempio dello Store: equilibrato, con piatti diversi tra loro. */
export const SEME = Number(process.env.SEME ?? 467)
