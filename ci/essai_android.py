"""Essai de l'APK sur un Android virtuel.

Usage : python3 ci/essai_android.py <fichier.apk> <dossier de sortie>

Le script installe l'APK, lance l'appli et déroule la démo comme le ferait un élève :
les quatre onglets, un devoir coché, la fermeture puis la relance de l'appli, la consigne
complète, la déconnexion, les écrans de connexion et le mode sombre.
Il enregistre une capture d'écran à chaque étape, le journal Android et un compte rendu.

Options (variables d'environnement) :
- ESSAI_PORTAIL : adresse publique d'un PRONOTE. Le script vérifie alors que l'appli reconnaît
  ce portail et ouvre sa page de connexion officielle.
- ESSAI_COMPTE_PUBLIC=1 : à n'utiliser qu'avec le PRONOTE de démonstration public d'Index
  Éducation, dont la page de connexion est déjà remplie avec son compte de démonstration.
  Le script touche alors le bouton « Valider » de cette page et note ce que fait l'appli.

Dans tous les cas, le script ne saisit jamais d'identifiant ni de mot de passe.
"""
import os
import pathlib
import re
import subprocess
import sys
import time

APK = sys.argv[1]
OUT = pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
PACKAGE = 'app.moncarnet.provisoire'
PORTAL = os.environ.get('ESSAI_PORTAIL', '').strip()
PUBLIC_ACCOUNT = os.environ.get('ESSAI_COMPTE_PUBLIC', '') == '1'
report = []


def adb(*args, timeout=180, binary=False):
    result = subprocess.run(['adb', *args], capture_output=True, timeout=timeout)
    return result.stdout if binary else (result.stdout + result.stderr).decode('utf-8', 'replace')


def step(name, ok, detail='', blocking=True):
    """Note le résultat d'une vérification. Une vérification « non bloquante » ne fait pas échouer l'essai."""
    prefix = 'OK     ' if ok else ('ECHEC  ' if blocking else 'INFO   ')
    line = prefix + name + (' : ' + detail if detail else '')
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


def tap_first(name, capture=None, timeout=30, **what):
    """Touche le premier élément trouvé. Renvoie False (et le note) s'il est introuvable."""
    found = wait_for(timeout, **what)
    if not step(name, bool(found)):
        if capture:
            shot(capture + '-echec')
            save_screen(capture + '-echec')
        return False
    tap(found[0])
    return True


def swipe_up():
    adb('shell', 'input', 'swipe', '540', '1400', '540', '500', '300')
    time.sleep(1.5)


def back():
    adb('shell', 'input', 'keyevent', '4')
    time.sleep(2)


def hide_keyboard():
    """Ferme le clavier s'il est ouvert (la touche Retour ne sert alors qu'à ça)."""
    if 'mInputShown=true' in adb('shell', 'dumpsys', 'input_method'):
        back()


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


def enter_demo(capture):
    if not tap_first('accueil : bouton « Essayer la démo »', capture, 60, rid='demo-button', text='Essayer la démo'):
        return False
    ok = bool(wait_for(90, rid='next-lesson', text='Mode démo'))
    time.sleep(3)
    shot(capture)
    return step('démo : onglet Aujourd’hui affiché', ok)


def leave_demo(capture):
    """Compte → « Quitter la démo » → confirmation. Doit ramener à l'écran d'accueil."""
    if not tap_first('bouton du compte en haut de l’écran', capture, 20, rid='account-button'):
        return False
    wait_for(20, rid='account-back', text='Réglages de la démo')
    shot(capture + '-compte')
    for _ in range(4):
        if find(rid='sign-out'):
            break
        swipe_up()
    if not tap_first('compte : bouton pour quitter la démo', capture, 10, rid='sign-out'):
        return False
    confirm = wait_for(20, rid='sign-out-confirm')
    shot(capture + '-confirmation')
    if not step('quitter : la feuille de confirmation s’affiche', bool(confirm)):
        return False
    tap(confirm[0])
    return step('quitter : retour à l’écran d’accueil', bool(wait_for(60, rid='demo-button', text='Essayer la démo')))


def try_public_account():
    """Valide la page de démonstration (déjà remplie par le site) et note ce que fait l'appli.

    Renvoie True si l'appli a quitté la page de connexion (connectée, puis déconnectée par le script).
    """
    buttons = [n for n in nodes(dump()) if n.get('text') == 'Valider']
    if not step('page de démonstration : bouton « Valider » présent', bool(buttons), blocking=False):
        return False
    tap(buttons[0])
    outcome = ''
    end = time.time() + 120
    while time.time() < end and not outcome:
        if find(rid='tab-index'):
            outcome = 'connecté'
        elif find(rid='login-problem'):
            outcome = 'refus'
        elif find(rid='pin-input'):
            outcome = 'code PIN demandé'
        else:
            time.sleep(3)
    time.sleep(4)
    shot('21b-apres-validation')
    save_screen('21b-apres-validation')
    step('compte de démonstration public : résultat de la connexion', outcome == 'connecté', outcome or 'rien après 2 minutes', blocking=False)
    if outcome != 'connecté':
        return False

    # Connecté : les quatre onglets avec les données du PRONOTE de démonstration.
    time.sleep(6)
    shot('21c-pronote-aujourdhui')
    save_screen('21c-pronote-aujourdhui')
    for tab, name in (('emploi-du-temps', '21d-pronote-emploi-du-temps'), ('devoirs', '21e-pronote-devoirs'), ('notes', '21f-pronote-notes')):
        tabs = find(rid=f'tab-{tab}')
        if tabs:
            tap(tabs[0])
            time.sleep(8)
            shot(name)
            save_screen(name)

    # Fermeture puis relance : la session doit reprendre avec le jeton gardé sur le téléphone.
    adb('shell', 'am', 'force-stop', PACKAGE)
    time.sleep(2)
    launch()
    resumed = wait_for(90, rid='tab-index')
    time.sleep(10)
    shot('21g-pronote-apres-relance')
    save_screen('21g-pronote-apres-relance')
    step('compte de démonstration public : session reprise après relance', bool(resumed) and not find(rid='expired-banner'),
         'bandeau « session expirée »' if find(rid='expired-banner') else '', blocking=False)

    # Déconnexion : retour à l'accueil (le jeton et les données sont effacés du téléphone).
    return leave_demo('21h-deconnexion')


def main():
    # Laisse l'Android virtuel finir de démarrer, et évite les fenêtres d'erreur du système.
    adb('wait-for-device')
    for _ in range(60):
        if adb('shell', 'getprop', 'sys.boot_completed').strip() == '1':
            break
        time.sleep(2)
    adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
    adb('shell', 'cmd', 'uimode', 'night', 'no')
    time.sleep(20)

    install = adb('install', '-r', APK, timeout=300)
    if not step('installation de l’APK', 'Success' in install, install.strip().splitlines()[-1][:120] if install.strip() else ''):
        return
    adb('logcat', '-c')

    # --- Démarrage et démo ---------------------------------------------------------------
    start = launch()
    step('démarrage de l’appli', 'Error' not in start, ' '.join(start.split())[:160])
    welcome = wait_for(120, rid='demo-button', text='Essayer la démo')
    shot('01-accueil')
    if not step('écran d’accueil : bouton « Essayer la démo » visible', bool(welcome)):
        save_screen('01-accueil-echec')
        return
    if not enter_demo('02-aujourdhui'):
        return
    step('démo : le prochain cours est affiché', bool(find(rid='next-lesson')))
    step('démo : bandeau « Mode démo » visible', bool(find(rid='demo-banner', text='Mode démo')))

    # --- Emploi du temps : autre jour, vue semaine, retour à aujourd'hui -------------------
    if open_tab('emploi-du-temps', 'week-label', 'Semaine', '03-emploi-du-temps'):
        days = sorted(find(prefix='day-2'), key=lambda node: node['center'][0])
        if step('emploi du temps : les sept jours de la semaine sont proposés', len(days) == 7, f'{len(days)} trouvés'):
            tap(days[1])
            shot('04-emploi-du-temps-mardi')
            step('emploi du temps : un autre jour affiche ses cours', bool(find(prefix='lesson-')))
        if tap_first('emploi du temps : bouton « Semaine »', None, 10, rid='segment-semaine'):
            step('emploi du temps : vue semaine affichée', bool(wait_for(20, rid='week-view')))
            shot('05-emploi-du-temps-semaine')
        if tap_first('emploi du temps : bouton « Aujourd’hui »', None, 10, rid='go-today'):
            shot('06-emploi-du-temps-retour')

    # --- Devoirs : cocher, ouvrir la consigne, trier par matière ---------------------------
    ticked = None
    if open_tab('devoirs', 'homework-summary', 'Par matière', '07-devoirs'):
        boxes = find(prefix='homework-check-', text='marquer comme fait')
        if step('devoirs : cases à cocher présentes', bool(boxes), f'{len(boxes)} à l’écran'):
            ticked = boxes[0]
            tap(ticked)
            step('devoirs : la case se coche', is_done(same_box(ticked)))
            shot('08-devoir-coche')
        if tap_first('devoirs : toucher un devoir ouvre sa consigne', None, 10, prefix='homework-open-'):
            step('devoirs : consigne complète affichée', bool(wait_for(20, rid='homework-sheet-text')))
            shot('09-consigne')
            tap_first('consigne : bouton pour fermer', None, 10, rid='sheet-close')
        if tap_first('devoirs : bouton « Par matière »', None, 10, rid='segment-matiere'):
            step('devoirs : classement par matière affiché', bool(wait_for(20, prefix='group-')))
            shot('10-devoirs-par-matiere')
            tap_first('devoirs : bouton « Par date »', None, 10, rid='segment-date')

    # --- Notes ---------------------------------------------------------------------------
    open_tab('notes', 'period-button', 'Trimestre', '11-notes')

    # --- Fermeture complète puis relance : la démo et la coche doivent être retrouvées -----
    adb('shell', 'am', 'force-stop', PACKAGE)
    time.sleep(2)
    launch()
    again = wait_for(120, rid='next-lesson', text='Mode démo')
    time.sleep(3)
    shot('12-apres-relance')
    if step('après fermeture et relance : la démo se rouvre directement', bool(again)) and ticked:
        if open_tab('devoirs', 'homework-summary', 'Par matière', '13-devoirs-apres-relance'):
            step('après fermeture et relance : la coche est toujours là', is_done(same_box(ticked)))

    # --- Quitter la démo : retour à l'accueil, coches effacées -----------------------------
    if leave_demo('14-quitter'):
        if enter_demo('15-demo-de-nouveau') and ticked and open_tab('devoirs', 'homework-summary', 'Par matière', '16-devoirs-apres-sortie'):
            box = same_box(ticked)
            step('après avoir quitté la démo : la coche a été effacée', bool(box) and not is_done(box))
        leave_demo('17-quitter')

    # --- Écrans de connexion (sans aucun identifiant) -------------------------------------
    if tap_first('accueil : bouton « Se connecter à PRONOTE »', '18-connexion', 30, rid='connect-button'):
        step('connexion : les deux méthodes sont proposées', bool(wait_for(20, rid='method-url')) and bool(find(rid='method-qr')))
        shot('18-connexion')
        if tap_first('connexion : méthode « adresse de l’établissement »', None, 10, rid='method-url'):
            field = wait_for(20, rid='portal-input')
            shot('19-adresse')
            if PORTAL and step('adresse : champ de saisie présent', bool(field)):
                tap(field[0])
                adb('shell', 'input', 'text', PORTAL)
                time.sleep(1)
                adb('shell', 'input', 'keyevent', '66')
                found = wait_for(60, rid='portal-found')
                shot('20-portail')
                save_screen('20-portail')
                problem = find(rid='login-problem')
                if step('portail public reconnu par l’appli', bool(found), 'message : ' + (problem[0].get('text', '')[:140] if problem else 'aucun'), blocking=False):
                    hide_keyboard()
                    for _ in range(3):
                        if find(rid='portal-open'):
                            break
                        swipe_up()
                    if tap_first('portail : bouton « Ouvrir la page de connexion »', None, 10, rid='portal-open'):
                        opened = wait_for(40, rid='page-host')
                        time.sleep(20)
                        shot('21-page-de-connexion')
                        save_screen('21-page-de-connexion')
                        step('page de connexion officielle ouverte dans l’appli', bool(opened), (opened[0].get('text', '') if opened else '')[:80], blocking=False)
                        fields = [n for n in nodes(dump()) if n.get('class') == 'android.widget.EditText']
                        step('page officielle : formulaire de connexion affiché', bool(fields), f'{len(fields)} champ(s)', blocking=False)
                        if not (PUBLIC_ACCOUNT and try_public_account()):
                            tap_first('page de connexion : bouton pour fermer', None, 10, rid='page-close')

    # --- Mode sombre -----------------------------------------------------------------------
    adb('shell', 'am', 'force-stop', PACKAGE)
    adb('shell', 'cmd', 'uimode', 'night', 'yes')
    time.sleep(3)
    launch()
    if step('mode sombre : écran d’accueil affiché', bool(wait_for(120, rid='demo-button', text='Essayer la démo'))):
        shot('22-sombre-accueil')
        if enter_demo('23-sombre-aujourdhui'):
            open_tab('emploi-du-temps', 'week-label', 'Semaine', '24-sombre-emploi-du-temps')
            open_tab('devoirs', 'homework-summary', 'Par matière', '25-sombre-devoirs')
            open_tab('notes', 'period-button', 'Trimestre', '26-sombre-notes')
    adb('shell', 'cmd', 'uimode', 'night', 'no')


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
