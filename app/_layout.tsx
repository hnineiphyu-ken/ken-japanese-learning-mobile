import '../global.css';

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplashOverlay } from '../src/components/BrandLoader';
import { StudyProvider, useStudy } from '../src/context/StudyContext';
import { warmupSpeech } from '../src/utils/speech';

function AppShell() {
  const { loaded } = useStudy();
  const [introDone, setIntroDone] = useState(false);

  // Hold the animated splash cleanly for ~1.15s and pre-warm native Japanese TTS voices
  useEffect(() => {
    void warmupSpeech();
    const timer = setTimeout(() => setIntroDone(true), 1150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={{ flex: 1 }}>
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

      <AnimatedSplashOverlay
        visible={!loaded || !introDone}
        size={82}
        title="Ken Japanese Learning"
        subtitle="သင်ခန်းစာများ ပြင်ဆင်နေပါသည်..."
      />
    </View>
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
