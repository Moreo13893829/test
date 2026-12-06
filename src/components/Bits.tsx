import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radius } from '@/theme/tokens';
import { useSubjectColors, useTheme } from '@/theme/useTheme';
import { T } from './T';

/** Nom d'une matière, précédé de son onglet de couleur (la couleur de son protège-cahier). */
export function SubjectLabel({
  subject,
  struck,
  small,
  numberOfLines = 2,
}: {
  subject: string;
  /** Barré au stylo rouge : le cours est annulé. */
  struck?: boolean;
  small?: boolean;
  numberOfLines?: number;
}) {
  const p = useTheme();
  const colors = useSubjectColors(subject);
  return (
    <View style={styles.subject}>
      <View style={[styles.tab, small && styles.tabSmall, { backgroundColor: colors.tab }]} />
      <T
        v={small ? 'bodyStrong' : 'subject'}
        color={struck ? 'inkSoft' : 'ink'}
        numberOfLines={numberOfLines}
        style={[styles.subjectText, struck && { textDecorationLine: 'line-through', textDecorationColor: p.margin }]}
      >
        {subject}
      </T>
    </View>
  );
}

type BadgeTone = 'cancelled' | 'changed' | 'info' | 'done' | 'plain';

/** Petite mention : « Annulé », « Changement de salle », « Évaluation »… */
export function Badge({ label, tone = 'plain', icon }: { label: string; tone?: BadgeTone; icon?: ComponentProps<typeof Feather>['name'] }) {
  const p = useTheme();
  const look = {
    cancelled: { bg: p.marginTint, fg: p.margin },
    changed: { bg: p.fluo, fg: p.onFluo },
    info: { bg: p.blueTint, fg: p.blue },
    done: { bg: p.greenTint, fg: p.green },
    plain: { bg: p.sheetAlt, fg: p.inkSoft },
  }[tone];
  return (
    <View style={[styles.badge, { backgroundColor: look.bg }]}>
      {icon ? <Feather name={icon} size={13} color={look.fg} /> : null}
      <T v="caption" color={look.fg} style={styles.badgeText} numberOfLines={1}>
        {label}
      </T>
    </View>
  );
}

/**
 * La salle, bien visible. Si elle a changé, elle est passée au surligneur jaune.
 */
export function RoomPill({ room, changed, dimmed }: { room?: string; changed?: boolean; dimmed?: boolean }) {
  const p = useTheme();
  if (!room) return null;
  return (
    <View
      accessible
      accessibilityLabel={changed ? `Nouvelle salle : ${room}` : `Salle ${room}`}
      style={[
        styles.room,
        changed
          ? { backgroundColor: p.fluo, borderColor: p.fluo }
          : { backgroundColor: p.sheet, borderColor: p.ruleStrong },
        dimmed && { opacity: 0.5 },
      ]}
    >
      {changed ? <Feather name="repeat" size={13} color={p.onFluo} /> : null}
      <T
        v="bodyStrong"
        color={changed ? p.onFluo : 'ink'}
        numberOfLines={1}
        style={dimmed ? { textDecorationLine: 'line-through' } : undefined}
      >
        {room}
      </T>
    </View>
  );
}

/** Case à cocher « Fait », au stylo vert. */
export function CheckBox({
  checked,
  onToggle,
  label,
  testID,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  testID?: string;
}) {
  const p = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      aria-checked={checked}
      accessibilityLabel={label}
      onPress={onToggle}
      hitSlop={10}
      style={[
        styles.check,
        checked ? { backgroundColor: p.green, borderColor: p.green } : { backgroundColor: p.sheet, borderColor: p.inkFaint },
      ]}
    >
      {checked ? <Feather name="check" size={19} color={p.scheme === 'dark' ? p.paper : '#FFFFFF'} /> : null}
    </Pressable>
  );
}

/** Titre de section : une ligne de texte, alignée après la marge. */
export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View style={styles.section}>
      <T v="section" style={styles.sectionText} accessibilityRole="header">
        {children}
      </T>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  subject: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  tab: { width: 5, height: 19, borderRadius: 3, marginTop: 2 },
  tabSmall: { height: 17, marginTop: 3 },
  subjectText: { flex: 1 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.chip,
  },
  badgeText: { flexShrink: 1 },
  room: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.chip,
    borderWidth: 1.5,
    maxWidth: 132,
  },
  check: {
    width: 30,
    height: 30,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 26,
    paddingBottom: 8,
    gap: 12,
  },
  sectionText: { flex: 1 },
});
