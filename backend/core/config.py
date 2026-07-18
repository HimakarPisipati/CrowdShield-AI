import os

class Settings:
    PROJECT_NAME: str = "CrowdShield AI"
    API_V1_STR: str = "/api/v1"
    
    # Paths
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    WEIGHTS_DIR: str = os.path.join(BASE_DIR, "weights")
    YOLO_MODEL_PATH: str = os.path.join(WEIGHTS_DIR, "yolo11s.pt")
    DATABASE_PATH: str = os.path.join(BASE_DIR, "crowdshield.db")
    UPLOAD_DIR: str = os.path.join(BASE_DIR, "datasets", "uploads")
    
    # CV Configuration
    CONFIDENCE_THRESHOLD: float = 0.10
    IOU_THRESHOLD: float = 0.75
    FRAME_SKIP: int = 2  # Process every 3rd frame (10 FPS on CPU) for smooth playback
    RESIZE_WIDTH: int = 640
    RESIZE_HEIGHT: int = 360
    
    # Analytics Configuration
    ROI_COORDS: list = []  # Empty list defaults to whole frame
    DEFAULT_ROI_AREA_M2: float = 15.0  # Slightly smaller assumed area for higher density sensitivity
    SPEED_HISTORY_FRAMES: int = 15  # Half-second window at 30 FPS
    
    # Risk Config
    RISK_THRESHOLD: float = 60.0
    CRITICAL_DENSITY: float = 2.0  # Lowered to 2.0 people/m^2 to align with stampede risk thresholds
    PANIC_SPEED: float = 40.0  # pixels per second (adjusted for far away perspective)
    NORMAL_SPEED: float = 15.0   # normal walking speed (adjusted for far away perspective)

settings = Settings()

# Ensure weights and upload directories exist
os.makedirs(settings.WEIGHTS_DIR, exist_ok=True)
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
