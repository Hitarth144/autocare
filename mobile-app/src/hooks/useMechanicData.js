import { useCallback, useEffect, useState } from 'react';
import { getInspections, getMyVehicles, getServiceHistory } from '../services/supabaseData';

export function useMechanicData(vehicleId) {
  const [vehicles, setVehicles] = useState([]);
  const [inspections, setInspections] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([getMyVehicles(), getInspections(vehicleId), getServiceHistory(vehicleId)])
      .then(([vehicleRows, inspectionRows, serviceRows]) => {
        if (!active) return;
        setVehicles(vehicleRows);
        setInspections(inspectionRows);
        setServices(serviceRows);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || 'Could not load workshop records.');
          setVehicles([]);
          setInspections([]);
          setServices([]);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [vehicleId, reloadKey]);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);
  return { vehicles, inspections, services, loading, error, refresh };
}
