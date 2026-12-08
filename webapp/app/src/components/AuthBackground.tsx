import { Image, StyleSheet, View } from 'react-native';
import LoadingSvgAsset from './LoadingSvgAsset';
import topRight from '../../assets/auth/light/leaves-top-right.svg';
import spread from '../../assets/auth/light/leaves-spread.svg';
import darkTopRight from '../../assets/auth/dark/leaves-top-right.svg';
import darkSpread from '../../assets/auth/dark/leaves-spread.svg';
import leaf1 from '../../assets/auth/light/leaf-bottom-1.svg';
import leaf2 from '../../assets/auth/light/leaf-bottom-2.svg';
import leaf3 from '../../assets/auth/light/leaf-bottom-3.svg';
import leaf4 from '../../assets/auth/light/leaf-bottom-4.svg';

const foliage = [
  {
    "id": "2106:640",
    "width": 99.91410064697266,
    "height": 104.84754180908203,
    "centerX": 340.95975334740524,
    "centerY": 149.94415104227028,
    "matrix": [
      0.8779079914093018,
      0.47882938385009766,
      -0.47882938385009766,
      0.8779079914093018
    ]
  },
  {
    "id": "2106:647",
    "width": 906.9027099609375,
    "height": 901.6149291992188,
    "centerX": 51.026587628631205,
    "centerY": 432.4304699507834,
    "matrix": [
      0.13917316496372223,
      -0.9902684688568115,
      -0.9902684688568115,
      -0.13917316496372223
    ]
  },
  {
    "id": "2106:656",
    "width": 80.19246673583984,
    "height": 83.45232391357422,
    "centerX": 321.0278627913641,
    "centerY": 825.0742742366796,
    "matrix": [
      0.9510562419891357,
      -0.3090169131755829,
      0.3090169131755829,
      0.9510562419891357
    ]
  },
  {
    "id": "2106:657",
    "width": 38.188209533691406,
    "height": 79.88522338867188,
    "centerX": 346.0396389222101,
    "centerY": 807.9817140377529,
    "matrix": [
      -0.7880107164382935,
      0.6156614422798157,
      -0.6156614422798157,
      -0.7880107164382935
    ]
  },
  {
    "id": "2106:658",
    "width": 39.137996673583984,
    "height": 90.79853057861328,
    "centerX": 351.16746341858607,
    "centerY": 790.4246778729065,
    "matrix": [
      -0.927005410194397,
      0.3750479817390442,
      0.3750479817390442,
      0.927005410194397
    ]
  },
  {
    "id": "2106:659",
    "width": 92.99317169189453,
    "height": 98.90032958984375,
    "centerX": 243.19405262855753,
    "centerY": 792.0425644479432,
    "matrix": [
      -0.933580756187439,
      -0.35836806893348694,
      -0.35836806893348694,
      0.933580756187439
    ]
  }
] as const;
const images = [topRight, spread, leaf1, leaf2, leaf3, leaf4];

/** Original Figma layers, with uniform scaling and full root coverage. */
export default function AuthBackground({ width, height, dark = false }: { width: number; height: number; dark?: boolean }) {
  const scale = Math.max(width / 384, height / 832);
  const offsetX = (width - 384 * scale) / 2;
  const offsetY = (height - 832 * scale) / 2;
  const themedImages = dark ? [darkTopRight, darkSpread, leaf1, leaf2, leaf3, leaf4] : images;
  const leaf = (item: typeof foliage[number], index: number) => <LoadingSvgAsset key={item.id}
    testID={'auth-foliage-' + index} xml={themedImages[index]} width={item.width} height={item.height}
    centerX={offsetX + item.centerX * scale} centerY={offsetY + item.centerY * scale}
    matrix={item.matrix} scale={scale} />;
  return <View pointerEvents="none" accessible={false} accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { backgroundColor: dark ? '#0F2917' : '#D1E0D3', overflow: 'hidden' }]}>
    {foliage.slice(0, 2).map(leaf)}
    <Image source={require('../../assets/loading/light/water-texture.png')} accessible={false} resizeMode="cover"
      style={{ position: 'absolute', left: offsetX - 145 * scale, top: offsetY - 95 * scale,
        width: 635 * scale, height: 1080 * scale, opacity: dark ? 0.08 : 0.12 }} />
    {foliage.slice(2).map((item, index) => leaf(item, index + 2))}
  </View>;
}
