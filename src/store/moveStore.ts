import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ExerciseMode } from '@/data/exercises';
import { localDateKey } from '@/domain/shared/dates';
import { persistOptions } from './persistOptions';

export interface MoveState {
  /** User's last selected mode (seated or standing). */
  selectedMode: ExerciseMode;
  /** Whether the user has dismissed the standing safety banner. */
  standingSafetyDismissed: boolean;
  /** Exercise IDs completed today, by date. */
  completedToday: Record<string, string[]>; // date -> exerciseId[]
  
  /** Actions */
  setMode: (mode: ExerciseMode) => void;
  dismissStandingSafety: () => void;
  toggleExercise: (exerciseId: string) => void;
  getCompletedForToday: () => string[];
  resetIfNewDay: () => void;
}

const pickState = (s: MoveState) => ({
  selectedMode: s.selectedMode,
  standingSafetyDismissed: s.standingSafetyDismissed,
  completedToday: s.completedToday,
});

export const useMoveStore = create<MoveState>()(
  persist(
    (set, get) => ({
      selectedMode: 'seated',
      standingSafetyDismissed: false,
      completedToday: {},

      setMode: (mode) => set({ selectedMode: mode }),

      dismissStandingSafety: () => set({ standingSafetyDismissed: true }),

      toggleExercise: (exerciseId) => {
        const today = localDateKey(Date.now());
        const current = get().completedToday[today] ?? [];
        const newCompleted = current.includes(exerciseId)
          ? current.filter((id) => id !== exerciseId)
          : [...current, exerciseId];
        set({
          completedToday: {
            ...get().completedToday,
            [today]: newCompleted,
          },
        });
      },

      getCompletedForToday: () => {
        const today = localDateKey(Date.now());
        return get().completedToday[today] ?? [];
      },

      resetIfNewDay: () => {
        const today = localDateKey(Date.now());
        const dates = Object.keys(get().completedToday);
        // Keep only today's data to prevent unbounded growth
        if (dates.length > 1 || (dates.length === 1 && dates[0] !== today)) {
          set({
            completedToday: { [today]: get().completedToday[today] ?? [] },
          });
        }
      },
    }),
    persistOptions<MoveState, ReturnType<typeof pickState>>({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      store: 'move' as any,
      version: 1,
      pick: pickState,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      sanitize: (raw: any) => ({
        selectedMode: raw.selectedMode === 'standing' ? 'standing' : 'seated',
        standingSafetyDismissed: Boolean(raw.standingSafetyDismissed),
        completedToday: typeof raw.completedToday === 'object' ? raw.completedToday : {},
      }),
    }),
  ),
);
