import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import type { SensorReadings } from '../components/SensorsDashboard';
import { SENSOR_DEMO_INTERVAL_MS } from '../config/sensorDemo';
import { nextDemoSensorReadings } from '../utils/demoSensorReadings';

export default function useDemoSensorReadings(enabled: boolean) {
  const [readings, setReadings] = useState<SensorReadings | null>(() => enabled ? nextDemoSensorReadings(null) : null);
  useEffect(() => {
    if (!enabled) { setReadings(null); return; }
    let timer: ReturnType<typeof setInterval> | undefined;
    const updateActivity = (state: string | null | undefined) => {
      clearInterval(timer);
      if (state === 'background' || state === 'inactive') return;
      setReadings(previous => previous ?? nextDemoSensorReadings(null));
      timer = setInterval(() => setReadings(nextDemoSensorReadings), SENSOR_DEMO_INTERVAL_MS);
    };
    updateActivity(AppState.currentState);
    const subscription = AppState.addEventListener('change', updateActivity);
    return () => { clearInterval(timer); subscription.remove(); };
  }, [enabled]);
  return readings;
}
