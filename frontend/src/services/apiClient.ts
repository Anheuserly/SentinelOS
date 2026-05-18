const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';
const aiEngineUrl = import.meta.env.VITE_AI_ENGINE_URL ?? 'http://localhost:8000';

export interface OperationalSnapshot {
  serviceStatus: string;
  activeDrones: number;
  totalAlerts: number;
  threatLevel: string;
  generatedAt: string;
  drones: DroneSnapshot[];
  alerts: AlertSnapshot[];
  cameras: CameraSnapshot[];
  systemHealth: HealthSnapshot[];
  stats: StatSnapshot[];
  summary: IntelligenceSummary;
}

export interface DroneSnapshot {
  id: string;
  risk: string;
  sector: string;
  altitudeM: number;
  speedKmh: number;
  heading: string;
  confidence: number;
  status: string;
}

export interface AlertSnapshot {
  level: string;
  title: string;
  sector: string;
  confidence: number;
  time: string;
}

export interface CameraSnapshot {
  id: string;
  name: string;
  status: string;
  track: string;
}

export interface HealthSnapshot {
  label: string;
  value: string;
  level: number;
}

export interface StatSnapshot {
  label: string;
  value: string;
  trend: string;
}

export interface IntelligenceSummary {
  text: string;
  threat: string;
  confidence: number;
  eta: string;
}

export interface VideoDetectionResponse {
  source: string;
  frame_id: string;
  detections: Array<{
    label: string;
    confidence: number;
    bounding_box: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
    track_id: string | null;
    frame_index: number | null;
    timestamp_ms: number | null;
  }>;
  message: string;
  processed_frames: number;
  duration_ms: number;
}

export interface LoginResponse {
  token: string;
  operator: string;
  role: string;
}

export const apiClient = {
  async getHealth(): Promise<{ status: string; service: string }> {
    const response = await fetch(`${apiBaseUrl}/health`);

    if (!response.ok) {
      throw new Error(`Health check failed with ${response.status}`);
    }

    return response.json();
  },

  async getOverview(): Promise<OperationalSnapshot> {
    const response = await fetch(`${apiBaseUrl}/api/v1/overview`);

    if (!response.ok) {
      throw new Error(`Overview request failed with ${response.status}`);
    }

    return response.json();
  },

  async detectVideo(file: File): Promise<VideoDetectionResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${aiEngineUrl}/api/v1/detect/video`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`Video detection failed with ${response.status}`);
    }

    return response.json();
  },

  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      throw new Error(`Login failed with ${response.status}`);
    }

    const result = (await response.json()) as LoginResponse;
    localStorage.setItem('sentinelos_token', result.token);
    localStorage.setItem('sentinelos_operator', result.operator);
    localStorage.setItem('sentinelos_role', result.role);
    window.dispatchEvent(new Event('sentinelos:operator-updated'));
    return result;
  },

  async acknowledgeAlert(alertId: string, operatorId: string, note: string): Promise<{ status: string }> {
    const token = localStorage.getItem('sentinelos_token');
    const response = await fetch(`${apiBaseUrl}/api/v1/alerts/${alertId}/acknowledge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : '',
      },
      body: JSON.stringify({ operatorId, note }),
    });

    if (!response.ok) {
      throw new Error(`Alert acknowledgement failed with ${response.status}`);
    }

    return response.json();
  },
};
