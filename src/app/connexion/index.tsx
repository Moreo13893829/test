import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { AuthTop } from '@/components/AuthTop';
import { Button } from '@/components/Button';
import { NotebookPage } from '@/components/NotebookPage';
import { T } from '@/components/T';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

function Method({
  icon,
  title,
  text,
  action,
  onPress,
  testID,
  primary,
}: {
  icon: ComponentProps<typeof Feather>['name'];
  title: string;
  text: string;
  /** Absent dans un navigateur : la méthode est seulement expliquée. */
  action?: string;
  onPress: () => void;
  testID: string;
  primary?: boolean;
}) {
  const p = useTheme();
  return (
    <View style={[styles.method, { backgroundColor: p.sheet, borderColor: p.rule }]}>
      <View style={styles.methodHead}>
        <Feather name={icon} size={20} color={p.blue} />
        <T v="section" style={styles.methodTitle}>
          {title}
        </T>
      </View>
      <T v="body" color="inkSoft">
        {text}
      </T>
      {action ? (
        <Button testID={testID} label={action} kind={primary ? 'primary' : 'secondary'} onPress={onPress} />
      ) : null}
    </View>
  );
}

/** Choix de la façon de se connecter à PRONOTE. */
export default function ConnectChoiceScreen() {
  const p = useTheme();
  // PRONOTE n'accepte ces connexions que depuis une appli installée, pas depuis une page web.
  const onPhone = Platform.OS !== 'web';
  return (
    <NotebookPage>
      <AuthTop title="Se connecter" />

      {onPhone ? null : (
        <View style={[styles.webNote, { backgroundColor: p.fluo }]} testID="web-note">
          <T v="smallStrong" color={p.onFluo}>
            La connexion à PRONOTE se fait dans l’appli installée sur un téléphone. Dans un navigateur, seule la
            démo fonctionne. Voici les deux façons de se connecter dans l’appli.
          </T>
        </View>
      )}

      <View style={styles.methods}>
        <Method
          primary
          testID="method-qr"
          icon="camera"
          title="Avec un QR code"
          text="Le plus simple, avec ou sans ENT. Ouvre PRONOTE sur un ordinateur, clique sur le bouton QR code en haut de la page et choisis un code à 4 chiffres. Tu scannes ensuite le QR code affiché."
          action={onPhone ? 'Scanner le QR code' : undefined}
          onPress={() => router.push('/connexion/qrcode')}
        />
        <Method
          testID="method-url"
          icon="link"
          title="Avec l’adresse de mon établissement"
          text="Tu te connectes sur la page officielle : celle de ton ENT (EduConnect, ENT de ta région…) si ton établissement en utilise un, sinon celle de PRONOTE."
          action={onPhone ? 'Entrer l’adresse' : undefined}
          onPress={() => router.push('/connexion/portail')}
        />
      </View>

      <View style={[styles.promise, { borderLeftColor: p.green }]}>
        <T v="bodyStrong">Ton mot de passe reste à toi</T>
        <T v="small" color="inkSoft">
          Mon Carnet ne le voit pas et ne l’enregistre pas. PRONOTE lui remet seulement un jeton de connexion, rangé
          dans le stockage sécurisé de ton téléphone et effacé quand tu te déconnectes.
        </T>
      </View>
    </NotebookPage>
  );
}

const styles = StyleSheet.create({
  webNote: { borderRadius: radius.control, padding: 12, marginBottom: 14 },
  methods: { gap: 14 },
  method: { borderWidth: 1, borderRadius: radius.sticker, padding: 16, gap: 10 },
  methodHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  methodTitle: { flex: 1 },
  promise: { borderLeftWidth: 3, paddingLeft: 12, marginTop: 22, gap: 4 },
});
