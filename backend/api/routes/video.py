import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException
from backend.core.config import settings
from backend.core.logger import logger

router = APIRouter(prefix="/video", tags=["Video"])

@router.post("/upload")
async def upload_video(file: UploadFile = File(...)):
    """Uploads a local video file and stores it inside datasets folder for processing."""
    logger.info(f"Received video upload request: {file.filename}")
    
    # Verify file extension is a common video type
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".mp4", ".avi", ".mov", ".mkv"]:
        raise HTTPException(status_code=400, detail="Unsupported file format. Please upload MP4, AVI, MOV, or MKV.")

    # Generate local path
    save_path = os.path.join(settings.UPLOAD_DIR, file.filename)
    
    try:
        with open(save_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        logger.info(f"Successfully saved uploaded video to: {save_path}")
        return {
            "status": "success",
            "filename": file.filename,
            "filepath": save_path
        }
    except Exception as e:
        logger.error(f"Error saving uploaded file: {e}")
        raise HTTPException(status_code=500, detail=f"Could not save video file: {e}")
