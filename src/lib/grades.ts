import type { Grade, GradeMark, GradesReport, SubjectAverage } from '@/data/types';
import { formatNumber } from './format';

/** "15,5" pour une note chiffrée, "Abs" pour une absence, etc. */
export function formatMark(mark: GradeMark): string {
  return mark.type === 'value' ? formatNumber(mark.value) : mark.short;
}

/** Les notes de la plus récente à la plus ancienne. */
export function sortGradesRecent(grades: Grade[]): Grade[] {
  return [...grades].sort((a, b) => b.day.localeCompare(a.day) || a.subject.localeCompare(b.subject, 'fr'));
}

export function latestGrade(grades: Grade[]): Grade | undefined {
  return sortGradesRecent(grades)[0];
}

export interface SubjectGrades {
  subject: string;
  average?: SubjectAverage;
  grades: Grade[];
}

/** Les notes rangées par matière, avec la moyenne de la matière quand PRONOTE la fournit. */
export function groupGradesBySubject(report: GradesReport): SubjectGrades[] {
  const groups = new Map<string, SubjectGrades>();
  for (const average of report.subjects) {
    groups.set(average.subject, { subject: average.subject, average, grades: [] });
  }
  for (const grade of sortGradesRecent(report.grades)) {
    let group = groups.get(grade.subject);
    if (!group) {
      group = { subject: grade.subject, grades: [] };
      groups.set(grade.subject, group);
    }
    group.grades.push(grade);
  }
  return [...groups.values()]
    .filter((g) => g.grades.length > 0 || g.average?.student !== undefined)
    .sort((a, b) => a.subject.localeCompare(b.subject, 'fr'));
}
