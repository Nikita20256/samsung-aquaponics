import { Animated, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import dot1 from '../../assets/loading/light/dot-1.svg';
import dot2 from '../../assets/loading/light/dot-2.svg';
import dot3 from '../../assets/loading/light/dot-3.svg';
import { loadingOpacity } from '../config/loadingMotion';

// These two exported ellipses bake their resting opacity into the circle.
// The Figma opacity track replaces that property, rather than multiplying it.
const dots = [dot1, dot2.replace('opacity="0.6"', 'opacity="1"'), dot3.replace('opacity="0.4"', 'opacity="1"')];

export default function LoadingDots({ progress }: { progress: Animated.Value }) {
  return <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.dots}>
    {dots.map((xml, index) => <Animated.View key={index} testID={'loading-dot-' + (index + 1)}
      style={{ width: index === 0 ? 8 : 6, height: index === 0 ? 8 : 6, opacity: loadingOpacity(progress, 'dot', index) }}>
      <SvgXml xml={xml} />
    </Animated.View>)}
  </View>;
}

const styles = StyleSheet.create({
  dots: { width: 54, height: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
});
