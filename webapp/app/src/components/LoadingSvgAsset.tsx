import { View, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';

type Props = {
  xml: string; width: number; height: number; centerX: number; centerY: number;
  matrix?: readonly [number, number, number, number]; scale?: number; testID?: string;
};

export function loadingTransform(matrix: readonly [number, number, number, number], scale = 1): ViewStyle['transform'] {
  const [a,b,c,d] = matrix;
  const scaleX = Math.hypot(a,b);
  return [{ rotate: `${Math.atan2(b,a)}rad` }, { scaleX: scaleX * scale }, { scaleY: (a*d-b*c) / scaleX * scale }];
}

/** Keeps the SVG's original dimensions; transforms its wrapper around its own centre. */
export default function LoadingSvgAsset({
  xml, width, height, centerX, centerY, matrix = [1, 0, 0, 1], scale = 1, testID,
}: Props) {
  return <View pointerEvents="none" accessible={false} testID={testID} style={{
    position: 'absolute', width, height, left: centerX - width / 2, top: centerY - height / 2,
    transform: loadingTransform(matrix, scale),
  }}><SvgXml xml={xml} /></View>;
}
