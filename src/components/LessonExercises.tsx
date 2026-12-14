import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AudioButton from './AudioButton';
import RubyText from './RubyText';
import SelectModal from './SelectModal';
import {
  normalizeMondai,
  normalizeRenshuuA,
  normalizeRenshuuB,
  normalizeRenshuuC,
} from '../utils/lessonNormalizers';

interface LessonExercisesProps {
  lessonNum: number;
  exercisesData: any;
  showRomaji?: boolean;
  showMeaning?: boolean;
}

type ExerciseTab = 'renshuuA' | 'renshuuB' | 'renshuuC' | 'mondai';

function normalizeToken(val: unknown) {
  return String(val || '').replace(/\s+/g, ' ').trim();
}

function isOptionCorrect(opt: string, answerText: string) {
  const cleanOpt = normalizeToken(opt);
  const cleanAns = normalizeToken(answerText);
  if (!cleanOpt || !cleanAns) return false;
  if (cleanOpt === cleanAns) return true;
  const firstWord = cleanAns.split(/[（(\s]/)[0];
  return Boolean(firstWord && firstWord === cleanOpt);
}

function hasDeterministicMatch(options: string[], answerText: string) {
  if (!Array.isArray(options) || options.length < 2) return false;
  return options.some((opt) => isOptionCorrect(opt, answerText));
}

export default React.memo(function LessonExercises({
  lessonNum,
  exercisesData,
  showRomaji = true,
  showMeaning = true,
}: LessonExercisesProps) {
  const [activeSubTab, setActiveSubTab] = useState<ExerciseTab>('renshuuA');
  const [selectedDrillIdx, setSelectedDrillIdx] = useState(0);
  const [selectedDialogueIdx, setSelectedDialogueIdx] = useState<number | 'all'>('all');
  const [selectedMondaiIdx, setSelectedMondaiIdx] = useState(0);
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [selectedChoices, setSelectedChoices] = useState<Record<string, string | boolean>>({});
  const [showCharacters, setShowCharacters] = useState(false);

  const renshuuA = useMemo(
    () => normalizeRenshuuA(exercisesData?.renshuuA),
    [exercisesData]
  );
  const renshuuB = useMemo(
    () => normalizeRenshuuB(exercisesData?.renshuuB),
    [exercisesData]
  );
  const renshuuC = useMemo(
    () => normalizeRenshuuC(exercisesData?.renshuuC),
    [exercisesData]
  );
  const mondai = useMemo(
    () => normalizeMondai(exercisesData?.mondai),
    [exercisesData]
  );
  const characters: any[] = Array.isArray(exercisesData?.characters)
    ? exercisesData.characters
    : [];

  function toggleReveal(key: string) {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function setBatchReveal(prefix: string, count: number, value: boolean) {
    setRevealedKeys((prev) => {
      const next = { ...prev };
      for (let i = 1; i <= count; i++) {
        next[`${prefix}-${i}`] = value;
      }
      return next;
    });
  }

  function chooseMondaiOption(key: string, val: string | boolean) {
    setSelectedChoices((prev) => ({ ...prev, [key]: val }));
    setRevealedKeys((prev) => ({ ...prev, [key]: true }));
  }

  function resetMondaiCard(prefix: string, count: number) {
    setSelectedChoices((prev) => {
      const next = { ...prev };
      for (let i = 1; i <= count; i++) delete next[`${prefix}-${i}`];
      return next;
    });
    setRevealedKeys((prev) => {
      const next = { ...prev };
      for (let i = 1; i <= count; i++) delete next[`${prefix}-${i}`];
      return next;
    });
  }

  if (!exercisesData) {
    return (
      <View className="bg-white border border-line rounded-2xl p-6 items-center mt-2">
        <Text className="text-ink font-extrabold text-base mb-1">
          Lesson {lessonNum} Exercises
        </Text>
        <Text className="text-muted text-xs text-center">
          Textbook exercises for this lesson are not available yet.
        </Text>
      </View>
    );
  }

  const subTabOptions = [
    { label: `練習 A — Patterns (${renshuuA.length})`, value: 'renshuuA' as ExerciseTab },
    { label: `練習 B — Drills (${renshuuB.length})`, value: 'renshuuB' as ExerciseTab },
    { label: `練習 C — Dialogues (${renshuuC.length})`, value: 'renshuuC' as ExerciseTab },
    { label: `問題 — Review (${mondai.length})`, value: 'mondai' as ExerciseTab },
  ];

  const activeDrill = renshuuB[selectedDrillIdx] || renshuuB[0];
  const activeMondai = mondai[selectedMondaiIdx] || mondai[0];

  return (
    <View className="gap-3">
      {/* Sub-part selector */}
      <SelectModal
        label="Exercise Part"
        title={`Lesson ${lessonNum} Exercise Part`}
        value={activeSubTab}
        options={subTabOptions}
        onChange={(v) => setActiveSubTab(v)}
      />

      {/* Quick horizontal pills for sub-tabs */}
      <View className="flex-row gap-1.5">
        {(['renshuuA', 'renshuuB', 'renshuuC', 'mondai'] as ExerciseTab[]).map((tab) => {
          const active = activeSubTab === tab;
          const shortLabel =
            tab === 'renshuuA'
              ? '練習 A'
              : tab === 'renshuuB'
                ? '練習 B'
                : tab === 'renshuuC'
                  ? '練習 C'
                  : '問題';
          return (
            <Pressable
              key={tab}
              onPress={() => setActiveSubTab(tab)}
              className={`flex-1 py-2 rounded-xl border items-center ${
                active ? 'bg-ink border-ink' : 'bg-white border-line'
              }`}
            >
              <Text
                className={`text-xs font-extrabold ${
                  active ? 'text-white' : 'text-muted'
                }`}
              >
                {shortLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* RENSHUU A */}
      {activeSubTab === 'renshuuA' ? (
        <View className="gap-3">
          {renshuuA.map((item, idx) => (
            <View
              key={`${item.id}-${idx}`}
              className="bg-white border border-line rounded-2xl p-4"
            >
              <View className="flex-row items-center gap-2 mb-2 flex-wrap">
                <View className="bg-ink px-2 py-0.5 rounded-md">
                  <Text className="text-white text-[11px] font-extrabold">
                    Pattern {idx + 1}
                  </Text>
                </View>
                <Text className="text-ink font-extrabold text-[15px] flex-1">
                  {item.pattern}
                </Text>
              </View>

              {item.descMy ? (
                <Text className="text-inkSecondary text-[13px] leading-5 mb-1">
                  {item.descMy}
                </Text>
              ) : null}
              {item.descEn ? (
                <Text className="text-faint text-xs mb-3">{item.descEn}</Text>
              ) : null}

              <View className="gap-2 mt-1">
                {item.examples.map((ex, exIdx) => (
                  <View
                    key={exIdx}
                    className="flex-row items-center justify-between bg-subtle border border-lineSoft rounded-xl p-3 gap-3"
                  >
                    <View className="flex-1">
                      <RubyText text={ex.jp} reading={ex.rd} fontSize={15} />
                      {showRomaji && ex.rom ? (
                        <Text className="text-primary text-xs font-semibold mt-1">
                          {ex.rom}
                        </Text>
                      ) : null}
                      {showMeaning && ex.my ? (
                        <Text className="text-muted text-xs mt-0.5 leading-4">
                          {ex.my}
                        </Text>
                      ) : null}
                    </View>
                    <AudioButton text={ex.rd || ex.jp} size="sm" />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {/* RENSHUU B */}
      {activeSubTab === 'renshuuB' ? (
        <View className="gap-3">
          {characters.length > 0 ? (
            <View className="bg-white border border-line rounded-2xl p-3">
              <Pressable
                onPress={() => setShowCharacters((prev) => !prev)}
                className="flex-row items-center justify-between"
              >
                <Text className="text-inkSecondary text-xs font-extrabold">
                  👥 Character Profiles (ဇာတ်ကောင်များ · {characters.length})
                </Text>
                <Text className={`text-[11px] font-extrabold ${showCharacters ? 'text-muted' : 'text-primary'}`}>
                  {showCharacters ? 'Hide ▴' : 'Show ▾'}
                </Text>
              </Pressable>

              {showCharacters ? (
                <View className="flex-row flex-wrap gap-2 mt-2.5">
                  {characters.map((c: any) => (
                    <View
                      key={c.id || c.name}
                      className="bg-subtle border border-lineSoft rounded-xl px-2.5 py-2 w-[48%]"
                    >
                      <Text className="text-ink font-extrabold text-xs">
                        {c.flag ? `${c.flag} ` : ''}
                        {c.name} {c.age ? `(${c.age}歳)` : ''}
                      </Text>
                      <Text className="text-muted text-[11px] mt-0.5">
                        {[c.country, c.job].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          {renshuuB.length > 0 && activeDrill ? (
            <>
              <SelectModal
                label="Select Drill"
                title="Select Drill (練習 B)"
                value={selectedDrillIdx}
                options={renshuuB.map((d, i) => ({
                  label: `Drill ${d.no}: ${d.title}`,
                  subtitle: `${d.items.length} items`,
                  value: i,
                }))}
                onChange={(v) => setSelectedDrillIdx(v)}
              />

              <View className="flex-row items-center justify-between bg-white border border-line rounded-xl px-3 py-2">
                <Pressable
                  disabled={selectedDrillIdx <= 0}
                  onPress={() => setSelectedDrillIdx((i) => Math.max(0, i - 1))}
                  className={`px-3 py-1.5 rounded-lg border border-line ${
                    selectedDrillIdx <= 0 ? 'opacity-40' : 'bg-subtle'
                  }`}
                >
                  <Text className="text-ink text-xs font-bold">◀ Prev</Text>
                </Pressable>
                <Text className="text-muted text-xs font-extrabold">
                  {selectedDrillIdx + 1} / {renshuuB.length}
                </Text>
                <Pressable
                  disabled={selectedDrillIdx >= renshuuB.length - 1}
                  onPress={() =>
                    setSelectedDrillIdx((i) => Math.min(renshuuB.length - 1, i + 1))
                  }
                  className={`px-3 py-1.5 rounded-lg border border-line ${
                    selectedDrillIdx >= renshuuB.length - 1 ? 'opacity-40' : 'bg-subtle'
                  }`}
                >
                  <Text className="text-ink text-xs font-bold">Next ▶</Text>
                </Pressable>
              </View>

              <View className="bg-white border border-line rounded-2xl p-4 gap-3">
                <View className="flex-row items-center justify-between flex-wrap gap-2">
                  <Text className="text-ink font-extrabold text-[15px] flex-1">
                    {activeDrill.title}
                  </Text>
                  <View className="flex-row gap-1.5">
                    <Pressable
                      onPress={() =>
                        setBatchReveal(`B${activeDrill.no}`, activeDrill.items.length, true)
                      }
                      className="px-2.5 py-1 rounded-md border border-line bg-subtle"
                    >
                      <Text className="text-ink text-[11px] font-bold">Show All</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setBatchReveal(`B${activeDrill.no}`, activeDrill.items.length, false)
                      }
                      className="px-2.5 py-1 rounded-md border border-line bg-white"
                    >
                      <Text className="text-muted text-[11px] font-bold">Hide All</Text>
                    </Pressable>
                  </View>
                </View>

                {activeDrill.instruction ? (
                  <Text className="text-muted text-xs leading-5">
                    {activeDrill.instruction}
                  </Text>
                ) : null}

                {activeDrill.example ? (
                  <View className="bg-subtle border border-dashed border-line rounded-xl p-3 gap-1.5">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text className="text-primary text-[11px] font-extrabold uppercase flex-1">
                        နမူနာ (例)
                        {activeDrill.example.prompt
                          ? ` — ${activeDrill.example.prompt}`
                          : ''}
                      </Text>
                      <AudioButton
                        text={activeDrill.example.rd || activeDrill.example.jp}
                        size="sm"
                      />
                    </View>
                    <RubyText
                      text={activeDrill.example.jp}
                      reading={activeDrill.example.rd}
                      fontSize={15}
                    />
                    {showRomaji && activeDrill.example.rom ? (
                      <Text className="text-primary text-xs font-semibold">
                        {activeDrill.example.rom}
                      </Text>
                    ) : null}
                    {showMeaning && activeDrill.example.my ? (
                      <Text className="text-muted text-xs">
                        {activeDrill.example.my}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                <View className="gap-2.5">
                  {activeDrill.items.map((it, idx) => {
                    const key = `B${activeDrill.no}-${idx + 1}`;
                    const isRevealed = Boolean(revealedKeys[key]);
                    return (
                      <View
                        key={key}
                        className="border border-lineSoft rounded-xl p-3 bg-white"
                      >
                        <View className="flex-row items-center justify-between gap-2">
                          <View className="flex-row items-start gap-2 flex-1">
                            <Text className="text-muted font-extrabold text-xs mt-1">
                              {it.num})
                            </Text>
                            <View className="flex-1">
                              <RubyText
                                text={it.prompt}
                                reading={it.promptRd}
                                fontSize={14.5}
                              />
                            </View>
                          </View>
                          <Pressable
                            onPress={() => toggleReveal(key)}
                            className={`px-2.5 py-1.5 rounded-lg border ${
                              isRevealed
                                ? 'bg-ink border-ink'
                                : 'bg-subtle border-line'
                            }`}
                          >
                            <Text
                              className={`text-[11px] font-extrabold ${
                                isRevealed ? 'text-white' : 'text-ink'
                              }`}
                            >
                              {isRevealed ? 'Hide ▴' : 'Answer ▾'}
                            </Text>
                          </Pressable>
                        </View>

                        {isRevealed ? (
                          <View className="mt-2.5 p-3 bg-subtle rounded-lg border-l-4 border-ink gap-1">
                            <View className="flex-row items-start justify-between gap-2">
                              <View className="flex-1">
                                <RubyText
                                  text={it.answerJp}
                                  reading={it.answerRd}
                                  fontSize={15}
                                />
                                {showRomaji && it.rom ? (
                                  <Text className="text-primary text-xs font-semibold mt-0.5">
                                    {it.rom}
                                  </Text>
                                ) : null}
                              </View>
                              <AudioButton
                                text={it.answerRd || it.answerJp}
                                size="sm"
                              />
                            </View>
                            {showMeaning && it.my ? (
                              <Text className="text-muted text-xs leading-4">
                                {it.my}
                              </Text>
                            ) : null}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              </View>
            </>
          ) : null}
        </View>
      ) : null}

      {/* RENSHUU C */}
      {activeSubTab === 'renshuuC' ? (
        <View className="gap-3">
          {renshuuC.length > 0 ? (
            <SelectModal
              label="Select Dialogue"
              title="Select Dialogue (練習 C)"
              value={selectedDialogueIdx}
              options={[
                { label: `View All Dialogues (${renshuuC.length})`, value: 'all' as const },
                ...renshuuC.map((d, i) => ({
                  label: `Dialogue ${d.no}: ${d.title}`,
                  value: i,
                })),
              ]}
              onChange={(v) => setSelectedDialogueIdx(v)}
            />
          ) : null}

          {renshuuC
            .filter((_, i) => selectedDialogueIdx === 'all' || selectedDialogueIdx === i)
            .map((item) => (
              <View
                key={item.no}
                className="bg-white border border-line rounded-2xl p-4 gap-3"
              >
                <View className="flex-row items-center gap-2 flex-wrap">
                  <View className="bg-ink px-2 py-0.5 rounded-md">
                    <Text className="text-white text-[11px] font-extrabold">
                      Dialogue {item.no}
                    </Text>
                  </View>
                  <Text className="text-ink font-extrabold text-[15px] flex-1">
                    {item.title}
                  </Text>
                </View>

                {item.descMy ? (
                  <Text className="text-muted text-xs">{item.descMy}</Text>
                ) : null}

                <View className="bg-subtle border border-lineSoft rounded-xl p-3 gap-2.5">
                  <Text className="text-primary text-xs font-extrabold">
                    စကားပြော မူရင်းပုံစံ (Original Script)
                  </Text>
                  {item.dialogue.map((line, lIdx) => (
                    <View
                      key={lIdx}
                      className="flex-row items-start gap-2 bg-white border border-lineSoft rounded-lg p-2.5"
                    >
                      <View
                        className={`px-2 py-0.5 rounded ${
                          line.speaker === 'A' ? 'bg-ink' : 'bg-muted'
                        }`}
                      >
                        <Text className="text-white text-[11px] font-extrabold">
                          {line.speaker}
                        </Text>
                      </View>
                      <View className="flex-1">
                        <RubyText text={line.jp} reading={line.rd} fontSize={14.5} />
                        {showRomaji && line.rom ? (
                          <Text className="text-primary text-xs font-semibold mt-0.5">
                            {line.rom}
                          </Text>
                        ) : null}
                        {showMeaning && line.my ? (
                          <Text className="text-muted text-xs mt-0.5">{line.my}</Text>
                        ) : null}
                      </View>
                      <AudioButton text={line.rd || line.jp} size="sm" />
                    </View>
                  ))}
                </View>

                {item.substitutions.length > 0 ? (
                  <View className="gap-2">
                    <Text className="text-muted text-xs font-extrabold">
                      အစားထိုးလေ့ကျင့်ရန်ပုံစံများ (Substitutions)
                    </Text>
                    {item.substitutions.map((sub) => (
                      <View
                        key={sub.num}
                        className="border border-dashed border-line rounded-xl p-3 bg-white gap-1.5"
                      >
                        <Text className="text-ink font-extrabold text-xs">
                          {sub.num}) {sub.label}
                        </Text>
                        {sub.descMy ? (
                          <Text className="text-muted text-xs">{sub.descMy}</Text>
                        ) : null}
                        {sub.lines.map((sl, sIdx) => (
                          <View
                            key={sIdx}
                            className="flex-row items-center gap-2 pt-1"
                          >
                            <Text className="text-muted text-xs font-bold">
                              {sl.speaker}:
                            </Text>
                            <View className="flex-1">
                              <RubyText text={sl.jp} reading={sl.rd} fontSize={14} />
                              {showRomaji && sl.rom ? (
                                <Text className="text-primary text-[11px]">
                                  {sl.rom}
                                </Text>
                              ) : null}
                            </View>
                            <AudioButton text={sl.rd || sl.jp} size="sm" />
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            ))}
        </View>
      ) : null}

      {/* MONDAI */}
      {activeSubTab === 'mondai' ? (
        <View className="gap-3">
          {mondai.length > 0 && activeMondai ? (
            <>
              <SelectModal
                label="Select Question"
                title="Select Question (問題)"
                value={selectedMondaiIdx}
                options={mondai.map((m, i) => ({
                  label: `Q${m.no}: ${m.title}`,
                  value: i,
                }))}
                onChange={(v) => setSelectedMondaiIdx(v)}
              />

              <View className="flex-row items-center justify-between bg-white border border-line rounded-xl px-3 py-2">
                <Pressable
                  disabled={selectedMondaiIdx <= 0}
                  onPress={() => setSelectedMondaiIdx((i) => Math.max(0, i - 1))}
                  className={`px-3 py-1.5 rounded-lg border border-line ${
                    selectedMondaiIdx <= 0 ? 'opacity-40' : 'bg-subtle'
                  }`}
                >
                  <Text className="text-ink text-xs font-bold">◀ Prev Q</Text>
                </Pressable>
                <Text className="text-muted text-xs font-extrabold">
                  {selectedMondaiIdx + 1} / {mondai.length}
                </Text>
                <Pressable
                  disabled={selectedMondaiIdx >= mondai.length - 1}
                  onPress={() =>
                    setSelectedMondaiIdx((i) => Math.min(mondai.length - 1, i + 1))
                  }
                  className={`px-3 py-1.5 rounded-lg border border-line ${
                    selectedMondaiIdx >= mondai.length - 1 ? 'opacity-40' : 'bg-subtle'
                  }`}
                >
                  <Text className="text-ink text-xs font-bold">Next Q ▶</Text>
                </Pressable>
              </View>

              <View className="bg-white border border-line rounded-2xl p-4 gap-3">
                <View className="flex-row items-center justify-between flex-wrap gap-2">
                  <Text className="text-ink font-extrabold text-[15px] flex-1">
                    {activeMondai.title}
                  </Text>
                  {activeMondai.items.length > 0 ? (
                    <View className="flex-row gap-1.5">
                      <Pressable
                        onPress={() =>
                          setBatchReveal(
                            `M${activeMondai.no}`,
                            activeMondai.items.length,
                            true
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-line bg-subtle"
                      >
                        <Text className="text-ink text-[11px] font-bold">Show All</Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          resetMondaiCard(
                            `M${activeMondai.no}`,
                            activeMondai.items.length
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-line bg-white"
                      >
                        <Text className="text-muted text-[11px] font-bold">Reset</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>

                {activeMondai.instruction ? (
                  <Text className="text-muted text-xs leading-5">
                    {activeMondai.instruction}
                  </Text>
                ) : null}

                {activeMondai.passage ? (
                  <View className="bg-subtle border border-lineSoft rounded-xl p-3 gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="text-primary text-xs font-extrabold">
                        Reading Passage (読解)
                      </Text>
                      <AudioButton
                        text={activeMondai.passageRd || activeMondai.passage}
                        size="sm"
                      />
                    </View>
                    <RubyText
                      text={activeMondai.passage}
                      reading={activeMondai.passageRd}
                      fontSize={14.5}
                    />
                    {activeMondai.passageMy ? (
                      <Text className="text-muted text-xs leading-5">
                        {activeMondai.passageMy}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {activeMondai.items.map((it, idx) => {
                  const key = `M${activeMondai.no}-${idx + 1}`;
                  const isRevealed = Boolean(revealedKeys[key]);
                  const picked = selectedChoices[key];
                  const interactiveMcq = hasDeterministicMatch(it.options, it.answerText);
                  const interactiveTf = typeof it.isCorrect === 'boolean' && it.options.length === 0;

                  return (
                    <View
                      key={key}
                      className="border border-lineSoft rounded-xl p-3 bg-white gap-2"
                    >
                      <View className="flex-row items-start justify-between gap-2">
                        <View className="flex-row items-start gap-2 flex-1">
                          <Text className="text-muted font-extrabold text-xs mt-1">
                            {it.num})
                          </Text>
                          <View className="flex-1 gap-1">
                            <RubyText
                              text={it.prompt}
                              reading={it.promptRd}
                              fontSize={14.5}
                            />
                            {it.statement ? (
                              <RubyText
                                text={it.statement}
                                reading={it.statementRd}
                                fontSize={14.5}
                              />
                            ) : null}
                            {it.meaning ? (
                              <Text className="text-muted text-xs leading-4">
                                {it.meaning}
                              </Text>
                            ) : null}
                            {it.options.length > 0 ? (
                              <View className="flex-row flex-wrap gap-1.5 mt-1">
                                {it.options.map((opt, oIdx) => {
                                  if (!interactiveMcq) {
                                    return (
                                      <View
                                        key={oIdx}
                                        className="bg-subtle border border-lineSoft px-2.5 py-1 rounded-full"
                                      >
                                        <Text className="text-ink text-xs font-bold">
                                          {opt}
                                        </Text>
                                      </View>
                                    );
                                  }
                                  const isPicked = picked === opt;
                                  const isRight = isOptionCorrect(opt, it.answerText);
                                  let boxCls = 'bg-white border-line';
                                  let txtCls = 'text-ink';
                                  if (typeof picked === 'string') {
                                    if (isPicked && isRight) {
                                      boxCls = 'bg-okBg border-ok';
                                      txtCls = 'text-ok';
                                    } else if (isPicked && !isRight) {
                                      boxCls = 'bg-badBg border-bad';
                                      txtCls = 'text-bad';
                                    } else if (isRight) {
                                      boxCls = 'bg-okBg border-ok';
                                      txtCls = 'text-ok';
                                    }
                                  } else if (isRevealed && isRight) {
                                    boxCls = 'bg-okBg border-ok';
                                    txtCls = 'text-ok';
                                  }
                                  return (
                                    <Pressable
                                      key={oIdx}
                                      onPress={() => chooseMondaiOption(key, opt)}
                                      className={`border px-3 py-1.5 rounded-full ${boxCls}`}
                                    >
                                      <Text className={`text-xs font-extrabold ${txtCls}`}>
                                        {opt}
                                      </Text>
                                    </Pressable>
                                  );
                                })}
                              </View>
                            ) : null}
                            {interactiveTf ? (
                              <View className="flex-row flex-wrap gap-1.5 mt-1">
                                {[
                                  { val: true, label: '◯ မှန် (True)' },
                                  { val: false, label: '✕ မှား (False)' },
                                ].map((btn) => {
                                  const isPicked = picked === btn.val;
                                  const isRight = it.isCorrect === btn.val;
                                  let boxCls = 'bg-white border-line';
                                  let txtCls = 'text-ink';
                                  if (typeof picked === 'boolean') {
                                    if (isPicked && isRight) {
                                      boxCls = 'bg-okBg border-ok';
                                      txtCls = 'text-ok';
                                    } else if (isPicked && !isRight) {
                                      boxCls = 'bg-badBg border-bad';
                                      txtCls = 'text-bad';
                                    } else if (isRight) {
                                      boxCls = 'bg-okBg border-ok';
                                      txtCls = 'text-ok';
                                    }
                                  }
                                  return (
                                    <Pressable
                                      key={String(btn.val)}
                                      onPress={() => chooseMondaiOption(key, btn.val)}
                                      className={`border px-3 py-1.5 rounded-full ${boxCls}`}
                                    >
                                      <Text className={`text-xs font-extrabold ${txtCls}`}>
                                        {btn.label}
                                      </Text>
                                    </Pressable>
                                  );
                                })}
                              </View>
                            ) : null}
                          </View>
                        </View>

                        <View className="flex-row items-center gap-1.5">
                          {it.promptRd || it.prompt ? (
                            <AudioButton text={it.promptRd || it.prompt} size="sm" />
                          ) : null}
                          {it.answerText || it.explanation ? (
                            <Pressable
                              onPress={() => toggleReveal(key)}
                              className={`px-2.5 py-1.5 rounded-lg border ${
                                isRevealed
                                  ? 'bg-ink border-ink'
                                  : 'bg-subtle border-line'
                              }`}
                            >
                              <Text
                                className={`text-[11px] font-extrabold ${
                                  isRevealed ? 'text-white' : 'text-ink'
                                }`}
                              >
                                {isRevealed ? 'Hide' : 'Answer'}
                              </Text>
                            </Pressable>
                          ) : null}
                        </View>
                      </View>

                      {isRevealed ? (
                        <View className="p-3 bg-subtle rounded-lg border-l-4 border-ink gap-1">
                          {picked !== undefined && (interactiveMcq || interactiveTf) ? (
                            <Text
                              className={`text-xs font-black ${
                                (
                                  interactiveTf
                                    ? picked === it.isCorrect
                                    : typeof picked === 'string' && isOptionCorrect(picked, it.answerText)
                                )
                                  ? 'text-ok'
                                  : 'text-bad'
                              }`}
                            >
                              {(
                                interactiveTf
                                  ? picked === it.isCorrect
                                  : typeof picked === 'string' && isOptionCorrect(picked, it.answerText)
                              )
                                ? '✓ မှန်ပါသည်!'
                                : '✕ မမှန်သေးပါ — အဖြေမှန်ကို ကြည့်ပါ'}
                            </Text>
                          ) : null}
                          <View className="flex-row items-start justify-between gap-2">
                            <View className="flex-1">
                              {it.answerText ? (
                                <RubyText
                                  text={it.answerText}
                                  reading={it.answerRd}
                                  fontSize={14.5}
                                  color={
                                    typeof it.isCorrect === 'boolean'
                                      ? it.isCorrect
                                        ? '#059669'
                                        : '#dc2626'
                                      : '#0f172a'
                                  }
                                />
                              ) : null}
                            </View>
                            {it.answerRd && !it.symbol ? (
                              <AudioButton text={it.answerRd} size="sm" />
                            ) : null}
                          </View>
                          {it.explanation ? (
                            <Text className="text-muted text-xs leading-4">
                              {it.explanation}
                            </Text>
                          ) : null}
                        </View>
                      ) : null}
                    </View>
                  );
                })}

                {activeMondai.template.length > 0 ? (
                  <View className="bg-subtle border border-line rounded-xl p-3 gap-2">
                    {activeMondai.template.map((row, rIdx) => (
                      <View
                        key={rIdx}
                        className="flex-row items-center justify-between bg-white border border-lineSoft rounded-lg p-2.5 gap-2"
                      >
                        <View className="flex-1">
                          <RubyText text={row.jp} reading={row.rd} fontSize={14.5} />
                          {showMeaning && row.my ? (
                            <Text className="text-muted text-xs mt-0.5">
                              {row.my}
                            </Text>
                          ) : null}
                        </View>
                        <AudioButton text={row.rd || row.jp} size="sm" />
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            </>
          ) : null}
        </View>
      ) : null}
    </View>
  );
});
