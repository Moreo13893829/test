import Feather from '@expo/vector-icons/Feather';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import type { Homework, HomeworkAttachment } from '@/data/types';
import { formatDayLong, formatDuration, type DayKey } from '@/lib/dates';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { SubjectLabel } from './Bits';
import { Button } from './Button';
import { fullDueLabel } from './HomeworkRow';
import { Sheet } from './Sheet';
import { T } from './T';

interface Props {
  homework: Homework | null;
  done: boolean;
  today: DayKey;
  onToggle: () => void;
  onClose: () => void;
}

/** Ouvre une pièce jointe. Renvoie un message à afficher si ce n'est pas possible. */
async function openAttachment(file: HomeworkAttachment): Promise<string | null> {
  if (!file.url) return 'En mode démo, les pièces jointes sont fictives : il n’y a rien à ouvrir.';
  try {
    await Linking.openURL(file.url);
    return null;
  } catch {
    return 'Cette pièce jointe ne peut pas être ouverte pour le moment. Mets les devoirs à jour, puis réessaie.';
  }
}

/** La consigne complète d'un devoir, avec ses pièces jointes et le bouton « Fait ». */
export function HomeworkSheet({ homework, done, today, onToggle, onClose }: Props) {
  const p = useTheme();
  const [fileMessage, setFileMessage] = useState<string | null>(null);

  const close = () => {
    setFileMessage(null);
    onClose();
  };

  return (
    <Sheet
      visible={homework !== null}
      onClose={close}
      title="Consigne"
      footer={
        homework ? (
          <Button
            testID="homework-sheet-toggle"
            label={done ? 'Fait. Remettre à faire' : 'Marquer comme fait'}
            icon={done ? 'rotate-ccw' : 'check'}
            kind={done ? 'secondary' : 'primary'}
            onPress={onToggle}
          />
        ) : null
      }
    >
      {homework ? (
        <View style={styles.body}>
          <SubjectLabel subject={homework.subject} />
          <T v="smallStrong" color="inkSoft">
            {fullDueLabel(homework.due, today, formatDayLong(homework.due))}
            {homework.minutes ? `, environ ${formatDuration(homework.minutes)} de travail` : ''}
          </T>

          <T v="body" selectable style={styles.text} testID="homework-sheet-text">
            {homework.text || 'Le professeur n’a pas écrit de consigne.'}
          </T>

          {homework.attachments.length > 0 ? (
            <View style={styles.files}>
              <T v="smallStrong" color="inkSoft">
                {homework.attachments.length === 1 ? 'Pièce jointe' : 'Pièces jointes'}
              </T>
              {homework.attachments.map((file, index) => (
                <Pressable
                  key={`${file.name}-${index}`}
                  accessibilityRole="link"
                  accessibilityLabel={`Ouvrir ${file.name}`}
                  onPress={() => void openAttachment(file).then(setFileMessage)}
                  style={[styles.file, { borderColor: p.ruleStrong, backgroundColor: p.paper }]}
                >
                  <Feather name={file.kind === 'link' ? 'link' : 'paperclip'} size={16} color={p.blue} />
                  <T v="bodyStrong" color="blue" style={styles.fileName} numberOfLines={2}>
                    {file.name}
                  </T>
                </Pressable>
              ))}
              {fileMessage ? (
                <T v="small" color="inkSoft" accessibilityRole="alert" testID="attachment-message">
                  {fileMessage}
                </T>
              ) : null}
            </View>
          ) : null}

          <T v="caption" color="inkFaint">
            La coche « Fait » reste sur ce téléphone : rien n’est envoyé à PRONOTE.
          </T>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: 10 },
  text: { marginTop: 4 },
  files: { gap: 8, marginTop: 6 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: radius.control,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  fileName: { flex: 1 },
});
