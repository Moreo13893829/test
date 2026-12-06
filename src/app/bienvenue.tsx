import { router } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { NotebookPage } from '@/components/NotebookPage';
import { T } from '@/components/T';
import { startDemo } from '@/state/session';
import { fonts } from '@/theme/typography';
import { useTheme } from '@/theme/useTheme';

/** Écran d'accueil : se connecter à PRONOTE, ou essayer la démo sans compte. */
export default function WelcomeScreen() {
  const p = useTheme();
  const [startingDemo, setStartingDemo] = useState(false);

  const tryDemo = async () => {
    setStartingDemo(true);
    try {
      await startDemo();
    } finally {
      setStartingDemo(false);
    }
  };

  return (
    <NotebookPage ruled>
      <View style={styles.top}>
        <Image
          source={require('../../assets/icon.png')}
          style={styles.logo}
          accessibilityIgnoresInvertColors
          accessible={false}
        />
        <View style={[styles.nameUnderline, { borderBottomColor: p.margin }]}>
          <T accessibilityRole="header" style={styles.name}>
            Mon Carnet
          </T>
        </View>
        <T v="body" color="inkSoft" style={styles.tagline}>
          Ton prochain cours, ta salle et tes devoirs à rendre, dès que tu ouvres l’appli.
        </T>
      </View>

      <View style={styles.actions}>
        <Button
          testID="connect-button"
          label="Se connecter à PRONOTE"
          icon="log-in"
          onPress={() => router.push('/connexion')}
        />
        <Button
          testID="demo-button"
          label="Essayer la démo"
          icon="eye"
          kind="secondary"
          busy={startingDemo}
          onPress={() => void tryDemo()}
        />
        <T v="small" color="inkSoft">
          La démo montre une semaine de cours fictifs, sans compte et sans connexion.
        </T>
      </View>

      <T v="caption" color="inkFaint" style={styles.footnote}>
        Application non officielle pour les élèves : elle n’est ni éditée ni approuvée par Index Éducation,
        l’éditeur de PRONOTE. « Mon Carnet » est un nom provisoire.
      </T>
    </NotebookPage>
  );
}

const styles = StyleSheet.create({
  top: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-start', paddingVertical: 24 },
  logo: { width: 76, height: 76, borderRadius: 18, marginBottom: 22 },
  nameUnderline: { borderBottomWidth: 4, paddingBottom: 2 },
  name: { fontFamily: fonts.display, fontSize: 44, lineHeight: 50, letterSpacing: -0.6 },
  tagline: { marginTop: 16, maxWidth: 300 },
  actions: { gap: 12, paddingBottom: 20 },
  footnote: { paddingBottom: 4 },
});
