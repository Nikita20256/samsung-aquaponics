import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions, type ViewInstance } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { GlassBackgroundContext } from '../context/GlassBackgroundContext';
import FrostedCardBackdrop from './FrostedCardBackdrop';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import background from '../../assets/sensors/light/background.svg';
import DashboardNavigation, { dashboardNavigationHeight, type DashboardTab } from './DashboardNavigation';
import themeIcon from '../../assets/auth/light/theme.svg';
import lightCard from '../../assets/control/light/light-card.svg';
import airCard from '../../assets/control/light/air-card.svg';
import LoadingSvgAsset from './LoadingSvgAsset';
import type { DeviceMode } from '../types/control';
import { useAppTheme } from '../context/ThemeContext';
import darkBackground from '../../assets/sensors/dark/background.svg';
import darkThemeIcon from '../../assets/auth/dark/theme.svg';
import darkLightCard from '../../assets/control/dark/light-card.svg';
import darkAirCard from '../../assets/control/dark/air-card.svg';

type Props = {
  light: number | null; switches: number | null; lightMode: DeviceMode | null; airMode: DeviceMode | null;
  online: boolean; disabled: boolean; pending: boolean; error: string | null;
  onModeChange: (device: 'light' | 'aeration', mode: DeviceMode) => void;
  onTabPress: (tab: DashboardTab) => void;
};
const modes: DeviceMode[] = ['Выкл', 'Авто', 'Вкл'];
function Selector({ label, value, disabled, dark, onChange }: {
  label: string; value: DeviceMode | null; disabled: boolean; dark: boolean; onChange: (mode: DeviceMode) => void;
}) {
  return <View style={[styles.selector, dark && {backgroundColor:'#293D27',borderColor:'#172917'}, disabled && { opacity: 0.6 }]} accessibilityRole="radiogroup" accessibilityLabel={label}>
    {modes.map(mode => <Pressable key={mode} accessibilityRole="radio" accessibilityLabel={label + ': ' + mode}
      accessibilityState={{ checked: value === mode, disabled }} aria-checked={value === mode}
      disabled={disabled} onPress={() => onChange(mode)} hitSlop={{ top: 15, bottom: 15 }}
      style={({ pressed }) => [styles.mode, value === mode && styles.selected,
        value === mode && dark && {backgroundColor:'#E5F5D9',borderColor:'#E5F5D9'}, pressed && styles.pressed]}>
      <Text maxFontSizeMultiplier={1.15} style={[styles.modeText, dark && {color:'#E8F5E2'}, value === mode && styles.selectedText,
        value === mode && dark && {color:'#233C1D'}]}>{mode}</Text>
    </Pressable>)}
  </View>;
}
export default function ControlDashboard(props: Props) {
  const window = useWindowDimensions();
  const blurTarget = useRef<ViewInstance>(null);
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const {dark, setDark} = useAppTheme();
  const insets = useSafeAreaInsets();
  const scale = Math.min((size.width || 384) / 384, 1.25, Math.max(0.5, (size.height - insets.top - insets.bottom - 110) / 474));
  const left = (size.width - 384 * scale) / 2;
  const top = Math.max(104 * scale, insets.top + 32 * scale);
  const navTop = size.height - Math.max(46 * scale, insets.bottom + 10 * scale) - dashboardNavigationHeight(scale);
  const lightPercent = props.light === null || !Number.isFinite(props.light) ? null : Math.max(0, Math.min(100, props.light / 20));
  return <GlassBackgroundContext.Provider value={blurTarget}><View style={styles.screen} onLayout={({ nativeEvent: { layout } }) => {
    setSize(previous => previous.width === layout.width && previous.height === layout.height
      ? previous : { width: layout.width, height: layout.height });
  }}>
    <BlurTargetView ref={blurTarget} pointerEvents="none" style={StyleSheet.absoluteFill}>
    <LoadingSvgAsset xml={dark ? darkBackground : background} width={384} height={832} centerX={size.width / 2} centerY={size.height / 2}
      scale={Math.max(size.width / 384, size.height / 832)} />
    </BlurTargetView>
    <Pressable accessibilityRole="button" accessibilityLabel={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onPress={() => setDark(value => !value)} hitSlop={6} style={{ position: 'absolute', left: left + 336 * scale,
        top: Math.max(44 * scale, insets.top + 4), width: 42, height: 36, transformOrigin: 'top left', transform: [{ scale }] }}>
      <SvgXml xml={dark ? darkThemeIcon : themeIcon} />
    </Pressable>
    <View style={{ position: 'absolute', left: left + 19 * scale, top, width: 350, height: 370,
      transformOrigin: 'top left', transform: [{ scale }] }}>
      <View style={styles.card}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><SvgXml xml={dark ? darkLightCard : lightCard} /></View>
        <Text style={[styles.number, dark && {color:'#BAD0AE'}, lightPercent !== null && Math.round(lightPercent) >= 100 && { fontSize: 22 }]}
          accessibilityLabel={'Освещённость: ' + (lightPercent === null ? 'нет данных' : Math.round(lightPercent) + ' процентов')}>
          {lightPercent === null ? '—' : Math.round(lightPercent)}
        </Text>
        <Text style={styles.count} accessibilityLabel={'Включений света: ' + (props.switches ?? 'нет данных')}>{props.switches ?? '—'}</Text>
        <View pointerEvents="none" style={[styles.progress, dark && {backgroundColor:'#9DCD7A'}, { width: 312.4 * (lightPercent ?? 0) / 100 }]} />
        <Selector label="Режим света" value={props.lightMode} disabled={props.disabled} dark={dark}
          onChange={mode => props.onModeChange('light', mode)} />
      </View>
      <View style={[styles.card, { top: 201 }]}>
        <FrostedCardBackdrop dark={dark} variant="dashboard" />
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><SvgXml xml={dark ? darkAirCard : airCard} /></View>
        <Text style={[styles.airState,dark&&{color:'#BED4B2'}]}>{!props.online || props.airMode === null ? 'Нет данных' : props.airMode === 'Выкл' ? 'Выключена' : props.airMode === 'Вкл' ? 'Работает' : 'Авто'}</Text>
        <Selector label="Режим аэрации" value={props.airMode} disabled={props.disabled} dark={dark}
          onChange={mode => props.onModeChange('aeration', mode)} />
      </View>
      {(props.error || props.pending) && <Text accessibilityRole={props.error ? 'alert' : undefined}
        style={[styles.feedback,dark&&{color:props.error?'#F2C2B2':'#A4BFA3'}]}>{props.error ?? 'Отправка команды…'}</Text>}
    </View>
    <DashboardNavigation activeTab="control" onTabPress={props.onTabPress} dark={dark}
      left={left+17*scale} top={navTop} scale={scale} />
  </View></GlassBackgroundContext.Provider>;
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0D1A0D', overflow: 'hidden' },
  card: { position: 'absolute', width: 350, height: 169, borderRadius: 19, overflow: 'hidden' },
  number: { position: 'absolute', top: 46, left: 18, fontSize: 29, lineHeight: 36, fontWeight: '600', letterSpacing: -1, color: '#293D27', includeFontPadding: false },
  count: { position: 'absolute', top: 50, right: 48, color: '#E8F5E2', fontSize: 23, fontWeight: '600' },
  progress: { position: 'absolute', left: 18.7, top: 90.3, height: 3.6, backgroundColor: '#839D78', borderRadius: 2 },
  airState: { position: 'absolute', left: 16, top: 51, color: '#23391E', fontSize: 22,
    fontFamily: Platform.select({ ios: 'Times New Roman', android: 'serif', default: 'Times New Roman, serif' }) },
  selector: { position: 'absolute', left: 177.5, top: 123, width: 153.5, height: 29,
    flexDirection: 'row', alignItems: 'center', padding: 1.5, borderWidth: 0.9,
    borderRadius: 9, borderColor: '#799370', backgroundColor: '#E5F5D9' },
  mode: { flex: 1, height: 24, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: '#35572A', borderWidth: 0.9, borderColor: '#476F33' },
  modeText: { fontSize: 10, lineHeight: 14, color: '#96AF8B' }, selectedText: { color: '#E5F5D9', fontWeight: '600' },
  pressed: { opacity: 0.65 }, feedback: { position: 'absolute', top: 375, left: 18, color: '#6A352B', fontSize: 12 },
});
