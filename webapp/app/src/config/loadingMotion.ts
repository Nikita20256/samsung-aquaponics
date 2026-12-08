import { Animated, Easing } from 'react-native';

// Values and per-segment ease-in-out come from the Figma motion snippets.
// Every layer shares the 4-second timeline owned by LoadingScreen.
export const LOADING_TIMELINE_MS = 4000;
const dotTimes = [0,0.08333,0.16667,0.25,0.33332999999999996,0.41667000000000004,0.5,0.58333,0.66667,0.75,0.83333,0.91667,1];
const bubbleTimes = [0,0.125,0.25,0.375,0.5,0.625,0.75,0.875,1];
const dotValues = [[1,0.65,0.3,0.65,1,0.65,0.3,0.65,1,0.65,0.3,0.65,1],[0.475,0.953,0.825,0.347,0.475,0.953,0.825,0.347,0.475,0.953,0.825,0.347,0.475],[0.475,0.347,0.825,0.953,0.475,0.347,0.825,0.953,0.475,0.347,0.825,0.953,0.475]];
const bubbleValues = [[0.95,0.6,0.25,0.6,0.95,0.6,0.25,0.6,0.95],[0.903,0.775,0.297,0.425,0.903,0.775,0.297,0.425,0.903],[0.775,0.903,0.425,0.297,0.775,0.903,0.425,0.297,0.775],[0.6,0.95,0.6,0.25,0.6,0.95,0.6,0.25,0.6],[0.425,0.903,0.775,0.297,0.425,0.903,0.775,0.297,0.425],[0.297,0.775,0.903,0.425,0.297,0.775,0.903,0.425,0.297],[0.25,0.6,0.95,0.6,0.25,0.6,0.95,0.6,0.25],[0.297,0.425,0.903,0.775,0.297,0.425,0.903,0.775,0.297],[0.425,0.297,0.775,0.903,0.425,0.297,0.775,0.903,0.425],[0.6,0.25,0.6,0.95,0.6,0.25,0.6,0.95,0.6],[0.775,0.297,0.425,0.903,0.775,0.297,0.425,0.903,0.775],[0.903,0.425,0.297,0.775,0.903,0.425,0.297,0.775,0.903]];
const easeInOut = Easing.bezier(0.42, 0, 0.58, 1);

export function loadingOpacity(progress: Animated.Value, kind: 'dot' | 'bubble', index: number) {
  const times = kind === 'dot' ? dotTimes : bubbleTimes;
  const values = (kind === 'dot' ? dotValues : bubbleValues)[index];
  const inputRange: number[] = [];
  const outputRange: number[] = [];
  // Sample the CSS easing within each segment; the native driver then owns playback.
  for (let segment = 0; segment < times.length - 1; segment++) {
    for (let step = 0; step < 24; step++) {
      const t = step / 24;
      inputRange.push(times[segment] + (times[segment + 1] - times[segment]) * t);
      outputRange.push(values[segment] + (values[segment + 1] - values[segment]) * easeInOut(t));
    }
  }
  inputRange.push(1);
  outputRange.push(values[values.length - 1]);
  return progress.interpolate({ inputRange, outputRange });
}
