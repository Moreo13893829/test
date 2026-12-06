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


def dismiss_system_dialog(found):
    """Sur un Android virtuel lent, le système affiche parfois « ... isn't responding ». On touche « Wait »."""
    for node in found:
        if node.get('resource-id') == 'android:id/aerr_wait' or node.get('text') == 'Wait':
            x, y = node['center']
            adb('shell', 'input', 'tap', str(x), str(y))
            time.sleep(2)
            return True
    return False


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
    """Éléments de l'écran reconnus par leur identifiant, le début de leur identifiant ou leur texte."""
    for _ in range(3):
        found = nodes(dump())
        if not dismiss_system_dialog(found):
            break
    result = []
    for node in found:
        identifier = node.get('resource-id', '')
        label = node.get('text', '') + '|' + node.get('content-desc', '')
        if (rid and identifier == rid) or (prefix and identifier.startswith(prefix)) or (text and text in label):
            result.append(node)
    return result


def save_screen(name):
    """Garde la description de l'écran, pour comprendre un échec."""
    (OUT / f'{name}.xml').write_text(dump(), encoding='utf-8')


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


TAB_LABELS = {'index': 'Aujourd’hui', 'emploi-du-temps': 'Emploi du', 'devoirs': 'Devoirs', 'notes': 'Notes'}


def open_tab(tab, expected, expected_text, capture):
    tabs = wait_for(15, rid=f'tab-{tab}', text=TAB_LABELS[tab])
    if not step(f'onglet {tab} : bouton présent dans la barre du bas', bool(tabs)):
        shot(capture + '-echec')
        save_screen(capture + '-echec')
        return False
    tap(max(tabs, key=lambda node: node['center'][1]))
    ok = step(f'onglet {tab} : écran affiché', bool(wait_for(40, rid=expected, text=expected_text)), f'repère « {expected} »')
    shot(capture)
    if not ok:
        save_screen(capture + '-echec')
    return ok


def is_done(node):
    return bool(node) and (node.get('checked') == 'true' or 'toucher pour décocher' in node.get('content-desc', ''))


def same_box(box):
    """Retrouve la même case à l'écran : par son identifiant, sinon par sa position."""
    identifier = box.get('resource-id', '')
    if identifier:
        found = find(rid=identifier)
        if found:
            return found[0]
    near = [n for n in find(text='fait') if abs(n['center'][0] - box['center'][0]) < 30 and abs(n['center'][1] - box['center'][1]) < 30]
    return near[0] if near else None


def launch():
    return adb('shell', 'am', 'start', '-W', '-n', f'{PACKAGE}/.MainActivity')


def main():
    # Laisse l'Android virtuel finir de démarrer, et évite les fenêtres d'erreur du système.
    adb('wait-for-device')
    for _ in range(60):
        if adb('shell', 'getprop', 'sys.boot_completed').strip() == '1':
            break
        time.sleep(2)
    adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
    time.sleep(20)

    install = adb('install', '-r', APK, timeout=300)
    if not step('installation de l’APK', 'Success' in install, install.strip().splitlines()[-1][:120] if install.strip() else ''):
        return
    adb('logcat', '-c')

    start = launch()
    step('démarrage de l’appli', 'Error' not in start, ' '.join(start.split())[:160])
    welcome = wait_for(120, rid='demo-button', text='Essayer la démo')
    shot('01-accueil')
    save_screen('01-accueil')
    if not step('écran d’accueil : bouton « Essayer la démo » visible', bool(welcome)):
        return

    tap(welcome[0])
    today = wait_for(90, rid='next-lesson', text='Mode démo')
    time.sleep(3)
    shot('02-aujourdhui')
    save_screen('02-aujourdhui')
    if not step('démo : onglet Aujourd’hui affiché', bool(today)):
        return
    step('démo : le prochain cours est affiché', bool(find(rid='next-lesson')))
    step('démo : bandeau « Mode démo » visible', bool(find(rid='demo-banner', text='Mode démo')))

    open_tab('emploi-du-temps', 'week-label', 'Semaine', '03-emploi-du-temps')

    ticked = None
    if open_tab('devoirs', 'homework-summary', 'Par matière', '04-devoirs'):
        save_screen('04-devoirs')
        boxes = find(prefix='homework-check-', text='marquer comme fait')
        if step('devoirs : cases à cocher présentes', bool(boxes), f'{len(boxes)} à l’écran'):
            ticked = boxes[0]
            tap(ticked)
            step('devoirs : la case se coche', is_done(same_box(ticked)))
            shot('05-devoir-coche')

    open_tab('notes', 'period-button', 'Trimestre', '06-notes')

    # Fermeture complète puis relance : la démo et la coche doivent être retrouvées.
    adb('shell', 'am', 'force-stop', PACKAGE)
    time.sleep(2)
    launch()
    again = wait_for(120, rid='next-lesson', text='Mode démo')
    time.sleep(3)
    shot('07-apres-relance')
    if step('après fermeture et relance : la démo se rouvre directement', bool(again)) and ticked:
        if open_tab('devoirs', 'homework-summary', 'Par matière', '08-devoirs-apres-relance'):
            step('après fermeture et relance : la coche est toujours là', is_done(same_box(ticked)))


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
