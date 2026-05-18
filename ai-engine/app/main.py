import shutil
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, File, UploadFile

from common.config import Settings
from detection.schemas import DetectionResponse
from detection.video_detector import VideoDetectionService

settings = Settings()
app = FastAPI(title="SentinelOS AI Engine", version="0.1.0")
video_detection_service = VideoDetectionService(settings)


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "service": "sentinelos-ai-engine",
        "status": "ok",
        "version": "0.1.0",
        "device": settings.inference_device,
    }


@app.post("/api/v1/detect", response_model=DetectionResponse)
def detect_placeholder() -> DetectionResponse:
    return DetectionResponse(
        source="placeholder",
        frame_id="phase-1",
        detections=[],
        message="Detection endpoint ready. Phase 2 will attach YOLO inference.",
        processed_frames=0,
        duration_ms=0,
    )


@app.post("/api/v1/detect/video", response_model=DetectionResponse)
async def detect_video(file: UploadFile = File(...)) -> DetectionResponse:
    suffix = Path(file.filename or "upload.mp4").suffix or ".mp4"
    with NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        shutil.copyfileobj(file.file, temp_file)
        temp_path = Path(temp_file.name)

    try:
        return video_detection_service.detect_video(temp_path, file.filename or "uploaded-video")
    finally:
        temp_path.unlink(missing_ok=True)
