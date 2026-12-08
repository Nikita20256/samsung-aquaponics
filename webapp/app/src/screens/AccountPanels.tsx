import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { errorMessage } from '../api/client';
import type { Device } from '../api/types';
import { Button, Feedback, Field, formStyles as s } from '../components/FormControls';
import { useSession } from '../context/SessionContext';

function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const mounted = useRef(true);
  const locked = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const run = useCallback(async (action: () => Promise<void>, success?: string) => {
    if (locked.current) return;
    locked.current = true; setBusy(true); setError(null); setMessage(null);
    try { await action(); if (mounted.current && success) setMessage(success); }
    catch (err) { if (mounted.current) setError(errorMessage(err)); }
    finally { locked.current = false; if (mounted.current) setBusy(false); }
  }, []);
  return { busy, run, feedback: <Feedback error={error} message={message} /> };
}

export function DevicePanel({ devices, selected, loading, error, onSelect, onReload }: {
  devices: Device[]; selected: string | null; loading: boolean; error: string | null;
  onSelect: (id: string) => void; onReload: () => Promise<void>;
}) {
  const { api } = useSession();
  const [deviceId, setDeviceId] = useState('');
  const [secret, setSecret] = useState('');
  const task = useTask();
  return <>
    <Text style={s.heading}>Мои установки</Text>
    <Feedback error={error} />
    {loading && <ActivityIndicator color="#B6D693" />}
    {!loading && !devices.length && !error && <Text style={s.text}>Привяжите установку по ID и секретному коду, выданным администратором.</Text>}
    {devices.map(device => <Button key={device.device_id} secondary={device.device_id !== selected}
      title={`${device.device_id}${device.device_id === selected ? ' · выбрана' : ''}`} onPress={() => onSelect(device.device_id)} />)}
    <Button secondary title="Обновить список" disabled={loading || task.busy} onPress={() => void onReload()} />
    <View style={s.section}>
      <Text style={s.text}>Добавить установку</Text>
      <Field label="ID устройства" value={deviceId} onChangeText={setDeviceId} editable={!task.busy} />
      <Field label="Секретный код устройства" value={secret} onChangeText={setSecret} secureTextEntry editable={!task.busy} />
      {task.feedback}
      <Button title="Привязать" busy={task.busy} disabled={!deviceId.trim() || !secret}
        onPress={() => void task.run(async () => {
          await api.addDevice(deviceId.trim(), secret); setSecret(''); await onReload(); onSelect(deviceId.trim());
        }, 'Установка привязана.')} />
    </View>
  </>;
}
