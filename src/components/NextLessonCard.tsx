import Feather from '@expo/vector-icons/Feather';
import { StyleSheet, View } from 'react-native';
import type { Lesson } from '@/data/types';
import { capitalize, dayAfterPour, formatDuration, formatTime, toDayKey } from '@/lib/dates';
import { minutesUntil } from '@/lib/lessons';
import { radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { useSubjectColors, useTheme } from '@/theme/useTheme';
import { T } from './T';

interface Props {
  lesson: Lesson;
  now: number;
  /** Un cours est en train d'avoir lieu : celui-ci est donc « le suivant ». */
  duringClass: boolean;
}

/** Plus le nom de la salle est long, plus on réduit, pour qu'il tienne toujours en entier. */
function roomSize(room: string): { fontSize: number; lineHeight: number } {
  if (room.length <= 6) return { fontSize: 34, lineHeight: 40 };
  if (room.length <= 10) return { fontSize: 27, lineHeight: 33 };
  return { fontSize: 21, lineHeight: 27 };
}

/**
 * Le prochain cours, en grand.
 *
 * La carte est la couverture du cahier de la matière (sa couleur de protège-cahier).
 * Dessus, une étiquette blanche porte les deux informations qui comptent le matin :
 * l'heure, écrite dans la marge, et la salle.
 */
export function NextLessonCard({ lesson, now, duringClass }: Props) {
  const p = useTheme();
  const cover = useSubjectColors(lesson.subject);
  const today = toDayKey(now);
  const isToday = lesson.day === today;
  const minutes = minutesUntil(lesson, now);

  const lead = isToday ? (duringClass ? 'Cours suivant' : 'Prochain cours') : capitalize(dayAfterPour(lesson.day, today));
  const when = isToday
    ? minutes <= 90
      ? `dans ${formatDuration(minutes)}`
      : `à ${formatTime(lesson.start)}`
    : 'premier cours';

  const spoken = [
    `${lead}, ${when}`,
    lesson.subject,
    `de ${formatTime(lesson.start)} à ${formatTime(lesson.end)}`,
    lesson.room ? (lesson.roomChanged ? `nouvelle salle ${lesson.room}` : `salle ${lesson.room}`) : 'salle non précisée',
    lesson.teacher,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      testID="next-lesson"
      accessible
      accessibilityLabel={spoken}
      style={[styles.cover, { backgroundColor: cover.cover }]}
    >
      <View style={styles.leadRow}>
        <T v="bodyStrong" color={cover.onCover} style={styles.lead} numberOfLines={1}>
          {lead}
        </T>
        <View style={styles.when}>
          <T v="smallStrong" color={cover.onCover} numberOfLines={1}>
            {when}
          </T>
        </View>
      </View>

      <T v="hero" color={cover.onCover} numberOfLines={2} testID="next-lesson-subject">
        {lesson.subject}
      </T>
      {lesson.teacher ? (
        <T v="body" color={cover.onCover} style={styles.teacher} numberOfLines={1}>
          {lesson.teacher}
        </T>
      ) : null}

      <View style={[styles.sticker, { backgroundColor: p.sheet }]}>
        <View style={styles.timeCell}>
          <T v="heroData" testID="next-lesson-time">
            {formatTime(lesson.start)}
          </T>
          <T v="caption" color="inkSoft">
            jusqu’à {formatTime(lesson.end)}
          </T>
        </View>
        <View style={[styles.marginLine, { backgroundColor: p.margin }]} />
        <View style={styles.roomCell}>
          <T v="caption" color="inkSoft">
            {lesson.roomChanged ? 'Nouvelle salle' : 'Salle'}
          </T>
          {lesson.room ? (
            <View style={[styles.roomWrap, lesson.roomChanged && { backgroundColor: p.fluo }]}>
              <T
                testID="next-lesson-room"
                color={lesson.roomChanged ? p.onFluo : 'ink'}
                style={[{ fontFamily: fonts.bold }, roomSize(lesson.room)]}
                numberOfLines={2}
              >
                {lesson.room}
              </T>
            </View>
          ) : (
            <T v="bodyStrong" color="inkSoft">
              non précisée
            </T>
          )}
          {lesson.roomChanged ? (
            <View style={styles.changed}>
              <Feather name="repeat" size={13} color={p.ink} />
              <T v="caption" color="ink">
                Changement de salle
              </T>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { marginHorizontal: 16, borderRadius: radius.cover, padding: 18, paddingTop: 16 },
  leadRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  lead: { flex: 1, opacity: 0.92 },
  when: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.chip,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  teacher: { opacity: 0.92, marginTop: 2 },
  sticker: { flexDirection: 'row', borderRadius: radius.sticker, marginTop: 16, overflow: 'hidden' },
  timeCell: { paddingVertical: 14, paddingLeft: 16, paddingRight: 14, justifyContent: 'center' },
  marginLine: { width: 2 },
  roomCell: { flex: 1, paddingVertical: 14, paddingLeft: 14, paddingRight: 14, justifyContent: 'center' },
  roomWrap: { alignSelf: 'flex-start', borderRadius: 6, paddingHorizontal: 4, marginLeft: -4 },
  changed: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
});
