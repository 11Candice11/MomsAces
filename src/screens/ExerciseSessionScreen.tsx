import { useNavigation } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Mascot } from '@/components/mascot';
import { ScreenFrame } from '@/components/ScreenFrame';
import { EXERCISE_COUNT, SEATED_EXERCISES } from '@/data/exercises';
import { completeFlowCard } from '@/store/gameActions';
import { strings } from '@/strings';
import { useTheme } from '@/theme';

type SessionPhase = 'exercising' | 'confirmStop' | 'done';

/**
 * Exercise Session: a guided flow through seated exercises (R10.6, design section 11).
 * Shows one exercise at a time with "Next" and "Stop" buttons. Completing the session
 * plays the Stretch card.
 */
export function ExerciseSessionScreen() {
  const theme = useTheme();
  const navigation = useNavigation();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<SessionPhase>('exercising');

  const currentExercise = SEATED_EXERCISES[currentIndex];
  const isLastExercise = currentIndex === SEATED_EXERCISES.length - 1;

  // Move to next exercise or complete the session
  const handleNext = useCallback(() => {
    if (isLastExercise) {
      // Complete the stretch card
      const outcome = completeFlowCard('stretch', Date.now());
      if (outcome) {
        // Queue celebration for task completion
        // The actual celebration queue would handle this
        setPhase('done');
        navigation.goBack();
      }
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [isLastExercise, navigation]);

  // Stop: show confirmation dialog
  const handleStop = useCallback(() => {
    setPhase('confirmStop');
  }, []);

  // Confirm stop: exit without completing
  const handleConfirmStop = useCallback(() => {
    // Show kind message (celebration could handle this)
    navigation.goBack();
  }, [navigation]);

  // Cancel stop dialog
  const handleCancelStop = useCallback(() => {
    setPhase('exercising');
  }, []);

  return (
    <>
      <ScreenFrame
        title={strings.exercises.title}
        showBack
        primaryAction={{
          label: isLastExercise ? strings.common.collect : strings.exercises.next,
          onPress: handleNext,
        }}
        secondaryAction={{
          label: strings.exercises.stop,
          onPress: handleStop,
        }}
      >
        <View style={[styles.content, { gap: theme.spacing.xl }]}>
          {/* Progress indicator */}
          <View style={[styles.progress, { gap: theme.spacing.sm }]}>
            <Text style={[theme.text.bodyLarge, { color: theme.colors.textOnDark }]}>
              {strings.standWithHelp.levelOf(currentIndex + 1, EXERCISE_COUNT)}
            </Text>
            <View style={[styles.dots, { gap: theme.spacing.xs }]}>
              {SEATED_EXERCISES.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      backgroundColor:
                        index === currentIndex
                          ? theme.colors.gold
                          : index < currentIndex
                            ? theme.colors.goldHighlight
                            : theme.colors.velvetRaised,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {/* Exercise card with Ace */}
          <View style={[styles.exerciseCard, { gap: theme.spacing.lg }]}>
            {/* Mascot with exercise name */}
            <View style={[styles.mascotContainer, { paddingHorizontal: theme.spacing.md }]}>
              <Mascot pose="cheering" message={currentExercise.name} size="small" />
            </View>

            {/* Instruction */}
            <View
              style={[
                styles.instructionBox,
                {
                  backgroundColor: theme.colors.velvetRaised,
                  borderColor: theme.colors.purple,
                  borderRadius: theme.radii.md,
                  padding: theme.spacing.lg,
                  gap: theme.spacing.md,
                },
              ]}
            >
              <Text style={[theme.text.bodyLarge, { textAlign: 'center' }]}>
                {currentExercise.shortInstruction}
              </Text>
              <Text
                style={[
                  theme.text.body,
                  { textAlign: 'center', color: theme.colors.goldHighlight },
                ]}
              >
                Take about {currentExercise.durationMin} minute{currentExercise.durationMin > 1 ? 's' : ''}
              </Text>
            </View>

            {/* Helpful reminder */}
            <View style={[styles.reminder, { gap: theme.spacing.sm }]}>
              <Text style={[theme.text.body, { textAlign: 'center', color: theme.colors.disabled }]}>
                {strings.exercises.easyOnJoints}
              </Text>
            </View>
          </View>
        </View>
      </ScreenFrame>

      {/* Stop confirmation dialog */}
      {phase === 'confirmStop' ? (
        <ConfirmDialog
          visible={true}
          question={strings.exercises.stoppedKindly}
          confirmLabel={strings.common.ok}
          cancelLabel={strings.common.back}
          onConfirm={handleConfirmStop}
          onCancel={handleCancelStop}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progress: {
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  exerciseCard: {
    width: '100%',
    alignItems: 'center',
  },
  mascotContainer: {
    width: '100%',
  },
  instructionBox: {
    width: '100%',
    borderWidth: 1,
  },
  reminder: {
    width: '100%',
    alignItems: 'center',
  },
});
