import { useCallback, useEffect, useRef, useState } from 'react';
import { useSession } from '../context/SessionContext';
import { errorMessage } from '../api/client';
import type { NotificationSettings, Profile, SensorType } from '../api/types';

export type EditableThreshold = { sensor_type: SensorType; min_value: string; max_value: string; is_active: boolean };
const defaults: EditableThreshold[] = [
  { sensor_type: 'temperature', min_value: '15.00', max_value: '35.00', is_active: true },
  { sensor_type: 'humidity', min_value: '30.00', max_value: '90.00', is_active: true },
  { sensor_type: 'light', min_value: '0.00', max_value: '10000.00', is_active: true },
];
export default function useProfileSettings(deviceId: string | null) {
  const { api, signOut } = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [thresholds, setThresholds] = useState(defaults);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [deviceEnabled, setDeviceEnabled] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    setLoadingProfile(true);
    api.profile().then(value => {
      if (active) { setProfile(value); setEmail(value.email ?? ''); }
    }).catch(err => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setLoadingProfile(false); });
    return () => { active = false; };
  }, [api, retry]);
  useEffect(() => {
    let active = true;
    setSettings(null); setLoadingSettings(true);
    api.notifications(deviceId ?? undefined).then(value => {
      if (!active) return;
      setSettings(value); setEmailEnabled(value.settings.email_enabled);
      setDeviceEnabled(value.device?.notifications_enabled ?? false);
      setThresholds(defaults.map(fallback => {
        const saved = value.thresholds.find(item => item.sensor_type === fallback.sensor_type);
        return saved ? { ...saved, min_value: Number(saved.min_value).toFixed(2), max_value: Number(saved.max_value).toFixed(2) } : { ...fallback };
      }));
    }).catch(err => { if (active) setError(errorMessage(err)); })
      .finally(() => { if (active) setLoadingSettings(false); });
    return () => { active = false; };
  }, [api, deviceId, retry]);

  const run = useCallback(async (action: () => Promise<void>, success?: string) => {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError(null); setNotice(null);
    try { await action(); if (mounted.current && success) setNotice(success); }
    catch (err) { if (mounted.current) setError(errorMessage(err)); }
    finally { lock.current = false; if (mounted.current) setBusy(false); }
  }, []);
  const values = () => thresholds.map(item => {
    const min = Number(item.min_value.replace(',', '.'));
    const max = Number(item.max_value.replace(',', '.'));
    if (!item.min_value.trim() || !item.max_value.trim() || !Number.isFinite(min) || !Number.isFinite(max) || min > max)
      throw new Error('Минимум должен быть числом и не превышать максимум.');
    return { ...item, min_value: min, max_value: max };
  });
  const selectedDevice = deviceId ?? settings?.device_id ?? null;
  const saveEmail = () => run(async () => {
    const address = email.trim();
    if (!profile) throw new Error('Сначала загрузите профиль.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw new Error('Введите корректную почту.');
    if (address === profile.email && profile.email_verified) { setNotice('Эта почта уже подтверждена.'); return; }
    if (address === profile.email) await api.resendCode(address);
    else await api.requestEmailChange(address);
    if (mounted.current) { setPendingEmail(address); setCode(''); setNotice('Код отправлен на почту. Введите его ниже.'); }
  });
  const confirmEmail = () => run(async () => {
    if (!pendingEmail || !code.trim()) throw new Error('Введите код из письма.');
    if (pendingEmail === profile?.email) await api.confirmEmail(pendingEmail, code.trim());
    else await api.confirmEmailChange(pendingEmail, code.trim());
    const next = await api.profile();
    if (mounted.current) { setProfile(next); setEmail(next.email ?? ''); setPendingEmail(null); setCode(''); }
  }, 'Почта подтверждена.');
  const savePassword = () => run(async () => {
    if (!currentPassword || password.length < 3) throw new Error('Введите текущий пароль и новый пароль от 3 символов.');
    if (password !== confirmation) throw new Error('Новые пароли не совпадают.');
    await api.changePassword(currentPassword, password);
    if (mounted.current) { setCurrentPassword(''); setPassword(''); setConfirmation(''); }
  }, 'Пароль изменён.');
  const toggleEmail = (enabled: boolean) => setEmailEnabled(enabled);
  const toggleDevice = (enabled: boolean) => setDeviceEnabled(enabled);
  const updateThreshold = (key: SensorType, patch: Partial<EditableThreshold>) => {
    setThresholds(items => items.map(item => item.sensor_type === key ? { ...item, ...patch, sensor_type: key } : item));
  };
  const saveNotificationSettings = () => run(async () => {
    if (!settings) throw new Error('Сначала загрузите настройки.');
    // Validate every range before writing either the channel or device settings.
    const payload = selectedDevice ? values() : null;
    await api.saveNotifications(emailEnabled, settings.settings.notification_interval);
    if (selectedDevice && payload) await api.saveThresholds(selectedDevice, deviceEnabled, payload);
  }, 'Изменения сохранены.');
  const checkEmail = () => run(async () => {
    if (!profile?.email) throw new Error('Сначала укажите почту в профиле.');
    if (!profile.email_verified) throw new Error('Подтвердите почту в профиле.');
    await api.testNotificationEmail();
  }, 'Тестовое письмо отправлено. Проверьте почту.');
  return { profile, settings, email, setEmail: (value: string) => { setEmail(value); setPendingEmail(null); setCode(''); },
    code, setCode, pendingEmail, currentPassword, setCurrentPassword, password, setPassword, confirmation, setConfirmation,
    thresholds, updateThreshold, emailEnabled, deviceEnabled, selectedDevice, loadingProfile, loadingSettings,
    busy, notice, error, saveEmail, confirmEmail, savePassword, toggleEmail, toggleDevice,
    saveNotificationSettings, checkEmail, signOut,
    reload: () => { setError(null); setNotice(null); setRetry(value => value + 1); } };
}
export type ProfileSettingsModel = ReturnType<typeof useProfileSettings>;
