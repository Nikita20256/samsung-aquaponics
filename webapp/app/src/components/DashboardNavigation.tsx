import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import sensorsIcon from '../../assets/navigation/sensors.svg';
import controlIcon from '../../assets/navigation/control.svg';
import profileIcon from '../../assets/navigation/profile.svg';
import FrostedCardBackdrop from './FrostedCardBackdrop';

export type DashboardTab = 'sensors' | 'control' | 'profile';
// Height stays at 48 screen points, independently of the page's width scale.
export const dashboardNavigationHeight = (_scale: number) => 48;
const tabs: { id: DashboardTab; label: string; icon: string }[] = [
  {id:'sensors',label:'Датчики',icon:sensorsIcon},
  {id:'control',label:'Управление',icon:controlIcon},
  {id:'profile',label:'Профиль',icon:profileIcon},
];

function SelectionGradient({ width, height }: { width: number; height: number }) {
  // CSS angles start at the top. Project the box onto the 158.2° direction
  // so the gradient keeps the specified angle on wide and narrow screens.
  const angle=158.2*Math.PI/180;
  const dx=Math.sin(angle),dy=-Math.cos(angle);
  const length=Math.abs(width*dx)+Math.abs(height*dy);
  return <Svg pointerEvents="none" aria-hidden width="100%" height="100%"
    viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
    <Defs><LinearGradient id="navigationSelection" gradientUnits="userSpaceOnUse"
      x1={(width-dx*length)/2} y1={(height-dy*length)/2}
      x2={(width+dx*length)/2} y2={(height+dy*length)/2}>
      <Stop offset={0} stopColor="#B2DB90" stopOpacity={0.32} />
      <Stop offset={0.8286} stopColor="#507C3F" stopOpacity={0.28} />
    </LinearGradient></Defs>
    <Rect width={width} height={height} fill="url(#navigationSelection)" />
  </Svg>;
}

/** Shared glass material with compact, contrasting navigation labels. */
export default function DashboardNavigation({ activeTab, onTabPress, left, top, scale, dark = false }: {
  activeTab: DashboardTab; onTabPress: (tab: DashboardTab) => void;
  left: number; top: number; scale: number; dark?: boolean;
}) {
  const height = dashboardNavigationHeight(scale);
  return <View accessibilityRole="tablist" accessibilityLabel="Основная навигация" testID="dashboard-navigation"
    style={[styles.shell,{left,top,width:350*scale,height,borderRadius:height/2},dark&&{borderColor:'transparent'}]}>
    <FrostedCardBackdrop radius={height/2} dark={dark} variant="navigation" />
    <View style={styles.tabs}>{tabs.map(tab=>{
      const selected=activeTab===tab.id;
      const color=dark?'#CEE8BA':'#23391E';
      return <Pressable key={tab.id} accessibilityRole="tab" accessibilityLabel={tab.label}
        accessibilityState={{selected}} aria-selected={selected} onPress={()=>onTabPress(tab.id)}
        style={({pressed})=>[styles.tab,selected&&styles.selected,selected&&dark&&{borderColor:'#B6C6AD'},pressed&&{opacity:0.75}]}>
        {selected&&<SelectionGradient width={(350*scale-14)/3-2} height={height-10} />}
        <View pointerEvents="none" accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <SvgXml xml={tab.icon.replace(/#23391E/g,color)} width={21} height={21} />
        </View>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.15}
          style={[styles.label,{color,textShadowColor:dark?'rgba(0,0,0,0.25)':'rgba(242,250,235,0.8)'},
            selected&&styles.selectedLabel]}>{tab.label}</Text>
      </Pressable>;
    })}</View>
  </View>;
}
const styles=StyleSheet.create({
  shell:{position:'absolute',overflow:'hidden',borderWidth:1,borderColor:'#DBEBD5'},
  tabs:{flex:1,flexDirection:'row',padding:3,gap:3},
  tab:{flex:1,minWidth:0,alignItems:'center',justifyContent:'center',gap:1,
    borderRadius:20.9785,overflow:'hidden',borderWidth:1,borderColor:'transparent'},
  selected:{borderColor:'#557344'},
  label:{fontSize:12,fontWeight:'500',lineHeight:15,textShadowRadius:2,textShadowOffset:{width:0,height:0}},
  selectedLabel:{fontWeight:'700'},
});
