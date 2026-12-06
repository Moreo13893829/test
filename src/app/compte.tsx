import Feather from '@expo/vector-icons/Feather';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge } from '@/components/Bits';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { T } from '@/components/T';
import {
  DEMO_MOMENTS, setDemoMoment, setDemoNoHomeworkTomorrow, setDemoOffline, useDemoOptions, type DemoMomentId,
} from '@/state/demoOptions';
import { signOut, useSession } from '@/state/session';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const LINK_LABEL = {
  online: 'Connecté à PRONOTE',
  connecting: 'Connexion à PRONOTE…',
  offline: 'Hors connexion pour le moment',
  expired: 'Connexion expirée : il faut se reconnecter',
} as const;

function Block({ title, children }: { title: string; children: ReactNode }) {
  const p = useTheme();
  return (
    <View style={styles.block}>
      <T v="section" accessibilityRole="header">
        {title}
      </T>
      <View style={[styles.card, { backgroundColor: p.sheet, borderColor: p.rule }]}>{children}</View>
    </View>
  );
}

function ToggleRow({
  label,
  hint,
  value,
  onChange,
  testID,
}: {
  label: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
  testID: string;
}) {
  const p = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: p.rule }]}>
      <View style={styles.rowText}>
        <T v="bodyStrong">{label}</T>
        <T v="small" color="inkSoft">
          {hint}
        </T>
      </View>
      <Switch
        testID={testID}
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ false: p.ruleStrong, true: p.blue }}
        thumbColor={p.scheme === 'dark' ? p.ink : '#FFFFFF'}
      />
    </View>
  );
}

/** Écran « Compte » : qui est connecté, les réglages de la démo, et la déconnexion. */
export default function AccountScreen() {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const status = useSession((s) => s.status);
  const account = useSession((s) => s.account);
  const link = useSession((s) => s.link);
  const demo = useDemoOptions();
  const [leaving, setLeaving] = useState(false);

  const isDemo = status === 'demo';

  const [confirming, setConfirming] = useState(false);

  const leave = async () => {
    setLeaving(true);
    try {
      await signOut();
    } finally {
      setLeaving(false);
      setConfirming(false);
    }
  };

  const pickMoment = (id: DemoMomentId | null) => void setDemoMoment(id);

  return (
    <View style={[styles.root, { backgroundColor: p.paper, paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Pressable
          testID="account-back"
          accessibilityRole="button"
          accessibilityLabel="Retour"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          hitSlop={10}
          style={[styles.back, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
        >
          <Feather name="arrow-left" size={20} color={p.ink} />
        </Pressable>
        <View style={[styles.titleUnderline, { borderBottomColor: p.margin }]}>
          <T v="title" accessibilityRole="header">
            Compte
          </T>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}>
        <View style={[styles.card, styles.identity, { backgroundColor: p.sheet, borderColor: p.rule }]}>
          <View style={[styles.identityLine, { backgroundColor: p.margin }]} />
          <View style={styles.identityText}>
            <T v="section" testID="account-name">
              {account?.name ?? 'Élève'}
            </T>
            <T v="body" color="inkSoft">
              {[account?.className, account?.school].filter(Boolean).join(', ') || 'Compte élève'}
            </T>
            <View style={styles.identityBadge}>
              {isDemo ? (
                <Badge tone="changed" icon="eye" label="Mode démo : données fictives" />
              ) : (
                <Badge
                  tone={link === 'expired' ? 'cancelled' : link === 'online' ? 'done' : 'plain'}
                  label={link ? LINK_LABEL[link] : 'PRONOTE'}
                />
              )}
            </View>
            {!isDemo && account?.host ? (
              <T v="caption" color="inkFaint">
                {account.host}
              </T>
            ) : null}
          </View>
        </View>

        {isDemo ? (
          <>
            <Block title="Tester des situations">
              <ToggleRow
                testID="demo-offline"
                label="Perte de connexion"
                hint="Les mises à jour échouent : l’appli garde les dernières données et l’indique."
                value={demo.offline}
                onChange={setDemoOffline}
              />
              <ToggleRow
                testID="demo-no-homework"
                label="Aucun devoir pour demain"
                hint="Retire les devoirs du prochain jour de classe."
                value={demo.noHomeworkTomorrow}
                onChange={(value) => void setDemoNoHomeworkTomorrow(value)}
              />
            </Block>

            <Block title="Moment simulé">
              <T v="small" color="inkSoft" style={styles.blockHint}>
                Pour voir l’onglet « Aujourd’hui » à différents moments de la semaine.
              </T>
              {[{ id: null, label: 'Heure réelle', hint: 'la date et l’heure du téléphone' }, ...DEMO_MOMENTS].map((moment) => {
                const selected = demo.moment === moment.id;
                return (
                  <Pressable
                    key={moment.id ?? 'real'}
                    testID={`moment-${moment.id ?? 'real'}`}
                    accessibilityRole="radio"
                    aria-checked={selected}
                    onPress={() => pickMoment(moment.id)}
                    style={[styles.row, { borderBottomColor: p.rule }]}
                  >
                    <View
                      style={[
                        styles.radio,
                        { borderColor: selected ? p.blue : p.inkFaint, backgroundColor: selected ? p.blue : 'transparent' },
                      ]}
                    >
                      {selected ? <View style={[styles.radioDot, { backgroundColor: p.onBlue }]} /> : null}
                    </View>
                    <View style={styles.rowText}>
                      <T v="bodyStrong">{moment.label}</T>
                      <T v="small" color="inkSoft">
                        {moment.hint}
                      </T>
                    </View>
                  </Pressable>
                );
              })}
            </Block>
          </>
        ) : null}

        <Block title="Sur ce téléphone">
          <View style={styles.paragraphs}>
            {isDemo ? (
              <T v="body" color="inkSoft">
                La démo n’utilise aucun compte et ne contacte aucun serveur. Seules tes coches « Fait » sont
                enregistrées, pour que tu les retrouves en rouvrant l’appli.
              </T>
            ) : (
              <>
                <T v="body" color="inkSoft">
                  Ton mot de passe n’est jamais enregistré. L’appli garde un jeton de connexion fourni par PRONOTE,
                  dans le stockage sécurisé du téléphone.
                </T>
                <T v="body" color="inkSoft">
                  Les dernières données reçues et tes coches « Fait » sont gardées sur ce téléphone, pour l’affichage
                  hors connexion. Rien n’est envoyé ailleurs qu’à PRONOTE.
                </T>
              </>
            )}
          </View>
        </Block>

        <Button
          testID="sign-out"
          kind="danger"
          icon="log-out"
          busy={leaving}
          label={isDemo ? 'Quitter la démo' : 'Se déconnecter'}
          onPress={() => setConfirming(true)}
          style={styles.leave}
        />
        <T v="caption" color="inkFaint" style={styles.leaveHint}>
          {isDemo
            ? 'Tu reviendras à l’écran d’accueil, pour te connecter à PRONOTE ou relancer la démo.'
            : 'Toutes les données du compte seront effacées de ce téléphone.'}
        </T>

        <View style={styles.about}>
          <T v="caption" color="inkFaint">
            Mon Carnet {Constants.expoConfig?.version ?? ''}, application non officielle. Elle n’est ni éditée ni
            approuvée par Index Éducation, l’éditeur de PRONOTE.
          </T>
        </View>
      </ScrollView>

      {/* Dernière vérification avant d'effacer : on ne peut pas revenir en arrière. */}
      <Sheet
        visible={confirming}
        onClose={() => setConfirming(false)}
        title={isDemo ? 'Quitter la démo ?' : 'Se déconnecter ?'}
        footer={
          <View style={styles.confirmButtons}>
            <Button
              testID="sign-out-confirm"
              kind="danger"
              icon="log-out"
              busy={leaving}
              label={isDemo ? 'Quitter la démo' : 'Se déconnecter'}
              onPress={() => void leave()}
            />
            <Button testID="sign-out-cancel" kind="quiet" label="Annuler" onPress={() => setConfirming(false)} />
          </View>
        }
      >
        <T v="body" color="inkSoft">
          {isDemo
            ? 'Les devoirs cochés dans la démo seront effacés.'
            : 'Le jeton de connexion, les données enregistrées et les devoirs cochés seront effacés de ce téléphone.'}
        </T>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12 },
  back: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  titleUnderline: { borderBottomWidth: 3, paddingBottom: 1 },
  content: { paddingHorizontal: 16, paddingTop: 6, gap: 22 },
  card: { borderWidth: 1, borderRadius: radius.sticker, overflow: 'hidden' },
  identity: { flexDirection: 'row' },
  identityLine: { width: 2, marginLeft: 22 },
  identityText: { flex: 1, paddingVertical: 16, paddingHorizontal: 14, gap: 3 },
  identityBadge: { marginTop: 8, marginBottom: 2 },
  block: { gap: 10 },
  blockHint: { paddingHorizontal: 14, paddingTop: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  rowText: { flex: 1, gap: 1 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 8, height: 8, borderRadius: 4 },
  paragraphs: { padding: 14, gap: 10 },
  leave: { alignSelf: 'stretch' },
  confirmButtons: { gap: 6 },
  leaveHint: { marginTop: -12 },
  about: { marginTop: 4 },
});
