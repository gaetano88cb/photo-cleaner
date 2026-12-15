import { requireNativeView, requireOptionalNativeModule } from 'expo';
import type { ComponentType } from 'react';
import { View, type NativeSyntheticEvent, type ViewProps } from 'react-native';

export type ShortcutAction = 'keep' | 'delete' | 'skip' | 'undo';

type NativeProps = ViewProps & {
  titles?: Partial<Record<ShortcutAction, string>>;
  onShortcut: (event: NativeSyntheticEvent<{ action: ShortcutAction }>) => void;
};

// Only linked on Apple platforms; elsewhere (Android, web, tests) this is a plain View.
const NativeKeyboardShortcuts: ComponentType<NativeProps> | null = requireOptionalNativeModule(
  'KeyboardShortcuts',
)
  ? requireNativeView<NativeProps>('KeyboardShortcuts')
  : null;

type Props = ViewProps & {
  /** Names for the shortcuts in the app's language, shown in the Mac keyboard overlay. */
  titles?: Partial<Record<ShortcutAction, string>>;
  onShortcut: (action: ShortcutAction) => void;
};

/**
 * Wraps a screen and calls `onShortcut` for the hardware keyboard shortcuts:
 * → keep, ← delete, ↑ skip, ⌘Z undo.
 */
export function KeyboardShortcuts({ onShortcut, titles, ...props }: Props) {
  if (!NativeKeyboardShortcuts) return <View {...props} />;
  return (
    <NativeKeyboardShortcuts
      {...props}
      titles={titles}
      onShortcut={(event) => onShortcut(event.nativeEvent.action)}
    />
  );
}
