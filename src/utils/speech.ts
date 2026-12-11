import * as Speech from 'expo-speech';

// Explicit phonetic normalization map for irregular Japanese date & number readings
const PHONETIC_MAP: Record<string, string> = {
  '1日': 'ついたち', '１日': 'ついたち',
  '2日': 'ふつか', '２日': 'ふつか',
  '3日': 'みっか', '３日': 'みっか',
  '4日': 'よっか', '４日': 'よっか',
  '5日': 'いつか', '５日': 'いつか',
  '6日': 'むいか', '６日': 'むいか',
  '7日': 'なのか', '７日': 'なのか',
  '8日': 'ようか', '８日': 'ようか',
  '9日': 'ここのか', '９日': 'ここのか',
  '10日': 'とおか', '１０日': 'とおか',
  '14日': 'じゅうよっか', '１４日': 'じゅうよっか',
  '20日': 'はつか', '２０日': 'はつか',
  '24日': 'にじゅうよっか', '２４日': 'にじゅうよっか',
};

export function cleanSpeechText(text?: string | null): string {
  if (!text) return '';

  let cleanText = String(text)
    .replace(/^[.…\s]+/, '')
    .replace(/[.…\s]+$/, '')
    .replace(/^[～~]/, '')
    .replace(/[～~]$/, '')
    .replace(/\[(.*?)\]/g, '$1')
    .replace(/\((.*?)\)/g, '$1')
    .replace(/［(.*?)］/g, '$1')
    .replace(/（(.*?)）/g, '$1')
    .replace(/[～~]/g, '')
    .trim();

  if (cleanText.includes('/')) {
    cleanText = cleanText.split('/')[0].trim();
  }

  if (!cleanText) return '';

  if (PHONETIC_MAP[cleanText]) {
    cleanText = PHONETIC_MAP[cleanText];
  }

  return cleanText;
}

export async function stopSpeech(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors when no utterance is active
  }
}

export async function speakJapanese(text?: string | null): Promise<void> {
  const cleanText = cleanSpeechText(text);
  if (!cleanText) return;

  try {
    await Speech.stop();
    const rate = cleanText === 'むいか' || cleanText === 'みっか' ? 0.82 : 0.88;
    Speech.speak(cleanText, {
      language: 'ja-JP',
      rate,
      pitch: 1.0,
    });
  } catch (err) {
    console.warn('Native speech error:', err);
  }
}

export function shuffle<T>(array: readonly T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
