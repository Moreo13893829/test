import Feather from '@expo/vector-icons/Feather';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SubjectLabel } from '@/components/Bits';
import { GradeRow, GradeSheet } from '@/components/GradeRow';
import { MarginRow } from '@/components/MarginRow';
import { ScreenFrame } from '@/components/ScreenFrame';
import { Segmented } from '@/components/Segmented';
import { Sheet } from '@/components/Sheet';
import { EmptyState, LoadError, LoadingRows } from '@/components/States';
import { T } from '@/components/T';
import type { Grade } from '@/data/types';
import { formatNumber } from '@/lib/format';
import { groupGradesBySubject, sortGradesRecent } from '@/lib/grades';
import { useGrades, usePeriods } from '@/state/queries';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Sorting = 'recentes' | 'matiere';

/**
 * Onglet « Notes » : chaque note avec sa matière, son titre, sa date et son barème d'origine.
 * On peut changer de période. Les moyennes affichées sont celles que PRONOTE fournit :
 * l'appli n'en calcule aucune elle-même.
 */
export default function GradesScreen() {
  const p = useTheme();
  const periods = usePeriods();
  const [chosenPeriod, setChosenPeriod] = useState<string | null>(null);
  const [sorting, setSorting] = useState<Sorting>('recentes');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [opened, setOpened] = useState<Grade | null>(null);

  const available = periods.data?.available ?? true;
  const periodKey =
    chosenPeriod && periods.data?.periods.some((x) => x.key === chosenPeriod)
      ? chosenPeriod
      : (periods.data?.defaultKey ?? null);
  const period = periods.data?.periods.find((x) => x.key === periodKey);
  const report = useGrades(available ? periodKey : null);

  const recent = useMemo(() => sortGradesRecent(report.data?.grades ?? []), [report.data]);
  const bySubject = useMemo(() => (report.data ? groupGradesBySubject(report.data) : []), [report.data]);

  const refresh = () => Promise.all([periods.reload(), report.reload()]);
  const hasGrades = recent.length > 0;
  const overall = report.data?.overall;
  const classOverall = report.data?.classOverall;

  return (
    <ScreenFrame
      title="Notes"
      onRefresh={refresh}
      toolbar={
        available && period ? (
          <>
            <Pressable
              testID="period-button"
              accessibilityRole="button"
              accessibilityLabel={`Période affichée : ${period.name}. Changer de période.`}
              onPress={() => setPickerOpen(true)}
              style={[styles.period, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
            >
              <Feather name="layers" size={17} color={p.blue} />
              <T v="bodyStrong" style={styles.periodName} numberOfLines={1} testID="period-name">
                {period.name}
              </T>
              <T v="smallStrong" color="blue">
                Changer
              </T>
              <Feather name="chevron-down" size={18} color={p.blue} />
            </Pressable>
            <Segmented<Sorting>
              label="Classement des notes"
              value={sorting}
              onChange={setSorting}
              options={[
                { value: 'recentes', label: 'Les plus récentes' },
                { value: 'matiere', label: 'Par matière' },
              ]}
            />
          </>
        ) : undefined
      }
    >
      {periods.pending ? (
        <LoadingRows count={5} />
      ) : periods.data === undefined && periods.error ? (
        <LoadError kind={periods.error} onRetry={() => void periods.reload()} />
      ) : !available ? (
        <EmptyState
          icon="award"
          title="Pas de notes sur PRONOTE"
          text="Ton établissement n’affiche pas de notes chiffrées dans l’Espace Élèves, ou cet onglet est fermé pour le moment."
        />
      ) : report.pending ? (
        <LoadingRows count={5} />
      ) : report.data === undefined && report.error ? (
        <LoadError kind={report.error} onRetry={() => void report.reload()} />
      ) : (
        <>
          {/* Moyennes générales : seulement si PRONOTE les fournit. */}
          {overall !== undefined ? (
            <View style={[styles.summary, { backgroundColor: p.sheet, borderColor: p.rule }]} testID="overall">
              <View style={styles.summaryMain}>
                <T v="smallStrong" color="inkSoft">
                  Moyenne générale
                </T>
                <View style={styles.summaryValue}>
                  <T v="heroData" testID="overall-value">
                    {formatNumber(overall)}
                  </T>
                  <T v="section" color="inkSoft">
                    /20
                  </T>
                </View>
              </View>
              {classOverall !== undefined ? (
                <View style={[styles.summarySide, { borderLeftColor: p.margin }]}>
                  <T v="smallStrong" color="inkSoft">
                    Classe
                  </T>
                  <T v="section">{formatNumber(classOverall)}</T>
                </View>
              ) : null}
            </View>
          ) : null}

          {!hasGrades ? (
            <View testID="no-grades">
              <EmptyState
                icon="award"
                title="Aucune note sur cette période"
                text="Les notes apparaîtront ici dès que tes professeurs les auront publiées."
              />
            </View>
          ) : sorting === 'recentes' ? (
            <View style={[styles.list, { borderTopColor: p.rule }]} testID="grades-recent">
              {recent.map((grade) => (
                <GradeRow key={grade.id} grade={grade} onPress={() => setOpened(grade)} />
              ))}
            </View>
          ) : (
            <View style={[styles.list, { borderTopColor: p.rule }]} testID="grades-by-subject">
              {bySubject.map((group) => (
                <View key={group.subject}>
                  <MarginRow>
                    <View style={styles.subjectHead}>
                      <View style={styles.subjectName}>
                        <SubjectLabel subject={group.subject} />
                      </View>
                      {group.average?.student !== undefined ? (
                        <View style={styles.average}>
                          <T v="bodyStrong" testID={`average-${group.subject}`}>
                            <T v="caption" color="inkFaint">
                              moyenne{' '}
                            </T>
                            {formatNumber(group.average.student)}
                            <T v="caption" color="inkFaint">
                              {' '}
                              /{formatNumber(group.average.outOf)}
                            </T>
                          </T>
                          {group.average.classAverage !== undefined ? (
                            <T v="caption" color="inkFaint">
                              classe {formatNumber(group.average.classAverage)}
                            </T>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  </MarginRow>
                  {group.grades.map((grade) => (
                    <GradeRow key={grade.id} grade={grade} hideSubject onPress={() => setOpened(grade)} />
                  ))}
                </View>
              ))}
            </View>
          )}

          {hasGrades || overall !== undefined ? (
            <T v="caption" color="inkFaint" style={styles.footnote}>
              Les moyennes viennent de PRONOTE. Si ton établissement ne les publie pas, elles n’apparaissent pas ici.
            </T>
          ) : null}
        </>
      )}

      <Sheet visible={pickerOpen} onClose={() => setPickerOpen(false)} title="Choisir une période">
        <View style={styles.pickerList}>
          {(periods.data?.periods ?? []).map((item) => {
            const selected = item.key === periodKey;
            return (
              <Pressable
                key={item.key}
                testID={`period-${item.key}`}
                accessibilityRole="radio"
                aria-checked={selected}
                onPress={() => {
                  setChosenPeriod(item.key);
                  setPickerOpen(false);
                }}
                style={[
                  styles.pickerItem,
                  { borderColor: selected ? p.blue : p.rule, backgroundColor: selected ? p.blueTint : p.paper },
                ]}
              >
                <T v="bodyStrong" color={selected ? 'blue' : 'ink'} style={styles.periodName}>
                  {item.name}
                </T>
                {item.key === periods.data?.defaultKey ? (
                  <T v="caption" color={selected ? 'blue' : 'inkSoft'}>
                    en cours
                  </T>
                ) : null}
                {selected ? <Feather name="check" size={18} color={p.blue} /> : null}
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      <GradeSheet grade={opened} onClose={() => setOpened(null)} />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  period: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 46,
    borderWidth: 1.5,
    borderRadius: radius.control,
    paddingHorizontal: 12,
  },
  periodName: { flex: 1 },
  summary: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderRadius: radius.sticker,
    overflow: 'hidden',
  },
  summaryMain: { flex: 1, paddingHorizontal: 16, paddingVertical: 12 },
  summaryValue: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  summarySide: { justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12, borderLeftWidth: 2 },
  list: { borderTopWidth: 1 },
  subjectHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  subjectName: { flex: 1 },
  average: { alignItems: 'flex-end' },
  footnote: { paddingHorizontal: 16, paddingTop: 16 },
  pickerList: { gap: 8 },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 50,
    borderWidth: 1.5,
    borderRadius: radius.control,
    paddingHorizontal: 14,
  },
});
