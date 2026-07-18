import json
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from backend.database.connection import fetch_all, execute_query
from backend.core.config import settings
from backend.core.logger import logger

router = APIRouter(prefix="/settings", tags=["Settings"])

class SettingsUpdate(BaseModel):
    confidence_threshold: Optional[float] = Field(None, ge=0.0, le=1.0)
    iou_threshold: Optional[float] = Field(None, ge=0.0, le=1.0)
    risk_threshold: Optional[float] = Field(None, ge=0.0, le=100.0)
    frame_skipping: Optional[int] = Field(None, ge=0)
    roi_coords: Optional[List[List[int]]] = None

@router.get("")
def get_settings():
    """Reads all current settings parameters from database."""
    rows = fetch_all("SELECT key, value FROM settings")
    settings_dict = {row["key"]: row["value"] for row in rows}
    
    # Safely decode json strings where necessary
    if "roi_coords" in settings_dict:
        try:
            settings_dict["roi_coords"] = json.loads(settings_dict["roi_coords"])
        except ValueError:
            settings_dict["roi_coords"] = []
            
    # Cast variables from string
    return {
        "confidence_threshold": float(settings_dict.get("confidence_threshold", 0.25)),
        "iou_threshold": float(settings_dict.get("iou_threshold", 0.45)),
        "risk_threshold": float(settings_dict.get("risk_threshold", 60.0)),
        "frame_skipping": int(settings_dict.get("frame_skipping", 2)),
        "roi_coords": settings_dict.get("roi_coords", [])
    }

@router.post("")
def update_settings(payload: SettingsUpdate):
    """Updates settings variables inside SQLite DB and runtime environment config."""
    logger.info("Received request to update backend settings.")
    try:
        if payload.confidence_threshold is not None:
            execute_query("UPDATE settings SET value = ? WHERE key = 'confidence_threshold'", (str(payload.confidence_threshold),))
            settings.CONFIDENCE_THRESHOLD = payload.confidence_threshold
            
        if payload.iou_threshold is not None:
            execute_query("UPDATE settings SET value = ? WHERE key = 'iou_threshold'", (str(payload.iou_threshold),))
            settings.IOU_THRESHOLD = payload.iou_threshold
            
        if payload.risk_threshold is not None:
            execute_query("UPDATE settings SET value = ? WHERE key = 'risk_threshold'", (str(payload.risk_threshold),))
            settings.RISK_THRESHOLD = payload.risk_threshold
            
        if payload.frame_skipping is not None:
            execute_query("UPDATE settings SET value = ? WHERE key = 'frame_skipping'", (str(payload.frame_skipping),))
            settings.FRAME_SKIP = payload.frame_skipping
            
        if payload.roi_coords is not None:
            roi_str = json.dumps(payload.roi_coords)
            execute_query("UPDATE settings SET value = ? WHERE key = 'roi_coords'", (roi_str,))
            settings.ROI_COORDS = payload.roi_coords

        logger.info("Backend settings updated successfully.")
        return {"status": "success", "message": "Settings updated successfully."}
    except Exception as e:
        logger.error(f"Failed to update settings: {e}")
        raise HTTPException(status_code=500, detail=str(e))
