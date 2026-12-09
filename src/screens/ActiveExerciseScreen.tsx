import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  type AppStateStatus,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  Vibration,
} from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Text } from '@/components';
import { BigButton } from '@/components/BigButton';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Icon, type IconName } from '@/components/Icon';
import { type Exercise, EXERCISE_SECONDS, findExercise } from '@/data/exercises';
import type { RootStackParamList } from '@/navigation/types';
import { useSettingsStore } from '@/store';
import { strings } from '@/strings';
import { useMotion, useTheme } from '@/theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type StepStatus = 'done' | 'active' | 'next';

interface ExerciseStep {
  exercise: Exercise;
  status: StepStatus;
}

type TimerPhase = 'getReady' | 'active' | 'complete';

/**
 * Active Exercise screen: guides one exercise at a time with a countdown timer,
 * progress stepper, and completion tracking.
 */
export function ActiveExerciseScreen() {
  const theme = useTheme();
  const motion = useMotion();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'ActiveExercise'>>();
  const displayName = useSettingsStore((s) => s.displayName);

  // Route params: exerciseIds array and startIndex
  const { exerciseIds, startIndex = 0 } = route.params || { exerciseIds: [], startIndex: 0 };
  const exercises = exerciseIds.map(findExercise).filter(Boolean) as Exercise[];

  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [phase, setPhase] = useState<TimerPhase>('getReady');
  const [secondsLeft, setSecondsLeft] = useState(3); // Get ready countdown
  const [isPaused, setIsPaused] = useState(false);
  const [showStopDialog, setShowStopDialog] = useState(false);
  const [switchSidesShown, setSwitchSidesShown] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appState = useRef(AppState.currentState);

  const currentExercise = exercises[currentIndex];
  const isLastExercise = currentIndex === exercises.length - 1;
  const allComplete = currentIndex >= exercises.length;

  // Animated progress for the ring
  const progress = useSharedValue(0);

  // Check reduce motion preference
  const reduceMotion = motion.level === 'none';

  // Build step list for stepper
  const steps: ExerciseStep[] = exercises.map((ex, idx) => ({
    exercise: ex,
    status:
      completedIndices.includes(idx) || idx < currentIndex
        ? 'done'
        : idx === currentIndex
          ? 'active'
          : 'next',
  }));

  // Start timer
  const startTimer = useCallback((initialSeconds: number, timerPhase: TimerPhase) => {
    setPhase(timerPhase);
    setSecondsLeft(initialSeconds);
    setSwitchSidesShown(false);
    progress.value = 0;

    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        const next = prev - 1;

        // Update progress ring
        const totalSeconds = timerPhase === 'getReady' ? 3 : EXERCISE_SECONDS;
        const progressPercent = ((totalSeconds - next) / totalSeconds) * 100;
        progress.value = reduceMotion
          ? progressPercent
          : withTiming(progressPercent, {
              duration: 1000,
              easing: Easing.linear,
            });

        if (next <= 0) {
          if (intervalRef.current) clearInterval(intervalRef.current);

          if (timerPhase === 'getReady') {
            // Start the actual exercise
            startTimer(EXERCISE_SECONDS, 'active');
          } else {
            // Exercise complete
            setPhase('complete');
            Vibration.vibrate(200);
            // TODO: Play soft chime sound
          }
          return 0;
        }

        // Switch sides prompt
        if (
          timerPhase === 'active' &&
          currentExercise?.switchSides &&
          next === Math.floor(EXERCISE_SECONDS / 2) &&
          !switchSidesShown
        ) {
          setSwitchSidesShown(true);
          Vibration.vibrate(100);
        }

        // Ten seconds announcement
        if (timerPhase === 'active' && next === 10) {
          // TODO: Announce "Ten seconds left" for screen readers
        }

        return next;
      });
    }, 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentExercise, progress, reduceMotion]);

  // Initial get ready countdown
  useEffect(() => {
    if (currentExercise && !allComplete) {
      startTimer(3, 'getReady');
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, currentExercise]);

  // Pause when app goes to background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (appState.current.match(/active/) && nextAppState.match(/inactive|background/)) {
        if (phase === 'active' && !isPaused) {
          setIsPaused(true);
          if (intervalRef.current) clearInterval(intervalRef.current);
        }
      }
      appState.current = nextAppState;
    });

    return () => subscription.remove();
  }, [phase, isPaused]);

  const handleTogglePause = useCallback(() => {
    if (phase !== 'active') return;

    if (isPaused) {
      // Resume
      setIsPaused(false);
      startTimer(secondsLeft, 'active');
    } else {
      // Pause
      setIsPaused(true);
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [phase, isPaused, secondsLeft, startTimer]);

  const handleNext = useCallback(() => {
    // Mark current as complete
    if (!completedIndices.includes(currentIndex)) {
      setCompletedIndices((prev) => [...prev, currentIndex]);
    }

    if (intervalRef.current) clearInterval(intervalRef.current);

    if (isLastExercise) {
      // All done
      setCurrentIndex(exercises.length);
      setPhase('complete');
    } else {
      // Move to next exercise
      setCurrentIndex((prev) => prev + 1);
      setIsPaused(false);
    }
  }, [currentIndex, completedIndices, isLastExercise, exercises.length]);

  const handleBack = useCallback(() => {
    setShowStopDialog(true);
  }, []);

  const handleStopConfirm = useCallback(() => {
    setShowStopDialog(false);
    navigation.goBack();
  }, [navigation]);

  const handleStopCancel = useCallback(() => {
    setShowStopDialog(false);
  }, []);

  const handleBackToMove = useCallback(() => {
    navigation.goBack();
  }, [navigation]);

  // Ring dimensions
  const ringSize = 180;
  const strokeWidth = 12;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const ringStyle = useAnimatedProps(() => {
    const offset = circumference - (progress.value / 100) * circumference;
    return { strokeDashoffset: offset };
  });

  const displayText =
    phase === 'getReady'
      ? secondsLeft.toString()
      : phase === 'complete'
        ? strings.exercises.wellDone
        : secondsLeft.toString();

  const statusLabel =
    phase === 'getReady' ? strings.exercises.getReady : phase === 'complete' ? '' : strings.exercises.seconds;

  if (!currentExercise && !allComplete) {
    return null; // No exercises loaded
  }

  // Completion state
  if (allComplete) {
    return (
      <View style={[styles.root, { backgroundColor: theme.colors.velvet }]}>
        <View style={[styles.completionContainer, { gap: theme.spacing.xl, padding: theme.spacing.lg }]}>
          {/* Ace mascot */}
          <View
            style={[
              styles.aceMascot,
              {
                backgroundColor: theme.colors.purple,
                borderRadius: theme.radii.md,
                width: 120,
                height: 120,
              },
            ]}
          >
            <Icon name="emoticon-happy" size={64} color={theme.colors.goldHighlight} />
          </View>

          <Text style={[theme.text.hero, { textAlign: 'center', color: theme.colors.gold }]}>
            {strings.exercises.completionMessage(displayName)}
          </Text>

          <View style={[styles.statsBox, { gap: theme.spacing.sm }]}>
            <Text style={[theme.text.bodyLarge, { textAlign: 'center', color: theme.colors.cream }]}>
              {strings.exercises.exercisesCompleted(exercises.length)}
            </Text>
            {/* TODO: Show points earned */}
          </View>

          <BigButton label={strings.exercises.backToMoveHub} onPress={handleBackToMove} />
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={[styles.root, { backgroundColor: theme.colors.velvet }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            {
              paddingHorizontal: theme.spacing.md,
              paddingTop: theme.spacing.sm,
              paddingBottom: theme.spacing.xs,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.common.back}
              onPress={handleBack}
              style={styles.backButton}
            >
              <Icon name="arrow-left" size={20} color={theme.colors.cream} />
              <Text style={[theme.text.body, { color: theme.colors.cream }]}>
                {strings.common.back}
              </Text>
            </Pressable>

            <Text
              style={[
                theme.text.title,
                { flex: 1, textAlign: 'center', color: theme.colors.gold, fontSize: 20 },
              ]}
              numberOfLines={1}
            >
              {strings.exercises.activeExercise}
            </Text>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={strings.common.help}
              onPress={() => {
                /* TODO: Open help */
              }}
              style={styles.helpButton}
            >
              <Icon name="help-circle" size={24} color={theme.colors.cream} />
            </Pressable>
          </View>
        </View>

        {/* Progress Stepper */}
        <View
          style={{
            paddingHorizontal: theme.spacing.md,
            paddingBottom: theme.spacing.sm,
          }}
        >
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[{ gap: theme.spacing.sm }]}
          >
            {steps.map((step, idx) => (
              <StepChip key={step.exercise.id} step={step} index={idx + 1} />
            ))}
          </ScrollView>
        </View>

        {/* Main Content */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: theme.spacing.md, paddingTop: 0, paddingBottom: 120 }}
        >
          {/* Exercise Card */}
          <View
            style={[
              styles.exerciseCard,
              {
                backgroundColor: theme.colors.velvetRaised,
                borderRadius: 24,
                padding: theme.spacing.lg,
                gap: theme.spacing.md,
                marginTop: theme.spacing.md,
              },
            ]}
          >
            {/* Image Placeholder */}
            <View
              style={[
                styles.imagePlaceholder,
                {
                  backgroundColor: theme.colors.cream,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: theme.colors.gold,
                },
              ]}
            >
              <Icon
                name={currentExercise.icon as IconName}
                size={64}
                color={theme.colors.burgundy}
              />
            </View>

            {/* Exercise Name */}
            <Text style={[theme.text.hero, { textAlign: 'center', color: theme.colors.gold }]}>
              {currentExercise.name}
            </Text>

            {/* Short Instruction */}
            <Text
              style={[
                theme.text.bodyLarge,
                { textAlign: 'center', color: theme.colors.cream, fontSize: 20 },
              ]}
              numberOfLines={3}
            >
              {currentExercise.shortInstruction}
            </Text>

            {/* Countdown Ring */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPaused ? strings.exercises.paused : displayText}
              onPress={handleTogglePause}
              disabled={phase !== 'active'}
              style={styles.timerContainer}
            >
              <Svg width={ringSize} height={ringSize}>
                {/* Background circle */}
                <Circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={theme.colors.velvetRaised}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {/* Progress circle */}
                <AnimatedCircle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={radius}
                  stroke={theme.colors.gold}
                  strokeWidth={strokeWidth}
                  fill="none"
                  strokeDasharray={circumference}
                  strokeLinecap="round"
                  transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  animatedProps={ringStyle}
                  opacity={isPaused ? 0.6 : 1}
                />
              </Svg>

              {/* Timer Text */}
              <View style={styles.timerText}>
                <Text
                  style={[
                    theme.text.hero,
                    { fontSize: phase === 'complete' ? 32 : 56, color: theme.colors.gold },
                  ]}
                >
                  {displayText}
                </Text>
                {statusLabel || isPaused ? (
                  <Text
                    style={[
                      theme.text.body,
                      {
                        color: theme.colors.cream,
                        fontSize: 12,
                        letterSpacing: 2,
                        textAlign: 'center',
                      },
                    ]}
                  >
                    {isPaused ? strings.exercises.paused : statusLabel}
                  </Text>
                ) : null}
              </View>
            </Pressable>

            {/* Switch Sides Prompt */}
            {phase === 'active' && switchSidesShown && currentExercise.switchSides ? (
              <Text
                style={[
                  theme.text.bodyLarge,
                  { textAlign: 'center', color: theme.colors.goldHighlight },
                ]}
              >
                {strings.exercises.switchSides}
              </Text>
            ) : null}
          </View>

          {/* Reassurance Row */}
          <View style={[styles.reassurance, { gap: theme.spacing.sm, marginTop: theme.spacing.md }]}>
            <Icon name="heart" size={20} color={theme.colors.magenta} />
            <Text style={[theme.text.body, { flex: 1, color: theme.colors.cream }]}>
              {currentExercise.restNote}
            </Text>
          </View>
        </ScrollView>

        {/* Primary Button */}
        <View
          style={[
            styles.buttonContainer,
            {
              padding: theme.spacing.md,
              backgroundColor: theme.colors.velvet,
            },
          ]}
        >
          <BigButton
            label={isLastExercise ? strings.exercises.finish : strings.exercises.nextArrow}
            onPress={handleNext}
            disabled={phase === 'getReady'}
          />
        </View>
      </View>

      {/* Stop Dialog */}
      {showStopDialog ? (
        <ConfirmDialog
          visible={true}
          question={strings.exercises.stopRoutine}
          confirmLabel={strings.exercises.stop}
          cancelLabel={strings.exercises.keepGoing}
          onConfirm={handleStopConfirm}
          onCancel={handleStopCancel}
        />
      ) : null}
    </>
  );
}

/** Step Chip Component */
function StepChip({ step, index }: { step: ExerciseStep; index: number }) {
  const theme = useTheme();

  const isActive = step.status === 'active';
  const isDone = step.status === 'done';

  const bgColor = isDone
    ? theme.colors.velvetRaised
    : isActive
      ? theme.colors.cream
      : theme.colors.velvetRaised;

  const textColor = isActive ? theme.colors.text : theme.colors.cream;

  return (
    <View
      style={[
        styles.stepChip,
        {
          backgroundColor: bgColor,
          borderRadius: theme.radii.md,
          borderWidth: isActive ? 2 : 0,
          borderColor: theme.colors.gold,
          paddingHorizontal: 12,
          paddingVertical: 8,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          alignSelf: 'flex-start',
        },
      ]}
      accessibilityLabel={`${index}. ${step.exercise.shortName}, ${strings.exercises.stepStatus[step.status]}`}
    >
      {/* Icon/Status at top */}
      {isDone ? (
        <View
          style={[
            styles.statusIcon,
            { backgroundColor: theme.colors.gold, width: 24, height: 24, borderRadius: 12 },
          ]}
        >
          <Icon name="check" size={16} color={theme.colors.text} />
        </View>
      ) : isActive ? (
        <Icon name="flower" size={24} color={theme.colors.burgundy} />
      ) : (
        <View
          style={[
            styles.statusIcon,
            {
              backgroundColor: 'transparent',
              borderWidth: 2,
              borderColor: theme.colors.disabled,
              width: 24,
              height: 24,
              borderRadius: 12,
            },
          ]}
        />
      )}
      
      {/* Exercise name */}
      <Text style={[theme.text.bodyBold, { fontSize: 11, color: textColor, textAlign: 'center' }]} numberOfLines={1}>
        {index}. {step.exercise.shortName}
      </Text>
      
      {/* Status text */}
      <Text style={[theme.text.body, { fontSize: 10, color: textColor, textAlign: 'center' }]}>
        {strings.exercises.stepStatus[step.status]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  header: {},
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 72,
  },
  helpButton: {
    minWidth: 48,
    alignItems: 'flex-end',
  },
  stepper: {
    paddingVertical: 4,
  },
  stepChip: {},
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 120,
  },
  exerciseCard: {
    alignItems: 'center',
  },
  imagePlaceholder: {
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  reassurance: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  completionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aceMascot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsBox: {
    alignItems: 'center',
  },
});
