import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { AuthTop } from '@/components/AuthTop';
import { Button } from '@/components/Button';
import { ProblemBox } from '@/components/LoginFlow';
import { NotebookPage } from '@/components/NotebookPage';
import { T } from '@/components/T';
import { linkProblemOf, type LinkProblem } from '@/data/pronote/errors';
import { checkPortal, type PortalInfo } from '@/data/pronote/link';
import { normalizePortalUrl } from '@/data/pronote/parse';
import { radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

/**
 * Connexion avec l'adresse du portail PRONOTE de l'établissement.
 * L'appli vérifie l'adresse (information publique), puis ouvre la page de connexion officielle.
 */
export default function PortalScreen() {
  const p = useTheme();
  const [address, setAddress] = useState('');
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState<LinkProblem | null>(null);
  const [portal, setPortal] = useState<PortalInfo | null>(null);
  /** Adresse valide mais non vérifiée : on laisse quand même essayer la page de connexion. */
  const [unverifiedUrl, setUnverifiedUrl] = useState<string | null>(null);

  const check = async () => {
    setChecking(true);
    setProblem(null);
    setPortal(null);
    setUnverifiedUrl(null);
    try {
      setPortal(await checkPortal(address));
    } catch (error) {
      const found = linkProblemOf(error);
      setProblem(found);
      if (found !== 'bad-url') {
        try {
          setUnverifiedUrl(normalizePortalUrl(address));
        } catch {
          setUnverifiedUrl(null);
        }
      }
    } finally {
      setChecking(false);
    }
  };

  const open = (url: string) => router.push({ pathname: '/connexion/page', params: { url } });

  return (
    <NotebookPage>
      <AuthTop title="Mon établissement" />

      <View style={styles.step}>
        <T v="body" color="inkSoft">
          Colle ou tape l’adresse de la page PRONOTE de ton établissement. Tu la trouves dans la barre d’adresse
          quand tu ouvres PRONOTE dans un navigateur.
        </T>
        <TextInput
          testID="portal-input"
          accessibilityLabel="Adresse du portail PRONOTE"
          value={address}
          onChangeText={(text) => {
            setAddress(text);
            setPortal(null);
            setProblem(null);
            setUnverifiedUrl(null);
          }}
          onSubmitEditing={() => void check()}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          placeholder="https://0123456a.index-education.net/pronote/"
          placeholderTextColor={p.inkFaint}
          style={[
            styles.input,
            { color: p.ink, borderColor: p.ruleStrong, backgroundColor: p.sheet, fontFamily: fonts.regular },
          ]}
        />
        <Button
          testID="portal-check"
          label="Vérifier l’adresse"
          icon="search"
          busy={checking}
          disabled={address.trim().length < 4}
          onPress={() => void check()}
        />

        <ProblemBox problem={problem} />
        {problem && unverifiedUrl ? (
          <Button label="Ouvrir quand même la page de connexion" kind="quiet" onPress={() => open(unverifiedUrl)} />
        ) : null}

        {portal ? (
          <View style={[styles.found, { backgroundColor: p.sheet, borderColor: p.rule }]} testID="portal-found">
            <View style={styles.foundHead}>
              <Feather name="check-circle" size={20} color={p.green} />
              <T v="section" style={styles.foundName}>
                {portal.school || 'Établissement trouvé'}
              </T>
            </View>
            <T v="body" color="inkSoft">
              {portal.usesEnt
                ? `Cet établissement passe par un ENT${portal.entHost ? ` (${portal.entHost})` : ''}. Tu vas te connecter sur la page de l’ENT, comme d’habitude.`
                : 'Cet établissement utilise la connexion PRONOTE directe. Tu vas te connecter sur la page de PRONOTE.'}
            </T>
            {!portal.hasStudentSpace ? (
              <T v="small" color="margin">
                L’Espace Élèves ne semble pas ouvert sur ce PRONOTE. La connexion risque d’échouer.
              </T>
            ) : null}
            <Button testID="portal-open" label="Ouvrir la page de connexion" icon="log-in" onPress={() => open(portal.url)} />
          </View>
        ) : null}

        <View style={[styles.help, { borderLeftColor: p.blue }]}>
          <T v="smallStrong">À quoi ressemble cette adresse ?</T>
          <T v="small" color="inkSoft">
            Le plus souvent : https://, puis un code de 7 chiffres et une lettre, puis
            .index-education.net/pronote/. Cette adresse est publique : ce n’est pas un identifiant.
          </T>
        </View>
      </View>
    </NotebookPage>
  );
}

const styles = StyleSheet.create({
  step: { gap: 14 },
  input: {
    borderWidth: 1.5,
    borderRadius: radius.control,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  found: { borderWidth: 1, borderRadius: radius.sticker, padding: 16, gap: 10 },
  foundHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  foundName: { flex: 1 },
  help: { borderLeftWidth: 3, paddingLeft: 12, gap: 4 },
});
