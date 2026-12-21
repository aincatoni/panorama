import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { TEST_IDS } from '../../constants/testIds';
import { useAppTheme } from '../../hooks/useAppTheme';
import { MIN_TOUCH_TARGET } from '../../theme/spacing';
import { FONT_SCALE_LIMITS } from '../../theme/typography';

export default function TabsLayout() {
  const { colors, fontScale } = useAppTheme();
  const router = useRouter();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        headerStyle: {
          backgroundColor: colors.background,
        },
        headerTitleStyle: {
          color: colors.textPrimary,
          fontWeight: '700',
        },
        headerTitle: ({ children }) => (
          <Text
            key={`hdr-${fontScale}`}
            numberOfLines={1}
            ellipsizeMode="tail"
            maxFontSizeMultiplier={FONT_SCALE_LIMITS.header}
            accessibilityRole="header"
            style={{
              color: colors.textPrimary,
              fontSize: 17,
              fontWeight: '700',
            }}
          >
            {children}
          </Text>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Explorar panoramas',
          tabBarLabel: 'Explorar',
          tabBarButtonTestID: TEST_IDS.tabs.explore,
          tabBarAccessibilityLabel: 'Pestaña Explorar panoramas',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="compass-outline"
              size={size}
              color={focused ? colors.link : colors.textSecondary}
            />
          ),
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/event/form')}
              testID={TEST_IDS.explore.createButton}
              accessibilityRole="button"
              accessibilityLabel="Crear nuevo panorama"
              style={({ pressed }) => [
                styles.headerButton,
                { opacity: pressed ? 0.6 : 1 },
              ]}
            >
              <Ionicons name="add-circle-outline" size={28} color={colors.link} />
            </Pressable>
          ),
        }}
      />

      <Tabs.Screen
        name="my-events"
        options={{
          title: 'Mis panoramas',
          tabBarLabel: 'Mis Eventos',
          tabBarButtonTestID: TEST_IDS.tabs.myEvents,
          tabBarAccessibilityLabel: 'Pestaña Mis Eventos',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="bookmark-outline"
              size={size}
              color={focused ? colors.link : colors.textSecondary}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="calendar"
        options={{
          title: 'Calendario',
          tabBarLabel: 'Calendario',
          tabBarButtonTestID: TEST_IDS.tabs.calendar,
          tabBarAccessibilityLabel: 'Pestaña Calendario',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="calendar-outline"
              size={size}
              color={focused ? colors.link : colors.textSecondary}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: 'Perfil',
          tabBarLabel: 'Perfil',
          tabBarButtonTestID: TEST_IDS.tabs.profile,
          tabBarAccessibilityLabel: 'Pestaña Perfil',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="person-circle-outline"
              size={size}
              color={focused ? colors.link : colors.textSecondary}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  headerButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
});
