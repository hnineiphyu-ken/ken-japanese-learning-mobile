import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AudioButton from '../../src/components/AudioButton';
import RubyText from '../../src/components/RubyText';
import SelectModal from '../../src/components/SelectModal';
import { useStudy } from '../../src/context/StudyContext';
import { CATS, MINNA, WORDS } from '../../src/data/wordsData';

interface WordEntry {
  jp: string;
  rd: string;
  rom: string;
  en: string;
  my: string;
  cat?: string;
  l?: number;
}

const WordRowCard = React.memo(function WordRowCard({
  item,
  saved,
  onToggleBookmark,
}: {
  item: WordEntry;
  saved: boolean;
  onToggleBookmark: (jp: string, rd?: string) => void;
}) {
  return (
    <View className="bg-white border border-line rounded-2xl p-4 mb-2.5">
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <RubyText text={item.jp} reading={item.rd} fontSize={19} rubySize={11} />
          {item.rom ? (
            <Text className="text-primary text-xs font-semibold mt-0.5">
              {item.rom}
            </Text>
          ) : null}
        </View>

        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => onToggleBookmark(item.jp, item.rd)}
            hitSlop={6}
            className={`w-9 h-9 rounded-full border items-center justify-center ${
              saved
                ? 'bg-amber-50 border-amber-400'
                : 'bg-subtle border-line'
            }`}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={16}
              color={saved ? '#d97706' : '#475569'}
            />
          </Pressable>
          <AudioButton text={item.rd || item.jp} />
        </View>
      </View>

      <View className="mt-2.5 pt-2.5 border-t border-lineSoft">
        <Text className="text-ink font-bold text-sm">{item.en}</Text>
        <Text className="text-muted text-xs mt-0.5 leading-4">{item.my}</Text>
      </View>

      <View className="flex-row items-center gap-1.5 mt-2.5 flex-wrap">
        {item.l ? (
          <View className="bg-primary/10 px-2 py-0.5 rounded-md">
            <Text className="text-primary text-[11px] font-extrabold">
              L{item.l}
            </Text>
          </View>
        ) : null}
        {item.cat ? (
          <View className="bg-subtle border border-lineSoft px-2 py-0.5 rounded-md">
            <Text className="text-muted text-[11px] font-bold">
              {item.cat}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
});

export default function KotobaScreen() {
  const params = useLocalSearchParams<{ saved?: string; lesson?: string }>();
  const { isBookmarked, toggleBookmark, bookmarks } = useStudy();

  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [selectedLesson, setSelectedLesson] = useState<string>('all');
  const [savedOnly, setSavedOnly] = useState(false);

  useEffect(() => {
    if (params.saved === '1') setSavedOnly(true);
    if (params.lesson) {
      const n = Number(params.lesson);
      if (n >= 1 && n <= 25) setSelectedLesson(String(n));
    }
  }, [params.saved, params.lesson]);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pool = (selectedLesson !== 'all' ? MINNA : WORDS) as WordEntry[];

    return pool.filter((w) => {
      if (selectedLesson !== 'all' && w.l !== Number(selectedLesson)) {
        return false;
      }
      if (selectedLesson === 'all' && selectedCat !== 'All' && w.cat !== selectedCat) {
        return false;
      }
      if (savedOnly && !isBookmarked(w.jp, w.rd)) {
        return false;
      }
      if (q) {
        const hit =
          (w.jp && w.jp.toLowerCase().includes(q)) ||
          (w.rd && w.rd.toLowerCase().includes(q)) ||
          (w.rom && w.rom.toLowerCase().includes(q)) ||
          (w.en && w.en.toLowerCase().includes(q)) ||
          (w.my && w.my.toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [search, selectedCat, selectedLesson, savedOnly, isBookmarked]);

  const catOptions = useMemo(
    () => CATS.map((c) => ({ label: `Category: ${c}`, value: c })),
    []
  );

  const lessonOptions = useMemo(
    () => [
      { label: 'All Lessons (1–25)', value: 'all' },
      ...Array.from({ length: 25 }, (_, i) => ({
        label: `Lesson ${i + 1} (第${i + 1}課)`,
        value: String(i + 1),
      })),
    ],
    []
  );

  const renderWord = useCallback(
    ({ item }: { item: WordEntry }) => (
      <WordRowCard
        item={item}
        saved={isBookmarked(item.jp, item.rd)}
        onToggleBookmark={toggleBookmark}
      />
    ),
    [isBookmarked, toggleBookmark]
  );

  return (
    <View className="flex-1 bg-surface">
      {/* Search & Filters */}
      <View className="bg-white border-b border-lineSoft px-4 pt-3 pb-3 gap-2.5">
        <View className="flex-row items-center bg-subtle border border-line rounded-xl px-3 py-2 gap-2">
          <Ionicons name="search" size={16} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search Kanji, Kana, Romaji, EN, or MY..."
            placeholderTextColor="#64748b"
            className="flex-1 text-ink text-sm font-medium p-0"
          />
          {search ? (
            <Pressable onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color="#64748b" />
            </Pressable>
          ) : null}
        </View>

        <View className="flex-row gap-2">
          <View className="flex-1">
            <SelectModal
              label="Category"
              title="Filter by Category"
              value={selectedCat}
              options={catOptions}
              onChange={(v) => {
                setSelectedCat(v);
                setSelectedLesson('all');
              }}
            />
          </View>
          <View className="flex-1">
            <SelectModal
              label="Lesson"
              title="Filter by Lesson (N5)"
              value={selectedLesson}
              options={lessonOptions}
              onChange={(v) => setSelectedLesson(v)}
            />
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-muted text-xs font-bold">
            {filteredWords.length} N5 words
          </Text>

          <Pressable
            onPress={() => setSavedOnly((s) => !s)}
            className={`flex-row items-center gap-1.5 px-3 py-1 rounded-full border ${
              savedOnly
                ? 'bg-amber-50 border-amber-400'
                : 'bg-subtle border-line'
            }`}
          >
            <Ionicons
              name={savedOnly ? 'bookmark' : 'bookmark-outline'}
              size={13}
              color={savedOnly ? '#d97706' : '#475569'}
            />
            <Text
              className={`text-xs font-extrabold ${
                savedOnly ? 'text-amber-700' : 'text-muted'
              }`}
            >
              Saved ({bookmarks.length})
            </Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={filteredWords}
        keyExtractor={(item, index) => `${item.jp}-${item.rd}-${index}`}
        renderItem={renderWord}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        initialNumToRender={12}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={Platform.OS !== 'web'}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <View className="bg-white border border-line rounded-2xl p-6 items-center mt-4 gap-3">
            <Text className="text-muted text-sm font-bold text-center">
              No N5 words matched your search or filter.
            </Text>
            <Pressable
              onPress={() => {
                setSearch('');
                setSelectedCat('All');
                setSelectedLesson('all');
                setSavedOnly(false);
              }}
              className="bg-ink px-4 py-2.5 rounded-xl"
            >
              <Text className="text-white text-xs font-extrabold">
                Clear Filters
              </Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
