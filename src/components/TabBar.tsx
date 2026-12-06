import Feather from '@expo/vector-icons/Feather';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

type IconName = ComponentProps<typeof Feather>['name'];

/** Icône de chaque onglet (le nom est celui du fichier dans src/app/(tabs)). */
const ICONS: Record<string, IconName> = {
  index: 'sun',
  'emploi-du-temps': 'calendar',
  devoirs: 'check-square',
  notes: 'award',
};

/**
 * La barre de navigation du bas : quatre onglets.
 * L'onglet actif est écrit à l'encre bleue et souligné en rouge, comme un titre.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const p = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        { backgroundColor: p.sheet, borderTopColor: p.rule, paddingBottom: Math.max(insets.bottom, 6) },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = index === state.index;
        const { options } = descriptors[route.key];
        const label = typeof options.title === 'string' ? options.title : route.name;
        const color = focused ? p.blue : p.inkSoft;

        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };

        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            accessibilityRole="tab"
            aria-selected={focused}
            accessibilityLabel={label}
            onPress={onPress}
            android_ripple={{ color: p.rule, borderless: true }}
            style={styles.item}
          >
            <Feather name={ICONS[route.name] ?? 'circle'} size={23} color={color} />
            <View style={[styles.labelWrap, { borderBottomColor: focused ? p.margin : 'transparent' }]}>
              <T
                v="caption"
                color={color}
                numberOfLines={2}
                maxFontSizeMultiplier={1.15}
                style={styles.label}
              >
                {label}
              </T>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 8, paddingHorizontal: 4 },
  item: { flex: 1, alignItems: 'center', gap: 3, minHeight: 58, justifyContent: 'flex-start', paddingHorizontal: 2 },
  labelWrap: { borderBottomWidth: 2, paddingBottom: 1, maxWidth: '100%' },
  // « Emploi du temps » passe sur deux lignes quand l'écran est étroit, plutôt que d'être coupé.
  // La graisse est la même pour l'onglet actif et les autres : sinon le libellé actif, plus large,
  // passe à la ligne et la barre change de hauteur d'un onglet à l'autre.
  label: { textAlign: 'center', fontSize: 12.5, lineHeight: 16, fontFamily: fonts.semibold },
});
