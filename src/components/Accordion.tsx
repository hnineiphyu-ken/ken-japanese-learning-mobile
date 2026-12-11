import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AccordionProps {
  jp?: string;
  title: string;
  desc?: string;
  defaultOpen?: boolean;
  isSub?: boolean;
  children: React.ReactNode;
}

export default function Accordion({
  jp,
  title,
  desc,
  defaultOpen = false,
  isSub = false,
  children,
}: AccordionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <View
      className={`rounded-2xl border overflow-hidden mb-3 ${
        isSub
          ? 'bg-subtle border-lineSoft'
          : 'bg-white border-line shadow-sm'
      }`}
    >
      <Pressable
        onPress={() => setOpen((prev) => !prev)}
        className="flex-row items-center justify-between px-4 py-3.5 active:opacity-80"
      >
        <View className="flex-row items-center flex-1 gap-3 pr-2">
          {jp ? (
            <View
              className={`rounded-xl px-2.5 py-1.5 items-center justify-center ${
                isSub ? 'bg-white border border-lineSoft' : 'bg-primary/10'
              }`}
            >
              <Text className="text-primary font-extrabold text-sm">{jp}</Text>
            </View>
          ) : null}
          <View className="flex-1">
            <Text className="text-ink font-extrabold text-[15px] leading-5">
              {title}
            </Text>
            {desc ? (
              <Text className="text-muted text-xs mt-0.5 leading-4">
                {desc}
              </Text>
            ) : null}
          </View>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#475569"
        />
      </Pressable>

      {open ? (
        <View className="px-4 pb-4 pt-1 border-t border-lineSoft">
          {children}
        </View>
      ) : null}
    </View>
  );
}
