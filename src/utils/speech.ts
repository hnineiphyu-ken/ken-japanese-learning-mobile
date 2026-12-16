import * as Speech from 'expo-speech';

let cachedVoice: Speech.Voice | null | undefined;
let warmupPromise: Promise<Speech.Voice | null> | null = null;
let isSpeakingActive = false;
let expectedIdleAt = 0;
let speakSeq = 0;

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

const ACRONYM_KANA_MAP: Array<[RegExp, string]> = [
  [/\bIMC\b/gi, 'アイエムシー'],
  [/\bAKC\b/gi, 'エーケーシー'],
  [/\bNHK\b/gi, 'エヌエイチケイ'],
  [/\bABC\b/gi, 'エービーシー'],
  [/\bATM\b/gi, 'エーティーエム'],
  [/\bDVD\b/gi, 'ディーブイディー'],
  [/\bCD\b/gi, 'シーディー'],
  [/\bJR\b/gi, 'ジェイアール'],
  [/\bTV\b/gi, 'テレビ'],
  [/\bvs\.?\b/gi, 'たい'],
];

function scoreJapaneseVoice(v: Speech.Voice): number {
  const lang = String(v.language || '').toLowerCase();
  const id = `${v.identifier || ''} ${v.name || ''}`.toLowerCase();
  const isJaLang = /^ja([_-]|$)/i.test(lang);
  const isJaName = /japanese|日本語|^ja[_-]jp/.test(id);
  if (!isJaLang && !isJaName) return -1;

  let score = 0;
  // Prefer installed offline local voices so Android never stalls buffering over the internet
  if (!/network|online|remote|cloud/.test(id)) score += 1000;
  if (/local|offline/.test(id)) score += 200;
  if (v.quality === Speech.VoiceQuality.Enhanced) score += 120;
  if (lang === 'ja-jp' || lang === 'ja_jp') score += 80;
  else if (isJaLang) score += 40;
  if (/google|jab|jac|jad|kyoko|otoya|o-ren|hattori|siri/.test(id)) score += 50;
  if (/espeak|pico/.test(id)) score -= 300;
  return score;
}

/**
 * Queries installed device TTS voices once at startup and locks the highest-quality
 * offline Japanese voice so isolated kana, words, and sentences speak consistently.
 */
export async function warmupSpeech(): Promise<Speech.Voice | null> {
  if (cachedVoice !== undefined) return cachedVoice;
  if (warmupPromise) return warmupPromise;

  warmupPromise = Speech.getAvailableVoicesAsync()
    .then((voices) => {
      let best: Speech.Voice | null = null;
      let bestScore = -1;
      for (const v of voices || []) {
        const score = scoreJapaneseVoice(v);
        if (score > bestScore) {
          bestScore = score;
          best = v;
        }
      }
      // Retry on future call if TTS engine returned zero voices before binding finished
      cachedVoice = voices && voices.length > 0 ? best : undefined;
      return best;
    })
    .catch(() => null)
    .finally(() => {
      warmupPromise = null;
    });

  return warmupPromise;
}

export function getSelectedVoiceInfo(): {
  identifier: string;
  language: string;
  quality: Speech.VoiceQuality;
} | null {
  if (!cachedVoice) return null;
  return {
    identifier: cachedVoice.identifier,
    language: cachedVoice.language,
    quality: cachedVoice.quality,
  };
}

export function cleanSpeechText(text?: string | null): string {
  if (!text) return '';

  let cleanText = String(text)
    .replace(/^[.…\s]+/, '')
    .replace(/[.…\s]+$/, '')
    .replace(/\[(.*?)\]/g, '$1')
    .replace(/\((.*?)\)/g, '$1')
    .replace(/［(.*?)］/g, '$1')
    .replace(/（[\s　]*）/g, ' ')
    .replace(/（(.*?)）/g, '$1')
    .replace(/[_＿]+/g, ' ')
    .replace(/[→➔◯✕○×△]/g, ' ')
    .replace(/[〜～~]/g, '')
    .trim();

  if (cleanText.includes('/')) {
    cleanText = cleanText.split('/')[0].trim();
  }
  if (cleanText.includes('／')) {
    cleanText = cleanText.split('／')[0].trim();
  }

  for (const [pattern, replacement] of ACRONYM_KANA_MAP) {
    cleanText = cleanText.replace(pattern, replacement);
  }

  cleanText = cleanText
    .replace(/・/g, '、')
    .replace(/\s+([。、！？])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleanText) return '';

  if (PHONETIC_MAP[cleanText]) {
    cleanText = PHONETIC_MAP[cleanText];
  }

  return cleanText;
}

export async function stopSpeech(): Promise<void> {
  speakSeq += 1;
  isSpeakingActive = false;
  expectedIdleAt = 0;
  try {
    await Speech.stop();
  } catch {
    // Ignore stop errors when no utterance is active
  }
}

export async function speakJapanese(text?: string | null): Promise<void> {
  const cleanText = cleanSpeechText(text);
  if (!cleanText) return;

  const seq = ++speakSeq;

  try {
    let voice = cachedVoice;
    if (voice === undefined) {
      // Wait briefly only on cold start if splash warmup has not completed yet
      voice = await Promise.race<Speech.Voice | null>([
        warmupSpeech(),
        new Promise((resolve) => setTimeout(() => resolve(cachedVoice ?? null), 120)),
      ]);
      if (seq !== speakSeq) return;
    }

    if (isSpeakingActive || Date.now() < expectedIdleAt) {
      await Speech.stop();
      if (seq !== speakSeq) return;
    }

    const rate = cleanText === 'むいか' || cleanText === 'みっか' ? 0.84 : 0.9;
    isSpeakingActive = true;
    expectedIdleAt = Date.now() + Math.max(900, cleanText.length * 220);

    Speech.speak(cleanText, {
      language: voice?.language || 'ja-JP',
      ...(voice?.identifier ? { voice: voice.identifier } : {}),
      rate,
      pitch: 1.0,
      onStart: () => {
        if (seq === speakSeq) isSpeakingActive = true;
      },
      onDone: () => {
        if (seq === speakSeq) {
          isSpeakingActive = false;
          expectedIdleAt = 0;
        }
      },
      onStopped: () => {
        if (seq === speakSeq) {
          isSpeakingActive = false;
          expectedIdleAt = 0;
        }
      },
      onError: () => {
        if (seq === speakSeq) {
          isSpeakingActive = false;
          expectedIdleAt = 0;
        }
      },
    });
  } catch (err) {
    if (seq === speakSeq) {
      isSpeakingActive = false;
      expectedIdleAt = 0;
    }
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
