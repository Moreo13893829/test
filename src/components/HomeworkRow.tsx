import Feather from '@expo/vector-icons/Feather';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Homework } from '@/data/types';
import { dayAfterPour, type DayKey } from '@/lib/dates';
import { useTheme } from '@/theme/useTheme';
import { CheckBox, SubjectLabel } from './Bits';
import { MarginRow } from './MarginRow';
import { T } from './T';

interface Props {
  homework: Homework;
  done: boolean;
  today: DayKey;
  onToggle: () => void;
  onOpen: () => void;
  /** Affiche la date plutôt que la matière (quand les devoirs sont rangés par matière). */
  showDate?: boolean;
}

/**
 * Un devoir dans une liste : la case « Fait » dans la marge, puis la matière et le début de la consigne.
 * Toucher le texte ouvre la consigne complète.
 */
export function HomeworkRow({ homework, done, today, onToggle, onOpen, showDate }: Props) {
  const p = useTheme();
  const files = homework.attachments.length;

  return (
    <MarginRow
      left={
        <CheckBox
          testID={`homework-check-${homework.id}`}
          checked={done}
          onToggle={onToggle}
          label={`${homework.subject} : ${done ? 'fait, toucher pour décocher' : 'marquer comme fait'}`}
        />
      }
    >
      <Pressable
        testID={`homework-open-${homework.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${homework.subject}, pour ${dayAfterPour(homework.due, today)}. ${homework.text}. Ouvrir la consigne complète.`}
        onPress={onOpen}
        android_ripple={{ color: p.rule }}
      >
        {showDate ? (
          <T v="bodyStrong" color={done ? 'inkFaint' : 'ink'}>
            Pour {dayAfterPour(homework.due, today)}
          </T>
        ) : (
          <SubjectLabel subject={homework.subject} small numberOfLines={1} />
        )}
        <T
          v="body"
          color={done ? 'inkFaint' : 'inkSoft'}
          numberOfLines={2}
          style={[styles.text, !showDate && styles.indent, done && styles.struck]}
        >
          {homework.text.replace(/\n+/g, ' ')}
        </T>
        <View style={[styles.meta, !showDate && styles.indent]}>
          {done ? (
            <View style={styles.metaItem}>
              <Feather name="check" size={13} color={p.green} />
              <T v="caption" color="green">
                Fait
              </T>
            </View>
          ) : null}
          {files > 0 ? (
            <View style={styles.metaItem}>
              <Feather name="paperclip" size={13} color={p.inkFaint} />
              <T v="caption" color="inkFaint">
                {files === 1 ? '1 pièce jointe' : `${files} pièces jointes`}
              </T>
            </View>
          ) : null}
          <View style={styles.metaItem}>
            <T v="caption" color="blue">
              Voir la consigne
            </T>
            <Feather name="chevron-right" size={14} color={p.blue} />
          </View>
        </View>
      </Pressable>
    </MarginRow>
  );
}

/** "Pour demain, mardi 8 décembre" ou "Pour le lundi 21 décembre". */
export function fullDueLabel(due: DayKey, today: DayKey, longDay: string): string {
  const near = dayAfterPour(due, today);
  if (near === 'aujourd’hui' || near === 'demain' || near === 'hier') return `Pour ${near}, ${longDay}`;
  return `Pour le ${longDay}`;
}

const styles = StyleSheet.create({
  text: { marginTop: 2 },
  indent: { marginLeft: 13 },
  struck: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 2, marginTop: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
