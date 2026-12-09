# Font Scaling Fix

## Problem
The app was showing severely squashed and overlapping text on devices with large system text size settings. This was because:
1. The app has its own text scale setting (normal/large/xlarge) in Settings
2. React Native was ALSO applying the system font scale on top of the app's scale
3. This resulted in compound scaling (e.g., 1.25x app scale × 1.5x system scale = 1.875x total)
4. Layouts were designed for the app's intentional scale, not the combined scale

## Solution
Created a custom `Text` component (`src/components/AppText.tsx`) that wraps React Native's `Text` with `allowFontScaling={false}`. This ensures only the app's intentional text scale (from the theme) is applied, preventing the system from applying additional scaling.

## Changes
1. Created `src/components/AppText.tsx` - custom Text component with font scaling disabled
2. Exported `Text` from `src/components/index.ts`
3. Updated all screen and component files to import `Text` from `@/components` instead of `react-native`
4. Files updated: 30+ components and screens throughout the app

## Testing
- ✅ TypeScript compilation passes
- ✅ All 170 unit tests pass
- ✅ Lint passes (pre-existing ActiveExerciseScreen errors unrelated to this change)

## User Impact
Text will now render at the size the app intends (based on the app's text scale setting in Settings), regardless of the system text size. If your mom has the system text size set to Large, she should now adjust the app's own text scale setting in Settings to Normal, Large, or Extra Large as she prefers. The layouts will work correctly at any of those three levels.

## Backwards Compatibility
No data migration needed. Users who had the app scale set to Large to compensate for layouts breaking with system scaling should consider changing to Normal now that system scaling is no longer applied.
