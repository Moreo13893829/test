import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/components/TabBar';

/** Les quatre onglets, avec la barre de navigation en bas. */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: 'Aujourd’hui' }} />
      <Tabs.Screen name="emploi-du-temps" options={{ title: 'Emploi du temps' }} />
      <Tabs.Screen name="devoirs" options={{ title: 'Devoirs' }} />
      <Tabs.Screen name="notes" options={{ title: 'Notes' }} />
    </Tabs>
  );
}
