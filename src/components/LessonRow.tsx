import { StyleSheet, View } from 'react-native';
import type { Lesson } from '@/data/types';
import { formatTime } from '@/lib/dates';
import { Badge, RoomPill, SubjectLabel } from './Bits';
import { MarginRow } from './MarginRow';
import { T } from './T';

/** Phrase complète lue par les lecteurs d'écran. */
export function describeLesson(lesson: Lesson): string {
  const parts = [`${formatTime(lesson.start)} à ${formatTime(lesson.end)}`, lesson.subject];
  if (lesson.cancelled) parts.push('annulé');
  if (lesson.room) parts.push(lesson.roomChanged ? `nouvelle salle ${lesson.room}` : `salle ${lesson.room}`);
  if (lesson.teacher) parts.push(lesson.teacher);
  if (lesson.status && !lesson.cancelled && !lesson.roomChanged) parts.push(lesson.status);
  return parts.join(', ');
}

/** Raison de l'annulation, quand PRONOTE en donne une plus précise que « Cours annulé ». */
function cancelReason(lesson: Lesson): string | undefined {
  if (!lesson.status || /^cours annul/i.test(lesson.status)) return undefined;
  return lesson.status;
}

interface Props {
  lesson: Lesson;
  /** Le cours a lieu en ce moment. */
  current?: boolean;
  /** Version courte (onglet « Aujourd'hui ») : sans le professeur ni l'heure de fin. */
  compact?: boolean;
}

/**
 * Un cours dans une liste : les horaires dans la marge, puis la matière, la salle et le professeur.
 * Un cours annulé reste visible, barré au rouge. Une salle modifiée est surlignée.
 */
export function LessonRow({ lesson, current, compact }: Props) {
  const reason = lesson.cancelled ? cancelReason(lesson) : undefined;
  const otherStatus = !lesson.cancelled && !lesson.roomChanged ? lesson.status : undefined;

  return (
    <View accessible accessibilityLabel={describeLesson(lesson)} testID={`lesson-${lesson.day}-${formatTime(lesson.start)}`}>
      <MarginRow
        left={
          <>
            <T v="time" color={lesson.cancelled ? 'inkFaint' : 'ink'}>
              {formatTime(lesson.start)}
            </T>
            {compact ? null : (
              <T v="caption" color="inkFaint">
                {formatTime(lesson.end)}
              </T>
            )}
          </>
        }
      >
        <View style={styles.top}>
          <View style={styles.main}>
            <SubjectLabel subject={lesson.subject} struck={lesson.cancelled} />
            {!compact && lesson.teacher ? (
              <T v="small" color="inkSoft" style={styles.teacher} numberOfLines={1}>
                {lesson.teacher}
              </T>
            ) : null}
          </View>
          <RoomPill room={lesson.room} changed={lesson.roomChanged} dimmed={lesson.cancelled} />
        </View>

        {lesson.cancelled || lesson.roomChanged || otherStatus || lesson.test || current ? (
          <View style={styles.badges}>
            {lesson.cancelled ? <Badge tone="cancelled" icon="x" label={reason ? `Annulé, ${reason.toLowerCase()}` : 'Annulé'} /> : null}
            {lesson.roomChanged ? <Badge tone="changed" label="Changement de salle" /> : null}
            {otherStatus ? <Badge tone="info" label={otherStatus} /> : null}
            {lesson.test && !lesson.cancelled ? <Badge tone="plain" icon="edit-3" label="Évaluation" /> : null}
            {current ? <Badge tone="info" icon="clock" label="En cours" /> : null}
          </View>
        ) : null}
      </MarginRow>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  main: { flex: 1 },
  teacher: { marginTop: 1, marginLeft: 13 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 7, marginLeft: 13 },
});
