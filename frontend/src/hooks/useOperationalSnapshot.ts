import { useEffect, useState } from 'react';
import { apiClient, type OperationalSnapshot } from '../services/apiClient';

export const fallbackOperationalSnapshot: OperationalSnapshot = {
  serviceStatus: 'operational',
  activeDrones: 23,
  totalAlerts: 7,
  threatLevel: 'high',
  generatedAt: new Date().toISOString(),
  drones: [
    { id: 'DR-019', risk: 'High', sector: 'Sector A-14', altitudeM: 210, speedKmh: 78, heading: 'NE', confidence: 94, status: 'Active lock' },
    { id: 'DR-023', risk: 'High', sector: 'Sector A-14', altitudeM: 180, speedKmh: 65, heading: 'W', confidence: 88, status: 'Approaching zone' },
    { id: 'DR-007', risk: 'Medium', sector: 'South Gate', altitudeM: 150, speedKmh: 62, heading: 'N', confidence: 76, status: 'Tracked' },
    { id: 'DR-012', risk: 'Low', sector: 'North Perimeter', altitudeM: 120, speedKmh: 45, heading: 'SE', confidence: 71, status: 'Tracked' },
    { id: 'DR-021', risk: 'Low', sector: 'West Perimeter', altitudeM: 198, speedKmh: 32, heading: 'E', confidence: 65, status: 'Verifying' },
  ],
  alerts: [
    { level: 'High Threat', title: 'Unknown Drone Detected', sector: 'Sector A-14', confidence: 94, time: '14:32:21' },
    { level: 'Warning', title: 'Swarm Formation Detected', sector: '3 Objects Approaching', confidence: 82, time: '14:31:45' },
    { level: 'Caution', title: 'Restricted Zone Boundary', sector: 'Drone Entered Zone', confidence: 76, time: '14:30:11' },
    { level: 'Info', title: 'New Drone Detected', sector: 'Sector B-7', confidence: 65, time: '14:28:59' },
  ],
  cameras: [
    { id: 'CAM-01', name: 'North Perimeter', status: 'live', track: 'DR-012' },
    { id: 'CAM-02', name: 'East Tower', status: 'ai_lock', track: 'DR-019' },
    { id: 'CAM-03', name: 'South Gate', status: 'live', track: 'DR-007' },
    { id: 'CAM-04', name: 'West Perimeter', status: 'live', track: 'DR-021' },
  ],
  systemHealth: [
    { label: 'AI Engine', value: 'Online', level: 100 },
    { label: 'Video Streams', value: 'Online', level: 100 },
    { label: 'Database', value: 'Online', level: 100 },
    { label: 'Storage', value: '82%', level: 82 },
    { label: 'GPU Usage', value: '63%', level: 63 },
    { label: 'CPU Usage', value: '48%', level: 48 },
    { label: 'Memory', value: '76%', level: 76 },
    { label: 'Network', value: 'Stable', level: 88 },
  ],
  stats: [
    { label: 'Total Detected', value: '87', trend: 'up' },
    { label: 'Active Drones', value: '23', trend: 'up' },
    { label: 'High Threat', value: '5', trend: 'up' },
    { label: 'Neutralized', value: '2', trend: 'stable' },
  ],
  summary: {
    text: '3 unidentified aerial objects detected. Movement pattern indicates coordinated swarm behavior.',
    threat: 'high',
    confidence: 87,
    eta: '2m 14s',
  },
};

export function useOperationalSnapshot() {
  const [snapshot, setSnapshot] = useState<OperationalSnapshot>(fallbackOperationalSnapshot);
  const [source, setSource] = useState<'api' | 'fallback'>('fallback');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadSnapshot = () => {
      apiClient
        .getOverview()
        .then((nextSnapshot) => {
          if (!isMounted) {
            return;
          }

          setSnapshot(nextSnapshot);
          setSource('api');
          setError(null);
        })
        .catch((nextError: unknown) => {
          if (!isMounted) {
            return;
          }

          setSource('fallback');
          setError(nextError instanceof Error ? nextError.message : 'Overview API unavailable');
        });
    };

    loadSnapshot();
    const timer = window.setInterval(loadSnapshot, 5000);

    return () => {
      isMounted = false;
      window.clearInterval(timer);
    };
  }, []);

  return { snapshot, source, error };
}
