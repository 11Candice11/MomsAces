import { useNavigation } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Text } from '@/components';
import { BigButton } from '@/components/BigButton';
import { Icon, type IconName } from '@/components/Icon';
import { ScreenFrame } from '@/components/ScreenFrame';
import {
  type Exercise,
  type ExerciseMode,
  getExercisesForMode,
  getTotalDuration,
} from '@/data/exercises';
import { useMoveStore } from '@/store/moveStore';
import { useSettingsStore } from '@/store';
import { strings } from '@/strings';
import { useTheme } from '@/theme';

/**
 * Move Hub: a mode-toggled exercise library with seated and standing routines.
 * Shows exercise cards with tips, expandable steps, per-exercise completion tracking,
 * and progress. Launches the guided Exercise Session flow.
 */
export function MoveScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const displayName = useSettingsStore((s) => s.displayName);
  const {
    selectedMode,
    setMode,
    standingSafetyDismissed,
    dismissStandingSafety,
    toggleExercise,
    getCompletedForToday,
    resetIfNewDay,
  } = useMoveStore();

  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    resetIfNewDay();
  }, [resetIfNewDay]);

  const exercises = getExercisesForMode(selectedMode);
  const totalMins = getTotalDuration(selectedMode);
  const completed = getCompletedForToday();
  const completedCount = exercises.filter((ex) => completed.includes(ex.id)).length;
  const allComplete = completedCount === exercises.length && exercises.length > 0;

  const handleModeChange = useCallback(
    (mode: ExerciseMode) => {
      setMode(mode);
      setExpandedId(null); // Collapse any expanded card when switching
    },
    [setMode],
  );

  const handleToggleExpand = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  }, []);

  const handleToggleComplete = useCallback(
    (id: string, e?: unknown) => {
      if (e && typeof (e as {stopPropagation?: () => void}).stopPropagation === 'function') {
        (e as {stopPropagation: () => void}).stopPropagation();
      }
      toggleExercise(id);
    },
    [toggleExercise],
  );

  const handleStartExercises = useCallback(() => {
    // Navigate to Active Exercise flow
    const exerciseIds = exercises.map((ex) => ex.id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (navigation as any).navigate('ActiveExercise', { exerciseIds, startIndex: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercises]);

  const title = selectedMode === 'seated' ? strings.move.seatedTitle : strings.move.standingTitle;
  const subtitle =
    selectedMode === 'seated' ? strings.move.seatedSubtitle : strings.move.standingSubtitle;
  const aceNote =
    selectedMode === 'seated'
      ? strings.move.seatedNote(displayName)
      : strings.move.standingNote(displayName);

  const showSafetyBanner = selectedMode === 'standing' && !standingSafetyDismissed;

  return (
    <ScreenFrame title={strings.move.hubTitle} showBack showHelp>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { gap: theme.spacing.lg, paddingBottom: 120 }]}
      >
        {/* Mode Toggle */}
        <ModeToggle mode={selectedMode} onModeChange={handleModeChange} />

        {/* Safety Banner (Standing only, first time) */}
        {showSafetyBanner ? (
          <SafetyBanner onDismiss={dismissStandingSafety} />
        ) : null}

        {/* Section Title and Duration Chip */}
        <View style={styles.header}>
          <Text style={[theme.text.hero, { fontSize: 36, color: theme.colors.gold }]}>
            {title}
          </Text>
          <View
            style={[
              styles.durationChip,
              {
                backgroundColor: theme.colors.velvetRaised,
                borderRadius: theme.radii.pill,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
                gap: theme.spacing.xs,
              },
            ]}
          >
            <Icon name="clock-outline" size={16} color={theme.colors.gold} />
            <Text style={[theme.text.body, { fontSize: 12, letterSpacing: 1 }]}>
              {strings.move.durationChip(totalMins, selectedMode === 'seated' ? 'ALL SEATED' : 'STANDING')}
            </Text>
          </View>
        </View>

        {/* Subtitle */}
        <Text style={[theme.text.bodyLarge, { color: theme.colors.cream }]}>{subtitle}</Text>

        {/* Ace's Note Card */}
        <AceNoteCard message={aceNote} />

        {/* Progress Indicator */}
        {!allComplete && completedCount > 0 ? (
          <Text style={[theme.text.bodyBold, { color: theme.colors.goldHighlight }]}>
            {strings.move.progress(completedCount, exercises.length)}
          </Text>
        ) : null}

        {allComplete ? (
          <View
            style={[
              styles.allCompleteBox,
              {
                backgroundColor: theme.colors.velvetRaised,
                borderColor: theme.colors.gold,
                borderRadius: theme.radii.md,
                padding: theme.spacing.lg,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <Icon name="trophy" size={32} color={theme.colors.gold} />
            <Text style={[theme.text.title, { color: theme.colors.gold }]}>
              {strings.move.allComplete}
            </Text>
          </View>
        ) : null}

        {/* Exercise List */}
        <View style={{ gap: theme.spacing.md }}>
          {exercises.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              isExpanded={expandedId === exercise.id}
              isCompleted={completed.includes(exercise.id)}
              onToggleExpand={handleToggleExpand}
              onToggleComplete={handleToggleComplete}
            />
          ))}
        </View>
      </ScrollView>

      {/* Primary Button (Fixed at Bottom) */}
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
          label={`${strings.move.startExercises} ▶`}
          onPress={handleStartExercises}
          icon="play"
        />
      </View>
    </ScreenFrame>
  );
}

/** Mode Toggle Component */
function ModeToggle({
  mode,
  onModeChange,
}: {
  mode: ExerciseMode;
  onModeChange: (mode: ExerciseMode) => void;
}) {
  const theme = useTheme();
  const isSeated = mode === 'seated';

  return (
    <View
      style={[
        styles.toggle,
        {
          backgroundColor: theme.colors.velvetRaised,
          borderRadius: theme.radii.pill,
          padding: 4,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.move.seated}
        accessibilityState={{ selected: isSeated }}
        onPress={() => onModeChange('seated')}
        style={[
          styles.toggleOption,
          {
            backgroundColor: isSeated ? theme.colors.gold : 'transparent',
            borderRadius: theme.radii.pill,
            minHeight: 56,
          },
        ]}
      >
        <Icon
          name="seat"
          size={20}
          color={isSeated ? theme.colors.text : theme.colors.cream}
        />
        <Text
          style={[
            theme.text.bodyBold,
            {
              color: isSeated ? theme.colors.text : theme.colors.cream,
            },
          ]}
        >
          {strings.move.seated}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.move.standing}
        accessibilityState={{ selected: !isSeated }}
        onPress={() => onModeChange('standing')}
        style={[
          styles.toggleOption,
          {
            backgroundColor: !isSeated ? theme.colors.gold : 'transparent',
            borderRadius: theme.radii.pill,
            minHeight: 56,
          },
        ]}
      >
        <Icon
          name="walk"
          size={20}
          color={!isSeated ? theme.colors.text : theme.colors.cream}
        />
        <Text
          style={[
            theme.text.bodyBold,
            {
              color: !isSeated ? theme.colors.text : theme.colors.cream,
            },
          ]}
        >
          {strings.move.standing}
        </Text>
      </Pressable>
    </View>
  );
}

/** Safety Banner */
function SafetyBanner({ onDismiss }: { onDismiss: () => void }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors.burgundy,
          borderRadius: theme.radii.md,
          padding: theme.spacing.md,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <View style={styles.bannerRow}>
        <Icon name="alert-circle" size={20} color={theme.colors.goldHighlight} />
        <Text style={[theme.text.body, { flex: 1, color: theme.colors.cream }]}>
          {strings.move.safetyBanner}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={strings.move.dismiss}
        onPress={onDismiss}
        style={({ pressed }) => [
          styles.dismissButton,
          {
            backgroundColor: theme.colors.velvetRaised,
            borderRadius: theme.radii.pill,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.sm,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text style={[theme.text.bodyBold, { color: theme.colors.goldHighlight }]}>
          {strings.move.dismiss}
        </Text>
      </Pressable>
    </View>
  );
}

/** Ace's Note Card */
function AceNoteCard({ message }: { message: string }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.aceCard,
        {
          backgroundColor: theme.colors.velvetRaised,
          borderRadius: theme.radii.md,
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        },
      ]}
    >
      <View style={styles.aceCardHeader}>
        {/* Ace mascot placeholder */}
        <View
          style={[
            styles.aceMascot,
            {
              backgroundColor: theme.colors.purple,
              borderRadius: theme.radii.sm,
            },
          ]}
        >
          <Icon name="emoticon-happy" size={32} color={theme.colors.goldHighlight} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={[styles.aceLabel, { gap: theme.spacing.xs }]}>
            <Icon name="heart" size={16} color={theme.colors.magenta} />
            <Text
              style={[
                theme.text.body,
                { color: theme.colors.goldHighlight, fontWeight: '700', letterSpacing: 1 },
              ]}
            >
              {strings.move.aceNoteLabel}
            </Text>
          </View>
          <Text style={[theme.text.bodyLarge, { color: theme.colors.cream }]}>{message}</Text>
        </View>
      </View>
    </View>
  );
}

/** Exercise Card */
function ExerciseCard({
  exercise,
  isExpanded,
  isCompleted,
  onToggleExpand,
  onToggleComplete,
}: {
  exercise: Exercise;
  isExpanded: boolean;
  isCompleted: boolean;
  onToggleExpand: (id: string) => void;
  onToggleComplete: (id: string, e?: unknown) => void;
}) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={exercise.name}
      accessibilityHint={isExpanded ? 'Collapse details' : 'Expand to see steps'}
      onPress={() => onToggleExpand(exercise.id)}
      style={({ pressed }) => [
        styles.exerciseCard,
        {
          backgroundColor: theme.colors.cream,
          borderRadius: theme.radii.md,
          padding: theme.spacing.md,
          gap: theme.spacing.md,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {/* Header Row */}
      <View style={styles.exerciseHeader}>
        <View
          style={[
            styles.exerciseIcon,
            {
              backgroundColor: theme.colors.burgundy,
              borderRadius: theme.radii.sm,
            },
          ]}
        >
          <Icon name={exercise.icon as IconName} size={28} color={theme.colors.goldHighlight} />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[theme.text.title, { fontSize: 24, color: theme.colors.text }]}>
            {exercise.name}
          </Text>
        </View>

        <View
          style={[
            styles.durationPill,
            {
              backgroundColor: theme.colors.velvetRaised,
              borderRadius: theme.radii.pill,
              paddingHorizontal: 8,
              paddingVertical: 4,
            },
          ]}
        >
          <Text style={[theme.text.body, { fontSize: 12, color: theme.colors.cream }]}>
            {exercise.durationMin} min
          </Text>
        </View>
      </View>

      {/* Description */}
      <Text style={[theme.text.body, { color: theme.colors.text }]}>{exercise.description}</Text>

      {/* Footer with Tip and Check */}
      <View style={styles.exerciseFooter}>
        <View style={[styles.tipRow, { flex: 1, gap: theme.spacing.xs }]}>
          <Icon name="information" size={16} color={theme.colors.burgundy} />
          <Text style={[theme.text.body, { fontSize: 14, color: theme.colors.burgundy }]}>
            {exercise.tip}
          </Text>
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={isCompleted ? 'Mark incomplete' : 'Mark complete'}
          accessibilityState={{ checked: isCompleted }}
          onPress={(e) => onToggleComplete(exercise.id, e)}
          hitSlop={8}
          style={({ pressed }) => [
            styles.checkButton,
            {
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: isCompleted ? theme.colors.gold : 'transparent',
              borderWidth: 2,
              borderColor: theme.colors.gold,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          {isCompleted ? <Icon name="check" size={20} color={theme.colors.text} /> : null}
        </Pressable>
      </View>

      {/* Expanded Steps */}
      {isExpanded ? (
        <View style={[styles.expandedContent, { gap: theme.spacing.md, marginTop: theme.spacing.sm }]}>
          <View style={{ gap: theme.spacing.sm }}>
            <Text style={[theme.text.bodyBold, { color: theme.colors.burgundy }]}>
              {strings.move.howToDoIt}
            </Text>
            {exercise.steps.map((step, index) => (
              <View key={index} style={styles.stepRow}>
                <Text style={[theme.text.bodyBold, { color: theme.colors.burgundy }]}>
                  {index + 1}.
                </Text>
                <Text style={[theme.text.body, { flex: 1, color: theme.colors.text }]}>
                  {step}
                </Text>
              </View>
            ))}
          </View>

          <View
            style={[
              styles.takeCareBox,
              {
                backgroundColor: theme.colors.velvetRaised,
                borderRadius: theme.radii.sm,
                padding: theme.spacing.sm,
                gap: theme.spacing.xs,
              },
            ]}
          >
            <Text style={[theme.text.bodyBold, { color: theme.colors.goldHighlight }]}>
              {strings.move.takeCare}
            </Text>
            <Text style={[theme.text.body, { color: theme.colors.cream }]}>
              {exercise.takeCare}
            </Text>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  toggle: {
    flexDirection: 'row',
    gap: 4,
  },
  toggleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  banner: {
    gap: 8,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  dismissButton: {
    alignSelf: 'flex-start',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  durationChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aceCard: {},
  aceCardHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  aceMascot: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aceLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  allCompleteBox: {
    alignItems: 'center',
    borderWidth: 2,
  },
  exerciseCard: {},
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exerciseIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationPill: {},
  exerciseFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedContent: {},
  stepRow: {
    flexDirection: 'row',
    gap: 8,
  },
  takeCareBox: {},
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
});
