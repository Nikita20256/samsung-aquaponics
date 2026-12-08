import { useMemo, useRef } from 'react';
import { PanResponder, Pressable, StyleSheet, View, type ViewInstance } from 'react-native';

export function ProfileToggle({ label, value, disabled = false, small = false, onChange }: {
  label: string; value: boolean; disabled?: boolean; small?: boolean; onChange: (value: boolean) => void;
}) {
  const width = small ? 19 : 34, height = small ? 11 : 16;
  const thumbWidth = small ? 9 : 16;
  return <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }}
    aria-checked={value} disabled={disabled} onPress={() => onChange(!value)} hitSlop={12}
    style={{ width, height, borderRadius: height / 2, backgroundColor: value ? '#17583C' : '#9AAB94', opacity: disabled ? 0.45 : 1 }}>
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: value ? width - thumbWidth : 0,
      width: thumbWidth, height, borderRadius: height / 2, backgroundColor: value ? '#DBB32A' : '#DCE6D6' }} />
  </Pressable>;
}
export function ProfileRange({ label, low, high, domain, disabled, dark = false, onChange }: {
  label: string; low: number; high: number; domain: readonly [number, number]; disabled: boolean;
  dark?: boolean; onChange: (low: number, high: number) => void;
}) {
  const track = useRef<ViewInstance>(null);
  const latest = useRef({ low, high, domain, disabled, onChange });
  latest.current = { low, high, domain, disabled, onChange };
  const geometry = useRef({ x: 0, width: 1, active: 'low' as 'low' | 'high' });
  const update = (pageX: number) => {
    const current = latest.current;
    const value = Math.round(current.domain[0] + Math.max(0, Math.min(1, (pageX - geometry.current.x) / geometry.current.width))
      * (current.domain[1] - current.domain[0]));
    if (geometry.current.active === 'low') current.onChange(Math.min(value, current.high), current.high);
    else current.onChange(current.low, Math.max(value, current.low));
  };
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !latest.current.disabled,
    onMoveShouldSetPanResponder: (_, gesture) => !latest.current.disabled && Math.abs(gesture.dx) > Math.abs(gesture.dy),
    onPanResponderGrant: event => {
      const pageX = event.nativeEvent.pageX;
      track.current?.measureInWindow((x, _y, width) => {
        if (latest.current.disabled || width <= 0) return;
        const current = latest.current;
        const value = current.domain[0] + (pageX - x) / width * (current.domain[1] - current.domain[0]);
        geometry.current = { x, width, active: Math.abs(value - current.low) <= Math.abs(value - current.high) ? 'low' : 'high' };
        update(pageX);
      });
    },
    onPanResponderMove: event => { if (!latest.current.disabled) update(event.nativeEvent.pageX); },
  }), []);
  const fraction = (value: number) => Math.max(0, Math.min(1, (value - domain[0]) / (domain[1] - domain[0])));
  return <View style={styles.rangeTouch} {...responder.panHandlers}>
    <View ref={track} collapsable={false} style={[styles.track,dark&&{backgroundColor:'#182B0E'}]}>
      <View style={{ position: 'absolute', left: fraction(low) * 100 + '%', width: (fraction(high) - fraction(low)) * 100 + '%',
        height: 3, backgroundColor: dark ? '#9DCD7A' : '#A0C0BB' }} />
      {[['low',low],['high',high]].map(([key,value]) => <View key={String(key)} accessible accessibilityRole="adjustable"
        accessibilityLabel={label + (key === 'low' ? ': минимум' : ': максимум')}
        accessibilityValue={{ min: domain[0], max: domain[1], now: Number(value) }}
        aria-valuemin={domain[0]} aria-valuemax={domain[1]} aria-valuenow={Number(value)}
        accessibilityState={{ disabled }}
        accessibilityActions={[{name:'increment'},{name:'decrement'}]}
        onAccessibilityAction={event => {
          if (disabled) return;
          const step = (domain[1] - domain[0]) / 100;
          const next = Number(value) + (event.nativeEvent.actionName === 'increment' ? step : -step);
          if (key === 'low') onChange(Math.max(domain[0],Math.min(high,next)),high);
          else onChange(low,Math.min(domain[1],Math.max(low,next)));
        }}
        style={[styles.thumb, dark&&{borderColor:'#B9DAAE'}, { left: fraction(Number(value)) * 100 + '%', opacity: disabled ? 0.45 : 1 }]} />)}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  rangeTouch: { height: 16, paddingTop: 8, paddingLeft: 7, paddingRight: 3 },
  track: { height: 3, borderRadius: 2, backgroundColor: '#EBF6E4' },
  thumb: { position: 'absolute', top: -1.5, marginLeft: -3.5, width: 7, height: 6, borderRadius: 3.5,
    borderWidth: 1, borderColor: '#587849', backgroundColor: '#77946A' },
});
