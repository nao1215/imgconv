import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = {
  children: ReactNode;
  padded?: boolean;
};

/**
 * Shared card container with subtle border and shadow.
 */
export function Card({ children, padded = true }: Props) {
  return <View style={[styles.base, padded && styles.padded]}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e1e7ef',
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 12,
    elevation: 2,
  },
  padded: {
    padding: 12,
  },
});
