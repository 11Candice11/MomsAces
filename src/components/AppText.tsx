import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

/**
 * A Text that disables React Native's automatic font scaling. The app uses its own text scale
 * setting (normal/large/xlarge) in the theme. System font scaling on top of that breaks layouts.
 */
export function Text(props: RNTextProps) {
  return <RNText allowFontScaling={false} {...props} />;
}
