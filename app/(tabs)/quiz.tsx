import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import AudioButton from '../../src/components/AudioButton';
import BrandLoader from '../../src/components/BrandLoader';
import RubyText from '../../src/components/RubyText';
import SelectModal from '../../src/components/SelectModal';
import { useStudy } from '../../src/context/StudyContext';
import { CONJUNCTION_QUESTIONS_N5 } from '../../src/data/conjunctionData';
import { GRAMMAR_QUESTIONS_N5 } from '../../src/data/grammarQuizData';
import { DAKUTEN, KANA_ROWS } from '../../src/data/kanaData';
import { BASIC_COUNT, COUNTERS, GREETINGS } from '../../src/data/topicsData';
import { MINNA, WORDS } from '../../src/data/wordsData';
import { shuffle, speakJapanese, stopSpeech } from '../../src/utils/speech';

type QuizMode = 'kana' | 'kotoba' | 'basics' | 'grammar' | 'conjunction';
type KotobaDir = 'jp-mm' | 'mm-jp' | 'mixed';
type ScopeMode = 'all' | 'single' | 'range';

interface QuizOption {
  text: string;
  rd?: string;
  isCorrect: boolean;
}

interface BuiltQuestion {
  type: QuizMode;
  direction?: 'jp-mm' | 'mm-jp';
  isMeaningPrompt?: boolean;
  lessonBadge?: string;
  cue?: string;
  prompt: string;
  promptRd?: string;
  sub?: string;
  speakText?: string;
  note?: string;
  options: QuizOption[];
}

const LESSON_OPTIONS = Array.from({ length: 25 }, (_, i) => ({
  label: `Lesson ${i + 1} (第${i + 1}課)`,
  value: i + 1,
}));

export default function QuizScreen() {
  const params = useLocalSearchParams<{ type?: string; lesson?: string }>();
  const { quizHistory, recordQuizResult } = useStudy();

  const [quizType, setQuizType] = useState<QuizMode>('kana');
  const [kotobaDirection, setKotobaDirection] = useState<KotobaDir>('jp-mm');
  const [scriptType, setScriptType] = useState<'hiragana' | 'katakana'>('hiragana');
  const [questionCount, setQuestionCount] = useState(20);

  const [scopeMode, setScopeMode] = useState<ScopeMode>('all');
  const [selectedLesson, setSelectedLesson] = useState(1);
  const [rangeFrom, setRangeFrom] = useState(1);
  const [rangeTo, setRangeTo] = useState(5);

  const [phase, setPhase] = useState<'setup' | 'loading' | 'playing' | 'result'>('setup');
  const [showMobileOptions, setShowMobileOptions] = useState(false);
  const [questions, setQuestions] = useState<BuiltQuestion[]>([]);
  const [curIndex, setCurIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const quizBuildTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (quizBuildTimerRef.current) clearTimeout(quizBuildTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (
      params.type === 'kana' ||
      params.type === 'kotoba' ||
      params.type === 'basics' ||
      params.type === 'grammar' ||
      params.type === 'conjunction'
    ) {
      setQuizType(params.type);
    }
    if (params.lesson) {
      const n = Number(params.lesson);
      if (n >= 1 && n <= 25) {
        setQuizType('kotoba');
        setScopeMode('single');
        setSelectedLesson(n);
      }
    }
  }, [params.type, params.lesson]);

  function matchesLessonScope(lessonNumber?: number): boolean {
    if (scopeMode === 'all') return true;
    if (scopeMode === 'single') return Number(lessonNumber) === selectedLesson;
    const n = Number(lessonNumber);
    return n >= rangeFrom && n <= rangeTo;
  }

  function shouldAutoSpeak(q?: BuiltQuestion): boolean {
    return Boolean(q && q.speakText && q.type !== 'conjunction' && q.type !== 'grammar');
  }

  function buildQuizQuestions(): BuiltQuestion[] {
    const built: BuiltQuestion[] = [];

    if (quizType === 'kana') {
      const basicList: Array<{ hira: string; kata: string; rom: string }> = [];
      KANA_ROWS.forEach((r) => {
        r.items.forEach((it) => {
          if (it) basicList.push({ hira: it[0] || '', kata: it[1], rom: it[2] });
        });
      });
      DAKUTEN.forEach((it) => {
        basicList.push({ hira: it[0], kata: it[1], rom: it[2] });
      });

      const allRom = basicList.map((b) => b.rom);
      const shuffled = shuffle(basicList);
      const count = Math.min(questionCount, shuffled.length);

      for (let i = 0; i < count; i++) {
        const item = shuffled[i];
        const char = scriptType === 'katakana' ? item.kata : item.hira;
        const wrong = shuffle(allRom.filter((r) => r !== item.rom)).slice(0, 3);
        built.push({
          type: 'kana',
          prompt: char,
          sub: scriptType === 'katakana' ? 'Katakana' : 'Hiragana',
          speakText: char,
          options: shuffle([
            { text: item.rom, isCorrect: true },
            ...wrong.map((w) => ({ text: w, isCorrect: false })),
          ]),
        });
      }
    } else if (quizType === 'kotoba') {
      const minnaPool = MINNA as Array<any>;
      const wordsPool = WORDS as Array<any>;
      let subset =
        scopeMode === 'all'
          ? wordsPool
          : minnaPool.filter((w) => matchesLessonScope(w.l));
      if (subset.length < 4) subset = minnaPool;

      const meaningPool = [...new Set(minnaPool.map((item) => `${item.en} · ${item.my}`))];
      const jpMap = new Map<string, string>();
      minnaPool.forEach((item) => {
        if (item.jp && !jpMap.has(item.jp)) jpMap.set(item.jp, item.rd || '');
      });
      const jpPool = Array.from(jpMap.entries()).map(([jp, rd]) => ({ jp, rd }));

      const shuffled = shuffle(subset);
      const count = Math.min(questionCount, shuffled.length);

      for (let i = 0; i < count; i++) {
        const w = shuffled[i];
        const dir: 'jp-mm' | 'mm-jp' =
          kotobaDirection === 'mixed'
            ? Math.random() < 0.5
              ? 'jp-mm'
              : 'mm-jp'
            : kotobaDirection;
        const meaningText = [w.en, w.my].filter(Boolean).join(' · ');

        if (dir === 'mm-jp') {
          const wrong = shuffle(jpPool.filter((it) => it.jp !== w.jp)).slice(0, 3);
          const rdPart = w.rd && w.rd !== w.jp ? ` (${w.rd})` : '';
          const romPart = w.rom ? ` · ${w.rom}` : '';
          built.push({
            type: 'kotoba',
            direction: 'mm-jp',
            isMeaningPrompt: true,
            lessonBadge: w.l ? `Lesson ${w.l}` : undefined,
            cue: 'Choose the matching Japanese word (ဂျပန်စကားလုံး ရွေးပါ):',
            prompt: meaningText,
            note: `${w.jp}${rdPart}${romPart}`,
            options: shuffle([
              { text: w.jp, rd: w.rd || '', isCorrect: true },
              ...wrong.map((item) => ({
                text: item.jp,
                rd: item.rd,
                isCorrect: false,
              })),
            ]),
          });
        } else {
          const wrong = shuffle(meaningPool.filter((m) => m !== meaningText)).slice(0, 3);
          built.push({
            type: 'kotoba',
            direction: 'jp-mm',
            lessonBadge: w.l ? `Lesson ${w.l}` : undefined,
            prompt: w.jp,
            promptRd: w.rd || '',
            sub: w.rom || '',
            speakText: w.rd || w.jp,
            options: shuffle([
              { text: meaningText, isCorrect: true },
              ...wrong.map((text) => ({ text, isCorrect: false })),
            ]),
          });
        }
      }
    } else if (quizType === 'grammar' || quizType === 'conjunction') {
      const isGrammar = quizType === 'grammar';
      const source = isGrammar ? GRAMMAR_QUESTIONS_N5 : CONJUNCTION_QUESTIONS_N5;
      let filtered = source.filter((q) => matchesLessonScope(q.l));
      if (filtered.length === 0) filtered = source;

      const cue = isGrammar
        ? 'Choose the right grammar form (မှန်ကန်သော သဒ္ဒါပုံစံ ရွေးပါ):'
        : 'Choose the right particle / conjunction (စကားဆက် ရွေးပါ):';

      const shuffled = shuffle(filtered);
      const count = Math.min(questionCount, shuffled.length);

      for (let i = 0; i < count; i++) {
        const item = shuffled[i];
        built.push({
          type: quizType,
          lessonBadge: `Lesson ${item.l}`,
          cue,
          prompt: item.jp,
          sub: item.my,
          speakText: item.fullJp,
          note: item.note,
          options: shuffle(
            item.options.map((optText) => ({
              text: optText,
              isCorrect: optText === item.answer,
            }))
          ),
        });
      }
    } else {
      const basicsList = [
        ...BASIC_COUNT.map((r) => ({
          prompt: r[1],
          sub: r[2],
          speakText: r[1],
          ans: `${r[3]} · ${r[4]}`,
        })),
        ...COUNTERS.flatMap((c) =>
          c.rows.map((r) => ({
            prompt: r[1],
            sub: `${r[2]} (${c.en})`,
            speakText: r[1],
            ans: `${r[3]} · ${r[4]}`,
          }))
        ),
        ...GREETINGS.map((g) => ({
          prompt: g.jp,
          sub: g.rom,
          speakText: g.jp,
          ans: `${g.en} · ${g.my}`,
        })),
      ];
      const allAns = basicsList.map((b) => b.ans);
      const shuffled = shuffle(basicsList);
      const count = Math.min(questionCount, shuffled.length);

      for (let i = 0; i < count; i++) {
        const target = shuffled[i];
        const wrong = shuffle(allAns.filter((a) => a !== target.ans)).slice(0, 3);
        built.push({
          type: 'basics',
          prompt: target.prompt,
          sub: target.sub,
          speakText: target.speakText,
          options: shuffle([
            { text: target.ans, isCorrect: true },
            ...wrong.map((text) => ({ text, isCorrect: false })),
          ]),
        });
      }
    }

    return built;
  }

  function generateQuiz() {
    if (quizBuildTimerRef.current) clearTimeout(quizBuildTimerRef.current);
    stopSpeech();
    setPhase('loading');

    requestAnimationFrame(() => {
      quizBuildTimerRef.current = setTimeout(() => {
        const built = buildQuizQuestions();
        if (built.length === 0) {
          setPhase('setup');
          return;
        }
        setQuestions(built);
        setCurIndex(0);
        setScore(0);
        setAnswered(false);
        setSelectedOpt(null);
        setPhase('playing');
        if (shouldAutoSpeak(built[0])) {
          speakJapanese(built[0].speakText);
        }
      }, 280);
    });
  }

  function handleSelectOption(isCorrect: boolean, idx: number) {
    if (answered) return;
    setAnswered(true);
    setSelectedOpt(idx);
    if (isCorrect) setScore((s) => s + 1);
  }

  function handleNext() {
    if (curIndex + 1 < questions.length) {
      const next = curIndex + 1;
      setCurIndex(next);
      setAnswered(false);
      setSelectedOpt(null);
      if (shouldAutoSpeak(questions[next])) {
        speakJapanese(questions[next].speakText);
      }
    } else {
      const accuracy = Math.round((score / questions.length) * 100);
      const scopeLabel =
        quizType === 'kana'
          ? scriptType
          : quizType === 'basics'
            ? 'Basics'
            : scopeMode === 'all'
              ? 'All L1–25'
              : scopeMode === 'single'
                ? `L${selectedLesson}`
                : `L${rangeFrom}–${rangeTo}`;
      recordQuizResult({
        type: quizType.toUpperCase(),
        scope: scopeLabel,
        score,
        total: questions.length,
        accuracy,
      });
      setPhase('result');
    }
  }

  const modeCards: Array<{ id: QuizMode; title: string; sub: string; badge: string }> = [
    { id: 'kana', title: 'Kana', sub: 'Hiragana & Katakana', badge: 'あ' },
    { id: 'kotoba', title: 'Kotoba', sub: '1,523 N5 Vocab', badge: '語' },
    { id: 'grammar', title: 'Grammar', sub: 'Patterns & Usage', badge: '文' },
    { id: 'conjunction', title: 'စကားဆက်', sub: 'Particles & Links', badge: '助' },
    { id: 'basics', title: 'Basics', sub: 'Numbers & Counters', badge: '基' },
  ];

  const supportsLessonScope =
    quizType === 'kotoba' || quizType === 'grammar' || quizType === 'conjunction';
  const hasSecondaryOptions = quizType !== 'basics';

  const scopeSummaryText =
    scopeMode === 'all'
      ? 'All (1–25)'
      : scopeMode === 'single'
        ? `Lesson ${selectedLesson} (၁ ခန်း)`
        : `L${rangeFrom}–L${rangeTo}`;

  const directionSummaryText =
    kotobaDirection === 'jp-mm'
      ? 'JP → MM'
      : kotobaDirection === 'mm-jp'
        ? 'MM → JP'
        : 'Mixed';

  const optionsSummaryText =
    quizType === 'kana'
      ? scriptType === 'hiragana'
        ? 'Hiragana (あ)'
        : 'Katakana (ア)'
      : quizType === 'kotoba'
        ? `${directionSummaryText} · ${scopeSummaryText}`
        : scopeSummaryText;

  const currentQ = questions[curIndex];

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ padding: 16, paddingBottom: 36, gap: 14 }}
    >
      {/* LOADING PHASE */}
      {phase === 'loading' ? (
        <View style={{ minHeight: 380, justifyContent: 'center', alignItems: 'center' }}>
          <BrandLoader
            size={72}
            title="Preparing Quiz"
            subtitle="မေးခွန်းများ ပြင်ဆင်နေပါသည်..."
          />
        </View>
      ) : null}

      {/* SETUP PHASE (Web Option A Mobile Parity) */}
      {phase === 'setup' ? (
        <>
          <View className="bg-white border border-line rounded-2xl p-4 gap-4">
            {/* 1. Target Skill: 2x2 centered tiles + full-width Basics */}
            <View className="gap-2.5">
              <Text className="text-faint text-[11.5px] font-extrabold uppercase tracking-wider">
                Target Skill (အမျိုးအစား ရွေးရန်)
              </Text>

              <View className="gap-2">
                {[modeCards.slice(0, 2), modeCards.slice(2, 4)].map((pair, rIdx) => (
                  <View key={rIdx} className="flex-row gap-2">
                    {pair.map((m) => {
                      const active = quizType === m.id;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => setQuizType(m.id)}
                          className={`flex-1 border rounded-2xl p-3 items-center gap-1.5 ${
                            active
                              ? 'bg-ink border-ink'
                              : 'bg-white border-line'
                          }`}
                        >
                          <View
                            className={`w-9 h-9 rounded-xl items-center justify-center border ${
                              active
                                ? 'bg-white/15 border-white/25'
                                : 'bg-subtle border-lineSoft'
                            }`}
                          >
                            <Text
                              className={`font-black text-base ${
                                active ? 'text-white' : 'text-ink'
                              }`}
                            >
                              {m.badge}
                            </Text>
                          </View>
                          <Text
                            numberOfLines={1}
                            className={`font-extrabold text-[13.5px] text-center ${
                              active ? 'text-white' : 'text-ink'
                            }`}
                          >
                            {m.title}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className={`text-[10.5px] text-center ${
                              active ? 'text-white/80' : 'text-muted'
                            }`}
                          >
                            {m.sub}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}

                {/* 5th Card: Basics (full-width compact horizontal row) */}
                {(() => {
                  const m = modeCards[4];
                  const active = quizType === m.id;
                  return (
                    <Pressable
                      onPress={() => setQuizType(m.id)}
                      className={`border rounded-2xl px-3.5 py-2.5 flex-row items-center gap-3 ${
                        active ? 'bg-ink border-ink' : 'bg-white border-line'
                      }`}
                    >
                      <View
                        className={`w-9 h-9 rounded-xl items-center justify-center border ${
                          active
                            ? 'bg-white/15 border-white/25'
                            : 'bg-subtle border-lineSoft'
                        }`}
                      >
                        <Text
                          className={`font-black text-base ${
                            active ? 'text-white' : 'text-ink'
                          }`}
                        >
                          {m.badge}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text
                          className={`font-extrabold text-[13.5px] ${
                            active ? 'text-white' : 'text-ink'
                          }`}
                        >
                          {m.title}
                        </Text>
                        <Text
                          className={`text-[11px] ${
                            active ? 'text-white/80' : 'text-muted'
                          }`}
                        >
                          {m.sub}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })()}
              </View>
            </View>

            {/* 2. Question Count: Single clean 1-row bar */}
            <View className="gap-2">
              <Text className="text-faint text-[11.5px] font-extrabold uppercase tracking-wider">
                Question Count (မေးခွန်းအရေအတွက်)
              </Text>
              <View className="flex-row gap-2">
                {[10, 20, 30, 50].map((cnt) => {
                  const active = questionCount === cnt;
                  return (
                    <Pressable
                      key={cnt}
                      onPress={() => setQuestionCount(cnt)}
                      className={`flex-1 py-2.5 rounded-full border items-center flex-row justify-center gap-0.5 ${
                        active ? 'bg-ink border-ink' : 'bg-white border-line'
                      }`}
                    >
                      <Text
                        className={`text-[13px] font-extrabold ${
                          active ? 'text-white' : 'text-ink'
                        }`}
                      >
                        {cnt}
                      </Text>
                      <Text
                        className={`text-[10.5px] font-bold ${
                          active ? 'text-white/75' : 'text-muted'
                        }`}
                      >
                        Q
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Collapsible Secondary Options Summary + Drawer */}
            {hasSecondaryOptions ? (
              <View className="gap-3">
                <Pressable
                  onPress={() => setShowMobileOptions((prev) => !prev)}
                  className="bg-subtle border border-line rounded-2xl px-3.5 py-2.5 flex-row items-center justify-between gap-2 active:opacity-80"
                >
                  <View className="flex-1 min-w-0">
                    <Text className="text-faint text-[10.5px] font-extrabold uppercase">
                      ရွေးချယ်မှု
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="text-ink text-[13px] font-extrabold mt-0.5"
                    >
                      {optionsSummaryText}
                    </Text>
                  </View>
                  <Text className="text-primary text-xs font-extrabold">
                    {showMobileOptions ? 'ပိတ်ရန် ▴' : 'ပြင်ဆင်ရန် ▾'}
                  </Text>
                </Pressable>

                {showMobileOptions ? (
                  <View className="gap-3.5 pt-1">
                    {quizType === 'kana' ? (
                      <View className="gap-2">
                        <Text className="text-faint text-[11px] font-extrabold uppercase">
                          Choose Script (အက္ခရာ)
                        </Text>
                        <View className="flex-row gap-2">
                          {(['hiragana', 'katakana'] as const).map((s) => {
                            const active = scriptType === s;
                            return (
                              <Pressable
                                key={s}
                                onPress={() => setScriptType(s)}
                                className={`flex-1 py-2.5 rounded-full border items-center ${
                                  active
                                    ? 'bg-ink border-ink'
                                    : 'bg-white border-line'
                                }`}
                              >
                                <Text
                                  className={`text-xs font-extrabold ${
                                    active ? 'text-white' : 'text-ink'
                                  }`}
                                >
                                  {s === 'hiragana'
                                    ? 'あ Hiragana'
                                    : 'ア Katakana'}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}

                    {quizType === 'kotoba' ? (
                      <View className="gap-2">
                        <Text className="text-faint text-[11px] font-extrabold uppercase">
                          Direction (မေးခွန်းပုံစံ)
                        </Text>
                        <View className="flex-row gap-1.5">
                          {(
                            [
                              { id: 'jp-mm', label: 'JP → Meaning' },
                              { id: 'mm-jp', label: 'Meaning → JP' },
                              { id: 'mixed', label: 'Mixed' },
                            ] as const
                          ).map((d) => {
                            const active = kotobaDirection === d.id;
                            return (
                              <Pressable
                                key={d.id}
                                onPress={() => setKotobaDirection(d.id)}
                                className={`flex-1 py-2 px-1 rounded-full border items-center justify-center ${
                                  active
                                    ? 'bg-ink border-ink'
                                    : 'bg-white border-line'
                                }`}
                              >
                                <Text
                                  numberOfLines={1}
                                  className={`text-[11.5px] font-extrabold ${
                                    active ? 'text-white' : 'text-ink'
                                  }`}
                                >
                                  {d.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}

                    {supportsLessonScope ? (
                      <View className="gap-2.5">
                        <Text className="text-faint text-[11px] font-extrabold uppercase">
                          Lesson Scope (သင်ခန်းစာ)
                        </Text>
                        <View className="flex-row gap-1.5">
                          {(
                            [
                              { id: 'all', label: 'All (1–25)' },
                              { id: 'single', label: '1 Lesson' },
                              { id: 'range', label: 'Range' },
                            ] as const
                          ).map((sc) => {
                            const active = scopeMode === sc.id;
                            return (
                              <Pressable
                                key={sc.id}
                                onPress={() => setScopeMode(sc.id)}
                                className={`flex-1 py-2 px-1 rounded-full border items-center justify-center ${
                                  active
                                    ? 'bg-ink border-ink'
                                    : 'bg-white border-line'
                                }`}
                              >
                                <Text
                                  numberOfLines={1}
                                  className={`text-[11.5px] font-extrabold ${
                                    active ? 'text-white' : 'text-ink'
                                  }`}
                                >
                                  {sc.label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>

                        {scopeMode === 'single' ? (
                          <SelectModal
                            label="Target Lesson"
                            title="Select Lesson (1–25)"
                            value={selectedLesson}
                            options={LESSON_OPTIONS}
                            onChange={(v) => setSelectedLesson(v)}
                          />
                        ) : null}

                        {scopeMode === 'range' ? (
                          <View className="flex-row gap-2">
                            <View className="flex-1">
                              <SelectModal
                                label="From (မှ)"
                                title="From Lesson"
                                value={rangeFrom}
                                options={LESSON_OPTIONS}
                                onChange={(v) => {
                                  setRangeFrom(v);
                                  if (v > rangeTo) setRangeTo(v);
                                }}
                              />
                            </View>
                            <View className="flex-1">
                              <SelectModal
                                label="To (အထိ)"
                                title="To Lesson"
                                value={rangeTo}
                                options={LESSON_OPTIONS}
                                onChange={(v) => {
                                  setRangeTo(v);
                                  if (v < rangeFrom) setRangeFrom(v);
                                }}
                              />
                            </View>
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Start Button */}
            <Pressable
              onPress={generateQuiz}
              className="bg-ink py-3.5 rounded-full items-center shadow-sm active:opacity-90"
            >
              <Text className="text-white font-black text-[15px]">
                Start Quiz Now →
              </Text>
            </Pressable>
          </View>

          {/* Recent Quiz History */}
          {quizHistory.length > 0 ? (
            <View className="bg-white border border-line rounded-2xl p-4 gap-2">
              <Text className="text-ink font-extrabold text-sm">
                Recent Scores
              </Text>
              {quizHistory.slice(0, 5).map((h) => (
                <View
                  key={h.id}
                  className="flex-row items-center justify-between bg-subtle rounded-xl px-3 py-2"
                >
                  <View>
                    <Text className="text-ink font-bold text-xs">
                      {h.type} · {h.scope}
                    </Text>
                    <Text className="text-faint text-[10.5px]">
                      {new Date(h.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text className="text-primary font-black text-sm">
                    {h.score}/{h.total} ({h.accuracy}%)
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}

      {/* PLAYING PHASE */}
      {phase === 'playing' && currentQ ? (
        <View className="gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-muted text-xs font-extrabold">
              Question {curIndex + 1} of {questions.length}
            </Text>
            <View className="flex-row items-center gap-2">
              {currentQ.lessonBadge ? (
                <View className="bg-primary/10 px-2.5 py-0.5 rounded-full">
                  <Text className="text-primary text-[11px] font-extrabold">
                    {currentQ.lessonBadge}
                  </Text>
                </View>
              ) : null}
              <Text className="text-primary text-xs font-extrabold">
                Score: {score}
              </Text>
            </View>
          </View>

          <View className="h-2 bg-subtle rounded-full overflow-hidden">
            <View
              className="h-full bg-primary rounded-full"
              style={{
                width: `${Math.round(((curIndex + 1) / questions.length) * 100)}%`,
              }}
            />
          </View>

          <View className="bg-white border border-line rounded-2xl p-5 items-center gap-2">
            {currentQ.cue ? (
              <Text className="text-muted text-xs font-bold text-center">
                {currentQ.cue}
              </Text>
            ) : null}

            {currentQ.isMeaningPrompt ? (
              <Text className="text-ink font-black text-xl text-center leading-7">
                {currentQ.prompt}
              </Text>
            ) : (
              <RubyText
                text={currentQ.prompt}
                reading={currentQ.promptRd}
                fontSize={currentQ.type === 'kana' ? 42 : 24}
                rubySize={11}
                center
              />
            )}

            {currentQ.sub ? (
              <Text className="text-muted text-xs font-semibold text-center leading-4 mt-1">
                {currentQ.sub}
              </Text>
            ) : null}

            {currentQ.speakText ? (
              <View className="mt-2">
                <AudioButton
                  text={currentQ.speakText}
                  variant="pill"
                  label={
                    currentQ.type === 'grammar' || currentQ.type === 'conjunction'
                      ? 'Listen Full Sentence'
                      : 'Listen Pronunciation'
                  }
                />
              </View>
            ) : null}
          </View>

          <View className="gap-2.5">
            {currentQ.options.map((opt, idx) => {
              let cls = 'bg-white border-line';
              if (answered) {
                if (opt.isCorrect) cls = 'bg-okBg border-ok';
                else if (selectedOpt === idx) cls = 'bg-badBg border-bad';
              }
              return (
                <Pressable
                  key={idx}
                  disabled={answered}
                  onPress={() => handleSelectOption(opt.isCorrect, idx)}
                  className={`border rounded-2xl p-4 ${cls}`}
                >
                  {currentQ.direction === 'mm-jp' ? (
                    <RubyText text={opt.text} reading={opt.rd} fontSize={18} />
                  ) : (
                    <Text className="text-ink font-bold text-sm leading-5">
                      {opt.text}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          {answered && currentQ.note ? (
            <View className="bg-subtle border-l-4 border-primary rounded-xl p-3">
              <Text className="text-ink text-xs leading-5 font-medium">
                {currentQ.note}
              </Text>
            </View>
          ) : null}

          <View className="gap-2 pt-1">
            {answered ? (
              <Pressable
                onPress={handleNext}
                className="bg-ink py-3.5 rounded-full items-center active:opacity-90"
              >
                <Text className="text-white font-extrabold text-sm">
                  {curIndex + 1 < questions.length
                    ? 'Next Question →'
                    : 'View Result →'}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              onPress={() => {
                stopSpeech();
                setPhase('setup');
              }}
              className="py-2 items-center"
            >
              <Text className="text-faint text-xs font-bold">← End Quiz</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* RESULT PHASE */}
      {phase === 'result' ? (
        <View className="bg-white border border-line rounded-3xl p-6 items-center gap-3 mt-4">
          <Text className="text-primary font-black text-5xl">
            {score} / {questions.length}
          </Text>
          <Text className="text-ink font-black text-xl">
            Quiz Completed!
          </Text>
          <Text className="text-muted text-sm">
            Accuracy: {Math.round((score / questions.length) * 100)}%
          </Text>

          <View className="flex-row gap-3 mt-3">
            <Pressable
              onPress={generateQuiz}
              className="bg-ink px-5 py-3 rounded-xl"
            >
              <Text className="text-white font-extrabold text-sm">
                Try Again ↺
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                stopSpeech();
                setPhase('setup');
              }}
              className="bg-subtle border border-line px-5 py-3 rounded-xl"
            >
              <Text className="text-ink font-extrabold text-sm">
                Change Settings
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}
