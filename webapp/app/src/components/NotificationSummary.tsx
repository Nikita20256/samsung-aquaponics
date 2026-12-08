import {StyleSheet, View} from 'react-native';
import {SvgXml} from 'react-native-svg';
import notificationIcon from '../../assets/profile/light/notification-icon.svg';
import emailIcon from '../../assets/profile/light/email-notification-icon.svg';
import title from '../../assets/profile/light/notifications-title.svg';
import description from '../../assets/profile/light/notifications-description.svg';
import emailLabel from '../../assets/profile/light/email-notifications-label.svg';
import darkTitle from '../../assets/profile/dark/notifications-title.svg';
import darkDescription from '../../assets/profile/dark/notifications-description.svg';
import darkEmailLabel from '../../assets/profile/dark/email-notifications-label.svg';
import Art from './ProfileArtwork';
import {ProfileToggle} from './ProfileControls';

/** Native rows keep the original text outlines aligned and inside the glass. */
export default function NotificationSummary({scale,dark,enabled,disabled,onChange}: {
  scale:number;dark:boolean;enabled:boolean;disabled:boolean;onChange:(value:boolean)=>void;
}) {
  return <View style={{paddingHorizontal:12*scale,paddingTop:12*scale}}>
    <View testID="notification-header" style={[styles.row,{gap:8*scale}]}>
      <View testID="notification-bell" style={styles.fixed}><Art xml={notificationIcon} width={46} height={46} scale={scale} /></View>
      <View style={styles.text}>
        <View testID="notification-title" accessible accessibilityRole="header" accessibilityLabel="Уведомления">
          <Art xml={dark?darkTitle:title} width={124} height={26} scale={scale} />
        </View>
        <View testID="notification-description" accessible accessibilityLabel="Настройте, куда отправлять письма" style={{marginTop:scale}}>
          <SvgXml xml={dark?darkDescription:description} width="100%" height={18*scale} preserveAspectRatio="xMinYMid meet" />
        </View>
      </View>
    </View>
    <View testID="notification-email-row" style={[styles.row,{height:52*scale,marginTop:10*scale,paddingHorizontal:10*scale,
      gap:4*scale,borderRadius:12*scale,backgroundColor:dark?'#141D13':'#D7E9CE'}]}>
      <View style={styles.fixed}><Art xml={emailIcon} width={42} height={42} scale={scale} /></View>
      <View testID="notification-email-label" style={styles.text}>
        <SvgXml xml={dark?darkEmailLabel:emailLabel} width="100%" height={20*scale} preserveAspectRatio="xMinYMid meet" />
      </View>
      <View testID="notification-email-switch" style={[styles.fixed,{marginLeft:4*scale}]}>
        <ProfileToggle label="Письма на почту" value={enabled} disabled={disabled} onChange={onChange} />
      </View>
    </View>
  </View>;
}
const styles=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center'},
  fixed:{flexShrink:0},
  text:{flex:1,minWidth:0},
});
