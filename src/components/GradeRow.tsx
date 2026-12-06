import { StyleSheet, View } from 'react-native';
import type { Grade } from '@/data/types';
import { capitalize, formatDayLong, formatDayShort } from '@/lib/dates';
import { formatCoefficient, formatNumber } from '@/lib/format';
import { formatMark } from '@/lib/grades';
import { useTheme } from '@/theme/useTheme';
import { SubjectLabel } from './Bits';
import { MarginRow } from './MarginRow';
import { Sheet } from './Sheet';
import { T } from './T';

/** "15,5 sur 20" — la note avec son barème d'origine, pour les lecteurs d'écran. */
export function spokenGrade(grade: Grade): string {
  return grade.mark.type === 'value'
    ? `${formatNumber(grade.mark.value)} sur ${formatNumber(grade.outOf)}`
    : `${grade.mark.long}, noté sur ${formatNumber(grade.outOf)}`;
}

interface Props {
  grade: Grade;
  onPress: () => void;
  /** Dans une liste rangée par matière, on n'a pas besoin de répéter la matière. */
  hideSubject?: boolean;
}

/**
 * Une note dans une liste. La note s'écrit dans la marge, avec son barème d'origine
 * juste en dessous (15,5 sur 20, 8 sur 10, 4 sur 5…) : elle n'est jamais convertie.
 */
export function GradeRow({ grade, onPress, hideSubject }: Props) {
  const title = grade.title || 'Devoir sans titre';
  return (
    <MarginRow
      testID={`grade-${grade.id}`}
      onPress={onPress}
      accessibilityLabel={`${grade.subject}, ${title}, ${formatDayLong(grade.day)}, ${spokenGrade(grade)}. Voir le détail.`}
      left={
        <>
          <T v="time" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            {formatMark(grade.mark)}
          </T>
          <T v="caption" color="inkFaint">
            /{formatNumber(grade.outOf)}
          </T>
        </>
      }
    >
      {hideSubject ? (
        <T v="bodyStrong" numberOfLines={2}>
          {title}
        </T>
      ) : (
        <>
          <SubjectLabel subject={grade.subject} small numberOfLines={1} />
          <T v="body" color="inkSoft" numberOfLines={2} style={styles.indent}>
            {title}
          </T>
        </>
      )}
      <T v="caption" color="inkFaint" style={[styles.meta, !hideSubject && styles.indent]}>
        {capitalize(formatDayShort(grade.day))}
        {grade.coefficient !== 1 ? `, ${formatCoefficient(grade.coefficient)}` : ''}
      </T>
    </MarginRow>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  const p = useTheme();
  return (
    <View style={[styles.line, { borderBottomColor: p.rule }]}>
      <T v="body" color="inkSoft" style={styles.lineLabel}>
        {label}
      </T>
      <T v="bodyStrong">{value}</T>
    </View>
  );
}

/** Le détail d'une note : barème, coefficient, et la classe quand PRONOTE le fournit. */
export function GradeSheet({ grade, onClose }: { grade: Grade | null; onClose: () => void }) {
  const p = useTheme();
  const outOf = grade ? `/${formatNumber(grade.outOf)}` : '';

  return (
    <Sheet visible={grade !== null} onClose={onClose} title="Détail de la note">
      {grade ? (
        <View style={styles.sheet}>
          <SubjectLabel subject={grade.subject} />
          <T v="body" color="inkSoft">
            {grade.title || 'Devoir sans titre'}
          </T>

          <View style={[styles.big, { backgroundColor: p.paper, borderColor: p.rule }]}>
            <T v="heroData" testID="grade-sheet-mark">
              {formatMark(grade.mark)}
            </T>
            <T v="section" color="inkSoft">
              {outOf}
            </T>
            {grade.mark.type === 'status' ? (
              <T v="small" color="inkSoft" style={styles.bigNote}>
                {grade.mark.long}
              </T>
            ) : null}
          </View>

          <View>
            <Line label="Date" value={capitalize(formatDayLong(grade.day))} />
            <Line label="Coefficient" value={formatNumber(grade.coefficient)} />
            {grade.classAverage !== undefined ? (
              <Line label="Moyenne de la classe" value={`${formatNumber(grade.classAverage)} ${outOf}`} />
            ) : null}
            {grade.classMax !== undefined ? (
              <Line label="Note la plus haute" value={`${formatNumber(grade.classMax)} ${outOf}`} />
            ) : null}
            {grade.classMin !== undefined ? (
              <Line label="Note la plus basse" value={`${formatNumber(grade.classMin)} ${outOf}`} />
            ) : null}
          </View>

          {grade.bonus || grade.optional ? (
            <View style={styles.badges}>
              {grade.bonus ? (
                <T v="small" color="inkSoft">
                  Note bonus : seuls les points au-dessus de la moyenne comptent.
                </T>
              ) : null}
              {grade.optional ? (
                <T v="small" color="inkSoft">
                  Note facultative : elle compte seulement si elle améliore la moyenne.
                </T>
              ) : null}
            </View>
          ) : null}

          {grade.comment ? (
            <View style={styles.comment}>
              <T v="smallStrong" color="inkSoft">
                Commentaire du professeur
              </T>
              <T v="body">{grade.comment}</T>
            </View>
          ) : null}
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  indent: { marginLeft: 13 },
  meta: { marginTop: 4 },
  sheet: { gap: 12 },
  big: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  bigNote: { width: '100%' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  lineLabel: { flex: 1 },
  badges: { gap: 6 },
  comment: { gap: 4 },
});
