import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import { View, type NativeSyntheticEvent, type ViewProps } from 'react-native';

export type ShortcutAction = 'keep' | 'delete' | 'skip' | 'undo';

type NativeProps = ViewProps & {
  onShortcut: (event: NativeSyntheticEvent<{ action: ShortcutAction }>) => void;
};

// Only linked on Apple platforms; elsewhere (Android, web, tests) this is a plain View.
const NativeKeyboardShortcuts: ComponentType<NativeProps> | null = requireOptionalNativeModule(
  'KeyboardShortcuts',
)
  ? requireNativeView<NativeProps>('KeyboardShortcuts')
  : null;

type Props = ViewProps & {
  onShortcut: (action: ShortcutAction) => void;
};

/**
 * Wraps a screen and calls `onShortcut` for the hardware keyboard shortcuts:
 * → keep, ← delete, ↑ skip, ⌘Z undo.
 */
export function KeyboardShortcuts({ onShortcut, ...props }: Props) {
  if (!NativeKeyboardShortcuts) return <View {...props} />;
  return (
    <NativeKeyboardShortcuts
      {...props}
      onShortcut={(event) => onShortcut(event.nativeEvent.action)}
    />
  );
}
