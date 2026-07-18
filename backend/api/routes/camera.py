from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from backend.services.stream_service import stream_service
from backend.core.logger import logger

router = APIRouter(prefix="/camera", tags=["Camera"])

class StartRequest(BaseModel):
    source: str  # Can be "0" for webcam, or video filepath/RTSP link

@router.post("/start")
def start_camera(payload: StartRequest):
    """Starts crowd risk detection on a camera or webcam stream."""
    logger.info(f"Received request to start camera stream: {payload.source}")
    try:
        success = stream_service.start_stream(payload.source)
        if not success:
            raise HTTPException(status_code=500, detail="Failed to initialize video stream thread.")
        return {"status": "success", "message": f"Stream started on source {payload.source}"}
    except Exception as e:
        logger.error(f"Error starting camera: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/stop")
def stop_camera():
    """Stops the active camera or video stream processing thread."""
    logger.info("Received request to stop video stream.")
    stopped = stream_service.stop_stream()
    if stopped:
        return {"status": "success", "message": "Video stream thread stopped."}
    return {"status": "info", "message": "No active stream thread was running."}

@router.get("/status")
def get_camera_status():
    """Returns the current status of the camera stream."""
    return {
        "is_running": stream_service.is_running,
        "source": stream_service.source
    }
