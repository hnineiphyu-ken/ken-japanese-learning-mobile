import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const BRAND_LOGO = require('../../assets/brand-logo.png');

interface BrandLoaderProps {
  title?: string;
  subtitle?: string;
  footerText?: string;
  fullScreen?: boolean;
  size?: number;
}

/**
 * Animated rounded-square loading emblem built around the Ken Japanese squircle logo.
 * Pairs staggered squircle ripples, a subtle breathing frame, and a sliding progress pill.
 */
export default function BrandLoader({
  title = 'Ken Japanese',
  subtitle = 'ဖွင့်နေပါသည်...',
  footerText,
  fullScreen = false,
  size = 74,
}: BrandLoaderProps) {
  const springAnim = useRef(new Animated.Value(0)).current;
  const breathAnim = useRef(new Animated.Value(0)).current;
  const ripple1 = useRef(new Animated.Value(0)).current;
  const ripple2 = useRef(new Animated.Value(0)).current;
  const barAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';

    Animated.spring(springAnim, {
      toValue: 1,
      friction: 6,
      tension: 85,
      useNativeDriver: useNative,
    }).start();

    const breathLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
        Animated.timing(breathAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: useNative,
        }),
      ])
    );

    const makeRipple = (val: Animated.Value, delayMs: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(val, {
            toValue: 1,
            duration: 1600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: useNative,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 0,
            useNativeDriver: useNative,
          }),
        ])
      );

    const r1Loop = makeRipple(ripple1, 0);
    const r2Loop = makeRipple(ripple2, 650);

    const barLoop = Animated.loop(
      Animated.timing(barAnim, {
        toValue: 1,
        duration: 1200,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: useNative,
      })
    );

    breathLoop.start();
    r1Loop.start();
    r2Loop.start();
    barLoop.start();

    return () => {
      breathLoop.stop();
      r1Loop.stop();
      r2Loop.stop();
      barLoop.stop();
    };
  }, [springAnim, breathAnim, ripple1, ripple2, barAnim]);

  const entranceScale = springAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.76, 1],
  });

  const breathScale = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.98, 1.03],
  });

  const r1Scale = ripple1.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.34] });
  const r1Opacity = ripple1.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.34, 0] });

  const r2Scale = ripple2.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.34] });
  const r2Opacity = ripple2.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.28, 0] });

  const barTranslate = barAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-44, 98],
  });

  const logoRadius = Math.round(size * 0.23);
  const frameSize = size + 16;
  const frameRadius = Math.round(frameSize * 0.24);
  const rippleSize = size + 10;
  const rippleRadius = Math.round(rippleSize * 0.25);

  return (
    <View style={[styles.container, fullScreen ? styles.fullScreen : styles.inline]}>
      <Animated.View
        style={[
          styles.emblemStage,
          {
            width: frameSize + 28,
            height: frameSize + 28,
            opacity: springAnim,
            transform: [{ scale: entranceScale }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.squircleRipple,
            {
              width: rippleSize,
              height: rippleSize,
              borderRadius: rippleRadius,
              opacity: r1Opacity,
              transform: [{ scale: r1Scale }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.squircleRipple,
            {
              width: rippleSize,
              height: rippleSize,
              borderRadius: rippleRadius,
              opacity: r2Opacity,
              transform: [{ scale: r2Scale }],
            },
          ]}
        />

        <Animated.View
          style={[
            styles.squircleFrame,
            {
              width: frameSize,
              height: frameSize,
              borderRadius: frameRadius,
              transform: [{ scale: breathScale }],
            },
          ]}
        />

        <Animated.View style={{ transform: [{ scale: breathScale }] }}>
          <Image
            source={BRAND_LOGO}
            style={{
              width: size,
              height: size,
              borderRadius: logoRadius,
            }}
            resizeMode="contain"
            accessibilityLabel="Ken Japanese Logo"
          />
        </Animated.View>
      </Animated.View>

      {title ? <Text style={styles.title}>{title}</Text> : null}
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

      <View style={styles.barTrack}>
        <Animated.View
          style={[
            styles.barThumb,
            { transform: [{ translateX: barTranslate }] },
          ]}
        />
      </View>

      {fullScreen && footerText ? (
        <View style={styles.footerBadge}>
          <Text style={styles.footerText}>{footerText}</Text>
        </View>
      ) : null}
    </View>
  );
}

interface AnimatedSplashOverlayProps {
  visible: boolean;
  size?: number;
  title?: string;
  subtitle?: string;
  footerText?: string;
}

/**
 * Fullscreen animated splash overlay that stays layered above the navigator
 * while startup completes, then smoothly fades out without abrupt screen cuts.
 */
export function AnimatedSplashOverlay({
  visible,
  size = 82,
  title = 'Ken Japanese Learning',
  subtitle = 'သင်ခန်းစာများ ပြင်ဆင်နေပါသည်...',
  footerText = 'Developed by Ken Nebula',
}: AnimatedSplashOverlayProps) {
  const [rendered, setRendered] = useState(visible);
  const fadeAnim = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const exitScaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    if (visible) {
      setRendered(true);
      fadeAnim.setValue(1);
      exitScaleAnim.setValue(1);
      return;
    }

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: useNative,
      }),
      Animated.timing(exitScaleAnim, {
        toValue: 1.05,
        duration: 320,
        easing: Easing.out(Easing.quad),
        useNativeDriver: useNative,
      }),
    ]).start(({ finished }) => {
      if (finished) setRendered(false);
    });
  }, [visible, fadeAnim, exitScaleAnim]);

  if (!rendered) return null;

  return (
    <Animated.View
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.splashOverlay,
        {
          opacity: fadeAnim,
          transform: [{ scale: exitScaleAnim }],
        },
      ]}
    >
      <BrandLoader
        fullScreen
        size={size}
        title={title}
        subtitle={subtitle}
        footerText={footerText}
      />
    </Animated.View>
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
  squircleRipple: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#c73e2c',
    backgroundColor: 'rgba(199, 62, 44, 0.10)',
  },
  squircleFrame: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(199, 62, 44, 0.28)',
    backgroundColor: 'rgba(199, 62, 44, 0.04)',
  },
  title: {
    fontSize: 17.5,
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
  barTrack: {
    marginTop: 14,
    width: 96,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(199, 62, 44, 0.14)',
    overflow: 'hidden',
  },
  barThumb: {
    width: 42,
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#c73e2c',
  },
  footerBadge: {
    position: 'absolute',
    bottom: 42,
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.2,
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    backgroundColor: '#ffffff',
  },
});
