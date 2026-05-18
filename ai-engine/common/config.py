from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    model_path: str = Field(default="models/yolo11-drone.pt", alias="MODEL_PATH")
    inference_device: str = Field(default="auto", alias="INFERENCE_DEVICE")
    detection_confidence: float = Field(default=0.45, alias="DETECTION_CONFIDENCE")
    detection_log_path: str = Field(default="logs/detections.jsonl", alias="DETECTION_LOG_PATH")
    backend_events_url: str = Field(default="", alias="BACKEND_EVENTS_URL")
    internal_event_api_key: str = Field(default="sentinelos-local-events", alias="INTERNAL_EVENT_API_KEY")
