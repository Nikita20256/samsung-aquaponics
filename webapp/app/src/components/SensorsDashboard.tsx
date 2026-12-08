import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { GlassBackgroundContext } from '../context/GlassBackgroundContext';
import FrostedCardBackdrop from './FrostedCardBackdrop';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import background from '../../assets/sensors/light/background.svg';
import humidityCard from '../../assets/sensors/light/humidity.svg';
import temperatureCard from '../../assets/sensors/light/temperature.svg';
import lightCard from '../../assets/sensors/light/light.svg';
import waterCard from '../../assets/sensors/light/water.svg';
import waterLabels from '../../assets/sensors/light/water-labels.svg';
import DashboardNavigation, { dashboardNavigationHeight, type DashboardTab } from './DashboardNavigation';
import themeIcon from '../../assets/auth/light/theme.svg';
import LoadingSvgAsset from './LoadingSvgAsset';
import { sensorDisplay } from '../utils/sensorDisplay';
import { useAppTheme } from '../context/ThemeContext';
import darkBackground from '../../assets/sensors/dark/background.svg';
import darkHumidityCard from '../../assets/sensors/dark/humidity.svg';
import darkTemperatureCard from '../../assets/sensors/dark/temperature.svg';
import darkLightCard from '../../assets/sensors/dark/light.svg';
import darkWaterCard from '../../assets/sensors/dark/water.svg';
import darkWaterLabels from '../../assets/sensors/dark/water-labels.svg';
import darkThemeIcon from '../../assets/auth/dark/theme.svg';

export type { DashboardTab } from './DashboardNavigation';
export type SensorReadings = {
  humidity: number | null; temperature: number | null; light: number | null; water: number | null;
  range: { lowest: number; highest: number } | null;
};
type Props = SensorReadings & {
  waterPosition?: number | null;
  activeTab?: DashboardTab; onTabPress: (tab: DashboardTab) => void;
};

/** Source SVG artwork with native, live readings and accessible interactions. */
export default function SensorsDashboard(props: Props) {
  const window = useWindowDimensions();
  const blurTarget = useRef<ViewInstance>(null);
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const {dark, setDark} = useAppTheme();
  const insets = useSafeAreaInsets();
  const scale = Math.min((size.width || 384) / 384, 1.25);
  const left = (size.width - 384 * scale) / 2;
  const top = Math.max(119 * scale, insets.top + 32 * scale);
  // Compensate for the composition scale to keep the row gap at 20 screen points.
  const secondRowTop = 155 + 20 / scale;
  const navigationTop = size.height - Math.max(46 * scale, insets.bottom + 10 * scale) - dashboardNavigationHeight(scale);
  const activeTab = props.activeTab ?? 'sensors';
  const display = sensorDisplay(props);
  const hasWaterReading = props.water !== null && Number.isFinite(props.water);
  const waterProgress = Math.max(0, Math.min(1, props.waterPosition ?? (props.water! > 0 ? 1 : 0)));
  const staticLayer = (xml: string) => <View pointerEvents="none" accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <SvgXml xml={xml} />
  </View>;
  return <GlassBackgroundContext.Provider value={blurTarget}><View style={styles.screen} onLayout={({ nativeEvent: { layout } }) =>
    setSize(previous => previous.width === layout.width && previous.height === layout.height
      ? previous : { width: layout.width, height: layout.height })}>
    <BlurTargetView ref={blurTarget} pointerEvents="none" style={StyleSheet.absoluteFill}>
    <LoadingSvgAsset xml={dark ? darkBackground : background} width={384} height={832} centerX={size.width / 2}
      centerY={size.height / 2} scale={Math.max(size.width / 384, size.height / 832)} testID="sensors-background" />
    </BlurTargetView>
    <Pressable accessibilityRole="button" accessibilityLabel={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onPress={() => setDark(value => !value)} hitSlop={6}
      style={{ position: 'absolute', left: left + 336 * scale, top: Math.max(44 * scale, insets.top + 4),
        width: 42, height: 36, transformOrigin: 'top left', transform: [{ scale }] }}>
      <SvgXml xml={dark ? darkThemeIcon : themeIcon} />
    </Pressable>
    <View style={{ position: 'absolute', left, top, width: 384, height: secondRowTop + 155,
      transformOrigin: 'top left', transform: [{ scale }] }}>
      <View accessible accessibilityLabel={'Влажность почвы: ' + display.humidityLabel}
        style={[styles.card, { left: 16, top: 0 }]}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        {staticLayer(dark ? darkHumidityCard : humidityCard)}
        <Text maxFontSizeMultiplier={1.15} style={[styles.number, dark && styles.darkNumber, { left: 18, top: 52 }, display.humidityText.length > 2 && { fontSize: 19 }]}>{display.humidityText}</Text>
        <View pointerEvents="none" style={styles.soilBars}>
          {Array.from({ length: 20 }, (_, index) => <View key={index} style={[styles.soilBar, dark && {backgroundColor:'#182B0E'}]}>
            <View style={[StyleSheet.absoluteFill, styles.soilFill, dark && {backgroundColor:'#9DCD7A'}, {
              opacity: Math.min(1, Math.max(0, display.humidityFill * 20 - index)),
            }]} />
          </View>)}
        </View>
      </View>
      <View accessible accessibilityLabel={'Температура среды: ' + display.temperatureLabel}
        style={[styles.card, { left: 198, top: 0 }]}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        {staticLayer(dark ? darkTemperatureCard : temperatureCard)}
        <Text maxFontSizeMultiplier={1.15} style={[styles.number, dark && styles.darkNumber, { left: 18, top: 52 }, display.temperatureText.length > 4 && { fontSize: 22 }]}>{display.temperatureText}</Text>
        <View pointerEvents="none" style={{ position: 'absolute', left: 28.67, top: 107.24,
          height: 3.57, width: 122.3 * display.temperatureFill, borderRadius: 2, backgroundColor: dark ? '#293D27' : '#E8F5E2' }} />
        {props.temperature !== null && <View pointerEvents="none" style={{ position: 'absolute',
          left: 26 + 122.3 * display.temperatureFill, top: 106.34, width: 5.36, height: 5.36,
          borderRadius: 3, backgroundColor: dark ? '#293D27' : '#E8F5E2', borderWidth: 0.89, borderColor: dark ? '#49643C' : '#799370' }} />}
        <Text maxFontSizeMultiplier={1.1} numberOfLines={1} style={[styles.temperatureRange, dark && {color:'#B6C6AD'}]}>{display.rangeText}</Text>
      </View>
      <View accessible accessibilityLabel={'Освещённость: ' + display.lightLabel}
        style={[styles.card, { left: 16, top: secondRowTop }]}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        {staticLayer(dark ? darkLightCard : lightCard)}
        <Text maxFontSizeMultiplier={1.15} style={[styles.number, dark && styles.darkNumber, { left: 12, top: 48 }, display.lightText.length > 2 && { fontSize: 19 }]}>{display.lightText}</Text>
        <View pointerEvents="none" style={{ position: 'absolute', left: 10, top: 103, width: 148 * display.lightFill,
          height: 5, borderRadius: 2.5, backgroundColor: dark ? '#9DCD7A' : '#839D78' }} />
      </View>
      <View accessible accessibilityLabel={'Есть ли вода: ' + display.waterLabel}
        style={[styles.card, { left: 198, top: secondRowTop }]}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        {staticLayer(dark ? darkWaterCard : waterCard)}
        <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
          style={[StyleSheet.absoluteFill, { opacity: hasWaterReading ? 1 : 0.35 }]}><SvgXml xml={dark ? darkWaterLabels : waterLabels} /></View>
        {hasWaterReading && <View pointerEvents="none" style={[styles.waterDot, dark && {backgroundColor:'#35502C',borderColor:'#8EA681'}, { left: 26 + 110 * (1 - waterProgress) }]} />}
      </View>
    </View>
    <DashboardNavigation activeTab={activeTab} onTabPress={props.onTabPress} dark={dark}
      left={left+17*scale} top={navigationTop} scale={scale} />
  </View></GlassBackgroundContext.Provider>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0D1A0D', overflow: 'hidden' },
  card: { position: 'absolute', width: 170, height: 155, borderRadius: 19, overflow: 'hidden' },
  number: { position: 'absolute', fontSize: 29, lineHeight: 35, fontWeight: '600', letterSpacing: -1,
    color: '#2A4127', fontVariant: ['tabular-nums'], includeFontPadding: false },
  soilBars: { position: 'absolute', left: 18.7, top: 103.65, width: 132.5, height: 13.4,
    flexDirection: 'row', justifyContent: 'space-between' },
  soilBar: { width: 3.57, height: 13.4, borderRadius: 1.8, backgroundColor: '#839D78', overflow: 'hidden' },
  soilFill: { backgroundColor: '#D6E8C8' },
  temperatureRange: { position: 'absolute', left: 18, top: 134, width: 136, fontSize: 8.5, lineHeight: 12,
    color: '#2A4127', fontFamily: Platform.select({ ios: 'Times New Roman', android: 'serif', default: 'Times New Roman, serif' }) },
  waterDot: { position: 'absolute', top: 101, width: 15, height: 14, borderRadius: 8,
    backgroundColor: '#77946A', borderColor: '#587849', borderWidth: 1.07 },
  darkNumber: { color:'#BAD0AE' },
});
