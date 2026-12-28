"""Monta il video promozionale (1920×1080, 30 fps) dalle riprese di tools/video-riprese.mjs.

Cartello iniziale con il logo, poi il telefono a destra con una didascalia per scena a sinistra, cartello finale.
Servono ffmpeg, Pillow e fonttools (con brotli). uso (dalla cartella del repo):
    python3 tools/video-monta.py store/video/riprese store/video/menu-creattivi-promo.mp4
"""
import json
import subprocess
import sys
import tempfile
from functools import lru_cache
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
W, H, FPS = 1920, 1080, 30
GIALLO, GIALLO_SCURO, INCHIOSTRO, ROSSO = (250, 195, 20), (240, 172, 0), (28, 26, 23), (150, 42, 18)
# il carattere dell'app, convertito in un formato che Pillow legge
CARATTERE = Path(tempfile.mkdtemp()) / "bricolage.ttf"
_f = TTFont(ROOT / "node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")
_f.flavor = None
_f.save(CARATTERE)
BOLD, REG = 800, 500
INTRO, OUTRO = 2.4, 4.0

# testo di ogni scena (chiave = nome della scena nelle riprese)
CAPTIONS = {
    "casa": ("Cosa si mangia\nquesta settimana?", "Il menù per la famiglia,\nin pochi secondi."),
    "chi": ("Dosi giuste\nper ogni età", "Dici chi si siede a tavola:\nricette e spesa si adattano."),
    "quando": ("Veloce,\no con calma", "Scegli quando cucini\ne quanto tempo hai."),
    "menu": ("Ecco la settimana,\nsana e di stagione", "Pranzi e cene vari,\ncon oltre 200 ricette."),
    "cambia": ("Un piatto\nnon ti va? Cambialo", "Con un tocco ne arriva\nun altro adatto."),
    "spesa": ("La spesa\nè già scritta", "Divisa per reparto,\nda spuntare mentre compri."),
    "voto": ("Sai subito se\nè equilibrata", "Il voto segue le linee guida\nCREA per mangiare sano."),
    "stagione": ("Quello che è\ndi stagione", "Frutta e verdura mese per mese,\ncon le ricette da provare."),
}


def font(path, size):
    f = ImageFont.truetype(str(CARATTERE), size)
    f.set_variation_by_axes([path])
    return f


def background() -> Image.Image:
    """Sfumatura gialla dell'app, in diagonale (dall'alto a sinistra al basso a destra)."""
    g = Image.new("L", (2, 2))
    g.putdata([0, 128, 128, 255])
    g = g.resize((W, H), Image.BILINEAR)
    return Image.composite(Image.new("RGB", (W, H), GIALLO_SCURO), Image.new("RGB", (W, H), GIALLO), g)


BG = background()
LOGO = Image.open(ROOT / "store/logo.png").convert("RGBA")


def caption_layer(key: str) -> Image.Image:
    title, sub = CAPTIONS[key]
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x, y = 150, 330
    d.multiline_text((x, y), title, font=font(BOLD, 84), fill=INCHIOSTRO, spacing=10)
    th = d.multiline_textbbox((x, y), title, font=font(BOLD, 84), spacing=10)[3]
    d.multiline_text((x, th + 36), sub, font=font(REG, 40), fill=INCHIOSTRO, spacing=12)
    return im


def card(lines) -> Image.Image:
    """Cartello con il logo al centro e righe di testo sotto: [(testo, font, colore, spazio sopra)]."""
    im = BG.copy().convert("RGBA")
    logo = LOGO.resize((300, 300), Image.LANCZOS)
    y = 170
    im.alpha_composite(logo, ((W - 300) // 2, y))
    y += 300
    d = ImageDraw.Draw(im)
    for text, f, color, gap in lines:
        y += gap
        w = d.textlength(text, font=f)
        d.text(((W - w) / 2, y), text, font=f, fill=color)
        y += f.size
    return im


INTRO_CARD = card([("Menù CreAttivi", font(BOLD, 110), INCHIOSTRO, 40),
                   ("Il menù della settimana per la famiglia", font(REG, 46), INCHIOSTRO, 34)])
OUTRO_CARD = card([("Menù CreAttivi", font(BOLD, 110), INCHIOSTRO, 40),
                   ("Gratis, senza pubblicità, senza registrazione", font(BOLD, 48), ROSSO, 34),
                   ("Su Google Play e sul web", font(REG, 44), INCHIOSTRO, 24)])


def phone_frame(screen_w: int, screen_h: int, k: float):
    """Cornice del telefono (scura, angoli arrotondati) e maschera dello schermo, alla scala k."""
    pad, edge = round(18 * k), round(40 * k)
    fw, fh = screen_w + 2 * pad, screen_h + 2 * pad
    size = (fw + 2 * edge, fh + 2 * edge)
    shadow = Image.new("L", size, 0)
    ImageDraw.Draw(shadow).rounded_rectangle((edge, edge + 12 * k, edge + fw, edge + 12 * k + fh), radius=64 * k, fill=150)
    frame = Image.new("RGBA", size, (0, 0, 0, 255))
    frame.putalpha(shadow.filter(ImageFilter.GaussianBlur(22 * k)))
    ImageDraw.Draw(frame).rounded_rectangle((edge, edge, edge + fw, edge + fh), radius=64 * k, fill=(28, 26, 23, 255))
    mask = Image.new("L", (screen_w, screen_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, screen_w - 1, screen_h - 1), radius=46 * k, fill=255)
    return frame, mask, edge + pad


def ease(k: float) -> float:
    k = max(0.0, min(1.0, k))
    return 4 * k ** 3 if k < .5 else 1 - (-2 * k + 2) ** 3 / 2


def main():
    src, dest = Path(sys.argv[1]), Path(sys.argv[2])
    tl = json.loads((src / "timeline.json").read_text())
    frames, scenes, cams, end = tl["frames"], tl["scenes"], tl["cams"], tl["end"]
    sw, sh = tl["size"]          # schermo alla risoluzione delle riprese
    base = 930 / sh              # senza zoom lo schermo è alto 930 pixel
    frame, mask, off = phone_frame(sw, sh, 1 / base)
    cx = 1500                    # centro del telefono

    @lru_cache(maxsize=2)
    def phone(name):
        im = frame.copy()
        im.paste(Image.open(src / name).convert("RGB"), (off, off), mask)
        return im

    @lru_cache(maxsize=4)
    def placed(name, zoom, y):
        """Il telefono ingrandito, con il punto y dello schermo verso il centro del video: (immagine, posizione)."""
        k = base * zoom
        im = phone(name)
        w, h = round(im.width * k), round(im.height * k)
        top = H / 2 - (off + y * sh) * k
        top = (H - h) / 2 if h <= H + 10 else min(-10, max(H - h + 10, top))
        return im.resize((w, h), Image.LANCZOS), (round(cx - w / 2), round(top))

    @lru_cache(maxsize=None)
    def caption(key):
        return caption_layer(key)

    def frame_at(t):  # ultimo fotogramma del telefono non successivo a t
        lo, hi = 0, len(frames) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            lo, hi = (mid, hi) if frames[mid]["t"] <= t + 1e-6 else (lo, mid - 1)
        return frames[lo]["name"]

    def cam_at(t):  # zoom e altezza, con un passaggio morbido dall'uno all'altro
        z, y = 1.0, .5
        for c in cams:
            if c["t"] > t:
                break
            k = ease((t - c["t"]) / .9)
            z, y = z + (c["zoom"] - z) * k, y + (c["y"] - y) * k
        return round(z, 4), round(y, 4)

    def draw_caption(im, key, alpha, dx):
        if key not in CAPTIONS or alpha <= 0:
            return
        cap = caption(key)
        if alpha < 1:
            cap = cap.copy()
            cap.putalpha(cap.split()[3].point(lambda a: int(a * alpha)))
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        layer.paste(cap, (round(dx), 0))
        im.alpha_composite(layer)

    total = INTRO + end + OUTRO
    dest.parent.mkdir(parents=True, exist_ok=True)
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
                           "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(dest)], stdin=subprocess.PIPE)
    fade = .35

    def body(tt):
        im = BG.copy().convert("RGBA")
        cur = max(i for i, s in enumerate(scenes) if s["t"] <= tt + 1e-6)
        dt = tt - scenes[cur]["t"]
        # la didascalia di prima esce verso sinistra, poi entra quella nuova
        if cur > 0 and dt < .25:
            draw_caption(im, scenes[cur - 1]["caption"], 1 - dt / .25, -60 * dt / .25)
        else:
            k = ease((dt - (.25 if cur else 0)) / .5)
            draw_caption(im, scenes[cur]["caption"], k, 60 * (1 - k))
        shot, (x, y) = placed(frame_at(tt), *cam_at(tt))
        rise = max(0, 1 - tt / .7)  # il telefono sale dal basso all'inizio
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        layer.paste(shot, (x, y + round(260 * rise ** 3)))
        im.alpha_composite(layer)
        return im.convert("RGB")

    for i in range(round(total * FPS)):
        t = i / FPS
        if t < INTRO:
            im = INTRO_CARD.convert("RGB")
            if t > INTRO - fade:  # dissolvenza verso la prima scena
                im = Image.blend(im, BG, (t - INTRO + fade) / fade)
        elif t >= INTRO + end:
            im = Image.blend(body(end - 1 / FPS), OUTRO_CARD.convert("RGB"), min(1, (t - INTRO - end) / fade))
        else:
            im = body(t - INTRO)
        ff.stdin.write(im.tobytes())
    ff.stdin.close()
    ff.wait()
    print(f"{dest} ({total:.1f} s)")


if __name__ == "__main__":
    main()
