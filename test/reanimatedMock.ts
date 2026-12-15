/**
 * A small stand-in for react-native-reanimated in Jest. It covers the APIs the app uses:
 * animations jump to their final value and animated components render as plain views.
 */
import { FlatList, Image, ScrollView, Text, View } from 'react-native';

const finalValue = (value: unknown) => value;
const useSharedValue = (init: unknown) => {
  let current = init;
  return {
    get value() {
      return current;
    },
    set value(next) {
      current = next;
    },
    get: () => current,
    set: (next: unknown) => {
      current = typeof next === 'function' ? (next as (v: unknown) => unknown)(current) : next;
    },
  };
};
const interpolate = (value: number, input: number[], output: number[]): number => {
  if (value <= input[0]) return output[0];
  if (value >= input[input.length - 1]) return output[output.length - 1];
  const i = input.findIndex((x) => x >= value) - 1;
  const t = (value - input[i]) / (input[i + 1] - input[i]);
  return output[i] + t * (output[i + 1] - output[i]);
};
const Animated = {
  View,
  Text,
  Image,
  ScrollView,
  FlatList,
  createAnimatedComponent: (component: unknown) => component,
};
export default Animated;
export { FlatList, Image, ScrollView, Text, View, useSharedValue, interpolate };
export const createAnimatedComponent = Animated.createAnimatedComponent;
export const makeMutable = useSharedValue;
export const useAnimatedStyle = (factory: () => object) => factory();
export const interpolateColor = (value: number, _input: number[], output: string[]) =>
  value >= 0.5 ? output[output.length - 1] : output[0];
export const withTiming = (
  value: unknown,
  _config?: unknown,
  callback?: (done: boolean) => void,
) => {
  callback?.(true);
  return finalValue(value);
};
export const withSpring = finalValue;
export const withSequence = (...values: unknown[]) => values[values.length - 1];
export const ReduceMotion = { System: 'system', Always: 'always', Never: 'never' };
export const Extrapolation = { CLAMP: 'clamp', EXTEND: 'extend', IDENTITY: 'identity' };
