import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import React from 'react';
import { ColorValue, Platform, Pressable, StyleSheet, View } from 'react-native';
import { C } from '@/lib/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const icon = (focused: IconName, idle: IconName) =>
  ({ color, size, focused: on }: { color: ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={on ? focused : idle} size={size} color={color} />
  );

// Raised center button. It never becomes a "selected" tab: it opens the scan modal instead.
function CameraButton() {
  return (
    <View style={s.cameraWrap}>
      <Pressable
        onPress={() => router.push('/scan')}
        accessibilityRole="button"
        accessibilityLabel="Scan a meal with the camera"
        style={({ pressed }) => [s.cameraBtn, pressed && { opacity: 0.85 }]}
      >
        <Ionicons name="camera" size={28} color="#fff" />
      </Pressable>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.accent,
        tabBarInactiveTintColor: C.dim,
        // The default web height clips the labels, so give it a little more room there.
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.border, ...(Platform.OS === 'web' ? { height: 62 } : null) },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home', 'home-outline') }} />
      <Tabs.Screen name="workout" options={{ title: 'Workout', tabBarIcon: icon('barbell', 'barbell-outline') }} />
      <Tabs.Screen
        name="camera"
        options={{ title: 'Scan', tabBarButton: () => <CameraButton /> }}
      />
      <Tabs.Screen name="meals" options={{ title: 'Meals', tabBarIcon: icon('restaurant', 'restaurant-outline') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person', 'person-outline') }} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  cameraWrap: { flex: 1, alignItems: 'center' },
  cameraBtn: {
    width: 62, height: 62, borderRadius: 31, backgroundColor: C.accent,
    alignItems: 'center', justifyContent: 'center', marginTop: -18,
    borderWidth: 4, borderColor: C.bg,
  },
});
