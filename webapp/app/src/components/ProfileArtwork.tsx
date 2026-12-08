import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';

export default function ProfileArtwork({ xml, width, height, scale = 1 }: {
  xml: string; width: number; height: number; scale?: number;
}) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    pointerEvents="none" style={{width:width*scale,height:height*scale}}>
    <View style={{width,height,transformOrigin:'top left',transform:[{scale}]}}><SvgXml xml={xml} /></View>
  </View>;
}
