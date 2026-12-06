import Feather from '@expo/vector-icons/Feather';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Crypto from 'expo-crypto';
import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, TextInput, View } from 'react-native';
import { AuthTop } from '@/components/AuthTop';
import { Button } from '@/components/Button';
import { PinPrompt, ProblemBox, useLoginFlow } from '@/components/LoginFlow';
import { NotebookPage } from '@/components/NotebookPage';
import { T } from '@/components/T';
import { linkProblemOf, type LinkProblem } from '@/data/pronote/errors';
import { loginWithQrCode } from '@/data/pronote/link';
import { parseQrCode } from '@/data/pronote/parse';
import { radius } from '@/theme/tokens';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

/**
 * Connexion avec le QR code de PRONOTE.
 *
 *  1. Dans PRONOTE (sur un ordinateur) : bouton QR code, puis un code à 4 chiffres au choix.
 *  2. Ici : on scanne le QR code, on tape le même code à 4 chiffres.
 *
 * C'est la méthode prévue par PRONOTE pour configurer une application mobile.
 * Elle fonctionne aussi quand l'établissement passe par un ENT.
 */
export default function QrCodeScreen() {
  const p = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [qrText, setQrText] = useState<string | null>(null);
  const [scanProblem, setScanProblem] = useState<LinkProblem | null>(null);
  const [code, setCode] = useState('');
  // Identifiant de ce téléphone pour PRONOTE : créé une fois, gardé ensuite avec le jeton.
  const [deviceUUID] = useState(() => Crypto.randomUUID());
  const lastScan = useRef(0);
  const flow = useLoginFlow();

  const onScan = ({ data }: { data: string }) => {
    // L'appareil photo lit le même code plusieurs fois par seconde : on en traite un toutes les 2 s.
    if (qrText || Date.now() - lastScan.current < 2000) return;
    lastScan.current = Date.now();
    try {
      parseQrCode(data);
      setQrText(data);
      setScanProblem(null);
    } catch (error) {
      setScanProblem(linkProblemOf(error));
    }
  };

  const restart = () => {
    setQrText(null);
    setCode('');
    setScanProblem(null);
    flow.clearProblem();
  };

  const connect = () => {
    if (!qrText) return;
    void flow.run(() => loginWithQrCode(qrText, code, deviceUUID));
  };

  const codeValid = /^\d{4}$/.test(code);

  return (
    <NotebookPage>
      <AuthTop title="QR code" />

      {Platform.OS === 'web' ? (
        <T v="body" color="inkSoft">
          Le scanner fonctionne dans l’appli installée sur un téléphone. Ouvre Mon Carnet sur ton téléphone pour
          scanner le QR code de PRONOTE.
        </T>
      ) : qrText ? (
        <View style={styles.step}>
          <View style={[styles.read, { backgroundColor: p.greenTint }]}>
            <Feather name="check-circle" size={20} color={p.green} />
            <T v="bodyStrong" color="green" style={styles.readText}>
              QR code lu
            </T>
          </View>
          <T v="body" color="inkSoft">
            Tape maintenant le code à 4 chiffres que tu as choisi dans PRONOTE juste avant d’afficher le QR code.
          </T>
          <TextInput
            testID="qr-code-input"
            accessibilityLabel="Code à 4 chiffres"
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            autoFocus
            style={[
              styles.codeInput,
              { color: p.ink, borderColor: p.ruleStrong, backgroundColor: p.sheet, fontFamily: fonts.bold },
            ]}
            placeholder="0000"
            placeholderTextColor={p.inkFaint}
          />
          <ProblemBox problem={flow.pinRequest ? null : flow.problem} />
          <Button label="Se connecter" icon="log-in" busy={flow.busy} disabled={!codeValid} onPress={connect} />
          <Button label="Scanner un autre QR code" kind="quiet" onPress={restart} />
        </View>
      ) : !permission ? null : !permission.granted ? (
        <View style={styles.step}>
          <T v="body" color="inkSoft">
            Pour scanner le QR code, Mon Carnet a besoin de l’appareil photo. Il ne sert à rien d’autre : aucune
            photo n’est prise ni enregistrée.
          </T>
          {permission.canAskAgain ? (
            <Button label="Autoriser l’appareil photo" icon="camera" onPress={() => void requestPermission()} />
          ) : (
            <>
              <T v="body" color="inkSoft">
                L’accès a été refusé. Autorise l’appareil photo dans les réglages du téléphone, puis reviens ici.
              </T>
              <Button label="Ouvrir les réglages" icon="settings" onPress={() => void Linking.openSettings()} />
            </>
          )}
        </View>
      ) : (
        <View style={styles.step}>
          <T v="body" color="inkSoft">
            Vise le QR code affiché par PRONOTE sur l’ordinateur.
          </T>
          <View style={[styles.camera, { borderColor: p.ruleStrong, backgroundColor: p.sheetAlt }]}>
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={onScan}
            />
          </View>
          <ProblemBox problem={scanProblem} />
          <View style={[styles.help, { borderLeftColor: p.blue }]}>
            <T v="smallStrong">Où trouver le QR code ?</T>
            <T v="small" color="inkSoft">
              Sur un ordinateur, connecte-toi à PRONOTE comme d’habitude (par ton ENT si besoin). En haut de la
              page, à côté de ton nom, clique sur le bouton QR code, choisis un code à 4 chiffres et valide. Le QR
              code reste valable quelques minutes.
            </T>
          </View>
        </View>
      )}

      <PinPrompt
        visible={flow.pinRequest !== null}
        busy={flow.busy}
        problem={flow.problem}
        onSubmit={(pin) => void flow.submitPin(pin)}
        onCancel={flow.cancelPin}
      />
    </NotebookPage>
  );
}

const styles = StyleSheet.create({
  step: { gap: 14 },
  camera: { aspectRatio: 1, borderRadius: radius.sticker, borderWidth: 2, overflow: 'hidden' },
  read: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.control, padding: 12 },
  readText: { flex: 1 },
  codeInput: {
    borderWidth: 1.5,
    borderRadius: radius.control,
    fontSize: 30,
    letterSpacing: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    textAlign: 'center',
  },
  help: { borderLeftWidth: 3, paddingLeft: 12, gap: 4 },
});
