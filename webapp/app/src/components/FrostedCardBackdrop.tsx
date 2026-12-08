import { BlurView } from 'expo-blur';
import { memo, useContext, useId, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { GlassBackgroundContext } from '../context/GlassBackgroundContext';

/** Shared frosted material: actual background blur, green tint and a lit rim. */
export default memo(function FrostedCardBackdrop({ radius = 19, dark = false, variant = 'card' }: {
  radius?: number; dark?: boolean; variant?: 'card' | 'sheet' | 'auth' | 'dashboard' | 'navigation';
}) {
  const sheet = variant === 'sheet';
  const darkAuth = dark && variant === 'auth';
  const darkDashboard = dark && variant === 'dashboard';
  const darkNavigation = dark && variant === 'navigation';
  const frameWidth = sheet ? 1.4 : 1.2;
  const frameInset = frameWidth / 2;
  const target = useContext(GlassBackgroundContext);
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const androidProps = Platform.OS === 'android' && target
    ? { blurTarget: target, blurMethod: 'dimezisBlurView' as const, blurReductionFactor: 3 } : {};
  const body: [number, string, number][] = darkAuth ? [
    [0, '#D1EBC3', 0.12], [0.38, '#668861', 0.08], [1, '#142B1B', 0.5],
  ] : darkDashboard ? [
    [0, '#141D13', 0.028], [0.18, '#141D13', 0.046], [0.55, '#141D13', 0.136], [1, '#141D13', 0.168],
  ] : darkNavigation ? [
    [0, '#7D9D72', 0.058], [0.45, '#243F28', 0.14], [1, '#152C1B', 0.18],
  ] : [
    [0, sheet ? (dark ? '#141D13' : '#F2FAF4') : (dark ? '#ADC6A1' : '#E5F0DE'),
      sheet ? (dark ? 0.015 : 0.09) : (dark ? 0.11 : 0.20)],
    [0.45, sheet ? (dark ? '#141D13' : '#D9EAE2') : (dark ? '#254831' : '#95AD96'),
      sheet ? (dark ? 0.03 : 0.035) : (dark ? 0.15 : 0.10)],
    [1, sheet ? (dark ? '#141D13' : '#C5DED3') : (dark ? '#071C11' : '#486249'),
      sheet ? (dark ? 0.045 : 0.075) : (dark ? 0.35 : 0.23)],
  ];
  const edge: [number, string, number][] = [
    [0, '#F4FFEC', 0.92], [0.42, '#E1EFDD', 0.48], [0.72, '#D0E3CF', 0.22], [1, '#F0FFEB', 0.72],
  ];
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]}
    onLayout={({ nativeEvent: { layout } }) => setSize(previous =>
      previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })}>
    <BlurView {...androidProps} intensity={sheet ? 16 : 28} tint={dark ? 'dark' : 'regular'}
      style={[StyleSheet.absoluteFill, { borderRadius: radius, opacity: sheet ? 0.55 : darkDashboard ? 0.4 : 1 }]} />
    {darkAuth && <View style={[StyleSheet.absoluteFill, { backgroundColor: '#507246' }]} />}
    {size.width > 0 && size.height > 0 && <Svg width={size.width} height={size.height} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={id + 'body'} x1={0} y1={0} x2={1} y2={1}>
          {body.map(([offset, color, opacity]) => <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
        </LinearGradient>
        <LinearGradient id={id + 'authWash'} x1={0} y1={0} x2={0} y2={1}>
          <Stop offset={0.142185} stopColor="#86B086" />
          <Stop offset={0.937359} stopColor="#384A38" stopOpacity={0.2} />
        </LinearGradient>
        <LinearGradient id={id + 'edge'} x1={0} y1={0} x2={1} y2={1}>
          {edge.map(([offset, color, opacity]) => <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />)}
        </LinearGradient>
      </Defs>
      {darkAuth && <Rect width={size.width} height={size.height} rx={radius} fill={'url(#' + id + 'authWash)'} fillOpacity={0.22} />}
      <Rect x={frameInset} y={frameInset} width={Math.max(0, size.width - frameWidth)} height={Math.max(0, size.height - frameWidth)}
        rx={radius - frameInset} fill={'url(#' + id + 'body)'} stroke={dark ? 'none' : sheet ? '#FFFFFF' : 'url(#' + id + 'edge)'}
        strokeOpacity={sheet ? 0.84 : 1} strokeWidth={frameWidth} />
      {!dark && <Rect x={1.7} y={1.7} width={Math.max(0, size.width - 3.4)} height={Math.max(0, size.height - 3.4)}
        rx={radius - 1.7} fill="none" stroke={sheet ? '#FFFFFF' : '#E8F6E2'} strokeOpacity={sheet ? 0.1 : 0.15} strokeWidth={0.5} />}
    </Svg>}
    {/* A single native border keeps every side continuous, including clipped lower corners. */}
    {dark && <View testID="glass-frame" style={[StyleSheet.absoluteFill, {borderRadius:radius,
      borderWidth:frameWidth,borderColor:sheet?'rgba(182,198,173,0.3)':'rgba(182,198,173,0.42)'}]} />}
  </View>;
});
