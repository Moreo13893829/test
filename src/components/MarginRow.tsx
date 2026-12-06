import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { MARGIN_WIDTH } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface Props {
  /** Ce qui s'écrit dans la marge : une heure, une case à cocher, une note… */
  left?: ReactNode;
  children: ReactNode;
  onPress?: () => void;
  /** Dessine la ligne du cahier sous la rangée. */
  ruled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * La rangée « cahier » : une marge à gauche, la ligne rouge, puis le contenu.
 * Les heures, les cases à cocher et les notes vivent dans la marge, comme sur une copie.
 * Mises les unes sous les autres, les rangées forment une ligne rouge continue.
 */
export function MarginRow({ left, children, onPress, ruled = true, accessibilityLabel, testID, contentStyle }: Props) {
  const p = useTheme();

  const body = (
    <View style={[styles.row, ruled && { borderBottomWidth: 1, borderBottomColor: p.rule }]}>
      <View style={styles.margin}>{left}</View>
      <View style={[styles.line, { backgroundColor: p.margin }]} />
      <View style={[styles.content, contentStyle]}>{children}</View>
    </View>
  );

  if (!onPress) return body;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      android_ripple={{ color: p.rule }}
      style={({ pressed }) => (pressed ? { backgroundColor: p.sheetAlt } : null)}
    >
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  margin: {
    width: MARGIN_WIDTH,
    paddingTop: 12,
    paddingBottom: 12,
    paddingLeft: 6,
    paddingRight: 10,
    alignItems: 'flex-end',
  },
  line: { width: 2 },
  content: { flex: 1, paddingVertical: 12, paddingLeft: 12, paddingRight: 16 },
});
