declare module '*/data/kanaData' {
  export type KanaTriple = [string | null, string, string];
  export interface KanaRow {
    label: string;
    items: (KanaTriple | null)[];
  }
  export interface LongVowelRule {
    rule: string;
    note: string;
    ex: [string, string, string, string][];
  }
  export const KANA_ROWS: KanaRow[];
  export const DAKUTEN: [string, string, string][];
  export const YOON: [string, string, string][][];
  export const SPECIAL_KATA: [null, string, string][];
  export const LONG_VOWELS: LongVowelRule[];
}

declare module '*/data/topicsData' {
  export interface MinnaMeta {
    l: number;
    t: string;
    m: string;
    k: string;
  }
  export interface CounterGroup {
    jp: string;
    name?: string;
    en: string;
    my: string;
    rows: [string, string, string, string, string][];
  }
  export interface GreetingItem {
    jp: string;
    rom: string;
    en: string;
    my: string;
    when: string;
  }
  export const MINNA_META: MinnaMeta[];
  export const NUM_TABLE: [string, string, string, string][];
  export const COUNTERS: CounterGroup[];
  export const GREETINGS: GreetingItem[];
  export const HOUR_TABLE: [string, string, string, string][];
  export const MIN_TABLE: [string, string, string, string][];
  export const WEEKDAY_TABLE: [string, string, string, string][];
  export const MONTH_TABLE: [string, string, string, string][];
  export const DATE_TABLE: [string, string, string, string][];
  export const REL_ROWS: [string, string, [string, string, string, string][]][];
  export const MAI_TABLE: [string, string, string, string][];
  export const BASIC_COUNT: [string, string, string, string, string][];
}

declare module '*/data/wordsData' {
  export interface WordItem {
    jp: string;
    rd: string;
    rom: string;
    en: string;
    my: string;
    cat?: string;
    l?: number;
  }
  export const WORDS: WordItem[];
  export const MINNA: WordItem[];
  export const CATS: string[];
}

declare module '*/data/kanjiRubyMap' {
  export const KANJI_RUBY_MAP: Record<string, string>;
}

declare module '*/data/grammarQuizData' {
  export interface QuizQuestionItem {
    l: number;
    level: string;
    jp: string;
    fullJp: string;
    answer: string;
    options: string[];
    my: string;
    note: string;
  }
  export const GRAMMAR_QUESTIONS_N5: QuizQuestionItem[];
}

declare module '*/data/conjunctionData' {
  import type { QuizQuestionItem } from '*/data/grammarQuizData';
  export const CONJUNCTION_QUESTIONS_N5: QuizQuestionItem[];
}

declare module '*/data/lessonContent' {
  export interface BunkeiItem {
    no: number;
    jp: string;
    altJp?: string;
    rd?: string;
    rom?: string;
    en?: string;
    my: string;
    pattern: string;
  }
  export interface ReibunFollowUp {
    q: string;
    qRd?: string;
    qRom?: string;
    qMy: string;
    a: string;
    aRd?: string;
    aRom?: string;
    aMy: string;
  }
  export interface ReibunItem extends ReibunFollowUp {
    no: number;
    altA?: string;
    followUp?: ReibunFollowUp;
  }
  export interface GrammarExample {
    jp: string;
    rd?: string;
    rom?: string;
    my: string;
    ans?: string;
  }
  export interface GrammarPoint {
    no?: number;
    title?: string;
    titleMy?: string;
    point?: string;
    formula?: string;
    explanationMy?: string[];
    descMy?: string;
    subPoints?: string[];
    examples?: GrammarExample[];
  }
  export interface KaiwaCharacter {
    name: string;
    note: string;
  }
  export interface KaiwaLine {
    role?: string;
    speaker: string;
    jp: string;
    rd?: string;
    rom?: string;
    my: string;
  }
  export interface KaiwaData {
    title: string;
    titleRd?: string;
    titleRom?: string;
    titleMy?: string;
    cd?: string;
    page?: number | string;
    settingMy?: string;
    setting?: string;
    situationMy?: string;
    situation?: string;
    characters?: KaiwaCharacter[];
    lines: KaiwaLine[];
    culturalNotes?: string[];
  }
  export interface LessonContentEntry {
    bunkei?: BunkeiItem[];
    reibun?: ReibunItem[];
    grammar?: GrammarPoint[];
    kaiwa?: KaiwaData;
  }
  export const LESSON_CONTENT: Record<string, LessonContentEntry>;
}

declare module '*/data/lessonExercises' {
  export const LESSON_EXERCISES: Record<string, any>;
}
