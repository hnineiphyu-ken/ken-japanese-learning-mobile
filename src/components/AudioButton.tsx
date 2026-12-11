import React from 'react';
import { Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { speakJapanese } from '../utils/speech';

interface AudioButtonProps {
  text?: string | null;
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'icon' | 'pill';
}

export default function AudioButton({
  text,
  label = 'Listen',
  size = 'md',
  variant = 'icon',
}: AudioButtonProps) {
  if (!text) return null;

  if (variant === 'pill') {
    return (
      <Pressable
        onPress={() => speakJapanese(text)}
        className="flex-row items-center gap-2 bg-ink px-4 py-2.5 rounded-full active:opacity-85 self-center"
      >
        <Ionicons name="volume-high-outline" size={16} color="#ffffff" />
        <Text className="text-white font-bold text-xs">{label}</Text>
      </Pressable>
    );
  }

  const dim = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const iconSize = size === 'sm' ? 15 : 17;

  return (
    <Pressable
      onPress={() => speakJapanese(text)}
      hitSlop={6}
      className={`${dim} rounded-full bg-subtle border border-line items-center justify-center active:bg-primary/10 active:border-primary`}
      accessibilityLabel={`Listen ${text}`}
    >
      <Ionicons name="volume-high-outline" size={iconSize} color="#0f172a" />
    </Pressable>
  );
}
