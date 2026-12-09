import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Text } from '@/components';
import { Mascot } from '@/components/mascot';
import { ScreenFrame } from '@/components/ScreenFrame';
import { pickLine, sessionSeed } from '@/domain/shared/pickLine';
import { completeFlowCard } from '@/store/gameActions';
import { useSettingsStore } from '@/store';
import { strings } from '@/strings';
import { useMotion, useTheme } from '@/theme';

type CountdownPhase = 'ready' | 'counting' | 'done';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/**
 * Stand With Help flow: a countdown timer with motivational messages from Ace.
 * The countdown starts only when the helper taps Start. "Sit down" is always visible.
 */
export function StandWithHelpScreen() {
  const theme = useTheme();
  const motion = useMotion();
  const navigation = useNavigation();
  const standCountdownSec = useSettingsStore((s) => s.standCountdownSec);

  const [phase, setPhase] = useState<CountdownPhase>('ready');
  const [secondsLeft, setSecondsLeft] = useState(standCountdownSec);
  const [currentMessage, setCurrentMessage] = useState<string>('');

  // Pick messages once per session
  const messages = useMemo(() => {
    const seed = sessionSeed();
    return {
      start: pickLine(strings.standWithHelp.motivations.start, seed),
      middle: pickLine(strings.standWithHelp.motivations.middle, seed + 1),
      almostDone: pickLine(strings.standWithHelp.motivations.almostDone, seed + 2),
    };
  }, []);

  // Animation: progress circle
  const progress = useSharedValue(0);

  // Circle dimensions
  const size = 240;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Start the countdown
  const handleStart = useCallback(() => {
    setPhase('counting');
    setSecondsLeft(standCountdownSec);
    setCurrentMessage(messages.start);
    progress.value = 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [standCountdownSec, messages]);

  // Sit down: kindly exit without completing
  const handleSitDown = useCallback(() => {
    // Show kind message (celebration could handle this)
    navigation.goBack();
  }, [navigation]);

  // Complete and award the task
  const handleComplete = useCallback(() => {
    const outcome = completeFlowCard('stand', Date.now());
    if (outcome) {
      // Queue celebration for task completion
      // The actual celebration queue would handle this
      // For now, just navigate back
      navigation.goBack();
    }
  }, [navigation]);

  // Countdown timer
  useEffect(() => {
    if (phase !== 'counting') return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;

        // Update message based on progress
        const percentDone = ((standCountdownSec - next) / standCountdownSec) * 100;
        if (percentDone >= 75) {
          setCurrentMessage(messages.almostDone);
        } else if (percentDone >= 40) {
          setCurrentMessage(messages.middle);
        }

        // Animate progress
        const targetProgress = ((standCountdownSec - next) / standCountdownSec) * 100;
        progress.value = withTiming(targetProgress, {
          duration: motion.duration('normal'),
          easing: Easing.linear,
        });

        if (next <= 0) {
          setPhase('done');
          handleComplete();
          return 0;
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, standCountdownSec, messages, motion, handleComplete]);

  // Animated circle progress
  const animatedProps = useAnimatedProps(() => {
    const offset = circumference - (progress.value / 100) * circumference;
    return {
      strokeDashoffset: offset,
    };
  });

  return (
    <ScreenFrame
      title={strings.standWithHelp.title}
      showBack
      primaryAction={
        phase === 'ready'
          ? {
              label: strings.common.start,
              onPress: handleStart,
            }
          : undefined
      }
      secondaryAction={{
        label: strings.standWithHelp.sitDown,
        onPress: handleSitDown,
      }}
    >
      <View style={[styles.content, { gap: theme.spacing.xl }]}>
        {/* Mascot with motivation message */}
        {phase === 'counting' && currentMessage ? (
          <View style={[styles.mascotBanner, { paddingHorizontal: theme.spacing.md }]}>
            <Mascot pose="cheering" message={currentMessage} size="small" />
          </View>
        ) : null}

        {/* Countdown circle */}
        <View style={styles.timerContainer}>
          <View style={styles.circleContainer}>
            <Svg width={size} height={size}>
              {/* Background circle */}
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={theme.colors.velvetRaised}
                strokeWidth={strokeWidth}
                fill="none"
              />
              {/* Progress circle */}
              <AnimatedCircle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={theme.colors.gold}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                animatedProps={animatedProps}
              />
            </Svg>

            {/* Timer text */}
            <View style={styles.timerText}>
              <Text style={[theme.text.hero, { fontSize: 72, color: theme.colors.gold }]}>
                {secondsLeft}
              </Text>
              <Text style={[theme.text.bodyLarge, { color: theme.colors.textOnDark }]}>
                {secondsLeft === 1 ? 'second' : 'seconds'}
              </Text>
            </View>
          </View>
        </View>

        {/* Instructions */}
        {phase === 'ready' ? (
          <View style={[styles.instructions, { gap: theme.spacing.md }]}>
            <Text style={[theme.text.bodyLarge, { textAlign: 'center' }]}>
              {strings.standWithHelp.step3Ready}
            </Text>
          </View>
        ) : phase === 'counting' ? (
          <View style={[styles.instructions, { gap: theme.spacing.md }]}>
            <Text style={[theme.text.bodyLarge, { textAlign: 'center' }]}>
              {strings.standWithHelp.step3Standing}
            </Text>
          </View>
        ) : null}
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotBanner: {
    width: '100%',
  },
  timerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instructions: {
    width: '100%',
    alignItems: 'center',
  },
});
