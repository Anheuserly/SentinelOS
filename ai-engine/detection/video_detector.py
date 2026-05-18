import json
import time
import urllib.request
from pathlib import Path

import cv2

from common.config import Settings
from detection.schemas import BoundingBox, Detection, DetectionResponse


class VideoDetectionService:
    def __init__(self, settings: Settings) -> None:
        self.settings = settings

    def detect_video(self, source_path: Path, source_name: str) -> DetectionResponse:
        started = time.perf_counter()
        capture = cv2.VideoCapture(str(source_path))

        if not capture.isOpened():
            return DetectionResponse(
                source=source_name,
                frame_id="unreadable",
                detections=[],
                message="Video could not be opened by OpenCV.",
                processed_frames=0,
                duration_ms=0,
            )

        fps = capture.get(cv2.CAP_PROP_FPS) or 24
        frame_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
        sample_every = max(1, int(fps))
        detections: list[Detection] = []
        processed = 0
        previous_gray = None
        frame_index = 0

        while True:
            ok, frame = capture.read()
            if not ok:
                break

            if frame_index % sample_every != 0:
                frame_index += 1
                continue

            processed += 1
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            detection = self._detect_motion_candidate(gray, previous_gray, frame_index, fps)
            previous_gray = gray

            if detection is not None:
                detections.append(detection)

            frame_index += 1

        capture.release()
        duration_ms = int((time.perf_counter() - started) * 1000)
        response = DetectionResponse(
            source=source_name,
            frame_id=f"video:{frame_count}",
            detections=detections,
            message="Video processed with OpenCV heuristic detector. Attach YOLO model weights to enable model inference.",
            processed_frames=processed,
            duration_ms=duration_ms,
        )
        self._append_log(response)
        self._publish_events(response)
        return response

    def _detect_motion_candidate(self, gray, previous_gray, frame_index: int, fps: float) -> Detection | None:
        height, width = gray.shape[:2]

        if previous_gray is None:
            _, threshold = cv2.threshold(gray, 210, 255, cv2.THRESH_BINARY)
        else:
            delta = cv2.absdiff(previous_gray, gray)
            _, threshold = cv2.threshold(delta, 26, 255, cv2.THRESH_BINARY)

        contours, _ = cv2.findContours(threshold, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        candidates = []
        for contour in contours:
            area = cv2.contourArea(contour)
            if area < 18 or area > width * height * 0.04:
                continue

            x, y, box_width, box_height = cv2.boundingRect(contour)
            aspect = box_width / max(box_height, 1)
            if 0.25 <= aspect <= 4.5:
                candidates.append((area, x, y, box_width, box_height))

        if not candidates:
            return None

        area, x, y, box_width, box_height = max(candidates, key=lambda item: item[0])
        confidence = min(0.92, max(self.settings.detection_confidence, area / 4200))

        return Detection(
            label="drone_candidate",
            confidence=round(confidence, 3),
            bounding_box=BoundingBox(
                x=round(x / width, 4),
                y=round(y / height, 4),
                width=round(box_width / width, 4),
                height=round(box_height / height, 4),
            ),
            track_id=f"trk-{frame_index}",
            frame_index=frame_index,
            timestamp_ms=int((frame_index / fps) * 1000),
        )

    def _append_log(self, response: DetectionResponse) -> None:
        log_path = Path(self.settings.detection_log_path)
        log_path.parent.mkdir(parents=True, exist_ok=True)
        with log_path.open("a", encoding="utf-8") as handle:
            handle.write(response.model_dump_json() + "\n")

    def _publish_events(self, response: DetectionResponse) -> None:
        if not self.settings.backend_events_url:
            return

        for detection in response.detections:
            payload = {
                "source": response.source,
                "frameId": response.frame_id,
                "label": detection.label,
                "confidence": detection.confidence,
                "trackId": detection.track_id or "",
                "sector": "uploaded-video",
                "altitudeM": 0,
                "speedKmh": 0,
                "boundingBox": detection.bounding_box.model_dump(),
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "tags": ["ai-engine", "video-upload"],
            }
            data = json.dumps(payload).encode("utf-8")
            request = urllib.request.Request(
                self.settings.backend_events_url,
                data=data,
                headers={
                    "Content-Type": "application/json",
                    "X-SentinelOS-Event-Key": self.settings.internal_event_api_key,
                },
                method="POST",
            )
            try:
                urllib.request.urlopen(request, timeout=1.5).close()
            except OSError:
                continue
