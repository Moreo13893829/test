import { Pressable, StyleSheet, View } from 'react-native';
import { formatDayLong, fromDayKey, weekDayKeys, type DayKey } from '@/lib/dates';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { T } from './T';

const LETTERS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

interface Props {
  monday: DayKey;
  selected: DayKey;
  today: DayKey;
  /** Les journées où il y a au moins un cours. */
  daysWithClass: Set<DayKey>;
  onSelect: (day: DayKey) => void;
}

/** Les sept jours de la semaine affichée. Un point signale les jours avec cours. */
export function WeekStrip({ monday, selected, today, daysWithClass, onSelect }: Props) {
  const p = useTheme();
  return (
    <View style={styles.row} accessibilityRole="tablist" accessibilityLabel="Jours de la semaine">
      {weekDayKeys(monday).map((day) => {
        const date = fromDayKey(day);
        const isSelected = day === selected;
        const isToday = day === today;
        const hasClass = daysWithClass.has(day);
        const foreground = isSelected ? p.onBlue : p.ink;
        return (
          <Pressable
            key={day}
            testID={`day-${day}`}
            accessibilityRole="tab"
            aria-selected={isSelected}
            accessibilityLabel={`${formatDayLong(day)}${isToday ? ', aujourd’hui' : ''}${hasClass ? '' : ', pas de cours'}`}
            onPress={() => onSelect(day)}
            style={[
              styles.day,
              { borderColor: isSelected ? p.blue : p.rule, backgroundColor: isSelected ? p.blue : p.sheet },
            ]}
          >
            <T v="caption" color={isSelected ? p.onBlue : 'inkSoft'}>
              {LETTERS[date.getDay()]}
            </T>
            <View style={isToday ? [styles.todayMark, { borderBottomColor: isSelected ? p.onBlue : p.margin }] : styles.noMark}>
              <T v="bodyStrong" color={foreground}>
                {date.getDate()}
              </T>
            </View>
            <View
              style={[
                styles.dot,
                { backgroundColor: hasClass ? (isSelected ? p.onBlue : p.blue) : 'transparent' },
              ]}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 5 },
  day: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: radius.control,
    borderWidth: 1.5,
    minHeight: 62,
  },
  todayMark: { borderBottomWidth: 2.5, paddingHorizontal: 2 },
  noMark: { borderBottomWidth: 2.5, borderBottomColor: 'transparent', paddingHorizontal: 2 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 4 },
});
