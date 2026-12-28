"""Prova l'app Android su un emulatore già acceso (la lancia .github/workflows/prova-android.yml).

Mette nella memoria dell'app un file di menù come lo lasciava la vecchia app 1.3, poi usa l'app dallo schermo.
uso: python3 tools/prova-android.py app-debug.apk cartella-schermate
"""
import re
import struct
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

APK, USCITA = sys.argv[1], Path(sys.argv[2])
USCITA.mkdir(parents=True, exist_ok=True)
APP = "menu.creattivi"
VECCHI = """[General]
name_menu_0="Men\\xf9 di casa"

[cat_1]
n_days=2
p1=19
ppp1=19
pnp1=2
c1=23
c_s2=10
c_p2=25
"""
errori = []


def adb(*a, **k):
    return subprocess.run(["adb", *a], check=True, capture_output=True, **k).stdout


def schermo():
    """Testi sullo schermo (pagina dell'app compresa) con la loro posizione e l'app a cui appartengono."""
    for _ in range(6):
        out = subprocess.run(["adb", "exec-out", "uiautomator", "dump", "/dev/tty"], capture_output=True).stdout.decode("utf8", "ignore")
        if "<hierarchy" in out:
            radice = ET.fromstring(out[out.index("<?xml"):out.index("</hierarchy>") + 12])
            return [((n.get("text") or n.get("content-desc") or ""), [int(x) for x in re.findall(r"\d+", n.get("bounds"))], n.get("package")) for n in radice.iter("node")]
        time.sleep(1)
    raise RuntimeError("schermo non leggibile")


def aspetta(testo, sec=25):
    fine = time.time() + sec
    while time.time() < fine:
        for t, b, p in schermo():
            if testo in t and b[2] > b[0] and b[3] > b[1]:
                return b
        time.sleep(.5)
    return None


def foto(nome):
    (USCITA / f"{nome}.png").write_bytes(adb("exec-out", "screencap", "-p"))


def barre_chiare(quando):
    """Le scritte delle barre di sistema sono scure: lo sfondo in alto e in basso deve essere chiaro."""
    d = adb("exec-out", "screencap")
    w, h = struct.unpack("<II", d[:8])
    inizio = len(d) - w * h * 4
    punti = [d[inizio + (y * w + 5) * 4:][:3] for y in (20, h - 5)]
    controlla(all(sum(p) > 380 for p in punti), f"barre di sistema chiare {quando} {[tuple(p) for p in punti]}")


def controlla(ok, cosa):
    print("ok  " if ok else "NO  ", cosa, flush=True)
    if not ok:
        errori.append(cosa)
        foto(f"errore-{len(errori)}")


def tocca(testo):
    b = aspetta(testo)
    if not b:
        controlla(False, f"manca «{testo}»")
        return
    adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
    time.sleep(1.5)


def indietro():
    adb("shell", "input", "keyevent", "BACK")
    time.sleep(1.5)


def davanti():
    return APP in adb("shell", "dumpsys activity activities | grep -m1 -E 'ResumedActivity'").decode()


def avvia():
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")


def condivisione(nome):
    ok = any(p and "intentresolver" in p or p == "android" for _, _, p in schermo())
    controlla(ok, f"si apre il pannello di Android: {nome}")
    foto(f"condividi-{nome.replace(' ', '-')}")
    indietro()


adb("install", "-r", APK)
adb("shell", "pm", "clear", APP)
Path("/tmp/vecchi.conf").write_text(VECCHI, encoding="utf8")
adb("push", "/tmp/vecchi.conf", "/data/local/tmp/vecchi.conf")
adb("shell", f"run-as {APP} mkdir -p 'files/.config/Unknown Organization'")
adb("shell", f"cat /data/local/tmp/vecchi.conf | run-as {APP} sh -c 'cat > \"files/.config/Unknown Organization/libMenuCreAttivi.so.conf\"'")
avvia()
if "vecchio" in sys.argv:
    controlla(bool(aspetta("Serve un aggiornamento", 40)), "con un componente web troppo vecchio l'app dice cosa aggiornare")
    foto("1-aggiorna")
    sys.exit(bool(errori))
controlla(bool(aspetta("Abbiamo ritrovato", 60)), "i menù della vecchia app si ritrovano")
foto("1-ritrovati")
barre_chiare("al primo avvio")
tocca("Vai a «I miei menù»")
controlla(bool(aspetta("Menù di casa (vecchia app)")), "il vecchio menù è in «I miei menù» con il suo nome")
foto("2-miei-menu")
tocca("Usa questo menù")
controlla(bool(aspetta("Cosa si mangia")), "il vecchio menù si può usare")
tocca("Spesa")
tocca("Condividi quello che manca")
condivisione("la spesa")
foto("3-spesa")
tocca("Ricette")
foto("4-ricette")
tocca("Scrivi una ricetta")
controlla(bool(aspetta("Salva la ricetta", 8)) or davanti(), "si apre il modulo delle ricette")
indietro()
controlla(davanti() and bool(aspetta("Le ricette")), "«indietro» torna alla pagina di prima")
tocca("Settimana")
b = aspetta("Con calma") or aspetta("Voto della settimana") or aspetta("Non ancora")
adb("shell", "input", "swipe", "500", "1500", "500", "500", "400")
time.sleep(1.5)
tocca("Pasta al pomodoro")
controlla(bool(aspetta("Come si fa")) or bool(aspetta("Chiudi")), "una ricetta si apre")
foto("5-ricetta")
controlla(not any("rivedere" in t for t, _, _ in schermo()), "niente «da rivedere»")
indietro()
controlla(davanti() and not aspetta("Chiudi", 2), "«indietro» chiude la ricetta e non l'app")
adb("shell", "am", "force-stop", APP)
avvia()
controlla(bool(aspetta("Cosa si mangia", 40)) and not aspetta("Abbiamo ritrovato", 3), "alla riapertura l'avviso non torna")
tocca("I miei menù")
controlla(sum("(vecchia app)" in t for t, _, _ in schermo()) in (1, 2), "il vecchio menù non si raddoppia")
for _ in range(3):
    adb("shell", "input", "swipe", "500", "1600", "500", "400", "300")
time.sleep(1)
foto("6-fondo")
barre_chiare("alla riapertura")
tocca("Salva tutti in un file")
condivisione("un file")
# tema scuro del telefono: le scritte della barra di stato devono restare leggibili (si guarda nella schermata)
adb("shell", "cmd", "uimode", "night", "yes")
adb("shell", "am", "force-stop", APP)
avvia()
controlla(bool(aspetta("Cosa si mangia", 40)), "si apre anche con il tema scuro")
foto("7-tema-scuro")
barre_chiare("con il tema scuro")
adb("shell", "cmd", "uimode", "night", "no")
registro = adb("logcat", "-d").decode("utf8", "ignore")
(USCITA / "registro.txt").write_text(registro)
controlla(f"Process: {APP}" not in registro, "l'app non si è mai chiusa per un errore")
# chiudere il pannello di condivisione senza scegliere scrive una riga d'errore: qui succede due volte
console = [r for r in registro.splitlines() if "Capacitor/Console" in r and " E " in r]
controlla(len(console) <= 2, f"nessun errore inatteso nella pagina {console[2:5]}")
print("Tutto a posto" if not errori else f"{len(errori)} problemi")
sys.exit(bool(errori))
