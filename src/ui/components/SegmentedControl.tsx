import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Option<T extends string> = {
  value: T;
  label: ReactNode;
};

type Props<T extends string> = {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/**
 * Lightweight segmented control built with Pressable for cross-platform use.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <View style={styles.container}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[
              styles.segment,
              active ? styles.activeSegment : styles.inactiveSegment,
            ]}
          >
            <Text style={[styles.label, active ? styles.activeLabel : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#eef1f5',
    borderRadius: 10,
    padding: 2,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeSegment: {
    backgroundColor: '#1b7bf5',
  },
  inactiveSegment: {
    backgroundColor: 'transparent',
  },
  label: {
    fontWeight: '600',
    fontSize: 14,
    lineHeight: 18,
    color: '#2c2f36',
  },
  activeLabel: {
    color: '#fff',
  },
});
