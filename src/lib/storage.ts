import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseMarksState, type MarksState } from './marks';

const MARKS_KEY = 'photo-cleaner/marks/v1';

export async function loadMarks(): Promise<MarksState> {
  return parseMarksState(await AsyncStorage.getItem(MARKS_KEY));
}

export async function saveMarks(state: MarksState): Promise<void> {
  await AsyncStorage.setItem(MARKS_KEY, JSON.stringify(state));
}
