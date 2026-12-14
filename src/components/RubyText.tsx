import React from 'react';
import { Text, View } from 'react-native';
import { KANJI_RUBY_MAP } from '../data/kanjiRubyMap';

const KANJI_SEQ_RE = /^[\u4e00-\u9faf々ヶヵ]+/;
const LIT_SEQ_RE = /^[^\u4e00-\u9faf々ヶヵ]+/;
const HAS_KANJI_RE = /[\u4e00-\u9faf々ヶヵ]/;

function normLit(str: string): string {
  return str
    .replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    )
    .replace(/\uff5e/g, '\u301c');
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const RUBY_MAP: Record<string, string> = KANJI_RUBY_MAP;
const SORTED_KEYS = Object.keys(RUBY_MAP).sort((a, b) => b.length - a.length);
const KANJI_REGEX = new RegExp(`(${SORTED_KEYS.map(escapeRegExp).join('|')})`, 'g');

type RubyPart =
  | { type: 'text'; text: string }
  | { type: 'ruby'; base: string; ruby: string };

function tokenizeText(text: string, allowDigitPrefix: boolean) {
  const tokens: Array<{ isKanji: boolean; text: string; hira?: string }> = [];
  let pos = 0;
  const kanjiDigitRe = allowDigitPrefix
    ? /^(?:(?:[0-9０-９]+(?:[,、，]\s*[0-9０-９]+)*\s*)?[\u4e00-\u9faf々ヶヵ]+(?:[0-9０-９]+[\u4e00-\u9faf々ヶヵ]*)*|[0-9０-９]+(?:[,、，]\s*[0-9０-９]+)*)/
    : KANJI_SEQ_RE;
  const litStopRe = allowDigitPrefix
    ? /^[^\u4e00-\u9faf々ヶヵ0-9０-９]+/
    : LIT_SEQ_RE;

  while (pos < text.length) {
    const rest = text.slice(pos);
    const kanjiMatch = rest.match(kanjiDigitRe);
    if (kanjiMatch) {
      if (tokens.length > 0 && tokens[tokens.length - 1].isKanji) {
        tokens[tokens.length - 1].text += kanjiMatch[0];
      } else {
        tokens.push({ isKanji: true, text: kanjiMatch[0] });
      }
      pos += kanjiMatch[0].length;
    } else {
      const litMatch = rest.match(litStopRe);
      if (litMatch) {
        tokens.push({ isKanji: false, text: litMatch[0], hira: normLit(litMatch[0]) });
        pos += litMatch[0].length;
      } else {
        tokens.push({ isKanji: false, text: rest[0], hira: normLit(rest[0]) });
        pos += 1;
      }
    }
  }
  return tokens;
}

function alignSinglePass(text: string, reading: string, allowDigitPrefix = false): RubyPart[] | null {
  if (!text || !reading) return null;
  const normReading = normLit(reading.trim());
  if (!normReading) return null;

  const leading: RubyPart[] = [];
  let workText = text;
  let workReading = normReading;

  const optPrefix = workText.match(/^［([^］]+)］/);
  if (optPrefix) {
    const innerNorm = normLit(optPrefix[1]);
    if (workReading.startsWith(innerNorm)) {
      leading.push({ type: 'text', text: optPrefix[0] });
      workText = workText.slice(optPrefix[0].length);
      workReading = workReading.slice(innerNorm.length);
      if (!workText) {
        return workReading ? null : leading;
      }
    }
  }

  const tokens = tokenizeText(workText, allowDigitPrefix);

  let rStart = 0;
  let tStart = 0;
  if (tokens.length > 0 && !tokens[0].isKanji) {
    const hira = tokens[0].hira || '';
    if (!workReading.startsWith(hira)) return null;
    leading.push({ type: 'text', text: tokens[0].text });
    rStart = hira.length;
    tStart = 1;
  }

  let rEnd = workReading.length;
  let tEnd = tokens.length;
  const trailing: RubyPart[] = [];
  if (tEnd > tStart && !tokens[tEnd - 1].isKanji) {
    const tail = tokens[tEnd - 1];
    const hira = tail.hira || '';
    if (!workReading.slice(rStart).endsWith(hira)) return null;
    trailing.push({ type: 'text', text: tail.text });
    rEnd -= hira.length;
    tEnd--;
  }

  const midTokens = tokens.slice(tStart, tEnd);
  const midReading = workReading.slice(rStart, rEnd);
  if (midTokens.length === 0 && !midReading) return [...leading, ...trailing];
  if (midTokens.length === 0 || !midReading) return null;

  const kanjiCount = midTokens.filter((t) => t.isKanji).length;
  if (/[\/／]/.test(midReading) && kanjiCount !== 1) {
    return null;
  }

  const nodes: RubyPart[] = [...leading];
  let cur = 0;
  for (let i = 0; i < midTokens.length; i++) {
    const tok = midTokens[i];
    if (!tok.isKanji) continue;
    const nextLit = i + 1 < midTokens.length ? midTokens[i + 1] : null;
    if (!nextLit) {
      const furigana = midReading.slice(cur);
      if (!furigana) return null;
      nodes.push({ type: 'ruby', base: tok.text, ruby: furigana });
      cur = midReading.length;
    } else {
      const nextHira = nextLit.hira || '';
      const foundAt = midReading.indexOf(nextHira, cur + 1);
      if (foundAt === -1) return null;
      const furigana = midReading.slice(cur, foundAt);
      if (!furigana) return null;
      nodes.push({ type: 'ruby', base: tok.text, ruby: furigana });
      nodes.push({ type: 'text', text: nextLit.text });
      cur = foundAt + nextHira.length;
    }
  }

  if (cur !== midReading.length) return null;
  nodes.push(...trailing);
  return nodes;
}

function buildFallbackParts(text: string): RubyPart[] {
  if (!text) return [];
  if (!HAS_KANJI_RE.test(text)) return [{ type: 'text', text }];

  const parts: RubyPart[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  KANJI_REGEX.lastIndex = 0;
  while ((match = KANJI_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', text: text.slice(lastIndex, match.index) });
    }
    const matchedKanji = match[0];
    const furigana = RUBY_MAP[matchedKanji];
    const aligned = alignSegments(matchedKanji, furigana);
    if (aligned) {
      parts.push(...aligned);
    } else {
      parts.push({ type: 'ruby', base: matchedKanji, ruby: furigana });
    }
    lastIndex = KANJI_REGEX.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: 'text', text: text.slice(lastIndex) });
  }

  return parts;
}

function alignSegments(text: string, reading: string): RubyPart[] | null {
  if (!text || !reading) return null;

  const labelMatch = text.match(/^([A-Za-z0-9\s().,\-]+:\s*)(.+)$/);
  if (labelMatch && !reading.trim().startsWith(labelMatch[1].trim())) {
    const inner = alignSegments(labelMatch[2], reading);
    if (inner) return [{ type: 'text', text: labelMatch[1] }, ...inner];
  }

  const hintMatch = text.match(/^(.*?)(\s*［[^］]+］)$/);
  if (hintMatch && !reading.includes('［')) {
    const headParts = alignSegments(hintMatch[1], reading);
    if (headParts) {
      return [...headParts, ...buildFallbackParts(hintMatch[2])];
    }
  }

  if (/[\/／]/.test(text) && /[\/／]/.test(reading)) {
    const tParts = text.split(/(\s*[\/／]\s*)/);
    const tItems = tParts.filter((_, idx) => idx % 2 === 0);
    const rItems = reading.split(/\s*[\/／]\s*/);
    if (tItems.length >= 2 && tItems.length === rItems.length) {
      const out: RubyPart[] = [];
      let allOk = true;
      for (let i = 0; i < tItems.length; i++) {
        const sub = alignSegments(tItems[i], rItems[i]);
        if (!sub) {
          allOk = false;
          break;
        }
        out.push(...sub);
        if (i * 2 + 1 < tParts.length) {
          out.push({ type: 'text', text: tParts[i * 2 + 1] });
        }
      }
      if (allOk) return out;
    }
  }

  if (/[➔→]|->/.test(text) && /[➔→]|->/.test(reading)) {
    const tParts = text.split(/(\s*(?:[➔→]|->)\s*)/);
    const tItems = tParts.filter((_, idx) => idx % 2 === 0);
    const rItems = reading.split(/\s*(?:[➔→]|->)\s*/);
    if (tItems.length >= 2 && tItems.length === rItems.length) {
      const out: RubyPart[] = [];
      let allOk = true;
      for (let i = 0; i < tItems.length; i++) {
        const sub = alignSegments(tItems[i], rItems[i]);
        if (!sub) {
          allOk = false;
          break;
        }
        out.push(...sub);
        if (i * 2 + 1 < tParts.length) {
          out.push({ type: 'text', text: tParts[i * 2 + 1] });
        }
      }
      if (allOk) return out;
    }
  }

  const pass1 = alignSinglePass(text, reading, false);
  if (pass1) return pass1;

  if (/[0-9０-９]/.test(text)) {
    const pass2 = alignSinglePass(text, reading, true);
    if (pass2) return pass2;
  }

  return null;
}

const RUBY_PARTS_CACHE = new Map<string, RubyPart[]>();
const MAX_RUBY_CACHE = 2500;

function buildRubyParts(text: string, reading = ''): RubyPart[] {
  if (!text) return [];
  if (!HAS_KANJI_RE.test(text)) {
    return [{ type: 'text', text }];
  }

  const cacheKey = `${text}\u0000${reading}`;
  const cached = RUBY_PARTS_CACHE.get(cacheKey);
  if (cached) return cached;

  let computed: RubyPart[] | null = null;
  if (reading) {
    computed = alignSegments(text, reading);
  }
  const result = computed || buildFallbackParts(text);

  if (RUBY_PARTS_CACHE.size >= MAX_RUBY_CACHE) {
    const oldestKey = RUBY_PARTS_CACHE.keys().next().value;
    if (oldestKey !== undefined) RUBY_PARTS_CACHE.delete(oldestKey);
  }
  RUBY_PARTS_CACHE.set(cacheKey, result);
  return result;
}

export interface RubyTextProps {
  text?: string | null;
  reading?: string;
  fontSize?: number;
  rubySize?: number;
  color?: string;
  rubyColor?: string;
  center?: boolean;
}

const RubyText = React.memo(function RubyText({
  text,
  reading = '',
  fontSize = 16,
  rubySize = 10,
  color = '#0f172a',
  rubyColor = '#475569',
  center = false,
}: RubyTextProps) {
  if (!text) return null;

  if (!HAS_KANJI_RE.test(text)) {
    return (
      <Text
        style={{
          fontSize,
          lineHeight: Math.round(fontSize * 1.45),
          color,
          fontWeight: '700',
          textAlign: center ? 'center' : 'left',
        }}
      >
        {text}
      </Text>
    );
  }

  const parts = buildRubyParts(text, reading);

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-end',
        justifyContent: center ? 'center' : 'flex-start',
        rowGap: 4,
      }}
    >
      {parts.map((p, idx) => {
        if (p.type === 'text') {
          return (
            <Text
              key={`t-${idx}`}
              style={{
                fontSize,
                lineHeight: Math.round(fontSize * 1.35),
                color,
                fontWeight: '700',
              }}
            >
              {p.text}
            </Text>
          );
        }
        return (
          <View
            key={`r-${idx}`}
            style={{
              alignItems: 'center',
              justifyContent: 'flex-end',
              marginHorizontal: 0.5,
            }}
          >
            <Text
              style={{
                fontSize: rubySize,
                lineHeight: Math.round(rubySize * 1.15),
                color: rubyColor,
                fontWeight: '700',
                marginBottom: 1,
              }}
            >
              {p.ruby}
            </Text>
            <Text
              style={{
                fontSize,
                lineHeight: Math.round(fontSize * 1.2),
                color,
                fontWeight: '800',
              }}
            >
              {p.base}
            </Text>
          </View>
        );
      })}
    </View>
  );
});

export default RubyText;
