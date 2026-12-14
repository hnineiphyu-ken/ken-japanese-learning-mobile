import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { MINNA_META } from '../../src/data/topicsData';
import { MINNA } from '../../src/data/wordsData';
import { useStudy } from '../../src/context/StudyContext';

interface LessonItemMeta {
  l: number;
  t: string;
  jp: string;
  d: string;
}

const LessonCardRow = React.memo(function LessonCardRow({
  item,
  done,
  count,
  onOpen,
  onToggle,
}: {
  item: LessonItemMeta;
  done: boolean;
  count: number;
  onOpen: (l: number) => void;
  onToggle: (l: number) => void;
}) {
  return (
    <Pressable
      onPress={() => onOpen(item.l)}
      android_ripple={{ color: 'rgba(15,23,42,0.06)' }}
      className={`bg-white border rounded-2xl p-4 active:bg-subtle ${
        done ? 'border-ok/40' : 'border-line'
      }`}
    >
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-row items-center gap-2.5 flex-1">
          <View className={`px-2.5 py-1 rounded-lg ${done ? 'bg-ok' : 'bg-ink'}`}>
            <Text className="text-white text-xs font-black">第{item.l}課</Text>
          </View>
          <View className="flex-1">
            <Text className="text-ink font-extrabold text-[15px]">
              {item.t}: {item.jp}
            </Text>
            <Text className="text-muted text-xs mt-0.5 leading-4">{item.d}</Text>
          </View>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onToggle(item.l);
          }}
          hitSlop={8}
          className="p-1"
        >
          <Ionicons
            name={done ? 'checkmark-circle' : 'checkmark-circle-outline'}
            size={24}
            color={done ? '#059669' : '#94a3b8'}
          />
        </Pressable>
      </View>

      <View className="flex-row items-center justify-between mt-3 pt-2.5 border-t border-lineSoft">
        <View className="flex-row gap-1.5 flex-wrap">
          <View className="bg-primary/10 px-2 py-0.5 rounded-md">
            <Text className="text-primary text-[11px] font-extrabold">
              {count} Words
            </Text>
          </View>
          <View className="bg-okBg px-2 py-0.5 rounded-md">
            <Text className="text-ok text-[11px] font-bold">5 Steps Ready</Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1">
          <Text className="text-ink text-xs font-bold">Open</Text>
          <Ionicons name="chevron-forward" size={14} color="#0f172a" />
        </View>
      </View>
    </Pressable>
  );
});

export default function LessonsDirectoryScreen() {
  const router = useRouter();
  const { isLessonCompleted, toggleLessonCompleted, completedLessons } = useStudy();
  const [query, setQuery] = useState('');

  const handleOpenLesson = useCallback(
    (l: number) => {
      router.push(`/lesson/${l}` as any);
    },
    [router]
  );

  const wordCounts = useMemo(() => {
    const map: Record<number, number> = {};
    for (const w of MINNA as Array<{ l?: number }>) {
      if (w.l) map[w.l] = (map[w.l] || 0) + 1;
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return MINNA_META;
    return MINNA_META.filter(
      (m) =>
        String(m.l).includes(q) ||
        m.t.toLowerCase().includes(q) ||
        m.jp.toLowerCase().includes(q) ||
        m.d.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <View className="flex-1 bg-surface">
      <View className="px-4 pt-3 pb-2 bg-white border-b border-lineSoft gap-2.5">
        <View className="flex-row items-center bg-subtle border border-line rounded-xl px-3 py-2 gap-2">
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search Lesson 1–25, topic, or grammar..."
            placeholderTextColor="#64748b"
            className="flex-1 text-ink text-sm font-medium p-0"
          />
          {query ? (
            <Pressable onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color="#64748b" />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-muted text-xs font-bold">
            Showing {filtered.length} of 25 N5 Lessons
          </Text>
          <Text className="text-primary text-xs font-extrabold">
            {completedLessons.length}/25 Completed
          </Text>
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.l)}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <LessonCardRow
            item={item}
            done={isLessonCompleted(item.l)}
            count={wordCounts[item.l] || 0}
            onOpen={handleOpenLesson}
            onToggle={toggleLessonCompleted}
          />
        )}
      />
    </View>
  );
}
