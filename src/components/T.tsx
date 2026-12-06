import { Platform, StyleSheet, Text, type TextProps } from 'react-native';
import type { Palette } from '@/theme/tokens';
import { type } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

type ColorName = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

interface Props extends TextProps {
  /** Style de texte (voir theme/typography.ts). */
  v?: keyof typeof type;
  /** Nom d'une couleur du thème, ou une couleur précise ("#FFFFFF"). */
  color?: ColorName | (string & {});
}

/**
 * Le texte de l'appli. Il applique la bonne police et la bonne couleur,
 * et suit la taille de police choisie dans les réglages du téléphone
 * (jusqu'à +40 %, pour ne pas casser la mise en page).
 */
export function T({ v = 'body', color = 'ink', style, ...rest }: Props) {
  const palette = useTheme();
  const resolved = (palette as unknown as Record<string, string>)[color] ?? color;
  return (
    <Text
      key={Platform.OS === 'android' ? paintKey(resolved, style) : undefined}
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[type[v], { color: resolved }, style]}
    />
  );
}

/**
 * Sur Android, un texte déjà affiché n'est pas toujours redessiné quand seule sa couleur ou son
 * soulignement change (vu sur un devoir coché : le texte restait non barré). Une clé qui change
 * avec ces deux réglages fait afficher le texte de nouveau, avec le bon style.
 */
function paintKey(color: string, style: TextProps['style']): string {
  const flat = StyleSheet.flatten(style);
  return `${String(flat?.color ?? color)}|${flat?.textDecorationLine ?? 'none'}`;
}
