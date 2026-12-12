import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useSharedValue } from 'react-native-reanimated';

import { ActionBar } from '../ActionBar';

type Props = Partial<React.ComponentProps<typeof ActionBar>>;

function Harness(props: Props) {
  const keep = useSharedValue(0);
  const del = useSharedValue(0);
  const skip = useSharedValue(0);
  return (
    <ActionBar
      progress={{ keep, delete: del, skip }}
      canUndo
      disabled={false}
      onAction={() => {}}
      onUndo={() => {}}
      {...props}
    />
  );
}

describe('ActionBar', () => {
  it('reports which action was tapped', async () => {
    const onAction = jest.fn();
    await render(<Harness onAction={onAction} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Keep' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Delete' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Skip' }));

    expect(onAction.mock.calls).toEqual([['keep'], ['delete'], ['skip']]);
  });

  it('calls undo', async () => {
    const onUndo = jest.fn();
    await render(<Harness onUndo={onUndo} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('disables undo when there is nothing to undo', async () => {
    await render(<Harness canUndo={false} />);
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep' })).toBeEnabled();
  });

  it('disables the action buttons when there is no photo', async () => {
    const onAction = jest.fn();
    await render(<Harness disabled onAction={onAction} />);
    const keep = screen.getByRole('button', { name: 'Keep' });
    expect(keep).toBeDisabled();
    await fireEvent.press(keep);
    expect(onAction).not.toHaveBeenCalled();
  });
});
