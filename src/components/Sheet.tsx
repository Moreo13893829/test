import Feather from '@expo/vector-icons/Feather';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

interface Props {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Zone fixe en bas de la feuille (bouton principal). */
  footer?: ReactNode;
}

/**
 * Feuille qui monte du bas de l'écran : consigne complète d'un devoir, détail d'une note,
 * choix d'une période. Le bouton retour d'Android la referme.
 */
export function Sheet({ visible, onClose, title, children, footer }: Props) {
  const p = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      {/* Quand le clavier s'ouvre (saisie d'un code), la feuille remonte au-dessus de lui. */}
      <KeyboardAvoidingView style={styles.root} behavior="padding">
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: p.backdrop }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fermer"
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: p.sheet, borderColor: p.rule, paddingBottom: Math.max(insets.bottom, 16) },
          ]}
        >
          <View style={styles.header}>
            <T v="section" style={styles.title} accessibilityRole="header" numberOfLines={2}>
              {title}
            </T>
            <Pressable
              testID="sheet-close"
              accessibilityRole="button"
              accessibilityLabel="Fermer"
              onPress={onClose}
              hitSlop={10}
              style={[styles.close, { backgroundColor: p.sheetAlt }]}
            >
              <Feather name="x" size={20} color={p.ink} />
            </Pressable>
          </View>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: radius.cover,
    borderTopRightRadius: radius.cover,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 8,
  },
  title: { flex: 1 },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 8 },
});
