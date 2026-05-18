CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS operators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'operator',
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cameras (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sector TEXT NOT NULL,
  stream_url TEXT,
  status TEXT NOT NULL DEFAULT 'offline',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS drone_tracks (
  id TEXT PRIMARY KEY,
  risk TEXT NOT NULL,
  sector TEXT NOT NULL,
  altitude_m INTEGER NOT NULL DEFAULT 0,
  speed_kmh INTEGER NOT NULL DEFAULT 0,
  heading TEXT NOT NULL DEFAULT 'unknown',
  confidence NUMERIC(5, 4) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'tracked',
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL,
  frame_id TEXT NOT NULL,
  label TEXT NOT NULL,
  confidence NUMERIC(5, 4) NOT NULL,
  track_id TEXT REFERENCES drone_tracks(id),
  sector TEXT NOT NULL,
  altitude_m INTEGER NOT NULL DEFAULT 0,
  speed_kmh INTEGER NOT NULL DEFAULT 0,
  bbox_x NUMERIC(8, 6) NOT NULL,
  bbox_y NUMERIC(8, 6) NOT NULL,
  bbox_width NUMERIC(8, 6) NOT NULL,
  bbox_height NUMERIC(8, 6) NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  detected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  detection_id UUID REFERENCES detections(id),
  level TEXT NOT NULL,
  title TEXT NOT NULL,
  sector TEXT NOT NULL,
  confidence NUMERIC(5, 4) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  acknowledged_by UUID REFERENCES operators(id),
  acknowledged_at TIMESTAMPTZ,
  acknowledgement_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS incident_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID REFERENCES alerts(id),
  title TEXT NOT NULL,
  severity TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  summary TEXT NOT NULL,
  generated_by TEXT NOT NULL DEFAULT 'ai-agent',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id UUID REFERENCES operators(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_detections_detected_at ON detections(detected_at DESC);
CREATE INDEX IF NOT EXISTS idx_detections_track_id ON detections(track_id);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

INSERT INTO operators (email, display_name, role, password_hash)
VALUES ('operator@sentinelos.local', 'Default Operator', 'admin', 'local-dev-password')
ON CONFLICT (email) DO NOTHING;

INSERT INTO cameras (id, name, sector, status)
VALUES
  ('CAM-01', 'North Perimeter', 'North Perimeter', 'live'),
  ('CAM-02', 'East Tower', 'Sector A-14', 'live'),
  ('CAM-03', 'South Gate', 'South Gate', 'live'),
  ('CAM-04', 'West Perimeter', 'West Perimeter', 'live')
ON CONFLICT (id) DO NOTHING;
