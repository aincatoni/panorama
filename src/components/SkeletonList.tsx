import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { resolveAnimationDuration } from '../domain/contrast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { RADIUS, SPACING } from '../theme/spacing';

export interface SkeletonListProps {
  count?: number;
}

export function SkeletonList({ count = 3 }: SkeletonListProps) {
  const { colors, isDark } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(0.65));

  useEffect(() => {
    const duration = resolveAnimationDuration(800, reduceMotion);
    if (duration === 0) {
      opacity.setValue(0.7);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.35,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.75,
          duration,
          useNativeDriver: true,
        }),
      ])
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [opacity, reduceMotion]);

  const blockColor = isDark ? '#2C2C2E' : '#E5E5EA';

  return (
    <View
      style={styles.container}
      accessibilityLabel="Cargando panoramas"
      accessibilityRole="progressbar"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: isDark ? 1 : StyleSheet.hairlineWidth,
              opacity,
            },
          ]}
        >
          <View style={[styles.cover, { backgroundColor: blockColor }]} />
          <View style={styles.body}>
            <View style={[styles.lineShort, { backgroundColor: blockColor }]} />
            <View style={[styles.lineLong, { backgroundColor: blockColor }]} />
            <View style={[styles.lineMedium, { backgroundColor: blockColor }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  card: {
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  body: {
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  lineShort: {
    height: 12,
    width: '35%',
    borderRadius: RADIUS.sm,
  },
  lineLong: {
    height: 18,
    width: '85%',
    borderRadius: RADIUS.sm,
  },
  lineMedium: {
    height: 14,
    width: '60%',
    borderRadius: RADIUS.sm,
  },
});
