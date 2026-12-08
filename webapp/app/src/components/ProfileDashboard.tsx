import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  useWindowDimensions, type ViewInstance } from 'react-native';
import { BlurTargetView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import background from '../../assets/sensors/light/background.svg';
import DashboardNavigation, { dashboardNavigationHeight, type DashboardTab } from './DashboardNavigation';
import themeIcon from '../../assets/auth/light/theme.svg';
import profileTab from '../../assets/profile/light/tab-profile.svg';
import notificationsTab from '../../assets/profile/light/tab-notifications.svg';
import contactsHeading from '../../assets/profile/light/contacts-heading.svg';
import securityHeading from '../../assets/profile/light/security-heading.svg';
import currentPasswordLabel from '../../assets/profile/light/current-password-label.svg';
import newPasswordLabel from '../../assets/profile/light/new-password-label.svg';
import confirmPasswordLabel from '../../assets/profile/light/confirm-password-label.svg';
import mailIcon from '../../assets/profile/light/mail-input-icon.svg';
import lockIcon from '../../assets/profile/light/lock-input-icon.svg';
import saveButton from '../../assets/profile/light/save-button.svg';
import avatarDisc from '../../assets/profile/light/avatar-disc.svg';
import FrostedCardBackdrop from './FrostedCardBackdrop';
import LoadingSvgAsset from './LoadingSvgAsset';
import { GlassBackgroundContext } from '../context/GlassBackgroundContext';
import useProfileSettings from '../hooks/useProfileSettings';

import Art from './ProfileArtwork';
import NotificationSettingsView from './NotificationSettingsView';
import { useAppTheme } from '../context/ThemeContext';
import darkBackground from '../../assets/sensors/dark/background.svg';
import darkThemeIcon from '../../assets/auth/dark/theme.svg';
import * as darkArt from './profileDarkArtwork';

export default function ProfileDashboard({ deviceId, onTabPress, onDevices }: {
  deviceId: string | null; onTabPress: (tab: DashboardTab) => void; onDevices: () => void;
}) {
  const model = useProfileSettings(deviceId);
  const window = useWindowDimensions();
  const [size, setSize] = useState({width:window.width,height:window.height});
  const [notifications, setNotifications] = useState(false);
  const {dark, setDark} = useAppTheme();
  const target = useRef<ViewInstance>(null);
  const insets = useSafeAreaInsets();
  const scale = Math.min((size.width || 384) / 384,1.25);
  const left = (size.width - 384 * scale) / 2;
  const headerTop = Math.max(88 * scale,insets.top + 44 * scale);
  const navTop = size.height - Math.max(46 * scale,insets.bottom + 10 * scale) - dashboardNavigationHeight(scale);
  const panelWidth = 325 * scale;
  const identityHeight = 158;
  const identityOffsetY = (identityHeight - 156 * scale) / 2;
  const section = (children: React.ReactNode, minHeight: number, marginTop = 0, fixedHeight?: number) =>
    <View testID="profile-card" style={{ width: panelWidth, minHeight: fixedHeight ?? minHeight * scale,
      height:fixedHeight, marginTop: marginTop * scale,
      borderRadius: 20 * scale, overflow: 'hidden' }}>
      <FrostedCardBackdrop radius={20 * scale} dark={dark} variant="dashboard" />
      {children}
    </View>;
  const action = (label: string, onPress: () => void, disabled = false) => <Pressable
    accessibilityRole="button" disabled={disabled || model.busy} onPress={onPress}
    style={({pressed}) => [styles.action, dark && {backgroundColor:'#293D27'}, {marginTop:8 * scale, minHeight:27 * scale}, pressed && styles.pressed,
      (disabled || model.busy) && {opacity:0.45}]}>
    <Text style={{color:'#E8F5E2',fontSize:12 * scale,fontFamily:serif}}>{label}</Text>
  </Pressable>;
  const input = (label: string, value: string, change: (value:string)=>void, secure = false, autoComplete?: 'current-password' | 'new-password') =>
    <View style={[styles.input, dark && {backgroundColor:'#141D13'}, {height:28 * scale, marginHorizontal:10 * scale, paddingHorizontal:10 * scale,gap:9 * scale}]}>
      <Art xml={secure ? lockIcon : mailIcon} width={secure ? 12 : 15} height={secure ? 16 : 12} scale={scale} />
      <TextInput accessibilityLabel={label} value={value} onChangeText={change} secureTextEntry={secure}
        autoComplete={autoComplete} editable={!model.busy} autoCapitalize="none" autoCorrect={false}
        keyboardType={secure ? 'default' : 'email-address'} placeholder={secure ? '' : 'example@mail.com'}
        placeholderTextColor={dark?'#A4BFA3':'#A2A2A2'} style={[styles.textInput,dark&&{color:'#B9DAAE'},{fontSize:13 * scale}]} />
    </View>;
  const feedback = (model.error || model.notice || model.loadingProfile || model.loadingSettings) && <View style={{width:panelWidth,padding:8 * scale}}>
    {(model.loadingProfile || model.loadingSettings) && <ActivityIndicator size="small" color={dark?'#9DCD7A':'#557E48'} />}
    {model.error && <Text accessibilityRole="alert" style={[styles.error,dark&&{color:'#F2C2B2'}]}>{model.error}</Text>}
    {model.notice && <Text accessibilityLiveRegion="polite" style={[styles.notice,dark&&{color:'#A4BFA3'}]}>{model.notice}</Text>}
    {model.error && (!model.profile || !model.settings) && action('Повторить загрузку',model.reload)}
  </View>;

  return <GlassBackgroundContext.Provider value={target}><View style={styles.screen}
    onLayout={({nativeEvent:{layout}})=>setSize(previous=>previous.width===layout.width&&previous.height===layout.height
      ? previous : {width:layout.width,height:layout.height})}>
    <BlurTargetView ref={target} pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LoadingSvgAsset xml={dark?darkBackground:background} width={384} height={832} centerX={size.width/2} centerY={size.height/2}
        scale={Math.max(size.width/384,size.height/832)} />
    </BlurTargetView>
    <Pressable accessibilityRole="button" accessibilityLabel={dark?'Включить светлую тему':'Включить тёмную тему'}
      onPress={()=>setDark(value=>!value)} hitSlop={6} style={{position:'absolute',left:left+336*scale,
        top:Math.max(44*scale,insets.top+4),width:42,height:36,transformOrigin:'top left',transform:[{scale}]}}>
      <SvgXml xml={dark?darkThemeIcon:themeIcon} />
    </Pressable>
    <View accessibilityRole="tablist" style={{position:'absolute',left:left+30*scale,top:headerTop,
      width:342*scale,flexDirection:'row',justifyContent:'space-between'}}>
      {[false,true].map(value=><Pressable key={String(value)} accessibilityRole="tab"
        accessibilityLabel={value?'Уведомления':'Профиль'} accessibilityState={{selected:notifications===value}}
        aria-selected={notifications===value} onPress={()=>setNotifications(value)}>
        <Art xml={value?(dark?darkArt.notificationsTab:notificationsTab):(dark?darkArt.profileTab:profileTab)} width={value?159:140} height={26} scale={scale} />
        <View style={{position:'absolute',height:scale,left:-3*scale,right:-3*scale,bottom:-2*scale,
          backgroundColor:notifications===value?(dark?'#D0FFB7':'#64A549'):'transparent'}} />
      </Pressable>)}
    </View>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{position:'absolute',
      left,top:headerTop+42*scale,width:384*scale,bottom:size.height-navTop+14*scale}}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{alignItems:'center',paddingBottom:16*scale}}>
        {!notifications ? <>
          {section(<View style={{height:identityHeight}}>
            {model.profile && <>
              <View style={[styles.avatar,{position:'absolute',left:23*scale,top:identityOffsetY+46*scale,width:63*scale,height:63*scale}]}>
                <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                  <SvgXml xml={avatarDisc} width={63*scale} height={63*scale} preserveAspectRatio="none" />
                </View>
                <Text style={{color:dark?'#D8B131':'#DDB640',fontFamily:serif,fontSize:38*scale,lineHeight:52*scale,includeFontPadding:false}}>
                  {model.profile.login.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text numberOfLines={2} style={[styles.identity,dark&&{color:'#B9DAAE'},{position:'absolute',left:90*scale,top:identityOffsetY+33*scale,
                width:224*scale,textAlign:'center',fontSize:24*scale,lineHeight:29*scale}]}>{model.profile.login}</Text>
              <View style={{position:'absolute',left:88*scale,right:20*scale,top:identityOffsetY+95*scale,
                flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5*scale}}>
                <Art xml={dark?darkArt.identityMailIcon:mailIcon} width={15} height={12} scale={1.4*scale} />
                <Text testID="profile-email" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65}
                  style={[styles.identity,dark&&{color:'#B9DAAE'},{flexShrink:1,fontSize:(model.profile.email?22:16)*scale,lineHeight:26*scale}]}>
                  {model.profile.email || 'Почта не указана'}
                </Text>
              </View>
            </>}
          </View>,158,0,identityHeight)}
          {section(<>
            <Art xml={dark?darkArt.contactsHeading:contactsHeading} width={325} height={42} scale={scale} />
            <View style={{height:12*scale}} />
            {input('Почта',model.email,model.setEmail)}
            <Pressable accessibilityRole="button" accessibilityLabel="Сохранить почту" disabled={model.busy||!model.profile}
              onPress={()=>void model.saveEmail()} style={{alignSelf:'flex-start',marginLeft:8*scale,marginTop:20*scale,
                opacity:model.busy?0.5:1}}>
              <Art xml={dark?darkArt.saveEmailButton:saveButton} width={126} height={27} scale={scale} />
            </Pressable>
            {model.pendingEmail && <View style={{padding:10*scale,gap:6*scale}}>
              <Text style={[styles.notice,dark&&{color:'#A4BFA3'}]}>Код из письма</Text>
              <TextInput accessibilityLabel="Код подтверждения почты" keyboardType="number-pad" autoComplete="one-time-code"
                value={model.code} onChangeText={model.setCode} maxLength={6} editable={!model.busy}
                style={[styles.input,dark&&{backgroundColor:'#141D13',color:'#B9DAAE'},{height:32*scale,paddingHorizontal:10*scale}]} />
              {action('Подтвердить почту',()=>void model.confirmEmail(),!model.code.trim())}
            </View>}
          </>,156,16)}
          {section(<>
            <Art xml={dark?darkArt.securityHeading:securityHeading} width={325} height={34} scale={scale} />
            {[
              {xml:dark?darkArt.currentPasswordLabel:currentPasswordLabel,label:'Текущий пароль',value:model.currentPassword,change:model.setCurrentPassword,auto:'current-password' as const},
              {xml:dark?darkArt.newPasswordLabel:newPasswordLabel,label:'Новый пароль',value:model.password,change:model.setPassword,auto:'new-password' as const},
              {xml:dark?darkArt.confirmPasswordLabel:confirmPasswordLabel,label:'Подтвердите пароль',value:model.confirmation,change:model.setConfirmation,auto:'new-password' as const},
            ].map((field,index)=><View key={field.label} style={{marginTop:(index===0?2:1)*scale}}>
              <View style={{marginLeft:21*scale}}><Art xml={field.xml} width={index===2?140:130} height={17} scale={scale} /></View>
              {input(field.label,field.value,field.change,true,field.auto)}
            </View>)}
            <View style={{paddingHorizontal:10*scale,paddingBottom:10*scale}}>
              {action('Изменить пароль',()=>void model.savePassword(),!model.profile)}
            </View>
          </>,218,16)}
          {feedback}
          <Pressable accessibilityRole="button" accessibilityLabel="Выйти из аккаунта" disabled={model.busy}
            onPress={()=>void model.signOut()} style={{width:panelWidth,minHeight:40,justifyContent:'center',alignItems:'center'}}>
            <Text style={[styles.notice,dark&&{color:'#E8F5E2'}]}>Выйти из аккаунта</Text>
          </Pressable>
        </> : <NotificationSettingsView model={model} scale={scale} dark={dark} onDevices={onDevices} feedback={feedback} />}
      </ScrollView>
    </KeyboardAvoidingView>
    <DashboardNavigation activeTab="profile" onTabPress={onTabPress} dark={dark}
      left={left+17*scale} top={navTop} scale={scale} />
  </View></GlassBackgroundContext.Provider>;
}
const serif=Platform.select({ios:'Times New Roman',android:'serif',default:'Times New Roman, serif'});
const styles=StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0D1A0D',overflow:'hidden'},
  avatar:{alignItems:'center',justifyContent:'center'},
  identity:{color:'#35572A',fontFamily:serif},
  input:{flexDirection:'row',alignItems:'center',borderRadius:14,backgroundColor:'#D7E9CE'},
  textInput:{flex:1,minWidth:0,padding:0,height:'100%',fontFamily:serif,color:'#23391E'},
  action:{alignSelf:'flex-start',paddingHorizontal:14,justifyContent:'center',alignItems:'center',borderRadius:16,backgroundColor:'#557E48'},
  notice:{color:'#35572A',fontSize:12,lineHeight:17},
  error:{color:'#7B3027',fontSize:12,lineHeight:17},
  pressed:{opacity:0.65},
});
