import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Accordion from '../../src/components/Accordion';
import AudioButton from '../../src/components/AudioButton';
import {
  DAKUTEN,
  KANA_ROWS,
  LONG_VOWELS,
  SPECIAL_KATA,
  YOON,
} from '../../src/data/kanaData';
import {
  BASIC_COUNT,
  COUNTERS,
  DATE_TABLE,
  GREETINGS,
  HOUR_TABLE,
  MAI_TABLE,
  MIN_TABLE,
  MONTH_TABLE,
  NUM_TABLE,
  REL_ROWS,
  WEEKDAY_TABLE,
} from '../../src/data/topicsData';
import { shuffle, speakJapanese } from '../../src/utils/speech';

type SubSection = 'hiragana' | 'katakana' | 'basics';

const KATA_LONG_VOWELS: [string, string, string, string][] = [
  ['コーヒー', 'koohii', 'coffee', 'ကော်ဖီ'],
  ['ケーキ', 'keeki', 'cake', 'ကိတ်မုန့်'],
  ['タクシー', 'takushii', 'taxi', 'တက္ကစီ'],
  ['スーパー', 'suupaa', 'supermarket', 'စူပါမားကတ်'],
  ['パーティー', 'paatii', 'party', 'ပါတီ'],
  ['エレベーター', 'erebeetaa', 'elevator', 'ဓာတ်လှေကား'],
];

interface BasicsQuizQ {
  jp: string;
  rom: string;
  options: { en: string; my: string; isCorrect: boolean }[];
}

function KanaGrid({
  items,
  script,
}: {
  items: ((string | null)[] | null)[];
  script: 'hira' | 'kata';
}) {
  return (
    <View className="flex-row flex-wrap gap-1.5">
      {items.map((item, idx) => {
        if (!item) {
          return <View key={idx} className="w-[18.4%] h-14" />;
        }
        const char = script === 'kata' ? item[1] || '' : item[0] || item[1] || '';
        const rom = item[2] || '';
        return (
          <Pressable
            key={idx}
            onPress={() => speakJapanese(char)}
            className="w-[18.4%] h-14 bg-subtle border border-line rounded-xl items-center justify-center active:bg-primary/10 active:border-primary"
          >
            <Text className="text-ink font-black text-lg leading-6">{char}</Text>
            <Text className="text-muted text-[10.5px] font-bold">{rom}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function ReferenceRows({
  rows,
  speakIndex = 1,
}: {
  rows: string[][];
  speakIndex?: 0 | 1;
}) {
  return (
    <View className="gap-1.5">
      {rows.map((r, idx) => (
        <View
          key={idx}
          className="flex-row items-center justify-between bg-subtle border border-lineSoft rounded-xl px-3 py-2.5 gap-2"
        >
          <View className="flex-1 flex-row items-center gap-2.5">
            {speakIndex === 1 ? (
              <Text className="text-faint font-extrabold text-xs w-12">
                {r[0]}
              </Text>
            ) : null}
            <View className="flex-1">
              <Text className="text-ink font-extrabold text-[14.5px]">
                {r[speakIndex]}
              </Text>
              <Text className="text-primary text-[11.5px] font-semibold">
                {speakIndex === 1 ? r[2] : r[1]}
              </Text>
              <Text className="text-muted text-xs mt-0.5">
                {speakIndex === 1 ? r[3] : `${r[2]} · ${r[3]}`}
              </Text>
            </View>
          </View>
          <AudioButton text={r[speakIndex]} size="sm" />
        </View>
      ))}
    </View>
  );
}

export default function KanaAndBasicsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const [section, setSection] = useState<SubSection>('hiragana');

  // Basics pagination
  const [numPage, setNumPage] = useState(1);
  const NUM_PER_PAGE = 20;
  const numTotalPages = Math.ceil(NUM_TABLE.length / NUM_PER_PAGE);
  const currentNumbers = NUM_TABLE.slice(
    (numPage - 1) * NUM_PER_PAGE,
    numPage * NUM_PER_PAGE
  );

  const [greetPage, setGreetPage] = useState(1);
  const GREET_PER_PAGE = 10;
  const greetTotalPages = Math.ceil(GREETINGS.length / GREET_PER_PAGE);
  const currentGreetings = GREETINGS.slice(
    (greetPage - 1) * GREET_PER_PAGE,
    greetPage * GREET_PER_PAGE
  );

  // Basics Quiz
  const [quizState, setQuizState] = useState<'idle' | 'playing' | 'result'>('idle');
  const [quizQuestions, setQuizQuestions] = useState<BasicsQuizQ[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);

  useEffect(() => {
    if (params.tab === 'hiragana' || params.tab === 'katakana' || params.tab === 'basics') {
      setSection(params.tab);
    }
  }, [params.tab]);

  function startBasicsQuiz() {
    const pool = [
      ...BASIC_COUNT.map((r) => ({ jp: r[1], rom: r[2], en: r[3], my: r[4] })),
      ...COUNTERS.flatMap((c) =>
        c.rows.map((r) => ({
          jp: r[1],
          rom: r[2],
          en: `${r[3]} (${c.en})`,
          my: r[4],
        }))
      ),
      ...GREETINGS.map((g) => ({ jp: g.jp, rom: g.rom, en: g.en, my: g.my })),
    ];

    const shuffled = shuffle(pool);
    const questions: BasicsQuizQ[] = [];

    for (let i = 0; i < Math.min(10, shuffled.length); i++) {
      const target = shuffled[i];
      const wrong = shuffle(pool.filter((p) => p.en !== target.en)).slice(0, 3);
      questions.push({
        jp: target.jp,
        rom: target.rom,
        options: shuffle([
          { en: target.en, my: target.my, isCorrect: true },
          ...wrong.map((w) => ({ en: w.en, my: w.my, isCorrect: false })),
        ]),
      });
    }

    setQuizQuestions(questions);
    setQIndex(0);
    setScore(0);
    setAnswered(false);
    setSelectedOpt(null);
    setQuizState('playing');
    if (questions[0]) speakJapanese(questions[0].jp);
  }

  function handleSelectBasicsOpt(isCorrect: boolean, idx: number) {
    if (answered) return;
    setAnswered(true);
    setSelectedOpt(idx);
    if (isCorrect) setScore((s) => s + 1);
  }

  function handleNextBasicsQ() {
    if (qIndex + 1 < quizQuestions.length) {
      const next = qIndex + 1;
      setQIndex(next);
      setAnswered(false);
      setSelectedOpt(null);
      speakJapanese(quizQuestions[next].jp);
    } else {
      setQuizState('result');
    }
  }

  return (
    <View className="flex-1 bg-surface">
      {/* Top 3-Segment Switcher */}
      <View className="bg-white border-b border-lineSoft px-4 py-2.5">
        <View className="flex-row bg-subtle p-1 rounded-xl gap-1">
          {(
            [
              { id: 'hiragana', label: 'ひらがな Hiragana' },
              { id: 'katakana', label: 'カタカナ Katakana' },
              { id: 'basics', label: '基本 Basics' },
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setSection(tab.id)}
                className={`flex-1 py-2 rounded-lg items-center ${
                  active ? 'bg-ink' : ''
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    active ? 'text-white' : 'text-muted'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      >
        {/* HIRAGANA */}
        {section === 'hiragana' ? (
          <View>
            <View className="bg-white border border-line rounded-2xl p-4 mb-3">
              <Text className="text-primary text-[11px] font-extrabold uppercase">
                Kana Foundation
              </Text>
              <Text className="text-ink text-lg font-black mt-0.5">
                Hiragana (ひらがな)
              </Text>
              <Text className="text-muted text-xs mt-1 leading-4">
                ဂျပန်စာ၏ အခြေခံအကျဆုံး အက္ခရာများ — စာလုံးကတ်တစ်ခုချင်းစီကို နှိပ်ပြီး အသံထွက်ကို နားထောင်လေ့ကျင့်ပါ။
              </Text>
            </View>

            <Accordion
              jp="あ"
              title="Basic 46 Characters (五十音)"
              desc="သရ ၅ လုံး နှင့် ဗျည်းတွဲ ၉ တန်း (K, S, T, N, H, M, Y, R, W + n)"
              defaultOpen={true}
            >
              <View className="gap-2.5 pt-2">
                {KANA_ROWS.map((row, idx) => (
                  <View key={idx}>
                    {row.label ? (
                      <Text className="text-muted text-[11px] font-extrabold uppercase mb-1">
                        {row.label}
                      </Text>
                    ) : null}
                    <KanaGrid items={row.items} script="hira" />
                  </View>
                ))}
              </View>
            </Accordion>

            <Accordion
              jp="が"
              title="Voiced & Semi-Voiced (濁音・半濁音)"
              desc="G, Z, D, B (゛ အသံလေး) နှင့် P (゜ အသံပေါ့) စာလုံးများ"
            >
              <View className="pt-2">
                <KanaGrid items={DAKUTEN} script="hira" />
              </View>
            </Accordion>

            <Accordion
              jp="きゃ"
              title="Contracted Sounds (拗音 - Yoon)"
              desc="や・ゆ・よ အသေးများဖြင့် ပေါင်းစပ်ထွက်သော အသံတွဲများ"
            >
              <View className="pt-2">
                <KanaGrid items={YOON.flat()} script="hira" />
              </View>
            </Accordion>

            <Accordion
              jp="長音"
              title="Long Vowels (長音)"
              desc="သရသံရှည် ဆွဲဖတ်ရမည့် စည်းမျဉ်း နှင့် ဥပမာဝေါဟာရများ"
            >
              <View className="gap-3 pt-2">
                {LONG_VOWELS.map((item, idx) => (
                  <View
                    key={idx}
                    className="bg-subtle border border-lineSoft rounded-xl p-3 gap-2"
                  >
                    <View className="flex-row items-center justify-between gap-2 flex-wrap">
                      <Text className="text-primary font-extrabold text-sm">
                        {item.rule}
                      </Text>
                      <Text className="text-muted text-[11px] flex-1 text-right">
                        {item.note}
                      </Text>
                    </View>
                    {item.ex.map((ex, eIdx) => (
                      <Pressable
                        key={eIdx}
                        onPress={() => speakJapanese(ex[0])}
                        className="flex-row items-center justify-between bg-white border border-line rounded-xl px-3 py-2"
                      >
                        <View className="flex-1 pr-2">
                          <Text className="text-ink font-extrabold text-sm">
                            {ex[0]}
                          </Text>
                          <Text className="text-primary text-xs font-semibold">
                            {ex[1]}
                          </Text>
                          <Text className="text-muted text-[11.5px]">
                            {ex[2]} · {ex[3]}
                          </Text>
                        </View>
                        <Ionicons name="volume-high-outline" size={18} color="#475569" />
                      </Pressable>
                    ))}
                  </View>
                ))}
              </View>
            </Accordion>
          </View>
        ) : null}

        {/* KATAKANA */}
        {section === 'katakana' ? (
          <View>
            <View className="bg-white border border-line rounded-2xl p-4 mb-3">
              <Text className="text-primary text-[11px] font-extrabold uppercase">
                Kana Foundation
              </Text>
              <Text className="text-ink text-lg font-black mt-0.5">
                Katakana (カタカナ)
              </Text>
              <Text className="text-muted text-xs mt-1 leading-4">
                နိုင်ငံခြားမွေးစားစကားလုံး (Loanwords) များ၊ နိုင်ငံခြားနာမည်များ နှင့် အသံတုစကားလုံးများ ရေးသားရာတွင် အဓိကသုံးပါတယ်။ ကတ်တစ်ခုချင်းစီကို နှိပ်ပြီး အသံထွက်နားထောင်ပါ။
              </Text>
            </View>

            <Accordion
              jp="ア"
              title="Basic 46 Characters (五十音)"
              desc="Katakana အခြေခံ သရ ၅ လုံး နှင့် ဗျည်းတွဲ ၉ တန်း"
              defaultOpen={true}
            >
              <View className="gap-2.5 pt-2">
                {KANA_ROWS.map((row, idx) => (
                  <View key={idx}>
                    {row.label ? (
                      <Text className="text-muted text-[11px] font-extrabold uppercase mb-1">
                        {row.label}
                      </Text>
                    ) : null}
                    <KanaGrid items={row.items} script="kata" />
                  </View>
                ))}
              </View>
            </Accordion>

            <Accordion
              jp="ガ"
              title="Voiced & Semi-Voiced (濁音・半濁音)"
              desc="Katakana ရှိ G, Z, D, B နှင့် P အသံများ"
            >
              <View className="pt-2">
                <KanaGrid items={DAKUTEN} script="kata" />
              </View>
            </Accordion>

            <Accordion
              jp="キャ"
              title="Contracted Sounds (拗音 - Yoon)"
              desc="Katakana အသံတွဲပေါင်းစပ်စာလုံးများ (ャ・ュ・ョ)"
            >
              <View className="pt-2">
                <KanaGrid items={YOON.flat()} script="kata" />
              </View>
            </Accordion>

            <Accordion
              jp="ファ"
              title="Special Foreign Katakana"
              desc="Fa, Fi, Fe, Fo, She, Che, Ti, Di စသည့် မွေးစားစကားလုံးသုံး အသံတွဲများ"
            >
              <View className="pt-2">
                <KanaGrid items={SPECIAL_KATA} script="kata" />
              </View>
            </Accordion>

            <Accordion
              jp="ー"
              title="Long Vowel Mark (長音符 ー)"
              desc="မွေးစားစကားလုံးများတွင် သရသံရှည်ဆွဲရန် မျဉ်းတို (ー) သုံးပုံ"
            >
              <View className="gap-2 pt-2">
                {KATA_LONG_VOWELS.map(([kata, rom, en, my], idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => speakJapanese(kata)}
                    className="flex-row items-center justify-between bg-subtle border border-lineSoft rounded-xl px-3 py-2.5"
                  >
                    <View>
                      <Text className="text-ink font-extrabold text-[15px]">
                        {kata}
                      </Text>
                      <Text className="text-primary text-xs font-semibold">
                        {rom}
                      </Text>
                      <Text className="text-muted text-xs">
                        {en} · {my}
                      </Text>
                    </View>
                    <AudioButton text={kata} size="sm" />
                  </Pressable>
                ))}
              </View>
            </Accordion>
          </View>
        ) : null}

        {/* BASICS */}
        {section === 'basics' ? (
          <View>
            <View className="bg-white border border-line rounded-2xl p-4 mb-3">
              <Text className="text-primary text-[11px] font-extrabold uppercase">
                Grammar & Number Foundation
              </Text>
              <Text className="text-ink text-lg font-black mt-0.5">
                Essential Basics (基本)
              </Text>
              <Text className="text-muted text-xs mt-1 leading-4">
                ဂျပန်ဂဏန်း (၀ မှ သိန်း ၁,၀၀၀)၊ ရေတွက်နည်း ၁၁ မျိုး၊ နေ့စဉ်နှုတ်ဆက်စကား ၂၀ ခု၊ အချိန်နာရီ နှင့် ပြက္ခဒိန်ရက်စွဲများကို အသံထွက်နှင့်တကွ လေ့လာပါ။
              </Text>
            </View>

            <Accordion
              jp="かず"
              title="Numbers (0 – 100,000,000)"
              desc={`စာမျက်နှာ ${numPage} / ${numTotalPages} (စုစုပေါင်း ${NUM_TABLE.length} ခု)`}
              defaultOpen={true}
            >
              <View className="pt-2 gap-2.5">
                <ReferenceRows rows={currentNumbers} />
                <View className="flex-row items-center justify-between pt-1">
                  <Pressable
                    disabled={numPage <= 1}
                    onPress={() => setNumPage((p) => Math.max(1, p - 1))}
                    className={`px-3 py-1.5 rounded-lg border border-line ${
                      numPage <= 1 ? 'opacity-40' : 'bg-white'
                    }`}
                  >
                    <Text className="text-ink text-xs font-bold">◀ Prev</Text>
                  </Pressable>
                  <Text className="text-muted text-xs font-extrabold">
                    Page {numPage} / {numTotalPages}
                  </Text>
                  <Pressable
                    disabled={numPage >= numTotalPages}
                    onPress={() =>
                      setNumPage((p) => Math.min(numTotalPages, p + 1))
                    }
                    className={`px-3 py-1.5 rounded-lg border border-line ${
                      numPage >= numTotalPages ? 'opacity-40' : 'bg-white'
                    }`}
                  >
                    <Text className="text-ink text-xs font-bold">Next ▶</Text>
                  </Pressable>
                </View>
              </View>
            </Accordion>

            <Accordion
              jp="助数詞"
              title="11 Core Japanese Counters"
              desc="အသက်၊ လူ၊ အထပ်၊ ပစ္စည်းအထွေထွေ၊ အပြား၊ အချောင်း၊ တိရစ္ဆာန်၊ စာအုပ်၊ စက်ပစ္စည်း၊ အသေးအမွှား နှင့် ခွက် ရေတွက်နည်းများ"
            >
              <View className="pt-2">
                {COUNTERS.map((c, cIdx) => (
                  <Accordion
                    key={cIdx}
                    jp={c.jp}
                    title={c.en}
                    desc={c.my}
                    isSub={true}
                  >
                    <View className="gap-1.5 pt-2">
                      {c.rows.map((r, rIdx) => (
                        <View
                          key={rIdx}
                          className="flex-row items-center justify-between bg-white border border-lineSoft rounded-xl px-3 py-2"
                        >
                          <View className="flex-1 flex-row items-center gap-2.5">
                            <Text className="text-faint text-xs font-extrabold w-8">
                              {r[0]}
                            </Text>
                            <View className="flex-1">
                              <Text className="text-ink font-extrabold text-sm">
                                {r[1]}
                              </Text>
                              <Text className="text-primary text-xs font-semibold">
                                {r[2]}
                              </Text>
                              <Text className="text-muted text-xs">
                                {r[3]} · {r[4]}
                              </Text>
                            </View>
                          </View>
                          <AudioButton text={r[1]} size="sm" />
                        </View>
                      ))}
                    </View>
                  </Accordion>
                ))}
              </View>
            </Accordion>

            <Accordion
              jp="あいさつ"
              title="Everyday Greetings (挨拶)"
              desc="နေ့စဉ်သုံး နှုတ်ဆက်စကား ၂၀ ခု နှင့် အသုံးပြုပုံမှတ်စုများ"
            >
              <View className="pt-2 gap-2">
                {currentGreetings.map((g, idx) => (
                  <View
                    key={idx}
                    className="flex-row items-center justify-between bg-subtle border border-lineSoft rounded-xl p-3 gap-2"
                  >
                    <View className="flex-1">
                      <Text className="text-ink font-extrabold text-[15px]">
                        {(greetPage - 1) * GREET_PER_PAGE + idx + 1}. {g.jp}
                      </Text>
                      <Text className="text-primary text-xs font-semibold">
                        {g.rom}
                      </Text>
                      <Text className="text-inkSecondary text-xs mt-0.5">
                        {g.en} · {g.my}
                      </Text>
                      <Text className="text-faint text-[11px] mt-0.5">
                        သုံးသည့်အချိန် — {g.when}
                      </Text>
                    </View>
                    <AudioButton text={g.jp} size="sm" />
                  </View>
                ))}

                <View className="flex-row items-center justify-between pt-1">
                  <Pressable
                    disabled={greetPage <= 1}
                    onPress={() => setGreetPage((p) => Math.max(1, p - 1))}
                    className={`px-3 py-1.5 rounded-lg border border-line ${
                      greetPage <= 1 ? 'opacity-40' : 'bg-white'
                    }`}
                  >
                    <Text className="text-ink text-xs font-bold">◀ Prev</Text>
                  </Pressable>
                  <Text className="text-muted text-xs font-extrabold">
                    Page {greetPage} / {greetTotalPages}
                  </Text>
                  <Pressable
                    disabled={greetPage >= greetTotalPages}
                    onPress={() =>
                      setGreetPage((p) => Math.min(greetTotalPages, p + 1))
                    }
                    className={`px-3 py-1.5 rounded-lg border border-line ${
                      greetPage >= greetTotalPages ? 'opacity-40' : 'bg-white'
                    }`}
                  >
                    <Text className="text-ink text-xs font-bold">Next ▶</Text>
                  </Pressable>
                </View>
              </View>
            </Accordion>

            <Accordion
              jp="じかん"
              title="Time & Clock (時間・時・分)"
              desc="〜じ နာရီ · 〜ふん/ぷん မိနစ် · မနက်/ညနေ နှင့် အချိန်အသုံးများ"
            >
              <View className="pt-2 gap-4">
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Hours (〜じ)
                  </Text>
                  <ReferenceRows rows={HOUR_TABLE} />
                </View>
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Minutes (〜ふん / 〜ぷん)
                  </Text>
                  <ReferenceRows rows={MIN_TABLE} />
                </View>
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Recurring Time (Every...)
                  </Text>
                  <ReferenceRows rows={MAI_TABLE} speakIndex={0} />
                </View>
              </View>
            </Accordion>

            <Accordion
              jp="ひづけ"
              title="Calendar & Dates (日付・月・曜日)"
              desc="၁–၁၂ လ · ရက် ၁–၃၁ · တစ်ပတ်တာနေ့များ · အတိတ် / ပစ္စုပ္ပန် / အနာဂတ်"
            >
              <View className="pt-2 gap-4">
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Months (〜がつ)
                  </Text>
                  <ReferenceRows rows={MONTH_TABLE} />
                </View>
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Days of the Month (1st – 31st)
                  </Text>
                  <ReferenceRows rows={DATE_TABLE} />
                </View>
                <View className="gap-1.5">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Days of the Week (〜ようび)
                  </Text>
                  <ReferenceRows rows={WEEKDAY_TABLE} />
                </View>
                <View className="gap-2">
                  <Text className="text-muted text-xs font-extrabold uppercase">
                    Relative Time (Past / Present / Future)
                  </Text>
                  {(REL_ROWS as Array<[string, string, string[][]]>).map((group, gIdx) => (
                    <View
                      key={gIdx}
                      className="bg-subtle border border-lineSoft rounded-xl p-3 gap-2"
                    >
                      <Text className="text-primary font-extrabold text-xs">
                        {group[0]} · {group[1]}
                      </Text>
                      <View className="flex-row flex-wrap gap-1.5">
                        {group[2].map((step, sIdx) => (
                          <Pressable
                            key={sIdx}
                            onPress={() => speakJapanese(step[0])}
                            className="bg-white border border-line rounded-lg px-2.5 py-2 w-[48%]"
                          >
                            <Text className="text-ink font-extrabold text-xs">
                              {step[0]}
                            </Text>
                            <Text className="text-muted text-[10.5px]">
                              {step[1]}
                            </Text>
                            <Text className="text-inkSecondary text-[11px]">
                              {step[3]}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            </Accordion>

            {/* BASICS PRACTICE QUIZ */}
            <View className="bg-white border border-line rounded-2xl p-4 mt-2 gap-3">
              <Text className="text-ink font-extrabold text-base">
                Practice Quiz — Basics (10 Questions)
              </Text>
              <Text className="text-muted text-xs">
                ဂဏန်းများ၊ ရေတွက်နည်းများ နှင့် နှုတ်ဆက်စကားများကို မေးခွန်း ၁၀ ခုဖြင့် စစ်ဆေးလေ့ကျင့်ပါ။
              </Text>

              {quizState === 'idle' ? (
                <Pressable
                  onPress={startBasicsQuiz}
                  className="bg-ink py-3 px-4 rounded-xl items-center"
                >
                  <Text className="text-white font-extrabold text-sm">
                    Start Basics Quiz (10 Questions) →
                  </Text>
                </Pressable>
              ) : null}

              {quizState === 'playing' && quizQuestions[qIndex] ? (
                <View className="gap-3">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-muted text-xs font-bold">
                      Question {qIndex + 1} of {quizQuestions.length}
                    </Text>
                    <Text className="text-primary text-xs font-extrabold">
                      Score: {score}
                    </Text>
                  </View>

                  <View className="items-center py-2 gap-1.5">
                    <Text className="text-ink font-black text-2xl">
                      {quizQuestions[qIndex].jp}
                    </Text>
                    <Text className="text-primary text-xs font-semibold">
                      {quizQuestions[qIndex].rom}
                    </Text>
                    <AudioButton
                      text={quizQuestions[qIndex].jp}
                      variant="pill"
                      label="Listen"
                    />
                  </View>

                  <View className="gap-2">
                    {quizQuestions[qIndex].options.map((opt, idx) => {
                      let boxClass = 'bg-subtle border-line';
                      if (answered) {
                        if (opt.isCorrect) boxClass = 'bg-okBg border-ok';
                        else if (selectedOpt === idx) boxClass = 'bg-badBg border-bad';
                      }
                      return (
                        <Pressable
                          key={idx}
                          disabled={answered}
                          onPress={() => handleSelectBasicsOpt(opt.isCorrect, idx)}
                          className={`border rounded-xl p-3 ${boxClass}`}
                        >
                          <Text className="text-ink font-bold text-xs">
                            {opt.en}
                          </Text>
                          <Text className="text-muted text-xs mt-0.5">
                            {opt.my}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {answered ? (
                    <Pressable
                      onPress={handleNextBasicsQ}
                      className="bg-ink py-3 rounded-xl items-center"
                    >
                      <Text className="text-white font-extrabold text-sm">
                        {qIndex + 1 < quizQuestions.length
                          ? 'Next Question →'
                          : 'View Result →'}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}

              {quizState === 'result' ? (
                <View className="items-center py-3 gap-2">
                  <Text className="text-primary font-black text-3xl">
                    {score} / {quizQuestions.length}
                  </Text>
                  <Text className="text-ink font-extrabold text-sm">
                    {Math.round((score / quizQuestions.length) * 100)}% Accuracy
                  </Text>
                  <View className="flex-row gap-2 mt-2">
                    <Pressable
                      onPress={startBasicsQuiz}
                      className="bg-ink px-4 py-2.5 rounded-xl"
                    >
                      <Text className="text-white font-bold text-xs">
                        Try Again ↺
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setQuizState('idle')}
                      className="bg-subtle border border-line px-4 py-2.5 rounded-xl"
                    >
                      <Text className="text-ink font-bold text-xs">Close</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
