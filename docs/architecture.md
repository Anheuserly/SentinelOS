# SentinelOS Architecture

## System Overview

SentinelOS is split into independent services so each workload can scale along its natural boundary.

- The frontend renders tactical situational awareness, alert workflows, camera panels, and map layers.
- The backend owns HTTP APIs, WebSocket fan-out, authentication, audit logging, and event processing.
- The AI engine owns frame ingestion, model inference, tracking, anomaly analysis, and threat classification.
- PostgreSQL stores durable events, operators, camera metadata, detections, and reports.
- Redis stores transient state, stream buffers, and low-latency pub/sub channels.

## Data Flow

1. A camera, uploaded video, or future edge device sends frames to the AI engine.
2. The AI engine emits normalized detection events.
3. The backend validates and enriches events, persists them, and broadcasts realtime updates.
4. The frontend subscribes over WebSocket and renders alerts, tracks, and tactical map overlays.

## Module Contracts

- Detection event: object class, confidence, bounding box, source, timestamp, and optional track ID.
- Alert event: severity, title, message, source, detection references, and operator state.
- Track event: unique ID, positions, velocity estimate, heading, and threat score.

