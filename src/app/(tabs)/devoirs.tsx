import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SubjectLabel } from '@/components/Bits';
import { HomeworkRow } from '@/components/HomeworkRow';
import { HomeworkSheet } from '@/components/HomeworkSheet';
import { MarginRow } from '@/components/MarginRow';
import { ScreenFrame } from '@/components/ScreenFrame';
import { Segmented } from '@/components/Segmented';
import { EmptyState, LoadError, LoadingRows } from '@/components/States';
import { T } from '@/components/T';
import type { Homework } from '@/data/types';
import { capitalize, formatDayLong, relativeDay, toDayKey } from '@/lib/dates';
import { groupHomeworkByDay, groupHomeworkBySubject, isHomeworkDone } from '@/lib/homework';
import { useNow } from '@/lib/useNow';
import { setHomeworkDone, useHomeworkDone } from '@/state/homeworkDone';
import { useHomework } from '@/state/queries';
import { useTheme } from '@/theme/useTheme';

type Sorting = 'date' | 'matiere';

/**
 * Onglet « Devoirs » : tout ce qu'il y a à rendre à partir d'aujourd'hui,
 * rangé par date ou par matière. La case de la marge retient ce qui est fait.
 */
export default function HomeworkScreen() {
  const p = useTheme();
  const now = useNow();
  const today = toDayKey(now);
  const homework = useHomework(today);
  const done = useHomeworkDone((s) => s.done);

  const [sorting, setSorting] = useState<Sorting>('date');
  const [opened, setOpened] = useState<Homework | null>(null);

  const upcoming = useMemo(() => (homework.data ?? []).filter((h) => h.due >= today), [homework.data, today]);
  const groups = useMemo(
    () => (sorting === 'date' ? groupHomeworkByDay(upcoming) : groupHomeworkBySubject(upcoming)),
    [sorting, upcoming],
  );

  const remaining = upcoming.filter((h) => !isHomeworkDone(h, done)).length;
  const summary =
    homework.data === undefined
      ? undefined
      : upcoming.length === 0
        ? undefined
        : remaining === 0
          ? 'Tout est fait.'
          : remaining === 1
            ? '1 devoir à faire.'
            : `${remaining} devoirs à faire.`;

  const toggle = (h: Homework) => setHomeworkDone(h.id, !isHomeworkDone(h, done));

  return (
    <ScreenFrame
      title="Devoirs"
      onRefresh={homework.reload}
      note={
        summary ? (
          <T v="body" color="inkSoft" testID="homework-summary">
            {summary}
          </T>
        ) : undefined
      }
      toolbar={
        <Segmented<Sorting>
          label="Classement des devoirs"
          value={sorting}
          onChange={setSorting}
          options={[
            { value: 'date', label: 'Par date' },
            { value: 'matiere', label: 'Par matière' },
          ]}
        />
      }
    >
      {homework.pending ? (
        <LoadingRows count={5} />
      ) : homework.data === undefined && homework.error ? (
        <LoadError kind={homework.error} onRetry={() => void homework.reload()} />
      ) : upcoming.length === 0 ? (
        <EmptyState
          icon="check-circle"
          title="Aucun devoir à venir"
          text="Rien à rendre dans les cinq prochaines semaines. Tire vers le bas pour vérifier."
        />
      ) : (
        <View style={[styles.list, { borderTopColor: p.rule }]}>
          {groups.map((group) => {
            const relative = sorting === 'date' ? relativeDay(group.key, today) : null;
            return (
              <View key={group.key} testID={`group-${group.key}`}>
                <MarginRow>
                  {sorting === 'date' ? (
                    <>
                      <T v="section" accessibilityRole="header">
                        {capitalize(relative ?? formatDayLong(group.key))}
                      </T>
                      {relative ? (
                        <T v="caption" color="inkSoft">
                          {capitalize(formatDayLong(group.key))}
                        </T>
                      ) : null}
                    </>
                  ) : (
                    <SubjectLabel subject={group.key} />
                  )}
                </MarginRow>
                {group.items.map((h) => (
                  <HomeworkRow
                    key={h.id}
                    homework={h}
                    done={isHomeworkDone(h, done)}
                    today={today}
                    showDate={sorting === 'matiere'}
                    onToggle={() => toggle(h)}
                    onOpen={() => setOpened(h)}
                  />
                ))}
              </View>
            );
          })}
        </View>
      )}

      <HomeworkSheet
        homework={opened}
        done={opened ? isHomeworkDone(opened, done) : false}
        today={today}
        onToggle={() => opened && toggle(opened)}
        onClose={() => setOpened(null)}
      />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 1 },
});
