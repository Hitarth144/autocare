import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMyVehicles, getOwnerVehicleSnapshot, markNotificationRead } from '../services/supabaseData';

export function useOwnerData() {
  const { selectedVehicleId, switchVehicle } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [snapshot, setSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const currentVehicleId = selectedVehicleId || vehicles[0]?.id || null;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    (async () => {
      try {
        const rows = await getMyVehicles();
        if (!active) return;
        setVehicles(rows);
        if (!selectedVehicleId && rows[0]) switchVehicle(rows[0].id);
        const id = selectedVehicleId || rows[0]?.id;
        const data = id ? await getOwnerVehicleSnapshot(id) : null;
        if (!active) return;
        setSnapshot(data);
      } catch (loadError) {
        if (!active) return;
        setSnapshot(null);
        setError(loadError.message || 'Could not load vehicle data.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [selectedVehicleId, reloadKey, switchVehicle]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);
  const markRead = useCallback(async (notificationId) => {
    await markNotificationRead(notificationId);
    refresh();
  }, [refresh]);
  const markAllRead = useCallback(async () => {
    const unread = (snapshot?.alerts || []).filter((alert) => alert.isNotification && alert.id && !alert.read);
    for (const alert of unread) await markNotificationRead(alert.id);
    refresh();
  }, [refresh, snapshot?.alerts]);

  return {
    vehicles,
    currentVehicleId,
    vehicle: snapshot?.vehicle || null,
    snapshot,
    loading,
    error,
    refresh,
    switchVehicle,
    markRead,
    markAllRead,
  };
}
