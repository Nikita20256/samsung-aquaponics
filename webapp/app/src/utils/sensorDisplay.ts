import type { SensorReadings } from '../components/SensorsDashboard';

// The API reports illuminance in lux; the design uses a percentage gauge.
export const LIGHT_FULL_SCALE_LUX = 2000;
const finite = (value: number | null) => value !== null && Number.isFinite(value) ? value : null;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const decimal = (value: number) => value.toFixed(1).replace('.', ',');

export function sensorDisplay(readings: SensorReadings) {
  const humidity = finite(readings.humidity);
  const temperature = finite(readings.temperature);
  const light = finite(readings.light);
  const water = finite(readings.water);
  const lightFill = light === null ? 0 : clamp(light / LIGHT_FULL_SCALE_LUX);
  return {
    humidityText: humidity === null ? '—' : String(Math.round(humidity)),
    humidityLabel: humidity === null ? 'нет данных' : Math.round(humidity) + ' процентов',
    humidityFill: humidity === null ? 0 : clamp(humidity / 100),
    temperatureText: temperature === null ? '—' : decimal(temperature),
    temperatureLabel: temperature === null ? 'нет данных' : decimal(temperature) + ' градуса Цельсия',
    temperatureFill: temperature === null ? 0 : clamp(temperature / 40),
    rangeText: readings.range && Number.isFinite(readings.range.lowest) && Number.isFinite(readings.range.highest)
      ? 'Мин ' + decimal(readings.range.lowest) + '° · макс ' + decimal(readings.range.highest) + '°' : 'Нет показаний',
    lightText: light === null ? '—' : String(Math.round(lightFill * 100)),
    lightLabel: light === null ? 'нет данных' : Math.round(light) + ' люкс, ' + Math.round(lightFill * 100) + ' процентов шкалы',
    lightFill, waterLabel: water === null ? 'нет данных' : water > 0 ? 'да' : 'нет',
  };
}
