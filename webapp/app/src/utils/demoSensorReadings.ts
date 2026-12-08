import type { SensorReadings } from '../components/SensorsDashboard';

/** Local presentation data, in the same units as the API. */
export function nextDemoSensorReadings(previous: SensorReadings | null, random = Math.random): SensorReadings {
  const integer = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const temperature = integer(180, 300) / 10;
  return {
    humidity: integer(20, 80),
    temperature,
    light: integer(20, 80) * 20,
    water: random() < 0.5 ? 0 : 1,
    range: {
      lowest: Math.min(previous?.range?.lowest ?? temperature, temperature),
      highest: Math.max(previous?.range?.highest ?? temperature, temperature),
    },
  };
}
