import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

type Props = { href: Href; label: string; accessibilityLabel?: string };

export function HeaderButton({ href, label, accessibilityLabel }: Props) {
  return (
    <Link href={href} asChild>
      <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        <Text style={styles.text}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  text: { color: '#007aff', fontSize: 17 },
});
