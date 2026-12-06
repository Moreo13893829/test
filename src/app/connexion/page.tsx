import Feather from '@expo/vector-icons/Feather';
import * as Crypto from 'expo-crypto';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import { Button } from '@/components/Button';
import { PinPrompt, ProblemBox, useLoginFlow } from '@/components/LoginFlow';
import { T } from '@/components/T';
import type { LinkProblem } from '@/data/pronote/errors';
import { loginWithPageToken } from '@/data/pronote/link';
import { normalizePortalUrl } from '@/data/pronote/parse';
import { useTheme } from '@/theme/useTheme';

/**
 * Connexion par la page officielle (ENT ou PRONOTE).
 *
 * C'est le parcours que suit l'application mobile PRONOTE elle-même :
 *  1. on lit les informations publiques du PRONOTE de l'établissement ;
 *  2. on ouvre la page de connexion mobile : si l'établissement passe par un ENT
 *     (EduConnect, ENT régional…), PRONOTE redirige vers la page de l'ENT ;
 *  3. l'élève s'identifie SUR CETTE PAGE (l'appli ne lit pas ce qu'il tape) ;
 *  4. PRONOTE remet alors un jeton réservé à ce téléphone : c'est tout ce que l'appli récupère.
 */

/** Identifiant public de l'application mobile PRONOTE, attendu par les serveurs PRONOTE. */
const MOBILE_APP_ID = '0D264427-EEFC-4810-A9E9-346942A862A4';

/** Certaines pages d'ENT refusent les navigateurs intégrés : on se présente comme un Chrome mobile ordinaire. */
const BROWSER_USER_AGENT =
  'Mozilla/5.0 (Linux; Android 6.0; Nexus 5 Build/MRA58N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36';

/** Le composant WebView accepte des propriétés supplémentaires ; nous n'en ajoutons aucune. */
type NoExtraProps = Record<never, never>;

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

function buildScripts(baseUrl: string, deviceUUID: string) {
  const uuid = JSON.stringify(deviceUUID);
  const studentPage = JSON.stringify(`${baseUrl}/mobile.eleve.html?fd=1`);

  // Quand la page PRONOTE détecte qu'elle tourne dans une appli, elle appelle cette fonction :
  // on lui répond de préparer un jeton pour ce téléphone.
  const hook = `
    window.hookAccesDepuisAppli = function () { this.passerEnModeValidationAppliMobile('', ${uuid}); };
    try {
      if (window.GInterface) {
        window.GInterface.passerEnModeValidationAppliMobile('', ${uuid}, '', '', '{"model": "random", "platform": "android"}');
      }
    } catch (e) {}
    true;
  `;

  // Sur la page d'informations : poser les cookies qu'attend PRONOTE de la part d'une appli
  // mobile, puis ouvrir la page de connexion de l'Espace Élèves.
  const prepare = `
    (function () {
      try {
        var info = JSON.parse(document.body.innerText);
        var casToken = info && info.CAS && info.CAS.jetonCAS;
        var soon = new Date(Date.now() + 5 * 60 * 1000).toUTCString();
        var later = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toUTCString();
        if (casToken) {
          document.cookie = 'appliMobile=; expires=' + new Date(0).toUTCString();
          document.cookie = 'validationAppliMobile=' + casToken + '; expires=' + soon;
          document.cookie = 'uuidAppliMobile=' + ${uuid} + '; expires=' + soon;
        } else {
          document.cookie = 'appliMobile=1; expires=' + soon;
        }
        document.cookie = 'ielang=1036; expires=' + later;
        window.location.assign(${studentPage});
      } catch (e) {
        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'not-pronote' }));
      }
    })();
    true;
  `;

  // Sur la page PRONOTE : attendre que la connexion ait réussi, puis transmettre le jeton à l'appli.
  const watch = `
    (function () {
      if (window.__monCarnetWatch) return;
      window.__monCarnetWatch = true;
      setInterval(function () {
        var state = window.loginState;
        if (state && state.status === 0 && state.login && state.mdp) {
          window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'login', login: state.login, token: state.mdp }));
        }
      }, 800);
    })();
    true;
  `;

  return { hook, prepare, watch };
}

export default function LoginPageScreen() {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ url?: string }>();

  const baseUrl = useMemo(() => {
    try {
      return normalizePortalUrl(String(params.url ?? ''));
    } catch {
      return null;
    }
  }, [params.url]);

  // Identifiant de ce téléphone pour PRONOTE : créé une fois, gardé ensuite avec le jeton.
  const [deviceUUID] = useState(() => Crypto.randomUUID());
  const [attempt, setAttempt] = useState(0);
  const [stage, setStage] = useState<'opening' | 'page' | 'linking'>('opening');
  const [host, setHost] = useState(baseUrl ? hostOf(baseUrl) : '');
  const [pageProblem, setPageProblem] = useState<LinkProblem | null>(null);
  const webRef = useRef<WebView<NoExtraProps>>(null);
  const received = useRef(false);
  /** Adresse réelle du PRONOTE (elle peut différer de l'adresse tapée si le serveur redirige). */
  const pronoteBase = useRef(baseUrl ?? '');
  const flow = useLoginFlow();

  const infoUrl = baseUrl ? `${baseUrl}/InfoMobileApp.json?id=${MOBILE_APP_ID}` : '';
  const scripts = useMemo(() => (baseUrl ? buildScripts(baseUrl, deviceUUID) : null), [baseUrl, deviceUUID]);

  const restart = () => {
    received.current = false;
    pronoteBase.current = baseUrl ?? '';
    flow.clearProblem();
    setPageProblem(null);
    setStage('opening');
    setAttempt((n) => n + 1);
  };

  const onLoadEnd = (url: string) => {
    if (!scripts) return;
    webRef.current?.injectJavaScript(scripts.hook);

    // Page d'informations publiques : on prépare les cookies, puis on ouvre la page de connexion.
    const infoAt = url.toLowerCase().indexOf('/infomobileapp.json');
    if (infoAt >= 0) {
      pronoteBase.current = url.slice(0, infoAt);
      webRef.current?.injectJavaScript(buildScripts(pronoteBase.current, deviceUUID).prepare);
      return;
    }

    setStage((current) => (current === 'linking' ? current : 'page'));
    if (url.toLowerCase().includes('mobile.eleve.html')) webRef.current?.injectJavaScript(scripts.watch);
  };

  const onMessage = (event: WebViewMessageEvent) => {
    if (!baseUrl) return;
    let message: { type?: string; login?: string; token?: string };
    try {
      message = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }

    if (message.type === 'not-pronote') {
      setPageProblem('not-pronote');
      return;
    }

    if (message.type === 'login' && message.login && message.token && !received.current) {
      // Le jeton n'est accepté que s'il vient bien de la page PRONOTE de l'établissement.
      const pronoteUrl = pronoteBase.current || baseUrl;
      if (hostOf(event.nativeEvent.url) !== hostOf(pronoteUrl)) return;
      received.current = true;
      setStage('linking');
      const { login, token } = message;
      void flow.run(() => loginWithPageToken(pronoteUrl, login, token, deviceUUID));
    }
  };

  const onNavigation = (navigation: WebViewNavigation) => {
    const next = hostOf(navigation.url);
    if (next) setHost(next);
  };

  const problem = pageProblem ?? (flow.pinRequest ? null : flow.problem);

  return (
    <View style={[styles.root, { backgroundColor: p.paper, paddingTop: insets.top }]}>
      <View style={[styles.bar, { borderBottomColor: p.rule, backgroundColor: p.sheet }]}>
        <Pressable
          testID="page-close"
          accessibilityRole="button"
          accessibilityLabel="Fermer la page de connexion"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/bienvenue'))}
          hitSlop={10}
          style={[styles.close, { backgroundColor: p.sheetAlt }]}
        >
          <Feather name="x" size={20} color={p.ink} />
        </Pressable>
        <View style={styles.address}>
          <View style={styles.hostRow}>
            <Feather name="lock" size={14} color={p.green} />
            <T v="bodyStrong" numberOfLines={1} style={styles.host} testID="page-host">
              {host || 'Page de connexion'}
            </T>
          </View>
          <T v="caption" color="inkFaint" numberOfLines={2}>
            Vérifie que c’est bien ton ENT ou PRONOTE.
          </T>
        </View>
      </View>

      {!baseUrl || !scripts ? (
        <View style={styles.center}>
          <ProblemBox problem="bad-url" />
          <Button label="Revenir" kind="secondary" onPress={() => router.back()} />
        </View>
      ) : Platform.OS === 'web' ? (
        <View style={styles.center}>
          <T v="body" color="inkSoft">
            La connexion à PRONOTE se fait dans l’appli installée sur un téléphone (Android ou iPhone). La version
            web ne sert qu’à essayer la démo.
          </T>
          <Button label="Revenir" kind="secondary" onPress={() => router.back()} />
        </View>
      ) : (
        <View style={styles.webWrap}>
          <WebView<NoExtraProps>
            key={attempt}
            ref={webRef}
            source={{ uri: infoUrl }}
            style={styles.web}
            // Session vierge à chaque essai : aucun cookie ne reste dans l'appli ensuite.
            incognito
            userAgent={BROWSER_USER_AGENT}
            originWhitelist={['https://*']}
            javaScriptEnabled
            domStorageEnabled
            setSupportMultipleWindows={false}
            injectedJavaScriptBeforeContentLoaded={scripts.hook}
            onLoadEnd={(event) => onLoadEnd(event.nativeEvent.url)}
            onMessage={onMessage}
            onNavigationStateChange={onNavigation}
            onOpenWindow={(event) => {
              // iOS : un lien « nouvelle fenêtre » s'ouvre dans la même page.
              webRef.current?.injectJavaScript(`window.location.assign(${JSON.stringify(event.nativeEvent.targetUrl)}); true;`);
            }}
            onError={() => setPageProblem('offline')}
            onHttpError={(event) => {
              const isInfoPage = event.nativeEvent.url.toLowerCase().includes('/infomobileapp.json');
              if (isInfoPage && event.nativeEvent.statusCode >= 400) setPageProblem('not-pronote');
            }}
          />

          {stage !== 'page' && !problem ? (
            <View style={[styles.overlay, { backgroundColor: p.paper }]}>
              <ActivityIndicator size="large" color={p.blue} />
              <T v="bodyStrong" style={styles.overlayText}>
                {stage === 'linking' ? 'Connexion à PRONOTE…' : 'Ouverture de la page de connexion…'}
              </T>
              {stage === 'linking' ? (
                <T v="small" color="inkSoft" style={styles.overlayText}>
                  Ton téléphone est en train d’être relié à ton compte.
                </T>
              ) : null}
            </View>
          ) : null}

          {problem ? (
            <View style={[styles.overlay, { backgroundColor: p.paper }]}>
              <ProblemBox problem={problem} method="page" />
              <Button label="Recommencer" icon="rotate-cw" onPress={restart} />
              <Button label="Revenir" kind="quiet" onPress={() => router.back()} />
            </View>
          ) : null}
        </View>
      )}

      <PinPrompt
        visible={flow.pinRequest !== null}
        busy={flow.busy}
        problem={flow.problem}
        onSubmit={(pin) => void flow.submitPin(pin)}
        onCancel={() => {
          flow.cancelPin();
          restart();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1 },
  close: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  address: { flex: 1 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  host: { flex: 1 },
  webWrap: { flex: 1 },
  web: { flex: 1 },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'stretch',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  overlayText: { textAlign: 'center' },
  center: { flex: 1, justifyContent: 'center', padding: 24, gap: 16 },
});
