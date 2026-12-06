"""Essai de l'APK sur un Android virtuel.

Usage : python3 ci/essai_android.py <fichier.apk> <dossier de sortie>

Le script installe l'APK, lance l'appli, entre dans la démo, ouvre les quatre onglets,
coche un devoir, ferme puis relance l'appli et vérifie que la coche est toujours là.
Il enregistre une capture d'écran à chaque étape, le journal Android et un compte rendu.
"""
import pathlib
import re
import subprocess
import sys
import time

APK = sys.argv[1]
OUT = pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
PACKAGE = 'app.moncarnet.provisoire'
report = []


def adb(*args, timeout=180, binary=False):
    result = subprocess.run(['adb', *args], capture_output=True, timeout=timeout)
    return result.stdout if binary else (result.stdout + result.stderr).decode('utf-8', 'replace')


def step(name, ok, detail=''):
    line = ('OK     ' if ok else 'ECHEC  ') + name + (' : ' + detail if detail else '')
    report.append(line)
    print(line, flush=True)
    return ok


def shot(name):
    time.sleep(1.5)
    (OUT / f'{name}.png').write_bytes(adb('exec-out', 'screencap', '-p', binary=True))


def dump():
    """Contenu de l'écran (arbre d'accessibilité), en XML."""
    for _ in range(4):
        adb('shell', 'uiautomator', 'dump', '/sdcard/ecran.xml')
        xml = adb('exec-out', 'cat', '/sdcard/ecran.xml')
        if '<hierarchy' in xml:
            return xml
        time.sleep(1.5)
    return ''


def nodes(xml):
    found = []
    for match in re.finditer(r'<node [^>]*?>', xml):
        attrs = dict(re.findall(r'([\w-]+)="([^"]*)"', match.group(0)))
        bounds = re.match(r'\[(-?\d+),(-?\d+)\]\[(-?\d+),(-?\d+)\]', attrs.get('bounds', ''))
        if not bounds:
            continue
        x1, y1, x2, y2 = map(int, bounds.groups())
        if x2 <= x1 or y2 <= y1:
            continue
        attrs['center'] = ((x1 + x2) // 2, (y1 + y2) // 2)
        found.append(attrs)
    return found


def find(rid=None, prefix=None, text=None):
    result = []
    for node in nodes(dump()):
        identifier = node.get('resource-id', '')
        label = node.get('text', '') + '|' + node.get('content-desc', '')
        if (rid and identifier == rid) or (prefix and identifier.startswith(prefix)) or (text and text in label):
            result.append(node)
    return result


def wait_for(timeout=60, **what):
    end = time.time() + timeout
    while time.time() < end:
        found = find(**what)
        if found:
            return found
        time.sleep(2)
    return []


def tap(node):
    x, y = node['center']
    adb('shell', 'input', 'tap', str(x), str(y))
    time.sleep(2)


def open_tab(tab, expected, capture):
    tabs = wait_for(15, rid=f'tab-{tab}')
    if not step(f'onglet {tab} : bouton présent dans la barre du bas', bool(tabs)):
        shot(capture + '-echec')
        return False
    tap(tabs[0])
    ok = step(f'onglet {tab} : écran affiché', bool(wait_for(40, rid=expected)), f'repère « {expected} »')
    shot(capture)
    return ok


def is_done(node):
    return node.get('checked') == 'true' or 'toucher pour décocher' in node.get('content-desc', '')


def launch():
    return adb('shell', 'am', 'start', '-W', '-n', f'{PACKAGE}/.MainActivity')


def main():
    install = adb('install', '-r', APK, timeout=300)
    if not step('installation de l’APK', 'Success' in install, install.strip().splitlines()[-1][:120] if install.strip() else ''):
        return
    adb('logcat', '-c')

    start = launch()
    step('démarrage de l’appli', 'Error' not in start, ' '.join(start.split())[:160])
    welcome = wait_for(120, rid='demo-button')
    shot('01-accueil')
    if not step('écran d’accueil : bouton « Essayer la démo » visible', bool(welcome)):
        return

    tap(welcome[0])
    today = wait_for(90, rid='next-lesson')
    time.sleep(2)
    shot('02-aujourdhui')
    if not step('démo : onglet Aujourd’hui avec le prochain cours', bool(today)):
        return
    step('démo : bandeau « Mode démo » visible', bool(find(rid='demo-banner')))

    open_tab('emploi-du-temps', 'week-label', '03-emploi-du-temps')

    ticked = None
    if open_tab('devoirs', 'homework-summary', '04-devoirs'):
        boxes = find(prefix='homework-check-')
        if step('devoirs : cases à cocher présentes', bool(boxes), f'{len(boxes)} à l’écran'):
            ticked = boxes[0]['resource-id']
            tap(boxes[0])
            after = find(rid=ticked)
            step('devoirs : la case se coche', bool(after) and is_done(after[0]))
            shot('05-devoir-coche')

    open_tab('notes', 'period-button', '06-notes')

    # Fermeture complète puis relance : la démo et la coche doivent être retrouvées.
    adb('shell', 'am', 'force-stop', PACKAGE)
    time.sleep(2)
    launch()
    again = wait_for(120, rid='next-lesson')
    shot('07-apres-relance')
    if step('après fermeture et relance : la démo se rouvre directement', bool(again)) and ticked:
        if open_tab('devoirs', 'homework-summary', '08-devoirs-apres-relance'):
            after = find(rid=ticked)
            step('après fermeture et relance : la coche est toujours là', bool(after) and is_done(after[0]))


try:
    main()
except Exception as error:  # le compte rendu doit être écrit dans tous les cas
    step('déroulement du script', False, repr(error)[:300])

log = adb('logcat', '-d', '-v', 'time', timeout=300)
(OUT / 'journal-android.txt').write_text(log, encoding='utf-8')
fatal = [line for line in log.splitlines() if 'FATAL EXCEPTION' in line or 'E/ReactNativeJS' in line or ' E ReactNativeJS' in line]
step('journal Android : aucune erreur fatale de l’appli', not fatal, ' | '.join(fatal[:3])[:400])
(OUT / 'compte-rendu.txt').write_text('\n'.join(report) + '\n', encoding='utf-8')
sys.exit(1 if any(line.startswith('ECHEC') for line in report) else 0)
