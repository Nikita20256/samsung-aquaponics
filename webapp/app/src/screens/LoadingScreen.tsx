import { useState } from 'react';
import { Animated, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import brandHeader from '../../assets/loading/light/brand-header.svg';
import loadingLabel from '../../assets/loading/light/loading-label.svg';
import topRight from '../../assets/loading/light/leaves-top-right.svg';
import topLeft from '../../assets/loading/light/leaves-top-left.svg';
import bottom from '../../assets/loading/light/leaves-bottom.svg';
import leaf1 from '../../assets/loading/light/leaf-bottom-1.svg';
import leaf2 from '../../assets/loading/light/leaf-bottom-2.svg';
import leaf3 from '../../assets/loading/light/leaf-bottom-3.svg';
import leaf4 from '../../assets/loading/light/leaf-bottom-4.svg';
import FishLoadingIndicator from '../components/FishLoadingIndicator';
import LoadingDots from '../components/LoadingDots';
import LoadingSvgAsset from '../components/LoadingSvgAsset';
import useLoadingProgress from '../hooks/useLoadingProgress';
import { LOADING_TIMELINE_MS } from '../config/loadingMotion';
import { useAppTheme } from '../context/ThemeContext';
import darkBrandHeader from '../../assets/loading/dark/brand-header.svg';

// Original source layer transforms, including the reflected bottom foliage.
const foliage = [
  { id: 'top-right', xml: topRight, width: 99.9141, height: 104.84754,
    centerX: 340.9597356, centerY: 149.9441510, bottom: false,
    matrix: [0.87790799,0.47882938,-0.47882938,0.87790799] },
  { id: 'top-left', xml: topLeft, width: 114.2413, height: 86.60842,
    centerX: 42.8998473, centerY: 67.80076298, bottom: false,
    matrix: [-0.97029573,-0.24192190,0.24192190,-0.97029573] },
  { id: 'bottom', xml: bottom, width: 230.22862, height: 451.67303,
    centerX: 194.0836399, centerY: 794.1978589, bottom: true,
    matrix: [0.13917316,-0.99026847,-0.99026847,-0.13917316] },
  { id: 'bottom-leaf-1', xml: leaf1, width: 80.19247, height: 83.45232,
    centerX: 321.0278628, centerY: 825.0742742, bottom: true,
    matrix: [0.95105624,-0.30901691,0.30901691,0.95105624] },
  { id: 'bottom-leaf-2', xml: leaf2, width: 38.18821, height: 79.88522,
    centerX: 346.0396389, centerY: 807.9817140, bottom: true,
    matrix: [-0.78801072,0.61566144,-0.61566144,-0.78801072] },
  { id: 'bottom-leaf-3', xml: leaf3, width: 39.138, height: 90.79853,
    centerX: 351.1674634, centerY: 790.4246779, bottom: true,
    matrix: [-0.92700541,0.37504798,0.37504798,0.92700541] },
  { id: 'bottom-leaf-4', xml: leaf4, width: 92.99317, height: 98.90033,
    centerX: 243.1940526, centerY: 792.0425644, bottom: true,
    matrix: [-0.93358076,-0.35836807,-0.35836807,0.93358076] },
] as const;

/** Separate composition keeps layout and its shared motion clock independent. */
export function LoadingScene({ width, height, insetTop = 0, progress, dark = false }: {
  width: number; height: number; insetTop?: number; progress: Animated.Value; dark?: boolean;
}) {
  const scale = Math.min(width / 384, height / 832);
  const offsetX = (width - 384 * scale) / 2;
  const brandTop = Math.max(80 * scale, insetTop + 20 * scale);
  const indicatorHeight = 386.0779 * scale;
  const gap = 16 * scale;
  const loadingHeight = indicatorHeight + gap + 10 * scale + gap + 26 * scale;
  const loadingTop = Math.max(brandTop + 76 * scale, (height - loadingHeight) / 2);
  const dotsTop = loadingTop + indicatorHeight + gap;
  const textureScale = Math.max(width / 384, height / 832);
  const leaf = (item: typeof foliage[number]) => <LoadingSvgAsset key={item.id}
    testID={'loading-foliage-' + item.id} xml={item.xml} width={item.width} height={item.height}
    centerX={offsetX + item.centerX * scale}
    centerY={item.bottom ? height + (item.centerY - 832) * scale : item.centerY * scale}
    matrix={item.matrix} scale={scale} />;

  return <View style={[styles.scene, { width, height }, dark && {backgroundColor:'#0F2917'}]}>
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible={false}
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {foliage.slice(0,3).map(leaf)}
      <Image source={require('../../assets/loading/light/water-texture.png')} accessible={false}
        resizeMode="cover" style={{
          position: 'absolute', opacity: dark ? 0.08 : 0.12,
          left: (width - 384 * textureScale) / 2 - 145 * textureScale,
          top: (height - 832 * textureScale) / 2 - 95 * textureScale,
          width: 635 * textureScale, height: 1080 * textureScale,
        }} />
      {foliage.slice(3).map(leaf)}
    </View>
    <View accessible accessibilityRole="header" accessibilityLabel="FISH & GREENS, аквапоника">
      <LoadingSvgAsset xml={dark ? darkBrandHeader : brandHeader} width={384} height={52} centerX={width / 2}
        centerY={brandTop + 26 * scale} scale={scale} testID="loading-brand" />
    </View>
    <View testID="loading-indicator" style={{ position: 'absolute', left: offsetX, top: loadingTop }}>
      <FishLoadingIndicator progress={progress} scale={scale} dark={dark} />
    </View>
    <View testID="loading-dots" accessible accessibilityRole="progressbar" accessibilityLabel="Загрузка"
      accessibilityState={{ busy: true }} style={{
        position: 'absolute', left: width / 2 - 27 * scale, top: dotsTop,
        width: 54, height: 10, transformOrigin: 'top left', transform: [{ scale }],
      }}><LoadingDots progress={progress} /></View>
    <LoadingSvgAsset xml={loadingLabel} width={112} height={26} centerX={width / 2}
      centerY={dotsTop + 10 * scale + gap + 13 * scale} scale={scale} testID="loading-label" />
  </View>;
}

export default function LoadingScreen() {
  const {dark} = useAppTheme();
  const window = useWindowDimensions();
  const [size, setSize] = useState({ width: window.width, height: window.height });
  const insets = useSafeAreaInsets();
  const progress = useLoadingProgress(LOADING_TIMELINE_MS);

  return <View style={[styles.screen,dark&&{backgroundColor:'#0F2917'}]} onLayout={({ nativeEvent: { layout } }) => {
    setSize(previous => previous.width === layout.width && previous.height === layout.height
      ? previous : { width: layout.width, height: layout.height });
  }}><LoadingScene width={size.width} height={size.height} insetTop={insets.top} progress={progress} dark={dark} /></View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#D1E0D3', overflow: 'hidden' },
  // Opaque composite of Figma's rgba(236,251,238,.88) over the app's #0D1A0D.
  scene: { position: 'relative', backgroundColor: '#D1E0D3', overflow: 'hidden' },
});
