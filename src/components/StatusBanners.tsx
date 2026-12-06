import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useDemoOptions } from '@/state/demoOptions';
import { refreshVisible, useResources } from '@/state/resources';
import { startRelink, useSession } from '@/state/session';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

/**
 * Bandeaux d'information en haut de chaque onglet :
 *  - mode démo (toujours visible en démo, passé au surligneur) ;
 *  - hors connexion (on affiche les dernières données enregistrées) ;
 *  - connexion PRONOTE expirée.
 */
export function StatusBanners() {
  const p = useTheme();
  const status = useSession((s) => s.status);
  const link = useSession((s) => s.link);
  const offline = useResources((s) => s.offline);
  const simulatedMoment = useDemoOptions((s) => s.moment);

  return (
    <View>
      {status === 'demo' ? (
        <Pressable
          testID="demo-banner"
          accessibilityRole="button"
          accessibilityLabel="Mode démo, données fictives. Ouvrir les réglages de la démo."
          onPress={() => router.push('/compte')}
          style={[styles.banner, { backgroundColor: p.fluo }]}
        >
          <Feather name="eye" size={16} color={p.onFluo} />
          <T v="smallStrong" color={p.onFluo} style={styles.text} numberOfLines={2}>
            {simulatedMoment ? 'Mode démo : données fictives, moment simulé' : 'Mode démo : données fictives'}
          </T>
          <T v="smallStrong" color={p.onFluo} style={styles.underlined}>
            Réglages
          </T>
        </Pressable>
      ) : null}

      {link === 'expired' ? (
        <View style={[styles.banner, { backgroundColor: p.marginTint }]} testID="expired-banner">
          <Feather name="lock" size={16} color={p.margin} />
          <T v="small" color="ink" style={styles.text}>
            PRONOTE n’accepte plus la connexion enregistrée. Tu vois les dernières données reçues.
          </T>
          <Pressable accessibilityRole="button" onPress={() => void startRelink()} hitSlop={8}>
            <T v="smallStrong" color="margin" style={styles.underlined}>
              Se reconnecter
            </T>
          </Pressable>
        </View>
      ) : offline ? (
        <View style={[styles.banner, { backgroundColor: p.sheetAlt }]} testID="offline-banner">
          <Feather name="wifi-off" size={16} color={p.ink} />
          <T v="small" color="ink" style={styles.text}>
            Hors connexion. Tu vois les dernières données enregistrées.
          </T>
          <Pressable
            testID="offline-retry"
            accessibilityRole="button"
            onPress={() => void refreshVisible(true)}
            hitSlop={8}
          >
            <T v="smallStrong" color="blue" style={styles.underlined}>
              Réessayer
            </T>
          </Pressable>
        </View>
      ) : link === 'connecting' ? (
        <View style={[styles.banner, styles.quiet]}>
          <ActivityIndicator size="small" color={p.inkFaint} />
          <T v="caption" color="inkFaint" style={styles.text}>
            Connexion à PRONOTE…
          </T>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 9 },
  quiet: { paddingVertical: 6 },
  text: { flex: 1 },
  underlined: { textDecorationLine: 'underline' },
});
