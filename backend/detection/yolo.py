import os
from ultralytics import YOLO
from backend.core.config import settings
from backend.core.logger import logger

class YoloDetector:
    def __init__(self):
        """Initializes the YOLO model from configuration path."""
        logger.info(f"Loading YOLO model from {settings.YOLO_MODEL_PATH}...")
        try:
            self.model = YOLO(settings.YOLO_MODEL_PATH)
            logger.info("YOLO model loaded successfully.")
        except Exception as e:
            logger.critical(f"Failed to load YOLO model: {e}")
            raise e
            
        # Maintain previous frame's detections for tracking
        self.prev_tracks = []
        self.next_track_id = 1

    def track_frame(self, frame, persist: bool = True):
        """
        Runs YOLO detection + custom lightweight centroid tracking on a single frame.
        Filters class to 0 (Person) and uses configured thresholds.
        """
        try:
            # Use predict instead of track to bypass ByteTrack dropping low-confidence boxes.
            results = self.model.predict(
                source=frame,
                conf=settings.CONFIDENCE_THRESHOLD,
                iou=settings.IOU_THRESHOLD,
                imgsz=800,    # Reduced for CPU speedup while keeping accuracy high
                max_det=1000, # Allow up to 1000 people to be detected
                classes=[0],  # Class 0 is Person in COCO dataset
                verbose=False
            )
            
            tracks = []
            if not results or not results[0].boxes:
                self.prev_tracks = []
                return tracks
                
            boxes = results[0].boxes
            current_detections = []
            for box in boxes:
                xyxy = box.xyxy[0].tolist()  # [x1, y1, x2, y2]
                confidence = float(box.conf[0].item())
                current_detections.append({"bbox": xyxy, "confidence": confidence})
                
            # Simple distance-based matching between current and previous frame
            updated_tracks = []
            used_prev_indices = set()
            
            for det in current_detections:
                x1, y1, x2, y2 = det["bbox"]
                cx = (x1 + x2) / 2.0
                cy = (y1 + y2) / 2.0
                
                # Find closest box in prev_tracks
                best_match_idx = -1
                min_dist = float("inf")
                
                for idx, prev in enumerate(self.prev_tracks):
                    if idx in used_prev_indices:
                        continue
                    px1, py1, px2, py2 = prev["bbox"]
                    pcx = (px1 + px2) / 2.0
                    pcy = (py1 + py2) / 2.0
                    
                    dist = ((cx - pcx) ** 2 + (cy - pcy) ** 2) ** 0.5
                    # Max 300 pixels movement distance threshold to prevent track jumping (increased for fast run/1080p)
                    if dist < min_dist and dist < 300.0:
                        min_dist = dist
                        best_match_idx = idx
                        
                if best_match_idx != -1:
                    track_id = self.prev_tracks[best_match_idx]["track_id"]
                    used_prev_indices.add(best_match_idx)
                else:
                    track_id = self.next_track_id
                    self.next_track_id += 1
                    
                updated_tracks.append({
                    "track_id": track_id,
                    "bbox": det["bbox"],
                    "confidence": det["confidence"]
                })
                
            self.prev_tracks = updated_tracks
            return updated_tracks
        except Exception as e:
            logger.error(f"Error during YOLO frame tracking: {e}")
            return []
