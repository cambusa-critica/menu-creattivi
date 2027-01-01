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


def aspetta(testo, sec=25, ultimo=False):
    """Dov'è il primo elemento con questo testo, o quello più in basso sullo schermo: lì stanno le voci delle pagine."""
    fine = time.time() + sec
    while time.time() < fine:
        trovati = [b for t, b, _ in schermo() if testo in t and b[2] > b[0] and b[3] > b[1]]
        if trovati:
            return max(trovati, key=lambda b: b[1]) if ultimo else trovati[0]
        time.sleep(.5)
    return None


def foto(nome):
    (USCITA / f"{nome}.png").write_bytes(adb("exec-out", "screencap", "-p"))


def pixel():
    d = adb("exec-out", "screencap")
    w, h = struct.unpack("<II", d[:8])
    inizio = len(d) - w * h * 4
    return w, h, lambda x, y: tuple(d[inizio + (y * w + x) * 4:][:3])


def barre_leggibili(quando):
    """In alto (ora e batteria) e in basso (riga o tasti di Android) le scritte devono staccare dallo sfondo."""
    w, h, p = pixel()
    for dove, righe in (("alto", range(30, 110, 2)), ("basso", range(h - 60, h - 5, 2))):
        luce = [sum(p(x, y)) / 3 for y in righe for x in range(0, w, 3)]
        controlla(max(luce) - min(luce) > 80, f"barra in {dove} leggibile {quando} (contrasto {max(luce) - min(luce):.0f})")


def sfondo():
    """Luminosità del bordo sinistro della pagina, a un terzo dell'altezza: lì non ci sono testi."""
    _, h, p = pixel()
    return sum(p(4, h // 3)) / 3


def controlla(ok, cosa):
    print("ok  " if ok else "NO  ", cosa, flush=True)
    if not ok:
        errori.append(cosa)
        foto(f"errore-{len(errori)}")


def tocca(testo, ultimo=False):
    b = aspetta(testo, ultimo=ultimo)
    if not b:
        controlla(False, f"manca «{testo}»")
        return
    adb("shell", "input", "tap", str((b[0] + b[2]) // 2), str((b[1] + b[3]) // 2))
    time.sleep(1.5)


def scorri_e_tocca(testo):
    """Scorre finché il testo non è lontano dai bottoni delle pagine, che stanno in basso e lo coprirebbero."""
    for _ in range(8):
        b = aspetta(testo, 2)
        if b and b[3] < 1700:
            break
        adb("shell", "input", "swipe", "500", "1500", "500", "1000", "400")
        time.sleep(1)
    tocca(testo)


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
time.sleep(8)  # Android finisce di cancellare i dati in ritardo e chiuderebbe l'app appena avviata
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
time.sleep(4)  # al primo avvio l'emulatore ridisegna tardi le barre
barre_leggibili("al primo avvio")
controlla(sfondo() > 180, "con il telefono in tema chiaro l'app è chiara")
tocca("Vai a «I miei menù»")
controlla(bool(aspetta("Menù di casa (vecchia app)")), "il vecchio menù è in «I miei menù» con il suo nome")
foto("2-miei-menu")
tocca("Usa questo menù")
controlla(bool(aspetta("Ricrea il menù") or aspetta("Lascia così") or aspetta("Meglio con")), "il vecchio menù si può usare")
tocca("Spesa")
tocca("Condividi quello che manca")
condivisione("la spesa")
foto("3-spesa")
tocca("Ricette")
foto("4-ricette")
tocca("Scrivi una ricetta")
controlla(bool(aspetta("Salva la ricetta", 8)) or davanti(), "si apre il modulo delle ricette")
indietro()
controlla(davanti() and bool(aspetta("Piatti unici")), "«indietro» torna alla pagina di prima")
tocca("Settimana", ultimo=True)
controlla(bool(aspetta("Altro sul menù")), "si torna alla settimana")
scorri_e_tocca("Pasta al pomodoro")
controlla(bool(aspetta("Cambia struttura")), "un pasto si apre")
foto("4b-pasto")
w, h, p = pixel()
controlla(sum(p(4, h // 4)) / 3 < 150, "dietro il pasto aperto la pagina si scurisce")
tocca("Pasta al pomodoro", ultimo=True)
controlla(bool(aspetta("ingredienti", 2)) or bool(aspetta("Per 3 persone")), "una ricetta si apre sopra il pasto")
foto("5-ricetta")
controlla(not any("rivedere" in t for t, _, _ in schermo()), "niente «da rivedere»")
indietro()
controlla(davanti() and bool(aspetta("Cambia struttura")) and not aspetta("Per 3 persone", 2), "«indietro» chiude la ricetta e torna al pasto")
tocca("Scegli un piatto")
controlla(bool(aspetta("Crema di zucca")), "nel pasto si sceglie fra tutte le ricette")
foto("5a-scegli")
indietro()
controlla(davanti() and bool(aspetta("Cambia struttura")), "«indietro» torna dalla scelta al pasto")
indietro()
controlla(davanti() and not aspetta("Cambia struttura", 2), "un altro «indietro» chiude il pasto e non l'app")
adb("shell", "am", "force-stop", APP)
avvia()
controlla(bool(aspetta("Lista della spesa", 40)) and not aspetta("Abbiamo ritrovato", 3), "alla riapertura l'avviso non torna")
foto("5b-oggi")
tocca("Settimana", ultimo=True)
tocca("Altro sul menù")
foto("5c-altro")
indietro()
tocca("I miei menù", ultimo=True)
controlla(bool(aspetta("Le settimane che hai messo da parte")), "«I miei menù» si apre dalle voci in basso")
controlla(sum("(vecchia app)" in t for t, _, _ in schermo()) in (1, 2), "il vecchio menù non si raddoppia")
for _ in range(3):
    adb("shell", "input", "swipe", "500", "1600", "500", "400", "300")
time.sleep(1)
foto("6-fondo")
barre_leggibili("alla riapertura")
tocca("Salva tutti in un file")
condivisione("un file")
# totali di giornata e settimana
tocca("Settimana", ultimo=True)
tocca("Altro sul menù")
tocca("Valori nutrizionali della settimana")
controlla(bool(aspetta("Tutta la settimana")), "si aprono i totali nutrizionali")
foto("6b-totali")
indietro()
controlla(davanti() and bool(aspetta("Altro sul menù")), "«indietro» torna dai totali al menù")
# un menù fatto con la vecchia app non ha la frutta: si aggiunge, e «indietro» chiude la scelta
scorri_e_tocca("Aggiungi la frutta")
controlla(bool(aspetta("Porzioni al giorno, a testa")), "la frutta si aggiunge e si sceglie")
foto("6c-frutta")
indietro()
controlla(davanti() and not aspetta("Porzioni al giorno, a testa", 2) and bool(aspetta("Frutta della settimana")), "«indietro» chiude la scelta e la frutta resta nel menù")
# telefono in tema scuro: l'app resta chiara, com'è di partenza, e le barre restano leggibili
adb("shell", "cmd", "uimode", "night", "yes")
adb("shell", "am", "force-stop", APP)
avvia()
controlla(bool(aspetta("Lista della spesa", 40)), "si apre anche con il telefono in tema scuro")
time.sleep(4)
foto("7-telefono-scuro")
barre_leggibili("con l'app chiara su telefono scuro")
controlla(sfondo() > 180, "con il telefono in tema scuro l'app resta chiara")
# tema scuro: la scelta vale subito, resta alla riapertura e le barre si leggono
tocca("Chi mangia")
for _ in range(4):
    adb("shell", "input", "swipe", "500", "1600", "500", "400", "300")
time.sleep(1)
tocca("Scuro")
foto("8-scelta-scuro")
barre_leggibili("con il tema scuro")
controlla(sfondo() < 60, "si può scegliere il tema scuro")
adb("shell", "am", "force-stop", APP)
avvia()
aspetta("Lista della spesa", 40)
time.sleep(4)
foto("9-scuro-riaperta")
barre_leggibili("con l'app scura riaperta")
controlla(sfondo() < 60, "la scelta del tema resta alla riapertura")
adb("shell", "cmd", "uimode", "night", "no")
registro = adb("logcat", "-d").decode("utf8", "ignore")
(USCITA / "registro.txt").write_text(registro)
controlla(f"Process: {APP}" not in registro, "l'app non si è mai chiusa per un errore")
# chiudere il pannello di condivisione senza scegliere scrive una riga d'errore: qui succede due volte
console = [r for r in registro.splitlines() if "Capacitor/Console" in r and " E " in r]
controlla(len(console) <= 2, f"nessun errore inatteso nella pagina {console[2:5]}")
print("Tutto a posto" if not errori else f"{len(errori)} problemi")
sys.exit(bool(errori))
