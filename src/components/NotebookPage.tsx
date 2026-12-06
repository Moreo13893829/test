import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/useTheme';

/** Écart entre deux lignes du cahier, et position de la marge rouge. */
const LINE_GAP = 34;
export const PAGE_MARGIN = 44;

/**
 * Une page de cahier : lignes horizontales et marge rouge à gauche.
 * Sert de décor à l'accueil (avec les lignes) et aux écrans de connexion (marge seule) ;
 * le contenu s'écrit à droite de la marge.
 */
export function NotebookPage({ children, ruled }: { children: ReactNode; /** Dessine aussi les lignes horizontales (écran d'accueil). */ ruled?: boolean }) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const lines = Math.ceil(height / LINE_GAP) + 1;

  return (
    <View style={[styles.root, { backgroundColor: p.paper }]}>
      <View
        style={[StyleSheet.absoluteFill, styles.decor]}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {ruled
          ? Array.from({ length: lines }, (_, i) => (
              <View key={i} style={[styles.rule, { top: insets.top + 26 + i * LINE_GAP, backgroundColor: p.rule }]} />
            ))
          : null}
        <View style={[styles.margin, { left: PAGE_MARGIN, backgroundColor: p.margin }]} />
      </View>
      <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingLeft: PAGE_MARGIN + 18 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  decor: { pointerEvents: 'none' },
  rule: { position: 'absolute', left: 0, right: 0, height: 1, opacity: 0.7 },
  margin: { position: 'absolute', top: 0, bottom: 0, width: 2, opacity: 0.9 },
  content: { flexGrow: 1, paddingRight: 20 },
});
