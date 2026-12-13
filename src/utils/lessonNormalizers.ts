export interface NormalizedExample {
  jp: string;
  rd?: string;
  rom?: string;
  my: string;
  en?: string;
  ans?: string;
}

export interface NormalizedSubRule {
  label: string;
  textMy?: string;
  examples: NormalizedExample[];
  note?: string;
}

export interface NormalizedGrammarPoint {
  no: number;
  title: string;
  titleMy?: string;
  formula?: string;
  explanations: string[];
  subRules: NormalizedSubRule[];
  subPoints: string[];
  notes: string[];
  examples: NormalizedExample[];
}

export interface NormalizedKaiwa {
  title: string;
  titleMy?: string;
  cd?: string;
  page?: string | number;
  setting?: string;
  characters: Array<{ name: string; note: string }>;
  lines: Array<{
    role?: string;
    speaker: string;
    jp: string;
    rd?: string;
    rom?: string;
    my: string;
  }>;
  culturalNotes: string[];
}

export interface NormalizedRenshuuA {
  id: string;
  patternNo: number;
  pattern: string;
  descMy?: string;
  descEn?: string;
  examples: NormalizedExample[];
}

export interface NormalizedRenshuuBItem {
  num: number;
  prompt: string;
  promptRd?: string;
  answerJp: string;
  answerRd?: string;
  rom?: string;
  my?: string;
}

export interface NormalizedRenshuuB {
  no: number;
  title: string;
  instruction?: string;
  example?: {
    prompt?: string;
    jp: string;
    rd?: string;
    rom?: string;
    my?: string;
  };
  items: NormalizedRenshuuBItem[];
}

export interface NormalizedRenshuuC {
  no: number;
  title: string;
  descMy?: string;
  dialogue: Array<{
    speaker: string;
    jp: string;
    rd?: string;
    rom?: string;
    my?: string;
  }>;
  substitutions: Array<{
    num: number;
    label: string;
    descMy?: string;
    lines: Array<{
      speaker: string;
      jp: string;
      rd?: string;
      rom?: string;
    }>;
  }>;
}

export interface NormalizedMondaiItem {
  num: number;
  prompt: string;
  promptRd?: string;
  statement?: string;
  statementRd?: string;
  meaning?: string;
  options: string[];
  answerText: string;
  answerRd?: string;
  explanation?: string;
  isCorrect?: boolean;
  symbol?: string;
}

export interface NormalizedMondai {
  no: number;
  title: string;
  instruction?: string;
  passage?: string;
  passageRd?: string;
  passageMy?: string;
  items: NormalizedMondaiItem[];
  template: Array<{ jp: string; rd?: string; my: string }>;
}

export function normalizeGrammarPoints(rawList: any[] | undefined): NormalizedGrammarPoint[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((g, idx) => ({
    no: Number(g?.no ?? idx + 1),
    title: String(g?.title || g?.point || `Point ${idx + 1}`),
    titleMy: g?.titleMy ? String(g.titleMy) : undefined,
    formula: g?.formula ? String(g.formula) : undefined,
    explanations: Array.isArray(g?.explanationMy)
      ? g.explanationMy.map(String)
      : g?.descMy
        ? [String(g.descMy)]
        : [],
    subRules: Array.isArray(g?.subRules)
      ? g.subRules.map((sr: any) => ({
          label: String(sr?.label || ''),
          textMy: sr?.textMy ? String(sr.textMy) : undefined,
          note: sr?.note ? String(sr.note) : undefined,
          examples: Array.isArray(sr?.examples)
            ? sr.examples.map((ex: any) => ({
                jp: String(ex?.jp || ''),
                rd: ex?.rd ? String(ex.rd) : undefined,
                rom: ex?.rom ? String(ex.rom) : undefined,
                my: String(ex?.my || ''),
                en: ex?.en ? String(ex.en) : undefined,
                ans: ex?.ans ? String(ex.ans) : undefined,
              }))
            : [],
        }))
      : [],
    subPoints: Array.isArray(g?.subPoints) ? g.subPoints.map(String) : [],
    notes: Array.isArray(g?.notes) ? g.notes.map(String) : [],
    examples: Array.isArray(g?.examples)
      ? g.examples.map((ex: any) => ({
          jp: String(ex?.jp || ''),
          rd: ex?.rd ? String(ex.rd) : undefined,
          rom: ex?.rom ? String(ex.rom) : undefined,
          my: String(ex?.my || ''),
          en: ex?.en ? String(ex.en) : undefined,
          ans: ex?.ans ? String(ex.ans) : undefined,
        }))
      : [],
  }));
}

export interface NormalizedReferenceNote {
  title: string;
  titleMy?: string;
  noteMy?: string;
  items: NormalizedExample[];
}

export function normalizeReferenceNotes(rawList: any[] | undefined): NormalizedReferenceNote[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((blk) => ({
    title: String(blk?.title || 'Reference'),
    titleMy: blk?.titleMy ? String(blk.titleMy) : undefined,
    noteMy: blk?.noteMy ? String(blk.noteMy) : undefined,
    items: Array.isArray(blk?.items)
      ? blk.items.map((ex: any) => ({
          jp: String(ex?.jp || ''),
          rd: ex?.rd ? String(ex.rd) : undefined,
          rom: ex?.rom ? String(ex.rom) : undefined,
          my: String(ex?.my || ''),
        }))
      : [],
  }));
}

export function normalizeKaiwa(raw: any): NormalizedKaiwa | null {
  if (!raw || !Array.isArray(raw.lines)) return null;
  const speakerOrder: string[] = [];
  raw.lines.forEach((ln: any) => {
    const sp = String(ln?.speaker || ln?.role || '');
    if (sp && !speakerOrder.includes(sp)) speakerOrder.push(sp);
  });
  return {
    title: String(raw.title || ''),
    titleMy: raw.titleMy ? String(raw.titleMy) : undefined,
    cd: raw.cd ? String(raw.cd) : undefined,
    page: raw.page,
    setting: raw.settingMy || raw.setting || raw.situationMy || raw.situation || undefined,
    characters: Array.isArray(raw.characters) ? raw.characters : [],
    lines: raw.lines.map((line: any) => {
      const speaker = String(line?.speaker || line?.role || '');
      const role = line?.role
        ? String(line.role)
        : ['A', 'B', 'C', 'D'][Math.max(0, speakerOrder.indexOf(speaker)) % 4];
      return {
        role,
        speaker,
        jp: String(line?.jp || line?.line || ''),
        rd: (line?.rd || line?.lineRd) ? String(line?.rd || line?.lineRd) : undefined,
        rom: (line?.rom || line?.lineRom) ? String(line?.rom || line?.lineRom) : undefined,
        my: String(line?.my || line?.lineMy || ''),
      };
    }),
    culturalNotes: Array.isArray(raw.culturalNotes) ? raw.culturalNotes.map(String) : [],
  };
}

export function normalizeRenshuuA(rawList: any[] | undefined): NormalizedRenshuuA[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((item, idx) => ({
    id: String(item?.id || item?.patternNo || idx + 1),
    patternNo: Number(item?.patternNo ?? idx + 1),
    pattern: String(item?.pattern || item?.title || ''),
    descMy: item?.descMy || item?.titleMy || undefined,
    descEn: item?.descEn || undefined,
    examples: Array.isArray(item?.examples)
      ? item.examples.map((ex: any) => ({
          jp: String(ex?.jp || ''),
          rd: ex?.rd ? String(ex.rd) : undefined,
          rom: ex?.rom ? String(ex.rom) : undefined,
          my: String(ex?.my || ''),
          en: ex?.en ? String(ex.en) : undefined,
        }))
      : [],
  }));
}

export function normalizeRenshuuB(rawList: any[] | undefined): NormalizedRenshuuB[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((drill, idx) => {
    const no = Number(drill?.no ?? drill?.drillNum ?? drill?.drillNo ?? idx + 1);
    const rawEx = drill?.example;
    const example = rawEx
      ? {
          prompt: rawEx.prompt ? String(rawEx.prompt) : undefined,
          jp: String(rawEx.answer || rawEx.jp || ''),
          rd: rawEx.answerRd || rawEx.rd || rawEx.promptRd || undefined,
          rom: rawEx.rom ? String(rawEx.rom) : undefined,
          my: rawEx.answerMy || rawEx.my || rawEx.promptMy || undefined,
        }
      : undefined;

    const rawItems = Array.isArray(drill?.items)
      ? drill.items
      : Array.isArray(drill?.questions)
        ? drill.questions
        : [];

    const items: NormalizedRenshuuBItem[] = rawItems.map((it: any, i: number) => ({
      num: Number(it?.num ?? it?.no ?? i + 1),
      prompt: String(it?.prompt || it?.q || ''),
      promptRd: it?.promptRd ? String(it.promptRd) : undefined,
      answerJp: String(it?.answerJp || it?.answer || it?.jp || ''),
      answerRd: it?.answerRd || it?.rd || undefined,
      rom: it?.rom ? String(it.rom) : undefined,
      my: it?.my || it?.answerMy || it?.descMy || undefined,
    }));

    return {
      no,
      title: String(drill?.title || `Drill ${no}`),
      instruction: drill?.instructionMy || drill?.instruction || undefined,
      example,
      items,
    };
  });
}

export function normalizeRenshuuC(rawList: any[] | undefined): NormalizedRenshuuC[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((d, idx) => {
    const no = Number(d?.no ?? d?.num ?? d?.dialogueNo ?? idx + 1);
    const rawLines = Array.isArray(d?.dialogue)
      ? d.dialogue
      : Array.isArray(d?.lines)
        ? d.lines
        : [];
    const dialogue = rawLines.map((ln: any) => ({
      speaker: String(ln?.role || ln?.speaker || ''),
      jp: String(ln?.jp || ln?.line || ''),
      rd: ln?.rd || ln?.lineRd || undefined,
      rom: ln?.rom ? String(ln.rom) : undefined,
      my: ln?.my || ln?.lineMy || undefined,
    }));

    const rawSubs = Array.isArray(d?.substitutions) ? d.substitutions : [];
    const substitutions = rawSubs.map((sub: any, sIdx: number) => {
      if (typeof sub === 'string') {
        return { num: sIdx + 1, label: sub, lines: [] };
      }
      return {
        num: Number(sub?.num ?? sIdx + 1),
        label: String(sub?.label || `Variation ${sIdx + 1}`),
        descMy: sub?.descMy ? String(sub.descMy) : undefined,
        lines: Array.isArray(sub?.lines)
          ? sub.lines.map((sl: any) => ({
              speaker: String(sl?.role || sl?.speaker || ''),
              jp: String(sl?.jp || sl?.line || ''),
              rd: sl?.rd || sl?.lineRd || undefined,
              rom: sl?.rom ? String(sl.rom) : undefined,
            }))
          : [],
      };
    });

    return {
      no,
      title: String(d?.title || `Dialogue ${no}`),
      descMy: d?.descMy || d?.titleMy || undefined,
      dialogue,
      substitutions,
    };
  });
}

export function normalizeMondai(rawList: any[] | undefined): NormalizedMondai[] {
  if (!Array.isArray(rawList)) return [];
  return rawList.map((m, idx) => {
    const no = Number(m?.no ?? idx + 1);
    const title = m?.titleMy ? `${m.title} (${m.titleMy})` : String(m?.title || `Question ${no}`);
    const rawItems = Array.isArray(m?.items)
      ? m.items
      : Array.isArray(m?.questions)
        ? m.questions
        : [];

    const items: NormalizedMondaiItem[] = rawItems.map((it: any, i: number) => {
      const prompt = String(it?.q || it?.dialogue || it?.prompt || '');
      const promptRd = it?.qRd || it?.dialogueRd || undefined;
      const statement = it?.statement ? String(it.statement) : undefined;
      const statementRd = it?.statementRd ? String(it.statementRd) : undefined;
      const meaning = it?.meaningMy || it?.qMy || it?.statementMy || (!it?.ans && !it?.answer && !it?.sampleAns ? it?.my : undefined);

      let answerText = '';
      if (it?.symbol) {
        answerText = `${it.symbol} (${it.isCorrect ? 'မှန်ပါသည်' : 'မှားယွင်းပါသည်'})`;
      } else {
        answerText = String(it?.ans || it?.answer || it?.sampleAns || it?.correctOption || '');
      }

      const answerRd = it?.sampleAnsRd || it?.answerRd || (it?.ans || it?.answer || it?.sampleAns || undefined);
      const explanation =
        it?.reasonMy || it?.answerMy || it?.sampleAnsMy || it?.explanation || (it?.ans || it?.sampleAns ? it?.my : undefined);

      return {
        num: Number(it?.num ?? i + 1),
        prompt,
        promptRd,
        statement,
        statementRd,
        meaning: meaning ? String(meaning) : undefined,
        options: Array.isArray(it?.options) ? it.options.map(String) : [],
        answerText,
        answerRd: answerRd ? String(answerRd) : undefined,
        explanation: explanation ? String(explanation) : undefined,
        isCorrect: typeof it?.isCorrect === 'boolean' ? it.isCorrect : undefined,
        symbol: it?.symbol ? String(it.symbol) : undefined,
      };
    });

    return {
      no,
      title,
      instruction: m?.instruction ? String(m.instruction) : undefined,
      passage: m?.passage ? String(m.passage) : undefined,
      passageRd: m?.passageRd ? String(m.passageRd) : undefined,
      passageMy: m?.passageMy ? String(m.passageMy) : undefined,
      items,
      template: Array.isArray(m?.template) ? m.template : [],
    };
  });
}
