import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: ViewStyle;
};

/**
 * Simple shared button component for web/Android.
 */
export function Button({ label, onPress, disabled, style }: Props) {
  const handlePress = useCallback(() => {
    if (!disabled) onPress();
  }, [disabled, onPress]);

  return (
    <Pressable
      onPress={handlePress}
      accessibilityState={{ disabled }}
      focusable={!disabled}
      style={({ pressed }) => [
        styles.base,
        disabled ? styles.disabled : styles.enabled,
        pressed && !disabled ? styles.pressed : null,
        style,
      ]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1b7bf5',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  enabled: {
    backgroundColor: '#1b7bf5',
  },
  disabled: {
    backgroundColor: '#c8dafb',
    borderColor: '#c8dafb',
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: '#fff',
    fontWeight: '700',
  },
});
