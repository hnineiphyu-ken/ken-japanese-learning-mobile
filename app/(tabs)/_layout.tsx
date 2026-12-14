import React from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const BRAND_LOGO = require('../../assets/brand-logo.png');

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const bottomPad = Math.max(insets.bottom, 8);

  const renderBrandHeaderLeft = () => (
    <Image
      source={BRAND_LOGO}
      style={{ width: 28, height: 28, borderRadius: 7, marginLeft: 14 }}
      resizeMode="contain"
    />
  );

  const renderPortalSwitchButton = () => (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      hitSlop={8}
      style={{
        marginRight: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: '#f1f5f9',
        borderWidth: 1,
        borderColor: '#e2e8f0',
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
      }}
    >
      <Ionicons name="layers-outline" size={14} color="#0f172a" />
      <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#0f172a' }}>
        JLPT
      </Text>
    </Pressable>
  );

  return (
    <Tabs
      screenOptions={{
        lazy: true,
        freezeOnBlur: true,
        tabBarActiveTintColor: '#c73e2c',
        tabBarInactiveTintColor: '#64748b',
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e2e8f0',
          borderTopWidth: 1,
          height: 56 + bottomPad,
          paddingBottom: bottomPad,
          paddingTop: 6,
          elevation: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        headerStyle: {
          backgroundColor: '#ffffff',
        },
        headerTitleStyle: {
          fontWeight: '800',
          color: '#0f172a',
          fontSize: 16.5,
        },
        headerShadowVisible: true,
        headerRight: renderPortalSwitchButton,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'Ken Japanese · N5',
          headerLeft: renderBrandHeaderLeft,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="kana"
        options={{
          title: 'Kana',
          headerTitle: 'Kana & Basics (あ・ア・基本)',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'language' : 'language-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          title: 'Lessons',
          headerTitle: 'Minna N5 (第1課〜第25課)',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'book' : 'book-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="kotoba"
        options={{
          title: 'Kotoba',
          headerTitle: 'Kotoba N5 (単語 1,523)',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'library' : 'library-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="quiz"
        options={{
          title: 'Quiz',
          headerTitle: 'Practice Quiz (N5)',
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons
              name={focused ? 'help-circle' : 'help-circle-outline'}
              size={size}
              color={color as string}
            />
          ),
        }}
      />
    </Tabs>
  );
}
