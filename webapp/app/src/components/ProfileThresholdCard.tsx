import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import stepper from '../../assets/profile/light/field-stepper.svg';
import { ProfileRange, ProfileToggle } from './ProfileControls';
import type { EditableThreshold } from '../hooks/useProfileSettings';
import darkStepper from '../../assets/profile/dark/field-stepper.svg';

type Props = {
  label: string; xml: string; icon: string; domain: readonly [number, number]; unit: string;
  item: EditableThreshold; disabled: boolean; scale: number; dark?: boolean;
  onChange: (patch: Partial<EditableThreshold>) => void;
};

/** Native controls reuse the original artwork, enlarged for the carousel. */
export default function ProfileThresholdCard({ label, xml, icon, domain, unit, item, disabled, scale, dark = false, onChange }: Props) {
  const number = (value: string, fallback: number) => {
    const parsed = Number(value.replace(',', '.'));
    return value.trim() && Number.isFinite(parsed) ? parsed : fallback;
  };
  const low = number(item.min_value, domain[0]), high = number(item.max_value, domain[1]);
  const bump = (key: 'min_value' | 'max_value', direction: number) => {
    const step = unit === 'lx' ? 100 : 1;
    const next = number(item[key], domain[key === 'min_value' ? 0 : 1]) + step * direction;
    const bounded = key === 'min_value' ? Math.min(high, next) : Math.max(low, next);
    onChange({ [key]: Math.max(domain[0], Math.min(domain[1], bounded)).toFixed(2) });
  };
  const field = (key: 'min_value' | 'max_value', left: number) => <View style={[styles.field, dark&&{backgroundColor:'#141D13'}, {left}]}>
    <TextInput accessibilityLabel={label + (key === 'min_value' ? ': минимум' : ': максимум')}
      value={item[key]} editable={!disabled} onChangeText={value => onChange({[key]:value})}
      onBlur={() => {
        const parsed = Number(item[key].replace(',', '.'));
        if (item[key].trim() && Number.isFinite(parsed)) onChange({[key]:parsed.toFixed(2)});
      }}
      keyboardType="numbers-and-punctuation" selectTextOnFocus
      style={[styles.input,dark&&{color:'#B9DAAE'},item[key].length>7&&{fontSize:4.2}]} />
    <Text pointerEvents="none" style={[styles.unit,dark&&{color:'#B9DAAE'}]}>{unit}</Text>
    <View pointerEvents="none" style={styles.stepperArt}><SvgXml xml={dark?darkStepper:stepper} /></View>
    <View style={styles.stepper}>
      {[1,-1].map(direction => <Pressable key={direction} disabled={disabled}
        accessibilityRole="button" accessibilityLabel={(direction === 1 ? 'Увеличить ' : 'Уменьшить ') + label.toLowerCase()
          + (key === 'min_value' ? ': минимум' : ': максимум')}
        onPress={() => bump(key,direction)} style={{flex:1}} />)}
    </View>
  </View>;
  return <View testID={'threshold-card-'+item.sensor_type}
    style={[styles.card,dark&&{backgroundColor:'#141D13'},{width:161.512*scale,height:153.212*scale,borderRadius:11.605*scale}]}>
    <View style={{width:102,height:102,transform:[{scaleX:161.512/102*scale},{scaleY:153.212/102*scale}],transformOrigin:'top left'}}>
      <View pointerEvents="none" accessible={false} style={styles.heading}><SvgXml xml={xml} /></View>
      <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={styles.icon}><SvgXml xml={icon} width={25} height={25} /></View>
      <View style={styles.toggle}><ProfileToggle label={'Порог: '+label} small value={item.is_active}
        disabled={disabled} onChange={value => onChange({is_active:value})} /></View>
      {field('min_value',10)}
      <View style={[styles.separator,dark&&{backgroundColor:'#91A787'}]} />
      {field('max_value',68)}
      <View style={styles.range}><ProfileRange label={label} low={low} high={high} domain={domain} dark={dark}
        disabled={disabled || !item.is_active}
        onChange={(min,max) => onChange({min_value:min.toFixed(2),max_value:max.toFixed(2)})} /></View>
      <Text style={[styles.domain,dark&&{color:'#B9DAAE'},{left:4}]}>{domain[0].toFixed(2)} {unit}</Text>
      <Text style={[styles.domain,dark&&{color:'#B9DAAE'},{right:4}]}>{domain[1].toFixed(2)} {unit}</Text>
    </View>
  </View>;
}
const serif=Platform.select({ios:'Times New Roman',android:'serif',default:'Times New Roman, serif'});
const styles=StyleSheet.create({
  card:{backgroundColor:'#D7E9CE'},
  heading:{position:'absolute',left:0,top:5,width:102,height:25},
  icon:{position:'absolute',left:1,top:10,width:25,height:25},
  toggle:{position:'absolute',right:1,top:13},
  field:{position:'absolute',top:42,width:29,height:17,borderRadius:3,backgroundColor:'#B9EAE2',
    flexDirection:'row',alignItems:'center',paddingLeft:1,gap:0.5,paddingRight:5},
  input:{flex:1,minWidth:0,padding:0,paddingRight:2,textAlign:'right',height:17,fontSize:5,fontFamily:serif,color:'#13291D'},
  unit:{fontSize:5,fontFamily:serif,color:'#13291D'},
  stepperArt:{position:'absolute',right:1,top:5,width:3.60553,height:6.907},
  stepper:{position:'absolute',right:0,top:0,bottom:0,width:5},
  separator:{position:'absolute',left:46,top:49,width:14,height:1,backgroundColor:'#A5B69D'},
  range:{position:'absolute',left:0,right:0,top:70.5},
  domain:{position:'absolute',top:86,fontSize:2.5,color:'#35502D',fontFamily:serif},
});
