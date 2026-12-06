import Feather from '@expo/vector-icons/Feather';
import { useCallback, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { linkProblemMessage, linkProblemOf, type LinkMethod, type LinkProblem } from '@/data/pronote/errors';
import { finishWithPin, type LoginResult, type PinRequired } from '@/data/pronote/link';
import { completePronoteLogin } from '@/state/session';
import { radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';
import { Button } from './Button';
import { Sheet } from './Sheet';
import { T } from './T';

/**
 * La fin de toute connexion à PRONOTE, quelle que soit la méthode :
 * lancer l'essai, afficher l'erreur éventuelle, demander le code PIN si PRONOTE l'exige,
 * puis enregistrer le compte.
 */
export function useLoginFlow() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<LinkProblem | null>(null);
  const [pinRequest, setPinRequest] = useState<PinRequired['pending'] | null>(null);

  const run = useCallback(async (attempt: () => Promise<LoginResult>) => {
    setBusy(true);
    setProblem(null);
    try {
      const result = await attempt();
      if (result.type === 'pin') {
        setPinRequest(result.pending);
        return;
      }
      await completePronoteLogin(result);
    } catch (error) {
      setProblem(linkProblemOf(error));
    } finally {
      setBusy(false);
    }
  }, []);

  const submitPin = useCallback(
    async (pin: string) => {
      if (!pinRequest) return;
      setBusy(true);
      setProblem(null);
      try {
        const result = await finishWithPin(pinRequest, pin);
        setPinRequest(null);
        await completePronoteLogin(result);
      } catch (error) {
        setProblem(linkProblemOf(error));
      } finally {
        setBusy(false);
      }
    },
    [pinRequest],
  );

  const cancelPin = useCallback(() => {
    setPinRequest(null);
    setProblem(null);
  }, []);

  return { busy, problem, pinRequest, run, submitPin, cancelPin, clearProblem: () => setProblem(null) };
}

/** Encadré rouge qui explique ce qui n'a pas marché et quoi faire. */
export function ProblemBox({ problem, method }: { problem: LinkProblem | null; method?: LinkMethod }) {
  const p = useTheme();
  if (!problem) return null;
  return (
    <View
      testID="login-problem"
      accessibilityRole="alert"
      style={[styles.problem, { backgroundColor: p.marginTint, borderColor: p.margin }]}
    >
      <Feather name="alert-triangle" size={18} color={p.margin} />
      <T v="small" color="ink" style={styles.problemText}>
        {linkProblemMessage(problem, method)}
      </T>
    </View>
  );
}

/**
 * PRONOTE protège certains comptes par un code PIN (double authentification).
 * Le code est envoyé à PRONOTE pour cette connexion, puis oublié : il n'est pas enregistré.
 */
export function PinPrompt({
  visible,
  busy,
  problem,
  onSubmit,
  onCancel,
}: {
  visible: boolean;
  busy: boolean;
  problem: LinkProblem | null;
  onSubmit: (pin: string) => void;
  onCancel: () => void;
}) {
  const p = useTheme();
  const [pin, setPin] = useState('');
  const valid = /^\d{4,}$/.test(pin);

  return (
    <Sheet
      visible={visible}
      onClose={onCancel}
      title="Code PIN de ton compte"
      footer={<Button label="Valider" icon="check" busy={busy} disabled={!valid} onPress={() => onSubmit(pin)} />}
    >
      <View style={styles.pinBody}>
        <T v="body" color="inkSoft">
          PRONOTE demande le code PIN de sécurité que tu as choisi pour ton compte, parce que ce téléphone se
          connecte pour la première fois. Il sert une seule fois et n’est pas enregistré.
        </T>
        <TextInput
          testID="pin-input"
          accessibilityLabel="Code PIN PRONOTE"
          value={pin}
          onChangeText={(text) => setPin(text.replace(/\D/g, ''))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={12}
          autoFocus
          style={[
            styles.pinInput,
            { color: p.ink, borderColor: p.ruleStrong, backgroundColor: p.paper, fontFamily: fonts.bold },
          ]}
          placeholder="••••"
          placeholderTextColor={p.inkFaint}
        />
        <ProblemBox problem={problem} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  problem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderRadius: radius.control,
    padding: 12,
  },
  problemText: { flex: 1 },
  pinBody: { gap: 14 },
  pinInput: {
    borderWidth: 1.5,
    borderRadius: radius.control,
    fontSize: 26,
    letterSpacing: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    textAlign: 'center',
  },
});
