import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';

import { PermissionPrompt } from '../PermissionPrompt';

describe('PermissionPrompt', () => {
  it('explains the app and asks for access', async () => {
    const onRequest = jest.fn();
    await render(<PermissionPrompt canAskAgain onRequest={onRequest} />);

    expect(
      screen.getByRole('header', { name: 'Clean up your camera roll, one photo at a time' }),
    ).toBeOnTheScreen();
    expect(screen.getByText('Everything stays on your phone')).toBeOnTheScreen();
    expect(screen.getByText('Nothing is deleted until you confirm')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Allow access to photos' }));
    expect(onRequest).toHaveBeenCalledTimes(1);
  });

  it('sends the user to Settings once iOS will not ask again', async () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
    const onRequest = jest.fn();
    await render(<PermissionPrompt canAskAgain={false} onRequest={onRequest} />);

    expect(screen.getByText(/Photo access is off/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Open Settings' }));
    expect(openSettings).toHaveBeenCalled();
    expect(onRequest).not.toHaveBeenCalled();
  });
});
