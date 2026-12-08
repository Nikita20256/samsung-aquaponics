import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import type { SensorReadings } from '../components/SensorsDashboard';
import { SENSOR_VALUE_TRANSITION_MS } from '../config/sensorDemo';

type DisplayedReadings = SensorReadings & { waterPosition: number | null };
const waterPosition = (value: number | null) => value === null || !Number.isFinite(value) ? null : value > 0 ? 1 : 0;
const blend = (from: number | null, to: number | null, progress: number) =>
  from === null || to === null || !Number.isFinite(from) || !Number.isFinite(to) ? to : from + (to - from) * progress;

/** One clock keeps the counters, scales, and binary water marker in sync. */
export default function useSmoothSensorReadings(target: SensorReadings): DisplayedReadings {
  const [displayed, setDisplayed] = useState<DisplayedReadings>(() => ({ ...target, waterPosition: waterPosition(target.water) }));
  const current = useRef(displayed);
  const progress = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let mounted = true;
    let changed = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', enabled => {
      changed = true;
      setReduceMotion(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (mounted && !changed) setReduceMotion(enabled);
    }, () => {});
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    const from = current.current;
    const next = { ...target, waterPosition: waterPosition(target.water) };
    const publish = (value: DisplayedReadings) => { current.current = value; setDisplayed(value); };
    if (reduceMotion || (from.humidity === next.humidity && from.temperature === next.temperature
      && from.light === next.light && from.waterPosition === next.waterPosition)) {
      publish(next);
      return;
    }
    progress.setValue(0);
    const listener = progress.addListener(({ value }) => publish({
      ...next,
      humidity: blend(from.humidity, next.humidity, value),
      temperature: blend(from.temperature, next.temperature, value),
      light: blend(from.light, next.light, value),
      waterPosition: blend(from.waterPosition, next.waterPosition, value),
    }));
    const animation = Animated.timing(progress, {
      toValue: 1, duration: SENSOR_VALUE_TRANSITION_MS, easing: Easing.inOut(Easing.cubic),
      useNativeDriver: false, isInteraction: false,
    });
    animation.start();
    return () => { animation.stop(); progress.removeListener(listener); };
  }, [target, reduceMotion, progress]);
  return displayed;
}
