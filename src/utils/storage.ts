import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  BOOKMARKS: '@ken_jp_n5_bookmarks_v1',
  COMPLETED_LESSONS: '@ken_jp_n5_completed_lessons_v1',
  QUIZ_HISTORY: '@ken_jp_n5_quiz_history_v1',
};

export interface QuizHistoryEntry {
  id: string;
  date: string;
  type: string;
  scope: string;
  score: number;
  total: number;
  accuracy: number;
}

export function makeWordKey(jp: string, rd?: string): string {
  return `${jp}|${rd || ''}`;
}

export async function loadBookmarks(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.BOOKMARKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveBookmarks(items: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.BOOKMARKS, JSON.stringify(items));
  } catch {
    // Ignore storage write error
  }
}

export async function loadCompletedLessons(): Promise<number[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.COMPLETED_LESSONS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : [];
  } catch {
    return [];
  }
}

export async function saveCompletedLessons(lessons: number[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.COMPLETED_LESSONS, JSON.stringify(lessons));
  } catch {
    // Ignore storage write error
  }
}

export async function loadQuizHistory(): Promise<QuizHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.QUIZ_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveQuizHistory(entries: QuizHistoryEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.QUIZ_HISTORY, JSON.stringify(entries.slice(0, 20)));
  } catch {
    // Ignore storage write error
  }
}
