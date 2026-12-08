import { useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';
import deviceHeading from '../../assets/profile/light/device-heading.svg';
import thresholdsHeading from '../../assets/profile/light/thresholds-heading.svg';
import temperatureHeading from '../../assets/profile/light/temperature-heading.svg';
import humidityHeading from '../../assets/profile/light/humidity-heading.svg';
import lightHeading from '../../assets/profile/light/light-heading.svg';
import temperatureIcon from '../../assets/profile/light/temperature-icon.svg';
import humidityIcon from '../../assets/profile/light/humidity-icon.svg';
import lightIcon from '../../assets/profile/light/light-icon.svg';
import saveButton from '../../assets/profile/light/save-notifications-button.svg';
import checkButton from '../../assets/profile/light/test-email-button.svg';
import FrostedCardBackdrop from './FrostedCardBackdrop';
import Art from './ProfileArtwork';
import { ProfileToggle } from './ProfileControls';
import ProfileThresholdCard from './ProfileThresholdCard';
import type { ProfileSettingsModel } from '../hooks/useProfileSettings';
import type { SensorType } from '../api/types';
import * as darkArt from './profileDarkArtwork';
import NotificationSummary from './NotificationSummary';

const metrics: {key:SensorType;label:string;xml:string;darkXml:string;icon:string;domain:readonly[number,number];unit:string}[] = [
  {key:'temperature',label:'Температура',xml:temperatureHeading,darkXml:darkArt.temperatureHeading,icon:temperatureIcon,domain:[-10,50],unit:'°C'},
  {key:'humidity',label:'Влажность',xml:humidityHeading,darkXml:darkArt.humidityHeading,icon:humidityIcon,domain:[0,100],unit:'%'},
  {key:'light',label:'Освещение',xml:lightHeading,darkXml:darkArt.lightHeading,icon:lightIcon,domain:[0,10000],unit:'lx'},
];

export default function NotificationSettingsView({model,scale,dark,onDevices,feedback}: {
  model:ProfileSettingsModel;scale:number;dark:boolean;onDevices:()=>void;feedback:ReactNode;
}) {
  const [page,setPage]=useState(1);
  const currentPage=useRef(1);
  const carousel=useRef<ScrollViewInstance>(null);
  const width=325*scale;
  const sectionGap=12*scale;
  const disabled=model.busy||!model.settings;
  const card=(children:ReactNode,height:number,marginTop=0)=><View testID="profile-card"
    style={{width,minHeight:height*scale,marginTop:marginTop*scale,borderRadius:20*scale,overflow:'hidden'}}>
    <FrostedCardBackdrop radius={20*scale} dark={dark} variant="dashboard" />{children}
  </View>;
  const goTo=(index:number)=>{
    currentPage.current=index;setPage(index);
    carousel.current?.scrollTo({x:index*width,animated:true});
  };
  return <View testID="notifications-sheet" style={{width,paddingBottom:sectionGap}}>
    <View pointerEvents="none" testID="notifications-sheet-backdrop" style={{position:'absolute',left:0,right:0,top:0,bottom:0,
      borderRadius:20*scale,overflow:'hidden'}}><FrostedCardBackdrop variant="sheet" radius={20*scale} dark={dark} /></View>
    {card(<NotificationSummary scale={scale} dark={dark} enabled={model.emailEnabled}
      disabled={disabled} onChange={model.toggleEmail} />,156)}
    {card(<>
      <Art xml={dark?darkArt.deviceHeading:deviceHeading} width={325} height={42} scale={scale} />
      <View style={[styles.optionRow,dark&&{backgroundColor:'#141D13'},{marginHorizontal:12*scale,marginTop:26*scale,height:52*scale,paddingHorizontal:10*scale,gap:6*scale}]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Выбрать установку" onPress={onDevices}
          style={{flex:1,alignSelf:'stretch',justifyContent:'center'}}>
          <Text numberOfLines={2} style={{fontSize:12*scale,fontFamily:serif,color:dark?'#E8F5E2':'#172A18'}}>
            {model.selectedDevice?'Уведомления для устройства «'+model.selectedDevice+'»':'Выберите установку'}
          </Text>
        </Pressable>
        <ProfileToggle label="Уведомления устройства" value={model.deviceEnabled}
          disabled={disabled||!model.selectedDevice} onChange={model.toggleDevice} />
      </View>
    </>,156,12)}
    {card(<>
      <Art xml={dark?darkArt.thresholdsHeading:thresholdsHeading} width={325} height={37} scale={scale} />
      <ScrollView ref={carousel} horizontal pagingEnabled bounces={false} nestedScrollEnabled directionalLockEnabled
        testID="threshold-carousel" showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        decelerationRate="fast" scrollEventThrottle={16}
        style={{width,height:153.212*scale,marginTop:3*scale,flexGrow:0}}
        onLayout={()=>carousel.current?.scrollTo({x:currentPage.current*width,animated:false})}
        onScroll={event=>{
          const index=Math.max(0,Math.min(2,Math.round(event.nativeEvent.contentOffset.x/width)));
          currentPage.current=index;setPage(index);
        }}>
        {metrics.map((metric,index)=><View key={metric.key} aria-hidden={page!==index}
          accessibilityElementsHidden={page!==index} importantForAccessibility={page===index?'auto':'no-hide-descendants'}
          style={{width,height:153.212*scale,alignItems:'center'}}>
          <ProfileThresholdCard label={metric.label} xml={dark?metric.darkXml:metric.xml} icon={metric.icon} domain={metric.domain} unit={metric.unit} dark={dark}
            item={model.thresholds.find(item=>item.sensor_type===metric.key)!} scale={scale}
            disabled={disabled||!model.selectedDevice} onChange={patch=>model.updateThreshold(metric.key,patch)} />
        </View>)}
      </ScrollView>
      <View accessibilityRole="tablist" accessibilityLabel="Пороги датчиков" style={{height:10*scale,
        flexDirection:'row',justifyContent:'center',alignItems:'center',gap:20*scale}}>
        {metrics.map((metric,index)=><Pressable key={metric.key} accessibilityRole="tab" accessibilityLabel={'Порог: '+metric.label}
          aria-selected={page===index} accessibilityState={{selected:page===index}} hitSlop={9}
          onPress={()=>goTo(index)} style={{width:8*scale,height:8*scale,borderRadius:4*scale,borderWidth:scale,
            borderColor:dark?'#91A787':'#275177',backgroundColor:dark?(page===index?'#C5E4A8':'#557344'):(page===index?'#B9EAE2':'#95B1CC')}} />)}
      </View>
    </>,207,12)}
    <View style={{flexDirection:'row',justifyContent:'center',gap:12*scale,marginTop:sectionGap,marginHorizontal:8.5*scale}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Сохранить изменения" disabled={disabled} hitSlop={5}
        onPress={()=>void model.saveNotificationSettings()} style={({pressed})=>[styles.footerButton,
          {width:148*scale,height:30*scale,borderRadius:15*scale,backgroundColor:dark?'#293D27':'#E8F5E2',opacity:disabled?0.5:pressed?0.7:1}]}>
        <Art xml={dark?darkArt.saveButton:saveButton} width={144} height={24.35} scale={scale*1.025} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Проверить почту" hitSlop={5}
        accessibilityHint="Отправить тестовое письмо на подтверждённую почту"
        disabled={model.busy||!model.profile?.email_verified||!model.profile.email}
        onPress={()=>void model.checkEmail()} style={({pressed})=>[styles.footerButton,
          {width:148*scale,height:30*scale,borderRadius:15*scale,backgroundColor:dark?'#B7CDB5':'#778775'},pressed&&{opacity:0.7}]}>
        <Art xml={dark?darkArt.checkButton:checkButton} width={144} height={24.35} scale={scale*1.025} />
      </Pressable>
    </View>
    {feedback}
  </View>;
}
const serif=Platform.select({ios:'Times New Roman',android:'serif',default:'Times New Roman, serif'});
const styles=StyleSheet.create({
  optionRow:{flexDirection:'row',alignItems:'center',borderRadius:12,backgroundColor:'#D7E9CE'},
  footerButton:{alignItems:'center',justifyContent:'center',overflow:'hidden'},
});
