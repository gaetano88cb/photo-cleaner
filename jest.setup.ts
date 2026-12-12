import { jest } from '@jest/globals';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));

/**
 * Reanimated's bundled mock (4.7) loads the real module, which throws under Jest on the native
 * platform. See test/reanimatedMock.ts.
 */
jest.mock('react-native-reanimated', () => require('./test/reanimatedMock'));
