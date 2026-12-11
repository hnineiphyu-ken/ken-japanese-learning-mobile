import React from 'react';
import { Text, View } from 'react-native';
import { KANJI_RUBY_MAP } from '../data/kanjiRubyMap';

const HAS_KANJI_RE = /[\u4e00-\u9faf々]/;

function kataToHira(str: string): string {
  return str.replace(/[\u30a1-\u30f6]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60)
  );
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

function alignSegments(text: string, reading: string): RubyPart[] | null {
  if (!text || !reading || /[\/／]/.test(reading)) return null;
  const normReading = kataToHira(reading);

  const tokens: Array<{ isKanji: boolean; text: string; hira?: string }> = [];
  let pos = 0;
  while (pos < text.length) {
    const rest = text.slice(pos);
    const kanjiMatch = rest.match(/^[\u4e00-\u9faf々]+/);
    if (kanjiMatch) {
      tokens.push({ isKanji: true, text: kanjiMatch[0] });
      pos += kanjiMatch[0].length;
    } else {
      const litMatch = rest.match(/^[^\u4e00-\u9faf々]+/);
      if (!litMatch) break;
      tokens.push({ isKanji: false, text: litMatch[0], hira: kataToHira(litMatch[0]) });
      pos += litMatch[0].length;
    }
  }

  let rStart = 0;
  let tStart = 0;
  const leading: RubyPart[] = [];
  if (tokens.length > 0 && !tokens[0].isKanji) {
    const hira = tokens[0].hira || '';
    if (!normReading.startsWith(hira)) return null;
    leading.push({ type: 'text', text: tokens[0].text });
    rStart = hira.length;
    tStart = 1;
  }

  let rEnd = normReading.length;
  let tEnd = tokens.length;
  const trailing: RubyPart[] = [];
  if (tEnd > tStart && !tokens[tEnd - 1].isKanji) {
    const tail = tokens[tEnd - 1];
    const hira = tail.hira || '';
    if (!normReading.slice(rStart).endsWith(hira)) return null;
    trailing.push({ type: 'text', text: tail.text });
    rEnd -= hira.length;
    tEnd--;
  }

  const midTokens = tokens.slice(tStart, tEnd);
  const midReading = normReading.slice(rStart, rEnd);
  if (midTokens.length === 0 || !midReading) return null;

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

function buildRubyParts(text: string, reading = ''): RubyPart[] {
  if (!text) return [];
  if (!HAS_KANJI_RE.test(text)) {
    return [{ type: 'text', text }];
  }

  if (reading) {
    const exactParts = alignSegments(text, reading);
    if (exactParts) return exactParts;
  }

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

export interface RubyTextProps {
  text?: string | null;
  reading?: string;
  fontSize?: number;
  rubySize?: number;
  color?: string;
  rubyColor?: string;
  center?: boolean;
}

export default function RubyText({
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
          fontWeight: '700',
          color,
          lineHeight: Math.round(fontSize * 1.45),
          textAlign: center ? 'center' : 'left',
        }}
      >
        {text}
      </Text>
    );
  }

  const parts = buildRubyParts(text, reading);

  // Split around explicit newlines so multi-line passages keep line breaks cleanly
  const lineGroups: RubyPart[][] = [[]];
  for (const part of parts) {
    if (part.type === 'text' && part.text.includes('\n')) {
      const segments = part.text.split('\n');
      segments.forEach((seg, idx) => {
        if (seg.length > 0) {
          lineGroups[lineGroups.length - 1].push({ type: 'text', text: seg });
        }
        if (idx < segments.length - 1) {
          lineGroups.push([]);
        }
      });
    } else {
      lineGroups[lineGroups.length - 1].push(part);
    }
  }

  return (
    <View style={{ gap: 4 }}>
      {lineGroups.map((group, gIdx) => (
        <View
          key={gIdx}
          className={`flex-row flex-wrap items-end ${center ? 'justify-center' : 'justify-start'}`}
        >
          {group.map((part, pIdx) => {
            if (part.type === 'text') {
              return (
                <Text
                  key={pIdx}
                  style={{
                    fontSize,
                    fontWeight: '700',
                    color,
                    lineHeight: Math.round(fontSize * 1.35),
                  }}
                >
                  {part.text}
                </Text>
              );
            }
            return (
              <View key={pIdx} className="items-center mx-[0.5px]">
                <Text
                  style={{
                    fontSize: rubySize,
                    lineHeight: rubySize + 2,
                    color: rubyColor,
                    fontWeight: '600',
                  }}
                >
                  {part.ruby}
                </Text>
                <Text
                  style={{
                    fontSize,
                    fontWeight: '800',
                    color,
                    lineHeight: Math.round(fontSize * 1.25),
                  }}
                >
                  {part.base}
                </Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}
