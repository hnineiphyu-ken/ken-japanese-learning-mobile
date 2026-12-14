import React from 'react';
import { Image, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStudy } from '../src/context/StudyContext';

const BRAND_LOGO = require('../assets/brand-logo.png');
const WEBSITE_URL = 'https://ken-japanese-learning.vercel.app';

const UPCOMING_TRACKS = [
  {
    level: 'JLPT N4 · 初級 2',
    title: 'Minna no Nihongo II',
    sub: 'Lessons 26–50 · ဝေါဟာရ ၉၁၈ လုံး နှင့် အဆင့်မြင့် သဒ္ဒါများ',
    kanji: '四',
  },
  {
    level: 'JLPT N3 · 中級',
    title: 'Intermediate Track',
    sub: 'အလယ်အလတ် စာဖတ်၊ နားထောင် နှင့် နေ့စဉ်သုံး စကားပြောများ',
    kanji: '三',
  },
  {
    level: 'JLPT N2 · 上級 1',
    title: 'Upper-Intermediate Track',
    sub: 'သတင်းစာ၊ လုပ်ငန်းသုံး နှင့် အဆင့်မြင့် သဒ္ဒါပုံစံများ',
    kanji: '二',
  },
  {
    level: 'JLPT N1 · 上級 2',
    title: 'Advanced Mastery Track',
    sub: 'အဆင့်မြင့် စာပေ၊ ဝေါဟာရ နှင့် JLPT N1 စာမေးပွဲပြင်ဆင်မှု',
    kanji: '一',
  },
];

export default function JlptPortalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { completedLessons } = useStudy();

  return (
    <View
      className="flex-1 bg-surface"
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Math.max(insets.bottom, 16) + 20,
          gap: 16,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Header */}
        <View className="flex-row items-center gap-3 pt-1">
          <Image
            source={BRAND_LOGO}
            style={{ width: 44, height: 44, borderRadius: 11 }}
            resizeMode="contain"
          />
          <View className="flex-1">
            <Text className="text-ink font-black text-lg leading-6">
              Ken Japanese
            </Text>
            <Text className="text-muted text-xs font-semibold">
              日本語学習ポータル · JLPT N5 – N1
            </Text>
          </View>
          <Pressable
            onPress={() => Linking.openURL(WEBSITE_URL)}
            className="flex-row items-center gap-1.5 bg-white border border-line rounded-full px-3 py-1.5 active:bg-subtle"
          >
            <Ionicons name="globe-outline" size={14} color="#c73e2c" />
            <Text className="text-ink text-xs font-extrabold">Website</Text>
          </Pressable>
        </View>

        {/* Intro Card */}
        <View className="bg-white border border-line rounded-2xl p-4">
          <Text className="text-primary text-[11px] font-extrabold uppercase tracking-wider mb-1">
            Select Your Level (အဆင့် ရွေးချယ်ပါ)
          </Text>
          <Text className="text-ink text-lg font-black leading-6">
            Master Japanese Step by Step
          </Text>
          <Text className="text-muted text-xs mt-1.5 leading-5">
            မိမိလေ့လာလိုသော JLPT အဆင့်ကို ရွေးချယ်ပြီး သင်ခန်းစာ၊ ဝေါဟာရ၊ အသံထွက် နှင့် လေ့ကျင့်ခန်းများကို Offline Self-Study လုပ်နိုင်ပါတယ်။
          </Text>
        </View>

        {/* Active N5 Track Card */}
        <View className="bg-white border-2 border-ink rounded-3xl p-5 overflow-hidden">
          <View className="flex-row items-center justify-between mb-2.5">
            <View className="bg-primary/10 border border-primary/25 px-3 py-1 rounded-full">
              <Text className="text-primary text-[11px] font-extrabold">
                JLPT N5 · 初級 1
              </Text>
            </View>
            <View className="bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              <Text className="text-emerald-700 text-[11px] font-extrabold">
                {completedLessons.length > 0
                  ? `${completedLessons.length}/25 Done`
                  : 'Ready'}
              </Text>
            </View>
          </View>

          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-ink text-2xl font-black leading-8">
                Minna no Nihongo I
              </Text>
              <Text className="text-faint text-xs font-bold mt-0.5">
                အခြေခံအဆင့် · Lessons 1–25
              </Text>
            </View>
            <Text className="text-slate-200 font-black text-4xl">五</Text>
          </View>

          <Text className="text-muted text-[13px] mt-2.5 leading-5">
            ဂျပန်စာ သုညမှ စတင်လေ့လာသူများအတွက် — ဟိရဂန/ခတခန၊ နေ့စဉ်သုံး စကားပြော၊ အခြေခံ သဒ္ဒါ နှင့် ဝေါဟာရ ၁,၅၂၃ လုံး။
          </Text>

          {/* Clean 3-Stat Strip */}
          <View className="flex-row gap-2 mt-4">
            {[
              { num: '25', label: 'Lessons' },
              { num: '1,523', label: 'Vocab' },
              { num: 'Audio', label: 'Kana & Quiz' },
            ].map((s) => (
              <View
                key={s.label}
                className="flex-1 bg-subtle border border-lineSoft rounded-xl py-2.5 px-1.5 items-center"
              >
                <Text className="text-ink font-black text-sm">{s.num}</Text>
                <Text className="text-faint text-[10px] font-bold uppercase mt-0.5">
                  {s.label}
                </Text>
              </View>
            ))}
          </View>

          <Pressable
            onPress={() => router.push('/(tabs)')}
            android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
            className="mt-4 bg-primary rounded-2xl py-3.5 px-4 flex-row items-center justify-center gap-2 active:opacity-90"
          >
            <Text className="text-white font-extrabold text-[15px]">
              Enter N5 Track
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#ffffff" />
          </Pressable>
        </View>

        {/* Upcoming Levels: N4, N3, N2, N1 */}
        <View className="gap-2.5">
          <Text className="text-ink font-extrabold text-sm px-1">
            Upcoming Levels (မကြာမီ ထပ်မံထည့်သွင်းမည့် အဆင့်များ)
          </Text>

          {UPCOMING_TRACKS.map((item) => (
            <View
              key={item.level}
              className="bg-white/80 border border-dashed border-line rounded-2xl p-4 flex-row items-center gap-3.5"
            >
              <View className="w-11 h-11 rounded-xl bg-subtle border border-lineSoft items-center justify-center">
                <Text className="text-muted font-black text-lg">{item.kanji}</Text>
              </View>

              <View className="flex-1">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="text-ink font-extrabold text-xs">
                    {item.level}
                  </Text>
                  <View className="bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    <Text className="text-amber-700 text-[10px] font-extrabold">
                      Coming Soon
                    </Text>
                  </View>
                </View>
                <Text className="text-ink font-extrabold text-[14px] mt-0.5">
                  {item.title}
                </Text>
                <Text className="text-muted text-[11.5px] mt-0.5 leading-4">
                  {item.sub}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* Portal Footer */}
        <View className="pt-2 pb-1 items-center gap-2">
          <Pressable
            onPress={() => Linking.openURL(WEBSITE_URL)}
            className="flex-row items-center gap-1.5 bg-white border border-line rounded-full px-4 py-2 active:bg-subtle"
          >
            <Ionicons name="globe-outline" size={14} color="#c73e2c" />
            <Text className="text-ink text-xs font-extrabold">Website</Text>
            <Ionicons name="open-outline" size={12} color="#64748b" />
          </Pressable>
          <Text className="text-muted text-xs font-bold">
            Developed by Ken Nebula
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
