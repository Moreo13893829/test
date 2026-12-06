import Feather from '@expo/vector-icons/Feather';
import { useNavigation } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, Pressable, StyleSheet, View, type ScrollView } from 'react-native';
import { Button } from '@/components/Button';
import { LessonRow } from '@/components/LessonRow';
import { MarginRow } from '@/components/MarginRow';
import { ScreenFrame } from '@/components/ScreenFrame';
import { Segmented } from '@/components/Segmented';
import { EmptyState, LoadError, LoadingRows } from '@/components/States';
import { T } from '@/components/T';
import { WeekStrip } from '@/components/WeekStrip';
import type { Holiday, Lesson } from '@/data/types';
import {
  addDaysKey, capitalize, formatDayLong, formatWeekRange, mondayOf, relativeDay, toDayKey, weekDayKeys,
  type DayKey,
} from '@/lib/dates';
import { nowMs } from '@/lib/clock';
import { lessonsOfDay } from '@/lib/lessons';
import { useNow } from '@/lib/useNow';
import { useWeekTimetable } from '@/state/queries';
import { useSession } from '@/state/session';
import { useTheme } from '@/theme/useTheme';

type View_ = 'jour' | 'semaine';

function holidayOn(day: DayKey, holidays: Holiday[] | undefined): Holiday | undefined {
  return holidays?.find((h) => h.from <= day && day <= h.to);
}

/** En-tête d'une journée : "Lundi 7 décembre", avec "aujourd'hui" ou "demain" quand c'est le cas. */
function DayHeading({ day, today, onPress }: { day: DayKey; today: DayKey; onPress?: () => void }) {
  const relative = relativeDay(day, today);
  return (
    <MarginRow onPress={onPress} accessibilityLabel={`${formatDayLong(day)}. Afficher cette journée.`} testID={`heading-${day}`}>
      <T v="section" accessibilityRole="header">
        {capitalize(formatDayLong(day))}
      </T>
      {relative ? (
        <T v="caption" color="margin">
          {capitalize(relative)}
        </T>
      ) : null}
    </MarginRow>
  );
}

function DayLessons({ lessons, now }: { lessons: Lesson[]; now: number }) {
  return (
    <>
      {lessons.map((lesson) => (
        <LessonRow key={lesson.id} lesson={lesson} current={!lesson.cancelled && lesson.start <= now && now < lesson.end} />
      ))}
    </>
  );
}

/**
 * Onglet « Emploi du temps ».
 *  - Vue « Jour » : glisser le doigt vers la gauche ou la droite pour changer de jour.
 *  - Vue « Semaine » : toute la semaine à la suite.
 *  - Bouton « Aujourd'hui » (ou un nouvel appui sur l'onglet) pour revenir à aujourd'hui.
 */
export default function TimetableScreen() {
  const p = useTheme();
  const now = useNow();
  const today = toDayKey(now);
  const holidays = useSession((s) => s.account?.holidays);
  const navigation = useNavigation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [selected, setSelected] = useState<DayKey>(today);
  const [view, setView] = useState<View_>('jour');

  const monday = mondayOf(selected);
  const week = useWeekTimetable(monday);
  const lessons = useMemo(() => week.data ?? [], [week.data]);
  const daysWithClass = useMemo(() => new Set(lessons.map((l) => l.day)), [lessons]);

  const select = setSelected;

  // À chaque changement de jour, la liste revient en haut.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [selected]);

  const goToday = useCallback(() => {
    setView('jour');
    setSelected(toDayKey(nowMs()));
  }, []);

  // Un nouvel appui sur l'onglet déjà ouvert ramène à aujourd'hui.
  useEffect(() => {
    const unsubscribe = (navigation as { addListener: (name: string, cb: () => void) => () => void }).addListener(
      'tabPress',
      () => {
        if ((navigation as { isFocused: () => boolean }).isFocused()) goToday();
      },
    );
    return unsubscribe;
  }, [navigation, goToday]);

  // Glisser vers la gauche = jour suivant, vers la droite = jour précédent.
  // En vue « Semaine », le même geste change de semaine.
  const pan = useMemo(() => {
    const step = view === 'jour' ? 1 : 7;
    return PanResponder.create({
      // On ne réagit qu'à un geste franchement horizontal, pour laisser la liste défiler normalement.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: (_, g) => {
        if (g.dx <= -48) select(addDaysKey(selected, step));
        else if (g.dx >= 48) select(addDaysKey(selected, -step));
      },
    });
  }, [view, selected, select]);

  const dayLessons = lessonsOfDay(lessons, selected);
  const holiday = holidayOn(selected, holidays);

  return (
    <View style={styles.root} {...pan.panHandlers}>
      <ScreenFrame
        title="Emploi du temps"
        scrollRef={scrollRef}
        onRefresh={week.reload}
        toolbar={
          <>
            <View style={styles.weekRow}>
              <Pressable
                testID="week-previous"
                accessibilityRole="button"
                accessibilityLabel="Semaine précédente"
                onPress={() => select(addDaysKey(selected, -7))}
                hitSlop={8}
                style={[styles.arrow, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
              >
                <Feather name="chevron-left" size={20} color={p.ink} />
              </Pressable>
              <T v="bodyStrong" style={styles.weekLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} testID="week-label">
                {formatWeekRange(monday)}
              </T>
              <Pressable
                testID="week-next"
                accessibilityRole="button"
                accessibilityLabel="Semaine suivante"
                onPress={() => select(addDaysKey(selected, 7))}
                hitSlop={8}
                style={[styles.arrow, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
              >
                <Feather name="chevron-right" size={20} color={p.ink} />
              </Pressable>
            </View>
            <View style={styles.controls}>
              <View style={styles.segmented}>
                <Segmented<View_>
                  label="Affichage"
                  value={view}
                  onChange={setView}
                  options={[
                    { value: 'jour', label: 'Jour' },
                    { value: 'semaine', label: 'Semaine' },
                  ]}
                />
              </View>
              <Button
                testID="go-today"
                label="Aujourd’hui"
                kind="secondary"
                compact
                icon="corner-up-left"
                disabled={selected === today && view === 'jour'}
                onPress={goToday}
              />
            </View>
            {view === 'jour' ? (
              <WeekStrip monday={monday} selected={selected} today={today} daysWithClass={daysWithClass} onSelect={select} />
            ) : null}
          </>
        }
      >
        {week.pending ? (
          <LoadingRows count={5} />
        ) : week.data === undefined && week.error ? (
          <LoadError kind={week.error} onRetry={() => void week.reload()} />
        ) : view === 'jour' ? (
          <View style={[styles.list, { borderTopColor: p.rule }]} testID="day-view">
            <DayHeading day={selected} today={today} />
            {dayLessons.length > 0 ? (
              <DayLessons lessons={dayLessons} now={now} />
            ) : (
              <View testID="no-class">
                <EmptyState
                  icon="coffee"
                  title="Aucun cours ce jour"
                  text={holiday ? holiday.name : 'Glisse vers la gauche ou la droite pour voir un autre jour.'}
                />
              </View>
            )}
          </View>
        ) : (
          <View style={[styles.list, { borderTopColor: p.rule }]} testID="week-view">
            {weekDayKeys(monday).map((day, index) => {
              const list = lessonsOfDay(lessons, day);
              // Le week-end n'apparaît que s'il y a cours.
              if (list.length === 0 && index >= 5) return null;
              const dayHoliday = holidayOn(day, holidays);
              return (
                <View key={day}>
                  <DayHeading
                    day={day}
                    today={today}
                    onPress={() => {
                      setView('jour');
                      select(day);
                    }}
                  />
                  {list.length > 0 ? (
                    <DayLessons lessons={list} now={now} />
                  ) : (
                    <MarginRow>
                      <T v="body" color="inkSoft">
                        {dayHoliday ? dayHoliday.name : 'Aucun cours'}
                      </T>
                    </MarginRow>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScreenFrame>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekLabel: { flex: 1, textAlign: 'center' },
  arrow: { width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  segmented: { flex: 1 },
  list: { borderTopWidth: 1 },
});
