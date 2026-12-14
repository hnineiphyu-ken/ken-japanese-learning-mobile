import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Platform, StyleSheet, Text, View } from 'react-native';

const BRAND_LOGO = require('../../assets/brand-logo.png');

interface BrandLoaderProps {
  title?: string;
  subtitle?: string;
  fullScreen?: boolean;
  size?: number;
}

/**
 * Animated loading and splash emblem built around the Ken Japanese brand icon.
 * Uses subtle ring rotation + gentle logo scale/pulse without blocking JS interactions.
 */
export default function BrandLoader({
  title = 'Ken Japanese',
  subtitle = 'ဖွင့်နေပါသည်...',
  fullScreen = false,
  size = 76,
}: BrandLoaderProps) {
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: useNative,
      })
    );

    pulseLoop.start();
    spinLoop.start();

    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulseAnim, spinAnim]);

  const logoScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.04],
  });

  const haloScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1.0, 1.18],
  });

  const haloOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 0.08],
  });

  const ringRotate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const ringSize = size + 24;

  return (
    <View style={[styles.container, fullScreen ? styles.fullScreen : styles.inline]}>
      <View style={[styles.emblemStage, { width: ringSize + 12, height: ringSize + 12 }]}>
        <Animated.View
          style={[
            styles.halo,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.spinnerRing,
            {
              width: ringSize,
              height: ringSize,
              borderRadius: ringSize / 2,
              transform: [{ rotate: ringRotate }],
            },
          ]}
        />

        <Animated.View style={{ transform: [{ scale: logoScale }] }}>
          <Image
            source={BRAND_LOGO}
            style={{
              width: size,
              height: size,
              borderRadius: Math.round(size * 0.23),
            }}
            resizeMode="contain"
            accessibilityLabel="Ken Japanese Logo"
          />
        </Animated.View>
      </View>

      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreen: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
  },
  inline: {
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emblemStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  halo: {
    position: 'absolute',
    backgroundColor: '#c73e2c',
  },
  spinnerRing: {
    position: 'absolute',
    borderWidth: 2.5,
    borderColor: 'rgba(199, 62, 44, 0.14)',
    borderTopColor: '#c73e2c',
    borderRightColor: '#c73e2c',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.2,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748b',
  },
});
