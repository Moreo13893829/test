import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Badge, SectionTitle } from '@/components/Bits';
import { GradeRow, GradeSheet } from '@/components/GradeRow';
import { HomeworkRow } from '@/components/HomeworkRow';
import { HomeworkSheet } from '@/components/HomeworkSheet';
import { LessonRow } from '@/components/LessonRow';
import { NextLessonCard } from '@/components/NextLessonCard';
import { ScreenFrame } from '@/components/ScreenFrame';
import { EmptyState, LoadError, LoadingRows } from '@/components/States';
import { T } from '@/components/T';
import type { Grade, Homework } from '@/data/types';
import {
  addDaysKey, capitalize, dayAfterPour, formatDayLong, formatTime, relativeDay, toDayKey, WEEKDAYS, fromDayKey,
} from '@/lib/dates';
import { isHomeworkDone } from '@/lib/homework';
import { useNow } from '@/lib/useNow';
import { setHomeworkDone, useHomeworkDone } from '@/state/homeworkDone';
import { useHomework, useLatestGrade, useUpcoming } from '@/state/queries';
import { useSession } from '@/state/session';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Petit lien à droite d'un titre de section. */
function SeeAll({ label, to }: { label: string; to: '/emploi-du-temps' | '/devoirs' | '/notes' }) {
  return (
    <Pressable accessibilityRole="link" onPress={() => router.navigate(to)} hitSlop={10}>
      <T v="smallStrong" color="blue" style={styles.link}>
        {label}
      </T>
    </Pressable>
  );
}

/**
 * Onglet « Aujourd'hui » : ce qu'il faut savoir en ouvrant l'appli le matin.
 * Le prochain cours en grand (matière, heure, salle), la suite de la journée,
 * les devoirs pour le prochain jour de classe et la dernière note.
 */
export default function TodayScreen() {
  const p = useTheme();
  const now = useNow();
  const today = toDayKey(now);
  const account = useSession((s) => s.account);

  const upcoming = useUpcoming(now);
  const homework = useHomework(today);
  const latest = useLatestGrade();
  const done = useHomeworkDone((s) => s.done);

  const [openedHomework, setOpenedHomework] = useState<Homework | null>(null);
  const [openedGrade, setOpenedGrade] = useState<Grade | null>(null);

  const { model } = upcoming;
  const hero = model.hero;

  // « Demain » = le prochain jour où il y a vraiment cours (lundi, si on est vendredi).
  const targetDay = upcoming.nextDay ?? addDaysKey(today, 1);
  const allHomework = homework.data ?? [];
  const dueToday = allHomework.filter((h) => h.due === today);
  const dueNext = allHomework.filter((h) => h.due === targetDay);
  const showDueToday = dueToday.length > 0 && (model.heroIsToday || !!model.current);
  const targetWords = dayAfterPour(targetDay, today);

  const firstName = account?.name.split(' ')[0];
  const statusLine = model.current
    ? `En ce moment : ${model.current.subject}${model.current.room ? `, salle ${model.current.room}` : ''}, jusqu’à ${formatTime(model.current.end)}.`
    : !upcoming.hasData
      ? undefined
      : model.noClassToday
        ? 'Pas de cours aujourd’hui.'
        : model.dayFinished
          ? 'Journée terminée.'
          : firstName
            ? `Bonjour ${firstName}.`
            : undefined;

  const restTitle = !hero
    ? ''
    : model.heroIsToday
      ? 'Ensuite aujourd’hui'
      : `Ensuite ${relativeDay(hero.day, today) ?? WEEKDAYS[fromDayKey(hero.day).getDay()]}`;

  const refresh = useCallback(
    () => Promise.all([upcoming.reload(), homework.reload(), latest.reload()]),
    [upcoming, homework, latest],
  );

  const toggle = (h: Homework) => setHomeworkDone(h.id, !isHomeworkDone(h, done));

  const homeworkList = (items: Homework[]) =>
    items.map((h) => (
      <HomeworkRow
        key={h.id}
        homework={h}
        done={isHomeworkDone(h, done)}
        today={today}
        onToggle={() => toggle(h)}
        onOpen={() => setOpenedHomework(h)}
      />
    ));

  return (
    <ScreenFrame
      title="Aujourd’hui"
      onRefresh={refresh}
      note={
        <View>
          <T v="bodyStrong" color="inkSoft" testID="today-date">
            {capitalize(formatDayLong(today))}
          </T>
          {statusLine ? (
            <T v="body" color="inkSoft" testID="today-status">
              {statusLine}
            </T>
          ) : null}
        </View>
      }
    >
      {/* ---------- Le prochain cours ---------- */}
      {hero ? (
        <NextLessonCard lesson={hero} now={now} duringClass={!!model.current} />
      ) : upcoming.pending ? (
        <View
          style={[styles.heroPlaceholder, { backgroundColor: p.sheetAlt }]}
          accessibilityRole="progressbar"
          accessibilityLabel="Chargement du prochain cours"
        />
      ) : !upcoming.hasData && upcoming.error ? (
        <LoadError kind={upcoming.error} onRetry={() => void upcoming.reload()} />
      ) : (
        <EmptyState
          icon="sun"
          title="Aucun cours à venir"
          text="Rien n’est prévu dans l’emploi du temps des quatre prochaines semaines."
        />
      )}

      {model.cancelledBefore.length > 0 ? (
        <View style={styles.notices}>
          {model.cancelledBefore.map((lesson) => (
            <View key={lesson.id} style={styles.notice} testID="cancelled-notice">
              <Badge tone="cancelled" icon="x" label="Annulé" />
              <T v="small" color="inkSoft" style={styles.noticeText}>
                {lesson.subject} de {formatTime(lesson.start)}
                {lesson.day === today ? '' : ` ${relativeDay(lesson.day, today) ?? WEEKDAYS[fromDayKey(lesson.day).getDay()]}`}
                {lesson.status && !/^cours annul/i.test(lesson.status) ? ` (${lesson.status.toLowerCase()})` : ''}
              </T>
            </View>
          ))}
        </View>
      ) : null}

      {/* ---------- La suite de la journée ---------- */}
      {hero && model.rest.length > 0 ? (
        <>
          <SectionTitle right={<SeeAll label="Emploi du temps" to="/emploi-du-temps" />}>{restTitle}</SectionTitle>
          <View style={[styles.list, { borderTopColor: p.rule }]}>
            {model.rest.map((lesson) => (
              <LessonRow key={lesson.id} lesson={lesson} compact />
            ))}
          </View>
        </>
      ) : null}

      {/* ---------- Les devoirs ---------- */}
      {showDueToday ? (
        <>
          <SectionTitle>À rendre aujourd’hui</SectionTitle>
          <View style={[styles.list, { borderTopColor: p.rule }]}>{homeworkList(dueToday)}</View>
        </>
      ) : null}

      <SectionTitle right={<SeeAll label="Tous les devoirs" to="/devoirs" />}>
        {`Devoirs pour ${targetWords}`}
      </SectionTitle>
      {homework.pending ? (
        <LoadingRows count={2} />
      ) : homework.data === undefined && homework.error ? (
        <LoadError kind={homework.error} onRetry={() => void homework.reload()} />
      ) : dueNext.length === 0 ? (
        <View testID="no-homework">
          <EmptyState compact icon="check-circle" title={`Aucun devoir pour ${targetWords}`} />
        </View>
      ) : (
        <View style={[styles.list, { borderTopColor: p.rule }]}>{homeworkList(dueNext)}</View>
      )}

      {/* ---------- La dernière note ---------- */}
      {latest.available ? (
        <>
          <SectionTitle right={<SeeAll label="Toutes les notes" to="/notes" />}>Dernière note</SectionTitle>
          {latest.grade ? (
            <View style={[styles.list, { borderTopColor: p.rule }]}>
              <GradeRow grade={latest.grade} onPress={() => setOpenedGrade(latest.grade ?? null)} />
            </View>
          ) : latest.pending ? (
            <LoadingRows count={1} />
          ) : latest.error ? (
            <LoadError kind={latest.error} onRetry={() => void latest.reload()} />
          ) : (
            <EmptyState compact icon="award" title="Aucune note pour l’instant" />
          )}
        </>
      ) : null}

      <HomeworkSheet
        homework={openedHomework}
        done={openedHomework ? isHomeworkDone(openedHomework, done) : false}
        today={today}
        onToggle={() => openedHomework && toggle(openedHomework)}
        onClose={() => setOpenedHomework(null)}
      />
      <GradeSheet grade={openedGrade} onClose={() => setOpenedGrade(null)} />
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline' },
  heroPlaceholder: { marginHorizontal: 16, height: 236, borderRadius: radius.cover },
  notices: { paddingHorizontal: 16, paddingTop: 12, gap: 6 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  noticeText: { flex: 1 },
  list: { borderTopWidth: 1 },
});
