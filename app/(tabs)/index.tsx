import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useStudy } from '../../src/context/StudyContext';

export default function HomeScreen() {
  const router = useRouter();
  const { bookmarks, completedLessons, quizHistory } = useStudy();
  const latestQuiz = quizHistory[0];

  const quickActions = [
    {
      title: 'Hiragana & Katakana',
      sub: '46 Kana, Dakuten, Yoon, Long Vowels',
      badge: 'あ・ア',
      icon: 'language-outline' as const,
      route: '/(tabs)/kana?tab=hiragana',
    },
    {
      title: 'Essential Basics',
      sub: 'Numbers, 11 Counters, Greetings, Clock & Dates',
      badge: '基本',
      icon: 'calculator-outline' as const,
      route: '/(tabs)/kana?tab=basics',
    },
    {
      title: 'Minna Lessons 1–25',
      sub: 'Vocab, Bunkei, Reibun, Grammar, Kaiwa & Exercises',
      badge: '課',
      icon: 'book-outline' as const,
      route: '/(tabs)/lessons',
    },
    {
      title: 'Kotoba Lexicon (1,523)',
      sub: 'Search Kanji, Kana, Romaji, EN & MY + Bookmarks',
      badge: '単語',
      icon: 'library-outline' as const,
      route: '/(tabs)/kotoba',
    },
    {
      title: '5-Mode N5 Quiz',
      sub: 'Kana, Kotoba JP↔MM, Basics, Grammar & Particles',
      badge: '問題',
      icon: 'checkmark-done-circle-outline' as const,
      route: '/(tabs)/quiz',
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 16 }}
    >
      {/* Hero Banner */}
      <View className="bg-ink rounded-3xl p-5 overflow-hidden">
        <View className="flex-row items-center justify-between mb-2">
          <View className="bg-primary px-3 py-1 rounded-full">
            <Text className="text-white text-[11px] font-extrabold tracking-wide">
              JLPT N5 · 初級 1 · OFFLINE READY
            </Text>
          </View>
          <Text className="text-white/25 font-black text-3xl">五</Text>
        </View>

        <Text className="text-white text-2xl font-black leading-8">
          Minna no Nihongo I
        </Text>
        <Text className="text-slate-300 text-xs mt-1 leading-5">
          Full N5 Japanese learning companion with native furigana, offline iOS/Android Japanese speech, and textbook drills.
        </Text>

        {/* Stats strip */}
        <View className="flex-row gap-2 mt-4">
          {[
            { num: '25', label: 'Lessons' },
            { num: '1,523', label: 'Kotoba' },
            { num: '2,774', label: 'Ruby Map' },
            { num: '5', label: 'Quiz Modes' },
          ].map((stat) => (
            <View
              key={stat.label}
              className="flex-1 bg-white/10 rounded-xl py-2.5 px-1.5 items-center"
            >
              <Text className="text-white font-black text-sm">{stat.num}</Text>
              <Text className="text-slate-300 text-[10px] font-semibold mt-0.5">
                {stat.label}
              </Text>
            </View>
          ))}
        </View>
      </View>

      {/* Study Progress Summary */}
      <View className="bg-white border border-line rounded-2xl p-4 gap-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-ink font-extrabold text-sm">
            Your N5 Progress
          </Text>
          <Text className="text-primary font-extrabold text-xs">
            {completedLessons.length} / 25 Lessons Done
          </Text>
        </View>

        <View className="h-2.5 bg-subtle rounded-full overflow-hidden">
          <View
            className="h-full bg-primary rounded-full"
            style={{ width: `${Math.round((completedLessons.length / 25) * 100)}%` }}
          />
        </View>

        <View className="flex-row gap-2.5">
          <Pressable
            onPress={() => router.push('/(tabs)/kotoba?saved=1')}
            className="flex-1 bg-subtle border border-lineSoft rounded-xl p-3"
          >
            <Text className="text-faint text-[11px] font-bold">
              Saved Kotoba
            </Text>
            <Text className="text-ink text-lg font-black mt-0.5">
              {bookmarks.length}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/quiz')}
            className="flex-1 bg-subtle border border-lineSoft rounded-xl p-3"
          >
            <Text className="text-faint text-[11px] font-bold">
              Latest Quiz
            </Text>
            <Text className="text-ink text-lg font-black mt-0.5">
              {latestQuiz ? `${latestQuiz.accuracy}%` : '—'}
            </Text>
            {latestQuiz ? (
              <Text className="text-muted text-[10px]">
                {latestQuiz.type} ({latestQuiz.score}/{latestQuiz.total})
              </Text>
            ) : null}
          </Pressable>
        </View>
      </View>

      {/* Study Modules */}
      <View className="gap-2.5">
        <Text className="text-ink font-extrabold text-sm px-1">
          N5 Modules (စာသင်ခန်းမ)
        </Text>
        {quickActions.map((item) => (
          <Pressable
            key={item.title}
            onPress={() => router.push(item.route as any)}
            className="flex-row items-center bg-white border border-line rounded-2xl p-4 gap-3.5 active:bg-subtle"
          >
            <View className="w-11 h-11 rounded-xl bg-primary/10 items-center justify-center">
              <Text className="text-primary font-black text-sm">{item.badge}</Text>
            </View>
            <View className="flex-1">
              <Text className="text-ink font-extrabold text-[15px]">
                {item.title}
              </Text>
              <Text className="text-muted text-xs mt-0.5 leading-4">
                {item.sub}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#64748b" />
          </Pressable>
        ))}
      </View>

      {/* N4 Upcoming Roadmap Notice */}
      <View className="bg-white border border-dashed border-line rounded-2xl p-4 flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-ink font-extrabold text-xs">
            JLPT N4 · 初級 2 (Lessons 26–50)
          </Text>
          <Text className="text-muted text-[11px] mt-0.5 leading-4">
            N5 complete! N4 mobile screens will be added in Phase 2.
          </Text>
        </View>
        <View className="bg-subtle px-2.5 py-1 rounded-full border border-lineSoft">
          <Text className="text-muted font-bold text-[11px]">Next</Text>
        </View>
      </View>
    </ScrollView>
  );
}
