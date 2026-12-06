import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

interface Props {
  label: string;
  onPress: () => void;
  /** "primary" : encre bleue pleine. "secondary" : contour. "quiet" : texte seul. "danger" : rouge. */
  kind?: 'primary' | 'secondary' | 'quiet' | 'danger';
  icon?: ComponentProps<typeof Feather>['name'];
  busy?: boolean;
  disabled?: boolean;
  compact?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'primary', icon, busy, disabled, compact, testID, style }: Props) {
  const p = useTheme();
  const inactive = disabled || busy;

  const background =
    kind === 'primary' ? p.blue : kind === 'danger' ? p.marginTint : kind === 'secondary' ? p.sheet : 'transparent';
  const foreground = kind === 'primary' ? p.onBlue : kind === 'danger' ? p.margin : p.blue;
  const borderColor = kind === 'secondary' ? p.ruleStrong : 'transparent';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={!!inactive}
      aria-busy={!!busy}
      disabled={inactive}
      onPress={onPress}
      android_ripple={{ color: p.ruleStrong }}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        { backgroundColor: background, borderColor, opacity: inactive ? 0.55 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      <View style={styles.content}>
        {busy ? (
          <ActivityIndicator size="small" color={foreground} />
        ) : icon ? (
          <Feather name={icon} size={compact ? 16 : 19} color={foreground} />
        ) : null}
        <T v={compact ? 'smallStrong' : 'button'} color={foreground} numberOfLines={1}>
          {label}
        </T>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.control, borderWidth: 1.5, overflow: 'hidden', justifyContent: 'center' },
  regular: { minHeight: 52, paddingHorizontal: 20 },
  compact: { minHeight: 40, paddingHorizontal: 14 },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
