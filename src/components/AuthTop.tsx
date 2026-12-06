import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

/** Haut des écrans de connexion : bouton retour et titre souligné. */
export function AuthTop({ title }: { title: string }) {
  const p = useTheme();
  return (
    <View style={styles.top}>
      <Pressable
        testID="auth-back"
        accessibilityRole="button"
        accessibilityLabel="Retour"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/bienvenue'))}
        hitSlop={10}
        style={[styles.back, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
      >
        <Feather name="arrow-left" size={20} color={p.ink} />
      </Pressable>
      <View style={[styles.underline, { borderBottomColor: p.margin }]}>
        <T v="title" accessibilityRole="header">
          {title}
        </T>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'flex-start', gap: 18, marginBottom: 18 },
  back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  underline: { borderBottomWidth: 3, paddingBottom: 1 },
});
