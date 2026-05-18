# AI Engine

The AI engine owns drone detection, object tracking, prediction, training utilities, and realtime inference. The Phase 1 API defines the service contract while Phase 2 will add uploaded video processing and YOLO inference.

## Modules

- `app`: FastAPI service layer.
- `detection`: Drone detector interface and YOLO implementation.
- `tracking`: Multi-object tracking and identity assignment.
- `prediction`: Velocity, path, and threat prediction.
- `training`: Dataset preparation and model training scripts.
- `inference`: Realtime pipeline orchestration.
- `common`: Shared schemas and configuration.

## Local MVP

The default Docker image installs the lightweight OpenCV detection MVP. To add YOLO/PyTorch model inference later, install `requirements-ml.txt` in a GPU-ready environment.
