from abc import ABC, abstractmethod

from detection.schemas import Detection


class DroneDetector(ABC):
    @abstractmethod
    def detect(self, frame_id: str, frame: object) -> list[Detection]:
        """Return normalized drone detections for a single frame."""

