// Riprese per il video di Google Play: percorre l'app come un utente, su un telefono simulato.
// Il tempo del video è finto: si prepara ogni fotogramma (dito, scorrimento) e lo si fotografa, così il movimento è
// fluido a 30 al secondo anche se fotografare è lento. Salva anche l'inizio di ogni scena e gli zoom.
// uso (dopo `npm run build:app`):  node tools/video-riprese.mjs store/video/riprese
// poi:  python3 tools/video-monta.py store/video/riprese store/video/menu-creattivi-promo.mp4
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { SEME, apri, casoFisso, pausa, scegli } from './chrome.mjs'

const out = process.argv[2] ?? 'store/video/riprese'
const [vw, vh, scale] = [390, 844, 2]
const { cdp, js, chiudi } = await apri({ larghezza: vw, altezza: vh, scala: scale })

const FPS = 30
// fotogrammi del telefono, con il tempo di ciascuno nel video
const frames = [], scenes = [], cams = [], taps = []
let n = 0
const now = () => n / FPS
const snap = async () => {
  const { result } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 90, optimizeForSpeed: true })
  const name = `f${String(frames.length).padStart(5, '0')}.jpg`
  await writeFile(join(out, name), Buffer.from(result.data, 'base64'))
  frames.push({ name, t: now() })
}
/** fotografa di continuo (animazioni, messaggi che compaiono) */
const live = async (sec) => { for (let k = 0; k < sec * FPS; k++) { await snap(); n++ } }
/** ferma l'immagine */
const hold = async (sec) => { await snap(); n += Math.round(sec * FPS) }
const scene = (caption) => scenes.push({ t: now(), caption })
/** zoom sul telefono: quanto, e a che altezza dello schermo (0 = in alto, 1 = in basso) */
const cam = (zoom, y = .5) => cams.push({ t: now(), zoom, y })
// parte dello schermo che si vede con l'inquadratura attuale (stessi conti di video-monta.py: schermo alto 930 su 1080)
const visible = () => {
  const { zoom, y } = cams.at(-1), half = 1080 / (930 * zoom) / 2
  const c = half >= .5 ? .5 : Math.min(1 - half, Math.max(half, y))
  return [c - half, c + half]
}
const ease = (k) => (k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2)

let fx = +vw * .8, fy = +vh * .75, shown = 0
const finger = (x, y, scale = 1, opacity = 1) => js(`(() => { let d = document.getElementById('dito');
  if (!d) { d = document.createElement('div'); d.id = 'dito'; ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(d) }
  const casa = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body; if (d.parentNode !== casa) casa.append(d)
  d.style.cssText = 'position:fixed;z-index:9999;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;' +
    'background:rgba(173,52,24,.32);border:3px solid rgba(173,52,24,.9);box-shadow:0 3px 10px rgba(0,0,0,.25);box-sizing:border-box;' +
    'left:${x}px;top:${y}px;transform:scale(${scale});opacity:${opacity}' })()`)
const scrollToY = async (y, sec = .9) => {
  const [y0, max] = await js('[scrollY, document.documentElement.scrollHeight - innerHeight]')
  const y1 = Math.max(0, Math.min(max, y))
  if (Math.abs(y1 - y0) < 4) return
  const steps = Math.round(sec * FPS)
  for (let k = 1; k <= steps; k++) { await js(`scrollTo(0, ${y0 + (y1 - y0) * ease(k / steps)})`); await snap(); n++ }
}
const scrollBy = async (dy, sec) => scrollToY(await js('scrollY') + dy, sec)

/** tocca un elemento (espressione JavaScript): lo porta in una zona libera dello schermo, ci va col dito e preme */
const tapEl = async (expr, what, keep = false) => {
  const box = () => js(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 } })()`)
  let b = await box()
  if (!b) throw new Error(`manca ${what}`)
  // sotto la testata, sopra le voci in basso; dentro una ricetta aperta non si scorre
  if (!(await js(`!!document.querySelector('dialog[open]') || !!(${expr}).closest('nav')`)) && (b.y < 90 || b.y > +vh - 150)) { await scrollToY(await js('scrollY') + b.y - +vh * .42); b = await box() }
  const hit = await js(`(() => { const el = ${expr}, h = document.elementFromPoint(${b.x}, ${b.y}); return !!h && (el.contains(h) || h.contains(el)) })()`)
  if (!hit || b.y < 0 || b.y > +vh) throw new Error(`"${what}" è coperto o fuori dallo schermo (${Math.round(b.x)}, ${Math.round(b.y)})`)
  // l'inquadratura segue il dito, se il punto da toccare è fuori o troppo vicino al bordo
  const [v0, v1] = visible(), at = b.y / +vh
  const moved = at < v0 + .1 || at > v1 - .1
  if (moved) cam(cams.at(-1).zoom, at)
  const dist = Math.hypot(b.x - fx, b.y - fy), steps = Math.round(FPS * Math.min(.75, .3 + dist / 1100)), [x0, y0] = [fx, fy]
  for (let k = 1; k <= steps; k++) { const e = ease(k / steps); shown = Math.min(1, shown + .15); await finger(x0 + (b.x - x0) * e, y0 + (b.y - y0) * e, 1, shown); await snap(); n++ }
  fx = b.x; fy = b.y
  await hold(moved ? .4 : .12)
  taps.push({ t: now(), x: b.x / +vw, y: at, what })
  for (const s of [.88, .74, .68]) { await finger(fx, fy, s); await snap(); n++ }
  await js(`(${expr}).click()`)
  for (const s of [.72, .85, .95, 1]) { await finger(fx, fy, s); await snap(); n++ }
  await live(.2)
  // il dito sparisce quando ha finito, per non coprire il testo
  if (!keep) for (shown = .8; shown > -.1; shown -= .2) { await finger(fx, fy, 1, Math.max(0, shown)); await snap(); n++ }
  shown = keep ? 1 : 0
  if (process.env.DEBUG) console.log(now().toFixed(1), what, Math.round(fx), Math.round(fy))
}
const byText = (text, sel) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.innerText.trim().startsWith(${JSON.stringify(text)}) && x.offsetParent)`
const tap = (text, sel = 'button, a') => tapEl(byText(text, sel), text)

try {
  await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true })
  await js(`localStorage.clear()`)
  await cdp('Page.reload'); await pausa(900)
  await js(scegli('select[aria-label="Mese"]', 5)); await pausa()
  const nav = (nome) => tapEl(`[...document.querySelectorAll('nav a')].find((a) => a.textContent === ${JSON.stringify(nome)})`, nome)

  scene('casa'); cam(1); await finger(fx, fy, 1, 0); await hold(1.8)
  scene('chi'); await tapEl(`document.querySelector('.scelte a[href="#famiglia"]')`, 'chi mangia'); await hold(.3); cam(1.35, .4); await hold(.4)
  await tapEl(`document.querySelector('[aria-label="Aggiungi: 4-6 anni"]')`, 'un bambino'); await hold(.5)
  await tapEl(`document.querySelector('[aria-label="Aggiungi: Dai 60 anni"]')`, 'un nonno'); await hold(1)
  scene('quando'); await nav('Oggi'); await tapEl(`document.querySelector('.scelte a[href="#ritmo"]')`, 'quando cucini'); cam(1.3, .4); await hold(1.8)
  await nav('Oggi'); cam(1); await js(casoFisso(SEME)); await tap('Crea il menù')
  scene('menu'); cam(1.2, .4); await scrollToY(0, .3); await hold(.8); cam(1.3, .5)
  await hold(1.5); await scrollBy(300, 1.6); await hold(.8)
  scene('cambia'); await tapEl(`document.querySelectorAll('.pasto')[1]`, 'un pasto'); await hold(.8); await tapEl(`document.querySelector('.foglio .piatti button')`, 'un piatto'); cam(1.2, .4); await hold(1.2)
  const giu = async (testo) => { // dentro la ricetta si scorre la finestra, non la pagina
    const [da, a] = await js(`(() => { const d = [...document.querySelectorAll('dialog')].at(-1), b = ${byText('@', 'dialog button')}; return [d.scrollTop, Math.min(d.scrollHeight - d.clientHeight, d.scrollTop + b.getBoundingClientRect().top - ${vh} * .55)] })()`.replace('"@"', JSON.stringify(testo)))
    for (let k = 1; k <= 36; k++) { await js(`[...document.querySelectorAll('dialog')].at(-1).scrollTop = ${da + (a - da) * ease(k / 36)}`); await snap(); n++ }
  }
  await giu('Cambia a caso'); await hold(.5); await tap('Cambia a caso'); await hold(1.4); await tapEl(`document.querySelector('.foglio .tondo')`, 'chiudi'); await hold(.3)
  scene('spesa'); await nav('Spesa'); cam(1.35, .45); await hold(1)
  await scrollToY(await js(`document.querySelector('.reparti').getBoundingClientRect().top + scrollY - 90`), 1); await hold(.3)
  for (const k of [0, 1, 2]) { await tapEl(`document.querySelectorAll('.reparti input')[${k}]`, `voce ${k}`, k < 2); await hold(.1) }
  await hold(.5); await scrollBy(420, 1.6); await hold(.9)
  scene('voto'); await nav('Settimana'); await hold(.3); cam(1.3, .5)
  await tapEl(`document.querySelector('.voto summary')`, 'voto'); await scrollToY(await js(`document.querySelector('.voto').getBoundingClientRect().top + scrollY - 60`), .9); await hold(2.2)
  scene('stagione'); await nav('Ricette'); await hold(.5); await nav('Oggi'); await tapEl(`document.querySelector('main a[href="#stagione"]')`, 'di stagione'); cam(1.3, .5); await hold(.8); await scrollBy(330, 1.3); await hold(1.2)

  await writeFile(join(out, 'timeline.json'), JSON.stringify({ size: [vw * scale, vh * scale], frames, scenes, cams, taps, end: now() }, null, 1))
  console.log(`${frames.length} fotogrammi, ${scenes.length} scene, ${now().toFixed(1)} s → ${out}`)
} finally { await chiudi() }
