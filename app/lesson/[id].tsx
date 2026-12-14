import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AudioButton from '../../src/components/AudioButton';
import BrandLoader from '../../src/components/BrandLoader';
import LessonExercises from '../../src/components/LessonExercises';
import RubyText from '../../src/components/RubyText';
import SelectModal from '../../src/components/SelectModal';
import { useStudy } from '../../src/context/StudyContext';
import { LESSON_CONTENT } from '../../src/data/lessonContent';
import { LESSON_EXERCISES } from '../../src/data/lessonExercises';
import { MINNA_META } from '../../src/data/topicsData';
import { MINNA } from '../../src/data/wordsData';
import {
  normalizeGrammarPoints,
  normalizeKaiwa,
  normalizeReferenceNotes,
} from '../../src/utils/lessonNormalizers';
import { shuffle, speakJapanese, stopSpeech } from '../../src/utils/speech';

type StudyTab = 'vocab' | 'sentences' | 'grammar' | 'dialogue' | 'exercises';

interface InlineQuizState {
  questions: Array<{
    jp: string;
    rd: string;
    rom: string;
    speakText: string;
    options: Array<{ text: string; isCorrect: boolean }>;
  }>;
  curIndex: number;
  score: number;
  answered: boolean;
  selectedOpt: number | null;
  finished: boolean;
}

export default function LessonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    isLessonCompleted,
    toggleLessonCompleted,
    isBookmarked,
    toggleBookmark,
    recordQuizResult,
  } = useStudy();

  const rawNum = Number(id);
  const lessonNum = Number.isFinite(rawNum) && rawNum >= 1 && rawNum <= 25 ? rawNum : 1;

  const [activeTab, setActiveTab] = useState<StudyTab>('vocab');
  const [showRomaji, setShowRomaji] = useState(true);
  const [showMeaning, setShowMeaning] = useState(true);
  const [quiz, setQuiz] = useState<InlineQuizState | null>(null);
  const [contentReady, setContentReady] = useState(false);

  // Defer heavy lesson body rendering until navigation transition settles
  useEffect(() => {
    setContentReady(false);
    let timerId: ReturnType<typeof setTimeout> | null = null;
    const rafId = requestAnimationFrame(() => {
      timerId = setTimeout(() => setContentReady(true), 220);
    });
    return () => {
      cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
    };
  }, [lessonNum]);

  const meta = useMemo(
    () => MINNA_META.find((m) => m.l === lessonNum) || MINNA_META[0],
    [lessonNum]
  );

  const lessonWords = useMemo(
    () => (MINNA as Array<any>).filter((w) => w.l === lessonNum),
    [lessonNum]
  );

  const content = (LESSON_CONTENT as Record<string, any>)[String(lessonNum)] || {};
  const exercisesData = (LESSON_EXERCISES as Record<string, any>)[String(lessonNum)] || null;

  const bunkei = Array.isArray(content.bunkei) ? content.bunkei : [];
  const reibun = Array.isArray(content.reibun) ? content.reibun : [];
  const grammar = useMemo(
    () => normalizeGrammarPoints(content.grammar),
    [content.grammar]
  );
  const referenceNotes = useMemo(
    () => normalizeReferenceNotes(content.referenceNotes),
    [content.referenceNotes]
  );
  const kaiwa = useMemo(() => normalizeKaiwa(content.kaiwa), [content.kaiwa]);
  const completed = isLessonCompleted(lessonNum);

  function goToLesson(target: number) {
    if (target < 1 || target > 25) return;
    stopSpeech();
    setQuiz(null);
    router.replace(`/lesson/${target}` as any);
  }

  function startLessonQuiz() {
    if (lessonWords.length < 4) {
      router.push(`/(tabs)/quiz?type=kotoba&lesson=${lessonNum}` as any);
      return;
    }

    const shuffled = shuffle(lessonWords);
    const count = Math.min(10, shuffled.length);
    const questions = [];

    for (let i = 0; i < count; i++) {
      const target = shuffled[i];
      const others = lessonWords.filter((w) => w.en !== target.en);
      const wrong = shuffle(others).slice(0, 3);
      questions.push({
        jp: target.jp,
        rd: target.rd,
        rom: target.rom,
        speakText: target.rd || target.jp,
        options: shuffle([
          { text: `${target.en} · ${target.my}`, isCorrect: true },
          ...wrong.map((w) => ({ text: `${w.en} · ${w.my}`, isCorrect: false })),
        ]),
      });
    }

    setQuiz({
      questions,
      curIndex: 0,
      score: 0,
      answered: false,
      selectedOpt: null,
      finished: false,
    });

    if (questions[0]) speakJapanese(questions[0].speakText);
  }

  function selectQuizOption(isCorrect: boolean, idx: number) {
    if (!quiz || quiz.answered) return;
    setQuiz((prev) =>
      prev
        ? {
            ...prev,
            answered: true,
            selectedOpt: idx,
            score: isCorrect ? prev.score + 1 : prev.score,
          }
        : null
    );
  }

  function nextQuizStep() {
    if (!quiz) return;
    if (quiz.curIndex + 1 < quiz.questions.length) {
      const nextIdx = quiz.curIndex + 1;
      setQuiz((prev) =>
        prev
          ? {
              ...prev,
              curIndex: nextIdx,
              answered: false,
              selectedOpt: null,
            }
          : null
      );
      speakJapanese(quiz.questions[nextIdx].speakText);
    } else {
      const accuracy = Math.round((quiz.score / quiz.questions.length) * 100);
      recordQuizResult({
        type: `Lesson ${lessonNum} Vocab`,
        scope: `L${lessonNum}`,
        score: quiz.score,
        total: quiz.questions.length,
        accuracy,
      });
      setQuiz((prev) => (prev ? { ...prev, finished: true } : null));
    }
  }

  const tabs: Array<{ id: StudyTab; num: number; jp: string; shortLabel: string }> = [
    { id: 'vocab', num: 1, jp: '単語', shortLabel: 'Words' },
    { id: 'grammar', num: 2, jp: '文法', shortLabel: 'Grammar' },
    { id: 'sentences', num: 3, jp: '例文', shortLabel: 'Rei' },
    { id: 'dialogue', num: 4, jp: '会話', shortLabel: 'Kaiwa' },
    { id: 'exercises', num: 5, jp: '練習', shortLabel: 'Practice' },
  ];
  const lessonPickerOptions = useMemo(
    () =>
      MINNA_META.map((m) => ({
        label: `Lesson ${m.l}`,
        value: m.l,
        subtitle: `${m.t} · ${m.d}`,
      })),
    []
  );
  const currentTabObj = tabs.find((t) => t.id === activeTab) || tabs[0];
  const currentTabIdx = tabs.findIndex((t) => t.id === activeTab);
  const prevTab = currentTabIdx > 0 ? tabs[currentTabIdx - 1] : null;
  const nextTab = currentTabIdx < tabs.length - 1 ? tabs[currentTabIdx + 1] : null;

  return (
    <View className="flex-1 bg-surface">
      <Stack.Screen
        options={{
          title: `N5 · 第${lessonNum}課`,
        }}
      />

      {/* Top Lesson Header (Web 8579c35 Parity) */}
      <View className="bg-white border-b border-lineSoft px-4 pt-3 pb-2.5 gap-2.5">
        {/* Row 1: Kicker + Title + Non-wrapping Mark Done */}
        <View className="flex-row items-start justify-between gap-2.5">
          <View className="flex-1 min-w-0">
            <Text className="text-[10.5px] font-extrabold tracking-wider uppercase text-primary mb-0.5">
              JLPT N5 · LESSON {lessonNum} OF 25
            </Text>
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Text className="text-ink font-black text-base">
                第{lessonNum}課 ·
              </Text>
              <RubyText text={meta.jp || meta.t} fontSize={16} rubySize={10} />
            </View>
            {meta.d ? (
              <Text className="text-muted text-xs mt-0.5 leading-4">
                {meta.d}
              </Text>
            ) : null}
          </View>

          <Pressable
            onPress={() => toggleLessonCompleted(lessonNum)}
            hitSlop={6}
            className={`flex-row items-center gap-1 px-2.5 h-8 rounded-full border shrink-0 ${
              completed
                ? 'bg-okBg border-ok'
                : 'bg-subtle border-line'
            }`}
          >
            <Ionicons
              name={completed ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={14}
              color={completed ? '#059669' : '#475569'}
            />
            <Text
              numberOfLines={1}
              className={`text-[11px] font-extrabold ${
                completed ? 'text-ok' : 'text-ink'
              }`}
            >
              {completed ? 'Done' : 'Mark Done'}
            </Text>
          </Pressable>
        </View>

        {/* Row 2: Unified Segmented Lesson Switcher [◀ Prev | Lesson N ▾ | Next ▶] */}
        <View className="flex-row items-center bg-subtle border border-line rounded-full p-1 gap-1">
          <Pressable
            disabled={lessonNum <= 1}
            onPress={() => goToLesson(lessonNum - 1)}
            className={`px-3 py-1.5 rounded-full ${
              lessonNum <= 1 ? 'opacity-35' : 'bg-white border border-lineSoft'
            }`}
            accessibilityLabel="Previous lesson"
          >
            <Text className="text-ink text-xs font-extrabold">◀ Prev</Text>
          </Pressable>

          <View className="flex-1">
            <SelectModal
              title="Jump to Lesson (N5 · L1–L25)"
              value={lessonNum}
              options={lessonPickerOptions}
              onChange={(target) => goToLesson(Number(target))}
              renderTrigger={(open) => (
                <Pressable
                  onPress={open}
                  className="py-1.5 px-2.5 rounded-full bg-primary/10 border border-primary/25 flex-row items-center justify-center gap-1"
                >
                  <Text
                    numberOfLines={1}
                    className="text-primary text-xs font-black"
                  >
                    Lesson {lessonNum}
                  </Text>
                  <Ionicons name="chevron-down" size={13} color="#c73e2c" />
                </Pressable>
              )}
            />
          </View>

          <Pressable
            disabled={lessonNum >= 25}
            onPress={() => goToLesson(lessonNum + 1)}
            className={`px-3 py-1.5 rounded-full ${
              lessonNum >= 25 ? 'opacity-35' : 'bg-white border border-lineSoft'
            }`}
            accessibilityLabel="Next lesson"
          >
            <Text className="text-ink text-xs font-extrabold">Next ▶</Text>
          </Pressable>
        </View>

        {/* Equal 5-Column Non-Scrolling Stepper */}
        <View className="flex-row items-stretch bg-subtle border border-lineSoft rounded-2xl p-1 gap-1">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                className={`flex-1 py-1.5 px-0.5 rounded-xl items-center justify-center border-b-2 ${
                  active
                    ? 'bg-primary/10 border-primary'
                    : 'bg-transparent border-transparent'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-[13px] font-black leading-4 ${
                    active ? 'text-primary' : 'text-ink'
                  }`}
                >
                  {t.jp}
                </Text>
                <Text
                  numberOfLines={1}
                  className={`text-[10px] font-bold mt-0.5 ${
                    active ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {t.shortLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Step Indicator + Slim Romaji / မြန်မာ Switches */}
        <View className="flex-row items-center justify-between gap-2 pt-0.5">
          <Text className="text-muted text-[11.5px] font-bold">
            Lesson {lessonNum} · Step {currentTabObj.num}/5 · {currentTabObj.jp}
          </Text>
          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => setShowRomaji((r) => !r)}
              hitSlop={4}
              className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-full ${
                showRomaji ? 'bg-emerald-50' : 'bg-subtle'
              }`}
            >
              <View
                className={`w-2 h-2 rounded-full ${
                  showRomaji ? 'bg-emerald-600' : 'bg-slate-400'
                }`}
              />
              <Text
                className={`text-[11px] font-extrabold ${
                  showRomaji ? 'text-emerald-800' : 'text-muted'
                }`}
              >
                Romaji
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setShowMeaning((m) => !m)}
              hitSlop={4}
              className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-full ${
                showMeaning ? 'bg-emerald-50' : 'bg-subtle'
              }`}
            >
              <View
                className={`w-2 h-2 rounded-full ${
                  showMeaning ? 'bg-emerald-600' : 'bg-slate-400'
                }`}
              />
              <Text
                className={`text-[11px] font-extrabold ${
                  showMeaning ? 'text-emerald-800' : 'text-muted'
                }`}
              >
                မြန်မာ
              </Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Main Tab Body */}
      {!contentReady ? (
        <View className="flex-1 items-center justify-center">
          <BrandLoader
            size={64}
            title={`Lesson ${lessonNum} (第${lessonNum}課)`}
            subtitle="သင်ခန်းစာ ဖွင့်နေပါသည်..."
          />
        </View>
      ) : (
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
          gap: 12,
        }}
      >
        {/* TAB 1: VOCABULARY */}
        {activeTab === 'vocab' ? (
          <View className="gap-2.5">
            <View className="bg-white border border-lineSoft rounded-2xl p-3.5">
              <Text className="text-ink font-black text-sm">
                Step 1 · Lesson {lessonNum} Vocabulary ({lessonWords.length} words)
              </Text>
              <Text className="text-muted text-xs mt-0.5 leading-4">
                {showMeaning
                  ? 'သဒ္ဒါမဖတ်မီ စပီကာပုံကို နှိပ်ပြီး ဝေါဟာရအသံထွက်များကို နားထောင်လေ့ကျင့်ပါ။'
                  : 'အဓိပ္ပာယ်ကို ဖျောက်ထားပါတယ် — အပေါ်က "မြန်မာ" ခလုတ်နှိပ်ပြီး ပြန်ဖွင့်နိုင်ပါတယ်။'}
              </Text>
            </View>
            {lessonWords.map((w, idx) => {
              const saved = isBookmarked(w.jp, w.rd);
              return (
                <View
                  key={`${w.jp}-${idx}`}
                  className="bg-white border border-line rounded-2xl p-3.5"
                >
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-row items-start gap-2.5 flex-1">
                      <Text className="text-faint font-extrabold text-xs mt-1">
                        {idx + 1}.
                      </Text>
                      <View className="flex-1">
                        <RubyText text={w.jp} reading={w.rd} fontSize={18} rubySize={10.5} />
                        {showRomaji && w.rom ? (
                          <Text className="text-primary text-xs font-semibold mt-0.5">
                            {w.rom}
                          </Text>
                        ) : null}
                        {showMeaning ? (
                          <>
                            <Text className="text-ink font-bold text-[13px] mt-1.5">
                              {w.en}
                            </Text>
                            <Text className="text-muted text-xs mt-0.5 leading-4">
                              {w.my}
                            </Text>
                          </>
                        ) : null}
                      </View>
                    </View>

                    <View className="flex-row items-center gap-1.5">
                      <Pressable
                        onPress={() => toggleBookmark(w.jp, w.rd)}
                        className={`w-8 h-8 rounded-full border items-center justify-center ${
                          saved
                            ? 'bg-amber-50 border-amber-400'
                            : 'bg-subtle border-line'
                        }`}
                      >
                        <Ionicons
                          name={saved ? 'bookmark' : 'bookmark-outline'}
                          size={14}
                          color={saved ? '#d97706' : '#475569'}
                        />
                      </Pressable>
                      <AudioButton text={w.rd || w.jp} size="sm" />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        {/* TAB 2: SENTENCES (BUNKEI & REIBUN) */}
        {activeTab === 'sentences' ? (
          <View className="gap-4">
            {bunkei.length > 0 ? (
              <View className="bg-white border border-line rounded-2xl p-4 gap-3">
                <View>
                  <Text className="text-ink font-black text-[15px]">
                    第{lessonNum}課 文型 (Core Sentence Patterns)
                  </Text>
                  <Text className="text-muted text-xs mt-0.5">
                    ဒီသင်ခန်းစာအတွက် အဓိကဝါကျတည်ဆောက်ပုံများ။
                  </Text>
                </View>
                {bunkei.map((b: any) => (
                  <View
                    key={b.no}
                    className="bg-subtle border border-lineSoft rounded-xl p-3 flex-row items-center justify-between gap-2.5"
                  >
                    <View className="flex-1">
                      <View className="flex-row items-center gap-1.5 mb-1 flex-wrap">
                        <View className="bg-ink px-1.5 py-0.5 rounded">
                          <Text className="text-white text-[10px] font-extrabold">
                            Pattern {b.no}
                          </Text>
                        </View>
                        <Text className="text-primary text-[11px] font-extrabold">
                          {b.pattern}
                        </Text>
                      </View>
                      <RubyText text={b.jp} reading={b.rd} fontSize={15.5} />
                      {b.altJp ? (
                        <Text className="text-muted text-xs mt-0.5">
                          {b.altJp}
                        </Text>
                      ) : null}
                      {showRomaji && b.rom ? (
                        <Text className="text-primary text-xs font-semibold mt-1">
                          {b.rom}
                        </Text>
                      ) : null}
                      {showMeaning && b.my ? (
                        <Text className="text-muted text-xs mt-0.5 leading-4">
                          {b.my}
                        </Text>
                      ) : null}
                    </View>
                    <AudioButton text={b.rd || b.jp} size="sm" />
                  </View>
                ))}
              </View>
            ) : null}

            {reibun.length > 0 ? (
              <View className="bg-white border border-line rounded-2xl p-4 gap-3">
                <View>
                  <Text className="text-ink font-black text-[15px]">
                    第{lessonNum}課 例文 (Example Q&A Pairs)
                  </Text>
                  <Text className="text-muted text-xs mt-0.5">
                    နေ့စဉ်သုံး အမေး/အဖြေ နမူနာစာကြောင်းတွဲများ။
                  </Text>
                </View>
                {reibun.map((r: any) => (
                  <View
                    key={r.no}
                    className="border border-lineSoft rounded-xl p-3 gap-2 bg-white"
                  >
                    <View className="flex-row items-start justify-between gap-2">
                      <View className="flex-row items-start gap-1.5 flex-1">
                        <Text className="text-muted font-extrabold text-xs mt-1">
                          {r.no})
                        </Text>
                        <View className="flex-1">
                          <RubyText text={r.q} reading={r.qRd} fontSize={15} />
                          {showRomaji && r.qRom ? (
                            <Text className="text-primary text-xs font-semibold mt-0.5">
                              {r.qRom}
                            </Text>
                          ) : null}
                          {showMeaning && r.qMy ? (
                            <Text className="text-muted text-xs mt-0.5">
                              {r.qMy}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                      <AudioButton text={r.qRd || r.q} size="sm" />
                    </View>

                    <View className="bg-subtle border-l-4 border-primary rounded-lg p-2.5 flex-row items-center justify-between gap-2">
                      <View className="flex-1">
                        <RubyText text={r.a} reading={r.aRd} fontSize={14.5} />
                        {r.altA ? (
                          <Text className="text-muted text-xs mt-0.5">
                            {r.altA}
                          </Text>
                        ) : null}
                        {showRomaji && r.aRom ? (
                          <Text className="text-primary text-xs font-semibold mt-0.5">
                            {r.aRom}
                          </Text>
                        ) : null}
                        {showMeaning && r.aMy ? (
                          <Text className="text-muted text-xs mt-0.5">
                            {r.aMy}
                          </Text>
                        ) : null}
                      </View>
                      <AudioButton text={r.aRd || r.a} size="sm" />
                    </View>

                    {r.followUp ? (
                      <View className="pt-2 border-t border-dashed border-lineSoft gap-1.5">
                        <View className="flex-row items-start justify-between gap-2">
                          <View className="flex-1">
                            <RubyText
                              text={r.followUp.q}
                              reading={r.followUp.qRd}
                              fontSize={14.5}
                            />
                            <Text className="text-muted text-xs mt-0.5">
                              {r.followUp.qMy}
                            </Text>
                          </View>
                          <AudioButton
                            text={r.followUp.qRd || r.followUp.q}
                            size="sm"
                          />
                        </View>
                        <View className="bg-subtle border-l-4 border-primary rounded-lg p-2.5 flex-row items-center justify-between gap-2">
                          <View className="flex-1">
                            <RubyText
                              text={r.followUp.a}
                              reading={r.followUp.aRd}
                              fontSize={14.5}
                            />
                            <Text className="text-muted text-xs mt-0.5">
                              {r.followUp.aMy}
                            </Text>
                          </View>
                          <AudioButton
                            text={r.followUp.aRd || r.followUp.a}
                            size="sm"
                          />
                        </View>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB 3: GRAMMAR NOTES */}
        {activeTab === 'grammar' ? (
          <View className="gap-3">
            {grammar.map((g, idx) => (
              <View
                key={`${g.no}-${idx}`}
                className="bg-white border border-line rounded-2xl p-4 gap-2.5"
              >
                <View className="flex-row items-center gap-2 flex-wrap">
                  <View className="bg-ink px-2 py-0.5 rounded-md">
                    <Text className="text-white text-[11px] font-extrabold">
                      Point {g.no}
                    </Text>
                  </View>
                  <Text className="text-ink font-black text-[15px] flex-1">
                    {g.title}
                  </Text>
                </View>

                {showMeaning && g.titleMy ? (
                  <Text className="text-muted text-xs font-bold">
                    {g.titleMy}
                  </Text>
                ) : null}

                {g.formula ? (
                  <View className="bg-subtle border border-dashed border-line rounded-xl p-2.5">
                    <Text className="text-primary text-xs font-extrabold">
                      📐 Formula: {g.formula}
                    </Text>
                  </View>
                ) : null}

                {showMeaning && g.explanations.length > 0 ? (
                  <View className="gap-1.5">
                    {g.explanations.map((exp, eIdx) => (
                      <View key={eIdx} className="flex-row items-start gap-1.5">
                        <Text className="text-primary font-extrabold text-xs">
                          •
                        </Text>
                        <Text className="text-ink text-[13px] leading-5 flex-1">
                          {exp}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {g.subRules.length > 0 ? (
                  <View className="gap-2.5">
                    {g.subRules.map((sr, srIdx) => (
                      <View
                        key={srIdx}
                        className="bg-surface border border-lineSoft rounded-xl p-3 gap-2"
                      >
                        <Text className="text-ink font-black text-[13px]">
                          {sr.label}
                        </Text>
                        {showMeaning && sr.textMy ? (
                          <Text className="text-inkSecondary text-xs leading-5">
                            {sr.textMy}
                          </Text>
                        ) : null}
                        {sr.examples.map((ex, exIdx) => (
                          <View
                            key={exIdx}
                            className="bg-white border border-lineSoft rounded-lg p-2.5 flex-row items-center justify-between gap-2"
                          >
                            <View className="flex-1">
                              <RubyText text={ex.jp} reading={ex.rd} fontSize={14.5} />
                              {showRomaji && ex.rom ? (
                                <Text className="text-primary text-xs font-semibold mt-0.5">
                                  {ex.rom}
                                </Text>
                              ) : null}
                              {showMeaning && ex.my ? (
                                <Text className="text-muted text-xs mt-0.5">
                                  {ex.my}
                                </Text>
                              ) : null}
                              {ex.ans ? (
                                <Text className="text-primary text-xs font-bold mt-0.5">
                                  ➔ {ex.ans}
                                </Text>
                              ) : null}
                            </View>
                            <AudioButton text={ex.rd || ex.jp} size="sm" />
                          </View>
                        ))}
                        {showMeaning && sr.note ? (
                          <View className="bg-amber-50 border border-amber-300 border-l-4 rounded-lg p-2.5">
                            <Text className="text-amber-900 text-xs leading-4 font-semibold">
                              ⚠️ မှတ်ချက်: {sr.note}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    ))}
                  </View>
                ) : null}

                {g.subPoints.length > 0 ? (
                  <View className="bg-subtle rounded-xl p-3 gap-1.5">
                    {g.subPoints.map((sp, spIdx) => (
                      <Text
                        key={spIdx}
                        className="text-inkSecondary text-xs leading-4"
                      >
                        • {sp}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {g.subRules.length === 0 && g.examples.length > 0 ? (
                  <View className="gap-2 pt-1">
                    <Text className="text-muted text-[11px] font-extrabold uppercase">
                      Examples (နမူနာဝါကျများ)
                    </Text>
                    {g.examples.map((ex, exIdx) => (
                      <View
                        key={exIdx}
                        className="bg-subtle border border-lineSoft rounded-xl p-3 flex-row items-center justify-between gap-2"
                      >
                        <View className="flex-1">
                          <RubyText text={ex.jp} reading={ex.rd} fontSize={14.5} />
                          {showRomaji && ex.rom ? (
                            <Text className="text-primary text-xs font-semibold mt-0.5">
                              {ex.rom}
                            </Text>
                          ) : null}
                          {showMeaning && ex.my ? (
                            <Text className="text-muted text-xs mt-0.5">
                              {ex.my}
                            </Text>
                          ) : null}
                          {ex.ans ? (
                            <Text className="text-primary text-xs font-bold mt-0.5">
                              ➔ {ex.ans}
                            </Text>
                          ) : null}
                        </View>
                        <AudioButton text={ex.rd || ex.jp} size="sm" />
                      </View>
                    ))}
                  </View>
                ) : null}

                {showMeaning && g.notes.length > 0 ? (
                  <View className="bg-amber-50 border border-amber-300 border-l-4 rounded-xl p-3 gap-1">
                    <Text className="text-amber-900 font-black text-xs">
                      ⚠️ မှတ်ချက် (Common Mistake &amp; Tip)
                    </Text>
                    {g.notes.map((n, nIdx) => (
                      <Text key={nIdx} className="text-amber-900 text-xs leading-4">
                        {n}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}

            {referenceNotes.length > 0 ? (
              <View className="bg-white border border-line rounded-2xl p-4 gap-3">
                <Text className="text-ink font-black text-[15px]">
                  📚 参考語彙と情報 (Reference Charts)
                </Text>
                {referenceNotes.map((blk, bIdx) => (
                  <View key={bIdx} className="bg-surface border border-lineSoft rounded-xl p-3 gap-2">
                    <Text className="text-ink font-black text-[13px]">
                      {blk.title}{showMeaning && blk.titleMy ? ` — ${blk.titleMy}` : ''}
                    </Text>
                    {showMeaning && blk.noteMy ? (
                      <Text className="text-inkSecondary text-xs leading-4">{blk.noteMy}</Text>
                    ) : null}
                    {blk.items.map((item, iIdx) => (
                      <View
                        key={iIdx}
                        className="bg-white border border-lineSoft rounded-lg p-2.5 flex-row items-center justify-between gap-2"
                      >
                        <View className="flex-1">
                          <RubyText text={item.jp} reading={item.rd} fontSize={14} />
                          {showRomaji && item.rom ? (
                            <Text className="text-primary text-xs font-semibold mt-0.5">{item.rom}</Text>
                          ) : null}
                          {showMeaning && item.my ? (
                            <Text className="text-muted text-xs mt-0.5">{item.my}</Text>
                          ) : null}
                        </View>
                        <AudioButton text={item.rd || item.jp} size="sm" />
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB 4: DIALOGUE (KAIWA) */}
        {activeTab === 'dialogue' && kaiwa ? (
          <View className="bg-white border border-line rounded-2xl p-4 gap-3">
            <View className="gap-1">
              {kaiwa.cd || kaiwa.page ? (
                <View className="flex-row gap-1.5 mb-1">
                  {kaiwa.cd ? (
                    <View className="bg-ink px-2 py-0.5 rounded">
                      <Text className="text-white text-[10.5px] font-extrabold">
                        {kaiwa.cd}
                      </Text>
                    </View>
                  ) : null}
                  {kaiwa.page ? (
                    <View className="bg-subtle border border-lineSoft px-2 py-0.5 rounded">
                      <Text className="text-muted text-[10.5px] font-bold">
                        Page {kaiwa.page}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <Text className="text-ink font-black text-base">
                第{lessonNum}課 会話: {kaiwa.title}
                {kaiwa.titleMy ? ` (${kaiwa.titleMy})` : ''}
              </Text>
              {kaiwa.setting ? (
                <Text className="text-muted text-xs leading-4">
                  {kaiwa.setting}
                </Text>
              ) : null}
            </View>

            {kaiwa.characters.length > 0 ? (
              <View className="flex-row flex-wrap gap-1.5">
                {kaiwa.characters.map((c, idx) => (
                  <View
                    key={idx}
                    className="bg-subtle border border-lineSoft rounded-lg px-2.5 py-1.5"
                  >
                    <Text className="text-ink text-xs font-bold">
                      {c.name}: <Text className="text-muted font-normal">{c.note}</Text>
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View className="gap-2.5">
              {kaiwa.lines.map((line, lIdx) => (
                <View
                  key={lIdx}
                  className="border border-lineSoft rounded-xl p-3 bg-white flex-row items-start gap-2.5"
                >
                  <View
                    className={`px-2 py-1 rounded-md min-w-[54px] items-center ${
                      line.role === 'A'
                        ? 'bg-ink'
                        : line.role === 'B'
                          ? 'bg-inkSecondary'
                          : 'bg-muted'
                    }`}
                  >
                    <Text className="text-white text-[11px] font-extrabold">
                      {line.speaker}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <RubyText text={line.jp} reading={line.rd} fontSize={15} />
                    {line.rom ? (
                      <Text className="text-primary text-xs font-semibold mt-0.5">
                        {line.rom}
                      </Text>
                    ) : null}
                    <Text className="text-muted text-xs mt-0.5 leading-4">
                      {line.my}
                    </Text>
                  </View>
                  <AudioButton text={line.rd || line.jp} size="sm" />
                </View>
              ))}
            </View>

            {kaiwa.culturalNotes.length > 0 ? (
              <View className="bg-subtle border-l-4 border-primary rounded-xl p-3 gap-1">
                <Text className="text-ink font-extrabold text-xs">
                  💡 ယဉ်ကျေးမှုမှတ်စုများ (Cultural Notes)
                </Text>
                {kaiwa.culturalNotes.map((n, nIdx) => (
                  <Text key={nIdx} className="text-muted text-xs leading-4">
                    • {n}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* TAB 5: EXERCISES (RENSHUU A/B/C & MONDAI + QUICK VOCAB CHECK) */}
        {activeTab === 'exercises' ? (
          <View className="gap-3">
            <LessonExercises
              lessonNum={lessonNum}
              exercisesData={exercisesData}
              showRomaji={showRomaji}
              showMeaning={showMeaning}
            />

            <View className="bg-white border border-line rounded-2xl p-4 gap-3">
              <View>
                <Text className="text-ink font-black text-[15px]">
                  🎯 Lesson {lessonNum} Quick Vocab Check (10 Questions)
                </Text>
                <Text className="text-muted text-xs mt-0.5 leading-4">
                  နောက်သင်ခန်းစာသို့ မကူးမီ ဒီသင်ခန်းစာမှ ဝေါဟာရများကို စစ်ဆေးလေ့ကျင့်ပါ။
                </Text>
              </View>
              <Pressable
                onPress={startLessonQuiz}
                className="bg-primary py-3 px-4 rounded-xl items-center active:opacity-90"
              >
                <Text className="text-white text-xs font-extrabold">
                  Start Mini Quiz →
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Bottom Guided Prev / Next Step Bar */}
        <View className="flex-row items-center justify-between bg-white border border-line rounded-2xl p-3 mt-1 gap-2">
          <Pressable
            disabled={!prevTab}
            onPress={() => prevTab && setActiveTab(prevTab.id)}
            className={`px-3 py-2.5 rounded-xl border border-line ${
              prevTab ? 'bg-subtle' : 'opacity-40'
            }`}
          >
            <Text className="text-ink text-xs font-bold">
              {prevTab ? `← Step ${prevTab.num}` : '← Start'}
            </Text>
          </Pressable>

          {nextTab ? (
            <Pressable
              onPress={() => setActiveTab(nextTab.id)}
              className="bg-ink px-4 py-2.5 rounded-xl flex-1 items-center"
            >
              <Text className="text-white text-xs font-extrabold">
                Next: Step {nextTab.num} →
              </Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={() => {
                if (!completed) toggleLessonCompleted(lessonNum);
                if (lessonNum < 25) goToLesson(lessonNum + 1);
              }}
              className="bg-ok px-4 py-2.5 rounded-xl flex-1 items-center"
            >
              <Text className="text-white text-xs font-extrabold">
                {lessonNum < 25 ? `✓ Done & Next L${lessonNum + 1} →` : '✓ Lesson Complete'}
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
      )}

      {/* Inline Lesson Quiz Modal */}
      <Modal
        visible={quiz !== null}
        animationType="slide"
        onRequestClose={() => {
          stopSpeech();
          setQuiz(null);
        }}
      >
        <View
          style={{
            paddingTop: Math.max(insets.top, 16),
            paddingBottom: Math.max(insets.bottom, 16),
          }}
          className="flex-1 bg-surface px-4"
        >
          <View className="flex-row items-center justify-between py-2 border-b border-lineSoft mb-4">
            <Text className="text-ink font-black text-base">
              Lesson {lessonNum} Vocab Quiz
            </Text>
            <Pressable
              onPress={() => {
                stopSpeech();
                setQuiz(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-subtle border border-line"
            >
              <Text className="text-ink text-xs font-bold">Close</Text>
            </Pressable>
          </View>

          {quiz && !quiz.finished ? (
            <ScrollView contentContainerStyle={{ gap: 16, paddingBottom: 24 }}>
              <View className="flex-row justify-between items-center">
                <Text className="text-muted text-xs font-extrabold">
                  Question {quiz.curIndex + 1} of {quiz.questions.length}
                </Text>
                <Text className="text-primary text-xs font-extrabold">
                  Score: {quiz.score}
                </Text>
              </View>

              <View className="h-2 bg-subtle rounded-full overflow-hidden">
                <View
                  className="h-full bg-primary rounded-full"
                  style={{
                    width: `${Math.round(
                      ((quiz.curIndex + 1) / quiz.questions.length) * 100
                    )}%`,
                  }}
                />
              </View>

              <View className="bg-white border border-line rounded-2xl p-6 items-center gap-2">
                <RubyText
                  text={quiz.questions[quiz.curIndex].jp}
                  reading={quiz.questions[quiz.curIndex].rd}
                  fontSize={28}
                  rubySize={12}
                  center
                />
                {quiz.questions[quiz.curIndex].rom ? (
                  <Text className="text-primary text-xs font-bold">
                    {quiz.questions[quiz.curIndex].rom}
                  </Text>
                ) : null}
                <View className="mt-2">
                  <AudioButton
                    text={quiz.questions[quiz.curIndex].speakText}
                    variant="pill"
                    label="Listen Pronunciation"
                  />
                </View>
              </View>

              <View className="gap-2.5">
                {quiz.questions[quiz.curIndex].options.map((opt, idx) => {
                  let cls = 'bg-white border-line';
                  if (quiz.answered) {
                    if (opt.isCorrect) cls = 'bg-okBg border-ok';
                    else if (quiz.selectedOpt === idx) cls = 'bg-badBg border-bad';
                  }
                  return (
                    <Pressable
                      key={idx}
                      disabled={quiz.answered}
                      onPress={() => selectQuizOption(opt.isCorrect, idx)}
                      className={`border rounded-2xl p-4 ${cls}`}
                    >
                      <Text className="text-ink font-bold text-sm">
                        {opt.text}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {quiz.answered ? (
                <Pressable
                  onPress={nextQuizStep}
                  className="bg-ink py-3.5 rounded-2xl items-center"
                >
                  <Text className="text-white font-extrabold text-sm">
                    {quiz.curIndex + 1 < quiz.questions.length
                      ? 'Next Question →'
                      : 'View Result →'}
                  </Text>
                </Pressable>
              ) : null}
            </ScrollView>
          ) : null}

          {quiz && quiz.finished ? (
            <View className="flex-1 items-center justify-center gap-3 px-4">
              <Text className="text-primary font-black text-5xl">
                {quiz.score} / {quiz.questions.length}
              </Text>
              <Text className="text-ink font-black text-lg">
                Lesson {lessonNum} Quiz Completed!
              </Text>
              <Text className="text-muted text-sm">
                Accuracy: {Math.round((quiz.score / quiz.questions.length) * 100)}%
              </Text>
              <View className="flex-row gap-3 mt-4">
                <Pressable
                  onPress={startLessonQuiz}
                  className="bg-ink px-5 py-3 rounded-xl"
                >
                  <Text className="text-white font-extrabold text-sm">
                    Try Again ↺
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    stopSpeech();
                    setQuiz(null);
                  }}
                  className="bg-white border border-line px-5 py-3 rounded-xl"
                >
                  <Text className="text-ink font-extrabold text-sm">
                    Back to Lesson
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}
