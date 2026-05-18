from pydantic import BaseModel, Field


class BoundingBox(BaseModel):
    x: float = Field(ge=0)
    y: float = Field(ge=0)
    width: float = Field(ge=0)
    height: float = Field(ge=0)


class Detection(BaseModel):
    label: str
    confidence: float = Field(ge=0, le=1)
    bounding_box: BoundingBox
    track_id: str | None = None
    frame_index: int | None = None
    timestamp_ms: int | None = None


class DetectionResponse(BaseModel):
    source: str
    frame_id: str
    detections: list[Detection]
    message: str
    processed_frames: int = 0
    duration_ms: int = 0
