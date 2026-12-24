import { Tabs } from 'expo-router/js-tabs';

import { HoldWhenHidden } from '@/components/hold-when-hidden';
import { TabBar } from '@/components/tab-bar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenLayout={({ navigation, children }) => <HoldWhenHidden navigation={navigation}>{children}</HoldWhenHidden>}
      screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tabs.Screen name="today" options={{ title: 'Today' }} />
      <Tabs.Screen name="matrix" options={{ title: 'Matrix' }} />
      <Tabs.Screen name="focus" options={{ title: 'Focus' }} />
      <Tabs.Screen name="play" options={{ title: 'Play' }} />
      <Tabs.Screen name="circle" options={{ title: 'People' }} />
      <Tabs.Screen name="journey" options={{ title: 'Garden' }} />
    </Tabs>
  );
}
