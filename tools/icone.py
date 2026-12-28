"""Icone dell'app e immagini per lo Store dal logo public/logo.svg (disegno su disco crema).

- icona adattiva di Android: sfondo giallo pieno + solo il disegno (Android applica la sua forma);
- icona di Google Play: quadrato giallo pieno + disegno (Play arrotonda gli angoli da sé);
- immagine in primo piano di Google Play, da store/feature-graphic.html;
- schermate di avvio: il logo con il disco, al centro dello sfondo giallo della testata.
Serve Google Chrome (o CHROME=/percorso/del/browser). uso (dalla cartella del repo): python3 tools/icone.py
"""
import os
import re
import subprocess
import tempfile
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GIALLO = (245, 184, 0)


def disegna(svg: str, lato: int) -> Image.Image:
    """L'SVG disegnato da Chrome (ImageMagick sbaglia curve e trasparenze), ritagliato e ridotto a stare in lato×lato."""
    with tempfile.TemporaryDirectory() as tmp:
        src, out = Path(tmp, "logo.html"), Path(tmp, "logo.png")
        src.write_text(f"<style>body{{margin:0}}svg{{display:block;width:2048px}}</style>{svg}", encoding="utf-8")
        subprocess.run([os.environ.get("CHROME", "google-chrome"), "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                        f"--user-data-dir={tmp}/profilo", "--default-background-color=00000000", "--window-size=2048,2048",
                        f"--screenshot={out}", str(src)], check=True, stderr=subprocess.DEVNULL)
        im = Image.open(out).convert("RGBA")
        im = im.crop(im.getbbox())
    k = lato / max(im.size)
    return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)


def al_centro(im: Image.Image, misure: tuple[int, int], sfondo=None) -> Image.Image:
    out = Image.new("RGBA", misure, (*sfondo, 255) if sfondo else (0, 0, 0, 0))
    out.alpha_composite(im, ((misure[0] - im.width) // 2, (misure[1] - im.height) // 2))
    return out


def main():
    logo = (ROOT / "public/logo.svg").read_text(encoding="utf-8")
    solo_disegno, n = re.subn(r'<circle cx="32" cy="32" r="32"[^>]*/>', "", logo)
    assert n == 1, "il disco del logo è cambiato"
    disco, disegno = disegna(logo, 1024), disegna(solo_disegno, 1024)
    piccolo = lambda im, lato: im.resize((round(im.width * lato / 1024), round(im.height * lato / 1024)), Image.LANCZOS)

    disegna(logo, 512).save(ROOT / "store/logo.png")
    al_centro(piccolo(disegno, 370), (512, 512), GIALLO).convert("RGB").save(ROOT / "store/icon-512.png")

    # icona adattiva: i due livelli coprono l'area visibile (72dp di 108, vedi mipmap-anydpi-v26)
    res = ROOT / "android/app/src/main/res"
    for dens, n in {"ldpi": 36, "mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        cartella = res / f"mipmap-{dens}"
        al_centro(piccolo(disegno, round(n * .64)), (n, n)).save(cartella / "ic_launcher_foreground.png")
        Image.new("RGBA", (n, n), (*GIALLO, 255)).save(cartella / "ic_launcher_background.png")
        # per Android < 8 (non usate: l'app richiede Android 8), tenute coerenti
        for nome in ("ic_launcher", "ic_launcher_round"):
            al_centro(piccolo(disco, n), (n, n)).save(cartella / f"{nome}.png")
    for f in sorted(res.glob("drawable*/splash.png")):
        misure = Image.open(f).size
        al_centro(piccolo(disco, round(min(misure) * .36)), misure, GIALLO).convert("RGB").save(f, optimize=True)
    # immagine in primo piano di Google Play
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([os.environ.get("CHROME", "google-chrome"), "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                        "--allow-file-access-from-files", f"--user-data-dir={tmp}", "--window-size=1024,500", "--virtual-time-budget=2000",
                        f"--screenshot={ROOT}/store/feature-graphic.png", (ROOT / "store/feature-graphic.html").as_uri()], check=True, stderr=subprocess.DEVNULL)
    print("icone rigenerate da public/logo.svg")


if __name__ == "__main__":
    main()
