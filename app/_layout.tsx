import '../global.css';

import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import BrandLoader from '../src/components/BrandLoader';
import { StudyProvider, useStudy } from '../src/context/StudyContext';

function AppShell() {
  const { loaded } = useStudy();
  const [introDone, setIntroDone] = useState(false);

  // Show the animated brand splash briefly on launch while local progress hydrates
  useEffect(() => {
    const timer = setTimeout(() => setIntroDone(true), 450);
    return () => clearTimeout(timer);
  }, []);

  if (!loaded || !introDone) {
    return (
      <>
        <StatusBar style="dark" />
        <BrandLoader
          fullScreen
          size={84}
          title="Ken Japanese Learning"
          subtitle="သင်ခန်းစာများ ပြင်ဆင်နေပါသည်..."
        />
      </>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#ffffff' },
          headerTintColor: '#0f172a',
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#f8fafc' },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="lesson/[id]"
          options={{
            title: 'Lesson Detail',
            headerBackTitle: 'Lessons',
          }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StudyProvider>
        <AppShell />
      </StudyProvider>
    </SafeAreaProvider>
  );
}
