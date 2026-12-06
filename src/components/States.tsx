import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DataErrorKind } from '@/data/types';
import { startRelink } from '@/state/session';
import { MARGIN_WIDTH } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { Button } from './Button';
import { T } from './T';

/** Écran ou section vide : dit ce qu'il en est, sans dramatiser. */
export function EmptyState({
  icon,
  title,
  text,
  compact,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  text?: string;
  compact?: boolean;
}) {
  const p = useTheme();
  return (
    <View style={[styles.empty, compact && styles.emptyCompact]}>
      <View style={[styles.emptyIcon, { backgroundColor: p.sheetAlt }]}>
        <Feather name={icon} size={compact ? 18 : 22} color={p.inkSoft} />
      </View>
      <View style={styles.emptyTexts}>
        <T v={compact ? 'bodyStrong' : 'section'}>{title}</T>
        {text ? (
          <T v="small" color="inkSoft">
            {text}
          </T>
        ) : null}
      </View>
    </View>
  );
}

const ERROR_COPY: Record<DataErrorKind, { icon: ComponentProps<typeof Feather>['name']; title: string; text: string }> = {
  offline: {
    icon: 'wifi-off',
    title: 'Pas de connexion',
    text: 'Rien n’a encore été enregistré pour cette page. Vérifie le Wi-Fi ou les données mobiles, puis réessaie.',
  },
  session: {
    icon: 'lock',
    title: 'Connexion à PRONOTE expirée',
    text: 'PRONOTE n’accepte plus la connexion enregistrée sur ce téléphone. Reconnecte-toi pour continuer.',
  },
  unavailable: {
    icon: 'cloud-off',
    title: 'PRONOTE est indisponible',
    text: 'Le site de ton établissement ne répond pas pour le moment (maintenance ou surcharge). Réessaie plus tard.',
  },
  unknown: {
    icon: 'alert-triangle',
    title: 'Chargement impossible',
    text: 'Une erreur inattendue s’est produite. Réessaie dans un instant.',
  },
};

/** Le chargement a échoué et il n'y a rien à montrer : on explique et on propose de réessayer. */
export function LoadError({ kind, onRetry }: { kind: DataErrorKind; onRetry: () => void }) {
  const copy = ERROR_COPY[kind];
  return (
    <View style={styles.error}>
      <EmptyState icon={copy.icon} title={copy.title} text={copy.text} />
      <View style={styles.errorAction}>
        {kind === 'session' ? (
          <Button label="Se reconnecter" icon="log-in" onPress={() => void startRelink()} />
        ) : (
          <Button label="Réessayer" icon="rotate-cw" kind="secondary" onPress={onRetry} testID="retry" />
        )}
      </View>
    </View>
  );
}

/** Lignes grises pendant le tout premier chargement, à la place des rangées. */
export function LoadingRows({ count = 4 }: { count?: number }) {
  const p = useTheme();
  return (
    <View accessibilityLabel="Chargement" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.skeletonRow, { borderBottomColor: p.rule }]}>
          <View style={styles.skeletonMargin}>
            <View style={[styles.bar, { width: 40, backgroundColor: p.sheetAlt }]} />
          </View>
          <View style={[styles.skeletonLine, { backgroundColor: p.margin, opacity: 0.35 }]} />
          <View style={styles.skeletonContent}>
            <View style={[styles.bar, { width: `${62 - (i % 3) * 12}%`, backgroundColor: p.sheetAlt }]} />
            <View style={[styles.bar, styles.barSmall, { width: `${38 + (i % 2) * 10}%`, backgroundColor: p.sheetAlt }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 22 },
  emptyCompact: { paddingVertical: 12 },
  emptyIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emptyTexts: { flex: 1, gap: 2 },
  error: { paddingTop: 8 },
  errorAction: { paddingHorizontal: 16, alignItems: 'flex-start' },
  skeletonRow: { flexDirection: 'row', borderBottomWidth: 1, minHeight: 68 },
  skeletonMargin: { width: MARGIN_WIDTH, alignItems: 'flex-end', paddingRight: 10, paddingTop: 16 },
  skeletonLine: { width: 2 },
  skeletonContent: { flex: 1, paddingLeft: 12, paddingTop: 16, gap: 10 },
  bar: { height: 14, borderRadius: 7 },
  barSmall: { height: 10 },
});
