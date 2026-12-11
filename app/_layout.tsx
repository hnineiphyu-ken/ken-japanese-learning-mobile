import '../global.css';

import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StudyProvider } from '../src/context/StudyContext';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StudyProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: '#ffffff' },
            headerTintColor: '#0f172a',
            headerTitleStyle: { fontWeight: '800' },
            contentStyle: { backgroundColor: '#f8fafc' },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="lesson/[id]"
            options={{
              title: 'Lesson Detail',
              headerBackTitle: 'Lessons',
            }}
          />
        </Stack>
      </StudyProvider>
    </SafeAreaProvider>
  );
}
