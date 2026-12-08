import { Animated, Image, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { SvgXml } from 'react-native-svg';

import glow from '../../assets/loading/light/center-glow.svg';
import darkGlow from '../../assets/loading/dark/center-glow.svg';
import arcs from '../../assets/loading/light/water-orbit-arcs.svg';
import trails from '../../assets/loading/light/fish-trails.svg';
import bubble1 from '../../assets/loading/light/bubble-1.svg';
import bubble2 from '../../assets/loading/light/bubble-2.svg';
import bubble3 from '../../assets/loading/light/bubble-3.svg';
import bubble4 from '../../assets/loading/light/bubble-4.svg';
import bubble5 from '../../assets/loading/light/bubble-5.svg';
import bubble6 from '../../assets/loading/light/bubble-6.svg';
import bubble7 from '../../assets/loading/light/bubble-7.svg';
import bubble8 from '../../assets/loading/light/bubble-8.svg';
import bubble9 from '../../assets/loading/light/bubble-9.svg';
import bubble10 from '../../assets/loading/light/bubble-10.svg';
import bubble11 from '../../assets/loading/light/bubble-11.svg';
import bubble12 from '../../assets/loading/light/bubble-12.svg';
import glint from '../../assets/loading/light/bubble-glint.svg';
import spark1 from '../../assets/loading/light/water-spark-1.svg';
import spark2 from '../../assets/loading/light/water-spark-2.svg';
import spark3 from '../../assets/loading/light/water-spark-3.svg';
import spark4 from '../../assets/loading/light/water-spark-4.svg';
import LoadingSvgAsset, { loadingTransform } from './LoadingSvgAsset';
import { loadingOpacity } from '../config/loadingMotion';

const bubbles = [
  [136.24, 22.46, 3.27692, 3.27692, bubble1],
  [192.47, 32.92, 9.83077, 20.7538, bubble2],
  [240.41, 77.85, 3.27692, 3.27692, bubble3],
  [256.62, 134.61, 6.55385, 17.4769, bubble4],
  [244.8, 196.02, 2.73077, 2.73077, bubble5],
  [199.05, 236.58, 10.92308, 21.8462, bubble6],
  [144.48, 258.26, 3.27692, 3.27692, bubble7],
  [82.79, 242.34, 7.64615, 18.5692, bubble8],
  [40.59, 203.15, 2.73077, 2.73077, bubble9],
  [18.09, 140.11, 12.01538, 22.9385, bubble10],
  [36.2, 84.98, 3.27692, 3.27692, bubble11],
  [76.21, 38.68, 6.55385, 17.4769, bubble12],
] as const;
const glints = [[194.24,34.6],[257.47,135.39],[201.13,238.55],[83.95,243.42],[20.48,142.37],[77.06,39.47]];
const sparks = [
  [143.35,23.34],[169.34,23.03],[178.07,29.97],[199.86,42.11],
  [223.71,54.64],[230.97,60.73],[242.4,85.22],[251.77,107.72],
  [259.58,116.87],[260.1,143.25],[252.77,167.95],[252.11,177.5],
  [245,204.1],[226.19,221.79],[217.5,226.82],[197.88,245.04],
  [175.71,257.14],[164.44,254.48],[138.5,256.68],[112.6,257.79],
  [103.8,254.97],[81.02,239.05],[60.74,226.15],[50.19,221.31],
  [37.6,197.82],[30.95,173.69],[24.95,165.37],[19.57,137.51],
  [27.96,114.43],[31.34,104.86],[38.67,78.34],[53.18,58.22],
  [64.45,55.43],[85.33,38.38],[106.27,25.17],[116.25,24.51],
];
const sparkAssets = [spark1, spark2, spark3, spark4];
const sparkSizes = [1.42, 2.29385, 1.74769, 2.84];

function Fish({ source, matrix, x, y }: {
  source: ImageSourcePropType; matrix: readonly [number, number, number, number]; x: number; y: number;
}) {
  const width = 122.33846283, height = 117.74359131;
  const [a,b,c,d] = matrix;
  const centerX = x + a * width / 2 + c * height / 2;
  const centerY = y + b * width / 2 + d * height / 2;
  return <View style={{
    position: 'absolute', width, height, left: centerX - width / 2, top: centerY - height / 2,
    transform: loadingTransform(matrix),
  }}><Image source={source} style={{ width, height }} resizeMode="contain" accessible={false} /></View>;
}

export default function FishLoadingIndicator({ progress, scale = 1, dark = false }: { progress: Animated.Value; scale?: number; dark?: boolean }) {
  const rotation = progress.interpolate({ inputRange: [0, 1], outputRange: ['0rad', '6.283185rad'] });
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    pointerEvents="none" style={{ width: 384 * scale, height: 386.0779 * scale }}>
    <View style={{ width: 384, height: 386.0779, transformOrigin: 'top left', transform: [{ scale }] }}>
      <View style={{ position: 'absolute', left: 32, top: 33, width: 320, height: 320 }}><SvgXml xml={dark ? darkGlow : glow} /></View>
      <View style={[styles.orbit, { left: 50, top: 51.03895, transform: [{ rotate: '29deg' }] }]}>
        <Animated.View testID="loading-bubble-orbit" style={[styles.orbit, { transform: [{ rotate: rotation }] }]}>
          <View style={{ position: 'absolute', left: -21.85, top: -21.85, width: 327.692, height: 327.692 }}><SvgXml xml={arcs} /></View>
          {bubbles.map(([x,y,size,extent,xml], index) => <Animated.View key={index} testID={'loading-bubble-' + (index + 1)}
            style={{ position: 'absolute', left: x + (size - extent) / 2, top: y + (size - extent) / 2,
              width: extent, height: extent, opacity: loadingOpacity(progress, 'bubble', index) }}>
            <SvgXml xml={xml} />
          </Animated.View>)}
          {glints.map(([x,y],index)=><LoadingSvgAsset key={'glint'+index} xml={glint}
            width={1.96615} height={1.96615} centerX={x + 0.983075} centerY={y + 0.983075} />)}
          {sparks.map(([x,y],index)=><LoadingSvgAsset key={'spark'+index} xml={sparkAssets[index % 4]}
            width={sparkSizes[index % 4]} height={sparkSizes[index % 4]}
            centerX={x + sparkSizes[index % 4] / 2} centerY={y + sparkSizes[index % 4] / 2} />)}
        </Animated.View>
      </View>
      <View style={[styles.orbit, { left: 50, top: 51.03895, transform: [{ rotate: '-8deg' }] }]}>
        <Animated.View testID="loading-fish-orbit" style={[styles.orbit, { transform: [{ rotate: rotation }] }]}>
          <View style={[styles.orbit, { transform: [{ rotate: '-38deg' }] }]}><SvgXml xml={trails} /></View>
          <Fish source={dark ? require('../../assets/loading/light/fish-top.png') : require('../../assets/loading/light/fish-bottom.png')} x={136.32546997} y={143.36808777}
            matrix={[-0.74314487,0.66913062,0.66913062,0.74314487]} />
          <Fish source={require('../../assets/loading/light/fish-top.png')} x={141.51837158} y={131.59455872}
            matrix={[0.79863548,-0.60181499,-0.60181499,-0.79863548]} />
        </Animated.View>
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({ orbit: { position: 'absolute', width: 284, height: 284 } });
