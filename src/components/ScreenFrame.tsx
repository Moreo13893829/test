import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useCallback, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/useTheme';
import { StatusBanners } from './StatusBanners';
import { T } from './T';

interface Props {
  title: string;
  /** Petite phrase sous le titre. */
  note?: ReactNode;
  /** Commandes fixes sous le titre (choix de vue, semaine…). */
  toolbar?: ReactNode;
  children: ReactNode;
  /** Tirer vers le bas pour mettre à jour. */
  onRefresh?: () => Promise<unknown>;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
}

/** Bouton rond qui ouvre l'écran « Compte ». */
export function AccountButton() {
  const p = useTheme();
  return (
    <Pressable
      testID="account-button"
      accessibilityRole="button"
      accessibilityLabel="Compte et réglages"
      onPress={() => router.push('/compte')}
      hitSlop={8}
      style={[styles.account, { borderColor: p.ruleStrong, backgroundColor: p.sheet }]}
    >
      <Feather name="user" size={19} color={p.ink} />
    </Pressable>
  );
}

/**
 * Le cadre commun des quatre onglets : bandeaux, titre souligné en rouge
 * (comme un titre de leçon tracé à la règle), puis le contenu qui défile.
 */
export function ScreenFrame({ title, note, toolbar, children, onRefresh, scrollRef }: Props) {
  const p = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!onRefresh) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <View style={[styles.root, { backgroundColor: p.paper, paddingTop: insets.top }]}>
      <StatusBanners />
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <View style={[styles.titleUnderline, { borderBottomColor: p.margin }]}>
            <T v="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
              {title}
            </T>
          </View>
          {note ? <View style={styles.note}>{note}</View> : null}
        </View>
        <AccountButton />
      </View>
      {toolbar ? <View style={styles.toolbar}>{toolbar}</View> : null}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[p.blue]}
              tintColor={p.blue}
              progressBackgroundColor={p.sheet}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
  },
  titleBlock: { flex: 1, alignItems: 'flex-start' },
  titleUnderline: { borderBottomWidth: 3, paddingBottom: 1, maxWidth: '100%' },
  note: { marginTop: 8, alignSelf: 'stretch' },
  account: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  toolbar: { paddingHorizontal: 16, paddingBottom: 10, gap: 10 },
  scroll: { flex: 1 },
  content: { paddingBottom: 36 },
});
