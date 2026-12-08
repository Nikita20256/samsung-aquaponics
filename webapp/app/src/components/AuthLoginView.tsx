import { useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, useWindowDimensions, type TextInputInstance, type ViewInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { BlurTargetView } from 'expo-blur';
import { GlassBackgroundContext } from '../context/GlassBackgroundContext';
import FrostedCardBackdrop from './FrostedCardBackdrop';
import loginIcon from '../../assets/auth/login.svg';
import passwordIcon from '../../assets/auth/password.svg';
import visibilityIcon from '../../assets/auth/light/visibility.svg';
import themeIcon from '../../assets/auth/light/theme.svg';
import greeting from '../../assets/auth/light/greeting.svg';
import description from '../../assets/auth/light/description.svg';
import loginLabel from '../../assets/auth/light/login-label.svg';
import passwordLabel from '../../assets/auth/light/password-label.svg';
import submitLabel from '../../assets/auth/light/submit-label.svg';
import forgotCaption from '../../assets/auth/light/forgot-caption.svg';
import accountCaption from '../../assets/auth/light/account-caption.svg';
import darkAccountCaption from '../../assets/auth/dark/account-caption.svg';
import AuthBackground from './AuthBackground';
import { useAppTheme } from '../context/ThemeContext';
import darkThemeIcon from '../../assets/auth/dark/theme.svg';
import darkGreeting from '../../assets/auth/dark/greeting.svg';
import darkDescription from '../../assets/auth/dark/description.svg';
import darkLoginLabel from '../../assets/auth/dark/login-label.svg';
import darkPasswordLabel from '../../assets/auth/dark/password-label.svg';

type Props = {
  login: string; password: string; busy: boolean;
  error: string | null; message: string | null;
  onLoginChange: (value: string) => void; onPasswordChange: (value: string) => void;
  onSubmit: () => void;
};

/** Figma 2106:375. API and session state remain in AuthScreen. */
export default function AuthLoginView(props: Props) {
  const window = useWindowDimensions();
  const [canvas, setCanvas] = useState({ width: window.width, height: window.height });
  const insets = useSafeAreaInsets();
  const blurTarget = useRef<ViewInstance>(null);
  const passwordInput = useRef<TextInputInstance>(null);
  const [showPassword, setShowPassword] = useState(false);
  const {dark, setDark} = useAppTheme();
  const [focused, setFocused] = useState<'login' | 'password' | null>(null);
  const label = (xml: string, width: number, height: number, maxWidth = width) =>
    <View accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width, height }}>
      <View style={{ width, height, transformOrigin: 'center', transform: [{ scale: Math.min(1, maxWidth / width) }] }}>
        <SvgXml xml={xml} />
      </View>
    </View>;
  return <GlassBackgroundContext.Provider value={blurTarget}><View style={[styles.screen, dark && {backgroundColor:'#0F2917'}]} onLayout={({ nativeEvent: { layout } }) => {
    setCanvas(previous => previous.width === layout.width && previous.height === layout.height
      ? previous : { width: layout.width, height: layout.height });
  }}>
    <BlurTargetView ref={blurTarget} pointerEvents="none" style={StyleSheet.absoluteFill}><AuthBackground {...canvas} dark={dark} /></BlurTargetView>
    <SafeAreaView style={styles.flex} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.page, { paddingTop: Math.max(24, 99 - insets.top) }]}>
          <View style={styles.greeting}>
            <View accessible accessibilityRole="header" accessibilityLabel="С возвращением">
              {label(dark ? darkGreeting : greeting, 207, 36)}
            </View>
            <View accessible accessibilityLabel="Войдите, чтобы быть ближе к своей аквапонике.">
              {label(dark ? darkDescription : description, 320, 36)}
            </View>
          </View>
          <View testID="auth-card" style={styles.card}>
            <FrostedCardBackdrop radius={24} dark={dark} variant="auth" />
            <View style={styles.fields}>
              <View style={styles.field}>
                {label(dark ? darkLoginLabel : loginLabel, 34, 16)}
                <View style={[styles.inputFrame, focused === 'login' && styles.focused]}>
                  <View style={styles.fieldIcon} pointerEvents="none" accessible={false}><SvgXml xml={loginIcon} /></View>
                  <TextInput value={props.login} onChangeText={props.onLoginChange} editable={!props.busy}
                    accessibilityLabel="Логин" placeholder="Ваш логин" placeholderTextColor="#859D87"
                    autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username"
                    returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()}
                    onFocus={() => setFocused('login')} onBlur={() => setFocused(null)} style={styles.input} />
                </View>
              </View>
              <View style={styles.field}>
                {label(dark ? darkPasswordLabel : passwordLabel, 42, 16)}
                <View style={[styles.inputFrame, styles.passwordFrame, focused === 'password' && styles.focused]}>
                  <View style={styles.fieldIcon} pointerEvents="none" accessible={false}><SvgXml xml={passwordIcon} /></View>
                  <TextInput ref={passwordInput} value={props.password} onChangeText={props.onPasswordChange} editable={!props.busy}
                    accessibilityLabel="Пароль" placeholder="Введите пароль" placeholderTextColor="#859D87"
                    autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
                    secureTextEntry={!showPassword} returnKeyType="go" onSubmitEditing={props.onSubmit}
                    onFocus={() => setFocused('password')} onBlur={() => setFocused(null)} style={styles.input} />
                  <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                    accessibilityState={{ checked: showPassword }} onPress={() => setShowPassword(value => !value)}
                    hitSlop={12} style={({ pressed }) => [styles.visibilityButton, pressed && styles.pressed]}>
                    <SvgXml xml={visibilityIcon} />
                  </Pressable>
                </View>
              </View>
            </View>
            <View accessible accessibilityLabel="Забыли пароль?" style={styles.forgotRow}>
              {label(forgotCaption, 90, 18)}
            </View>
            {(props.error || props.message) && <View style={styles.feedback}>
              {props.error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
                style={[styles.feedbackText, dark && styles.darkText]}>{props.error}</Text>}
              {props.message && <Text accessibilityLiveRegion="polite"
                style={[styles.feedbackText, dark && styles.darkText]}>{props.message}</Text>}
            </View>}
            <Pressable accessibilityRole="button" accessibilityLabel="Войти" disabled={props.busy} onPress={props.onSubmit}
              accessibilityState={{ disabled: props.busy, busy: props.busy }}
              style={({ pressed }) => [styles.submit, dark && {backgroundColor:'#2B3F25'}, (pressed || props.busy) && styles.pressed]}>
              {props.busy ? <ActivityIndicator color="#E8F5E2" /> : label(submitLabel, 45, 20)}
            </Pressable>
            <View style={styles.divider} />
            <View accessible accessibilityLabel="Нет аккаунта? Создать аккаунт" style={styles.accountRow}>
              {label(dark ? darkAccountCaption : accountCaption, 296, 20, Math.min(canvas.width, 432) - 88)}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    <Pressable accessibilityRole="button" accessibilityLabel={dark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      onPress={() => setDark(value => !value)} hitSlop={4}
      style={({ pressed }) => [styles.theme, { top: Math.max(44, insets.top + 4), right: Math.max(6, insets.right + 6) }, pressed && styles.pressed]}>
      <SvgXml xml={dark ? darkThemeIcon : themeIcon} />
    </Pressable>
  </View></GlassBackgroundContext.Provider>;
}

const serif = Platform.select({ ios: 'Times New Roman', android: 'serif', default: 'Times New Roman, serif' });
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#D1E0D3' }, flex: { flex: 1 },
  page: { flexGrow: 1, width: '100%', maxWidth: 432, alignSelf: 'center', paddingHorizontal: 24, paddingBottom: 24 },
  greeting: { marginLeft: 4, height: 77, gap: 5 },
  card: { marginTop: 47, minHeight: 382, borderRadius: 24, overflow: 'hidden', backgroundColor: 'transparent', padding: 20, paddingBottom: 24 },
  fields: { gap: 20 }, field: { gap: 8 },
  inputFrame: { flexDirection: 'row', height: 52, alignItems: 'center', gap: 12, paddingLeft: 14, paddingRight: 15,
    borderRadius: 13, borderWidth: 1, borderColor: 'rgba(232,245,226,0.3)', backgroundColor: '#E1FFE6' },
  passwordFrame: { borderColor: '#E8F5E2' },
  focused: { borderColor: '#4D7947' }, fieldIcon: { width: 18, height: 20, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: '100%', padding: 0, color: '#263C2B', fontFamily: serif, fontSize: 14, lineHeight: 20, includeFontPadding: false },
  darkText: { color: '#E8F5E2' }, visibilityButton: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  feedback: { marginTop: 10 }, feedbackText: { color: '#682D22', fontSize: 13, lineHeight: 18 },
  forgotRow: { marginTop: 16, height: 20, alignItems: 'flex-end', justifyContent: 'center' },
  submit: { marginTop: 11, marginLeft: 2, marginRight: -2, height: 52, alignItems: 'center', justifyContent: 'center',
    borderRadius: 14, borderWidth: 1, borderColor: 'rgba(115,146,122,0.2)', backgroundColor: '#8DC77A' },
  pressed: { opacity: 0.7 },
  divider: { height: 1, marginTop: 28.5, marginHorizontal: 2, backgroundColor: 'rgba(176,201,174,0.12)' },
  accountRow: { height: 20, marginTop: 17.5, alignItems: 'center', justifyContent: 'center' },
  theme: { position: 'absolute', width: 42, height: 36, alignItems: 'center', justifyContent: 'center' },
});
