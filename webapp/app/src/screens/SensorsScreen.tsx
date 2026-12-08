import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SensorsDashboard, { type DashboardTab } from '../components/SensorsDashboard';
import ControlDashboard from '../components/ControlDashboard';
import ProfileDashboard from '../components/ProfileDashboard';
import useAquaponics from '../hooks/useAquaponics';
import useDemoSensorReadings from '../hooks/useDemoSensorReadings';
import useSmoothSensorReadings from '../hooks/useSmoothSensorReadings';
import { SENSOR_DEMO_ENABLED } from '../config/sensorDemo';
import { FormScroll } from '../components/FormControls';
import type { DeviceMode } from '../types/control';
import { DevicePanel } from './AccountPanels';
import { errorMessage } from '../api/client';
import type { ControlMode, ControlModes } from '../api/types';

const modeLabels: Record<ControlMode, DeviceMode> = { off: 'Выкл', auto: 'Авто', on: 'Вкл' };
const modeValues: Record<DeviceMode, ControlMode> = { Выкл: 'off', Авто: 'auto', Вкл: 'on' };

/** Authenticated landing page; demo readings and mode changes stay local. */
export default function SensorsScreen() {
  const connection = useAquaponics();
  const demo = useDemoSensorReadings(SENSOR_DEMO_ENABLED);
  const [devicesVisible, setDevicesVisible] = useState(false);
  const [tab, setTab] = useState<DashboardTab>('sensors');
  const [commandError, setCommandError] = useState<string | null>(null);
  const [demoControl, setDemoControl] = useState<{ modes: ControlModes; switches: number }>({
    modes: { light: 'auto', aeration: 'auto' }, switches: 0,
  });
  const { sensors, modes } = connection;
  const hasReadings = !!sensors?.lastSeen;
  const targetReadings = useMemo(() => demo ?? {
    humidity: hasReadings ? sensors!.humidity : null,
    temperature: hasReadings ? sensors!.temperature : null,
    light: hasReadings ? sensors!.light : null,
    water: hasReadings ? sensors!.water : null,
    range: connection.range,
  }, [demo, hasReadings, sensors, connection.range]);
  const displayed = useSmoothSensorReadings(targetReadings);
  const visibleModes = SENSOR_DEMO_ENABLED ? demoControl.modes : modes;
  const disabled = !SENSOR_DEMO_ENABLED && (!connection.connected || !sensors?.online || !!connection.error || !!connection.pending || !modes);
  const changeMode = async (target: 'light' | 'aeration', value: DeviceMode) => {
    setCommandError(null);
    if (SENSOR_DEMO_ENABLED) {
      const nextMode = modeValues[value];
      setDemoControl(previous => ({
        modes: { ...previous.modes, [target]: nextMode },
        switches: previous.switches + (target === 'light' && previous.modes.light === 'off' && nextMode !== 'off' ? 1 : 0),
      }));
      return;
    }
    try { await connection.setMode(target, modeValues[value]); }
    catch (error) { setCommandError(errorMessage(error)); }
  };
  const navigate = (tab: DashboardTab) => {
    setCommandError(null);
    setDevicesVisible(false); setTab(tab);
  };
  return <View style={styles.root}>
    {tab === 'sensors' ? <SensorsDashboard
      {...displayed}
      activeTab="sensors"
      onTabPress={navigate} />
      : tab === 'control' ? <ControlDashboard light={displayed.light} switches={SENSOR_DEMO_ENABLED ? demoControl.switches : hasReadings ? sensors!.lightSwitches : null}
        lightMode={visibleModes ? modeLabels[visibleModes.light] : null} airMode={visibleModes ? modeLabels[visibleModes.aeration] : null}
        online={SENSOR_DEMO_ENABLED || !!sensors?.online} disabled={disabled}
        pending={!SENSOR_DEMO_ENABLED && !!connection.pending} error={commandError}
        onModeChange={(target, mode) => void changeMode(target, mode)} onTabPress={navigate} />
      : <ProfileDashboard deviceId={connection.deviceId} onTabPress={navigate} onDevices={() => setDevicesVisible(true)} />}
    <Modal visible={devicesVisible} transparent animationType="slide" onRequestClose={() => setDevicesVisible(false)}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.panel} accessibilityViewIsModal>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрыть окно"
            onPress={() => setDevicesVisible(false)} style={styles.close}>
            <Text style={styles.closeText}>Закрыть</Text>
          </Pressable>
          <FormScroll>
            {devicesVisible && <DevicePanel devices={connection.devices} selected={connection.deviceId}
              loading={connection.devicesLoading} error={connection.deviceError} onReload={connection.refreshDevices}
              onSelect={id => { connection.selectDevice(id); setDevicesVisible(false); }} />}
          </FormScroll>
        </SafeAreaView>
      </View>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.55)' },
  panel: { width: '100%', maxWidth: 480, height: '92%', borderRadius: 22, overflow: 'hidden',
    borderWidth: 1, borderColor: '#42633A', backgroundColor: '#172917' },
  close: { alignSelf: 'flex-end', minHeight: 44, padding: 16 }, closeText: { color: '#E8F5E2', fontSize: 15 },
});
