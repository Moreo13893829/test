import { Pressable, StyleSheet, View } from 'react-native';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

interface Props<V extends string> {
  options: { value: V; label: string }[];
  value: V;
  onChange: (value: V) => void;
  /** Dit à quoi sert le choix, pour les lecteurs d'écran. */
  label: string;
}

/** Choix entre deux ou trois vues : « Jour / Semaine », « Par date / Par matière »… */
export function Segmented<V extends string>({ options, value, onChange, label }: Props<V>) {
  const p = useTheme();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.track, { backgroundColor: p.sheetAlt }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            testID={`segment-${option.value}`}
            accessibilityRole="tab"
            aria-selected={selected}
            onPress={() => onChange(option.value)}
            style={[
              styles.option,
              selected && { backgroundColor: p.sheet, borderColor: p.ruleStrong },
            ]}
          >
            <T v="smallStrong" color={selected ? 'blue' : 'inkSoft'} numberOfLines={1}>
              {option.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.control, padding: 3, gap: 3 },
  option: {
    flex: 1,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control - 3,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 10,
  },
});
