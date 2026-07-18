import cv2
import base64
import time
import threading
from typing import List, Callable, Any
from backend.core.config import settings
from backend.core.logger import logger
from backend.detection.yolo import YoloDetector
from backend.analytics.metrics import AnalyticsEngine
from backend.risk.engine import RiskEngine
from backend.alerts.manager import AlertManager
from backend.heatmap.generator import HeatmapGenerator
from backend.database.connection import execute_query

class VideoStreamService:
    def __init__(self):
        self.source = None
        self.is_running = False
        self.thread = None
        self.listeners: List[Callable[[dict], None]] = []
        self.detector = None
        self.analytics = None
        self.risk_engine = None
        self.alert_manager = None
        self.heatmap_gen = None
        self._lock = threading.RLock()

    def add_listener(self, callback: Callable[[dict], None]):
        with self._lock:
            if callback not in self.listeners:
                self.listeners.append(callback)
                logger.info(f"Added stream listener. Total: {len(self.listeners)}")

    def remove_listener(self, callback: Callable[[dict], None]):
        with self._lock:
            if callback in self.listeners:
                self.listeners.remove(callback)
                logger.info(f"Removed stream listener. Total: {len(self.listeners)}")

    def start_stream(self, source: Any):
        """Starts the background stream processing thread."""
        with self._lock:
            if self.is_running:
                logger.info("Stream already running. Updating source.")
                self.source = source
                return True
                
            self.source = source
            self.is_running = True
            
            # Re-initialize models and trackers on new stream
            self.detector = YoloDetector()
            self.analytics = AnalyticsEngine()
            self.risk_engine = RiskEngine()
            self.alert_manager = AlertManager()
            self.heatmap_gen = HeatmapGenerator()
            
            self.thread = threading.Thread(target=self._processing_loop, daemon=True)
            self.thread.start()
            logger.info(f"Background video thread started for source: {source}")
            return True

    def stop_stream(self):
        """Signals the background thread to terminate."""
        with self._lock:
            if self.is_running:
                self.is_running = False
                logger.info("Stopping stream processing loop...")
                return True
            return False

    def _processing_loop(self):
        # Open source (can be webcam index '0' or file path string)
        source_val = int(self.source) if str(self.source).isdigit() else self.source
        cap = cv2.VideoCapture(source_val)
        
        if not cap.isOpened():
            logger.error(f"Failed to open video source: {self.source}")
            self.is_running = False
            self._broadcast({"error": "Failed to open video source."})
            return

        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_idx = 0
        last_db_log_time = 0
        db_log_interval = 2.0  # Log stats to SQLite history table every 2 seconds
        
        logger.info(f"Successfully opened source. Frame rate: {fps} FPS")

        while self.is_running:
            start_time = time.time()
            ret, frame = cap.read()
            if not ret:
                logger.info("Video source finished or disconnected.")
                self._broadcast({"finished": True})
                break
                
            frame_idx += 1
            
            # Skip frames for CPU speed optimization
            if settings.FRAME_SKIP > 0 and (frame_idx % (settings.FRAME_SKIP + 1) != 1):
                # Sleep briefly to mimic FPS rate and prevent thread locking CPU
                elapsed = time.time() - start_time
                sleep_time = max(0, (1.0 / fps) - elapsed)
                if sleep_time > 0:
                    time.sleep(sleep_time)
                continue

            # Do not downscale input image drastically. It destroys small bounding boxes in crowds.
            # YOLO handles its own internal resizing via imgsz. We'll use the original frame.
            frame_resized = frame
            h, w = frame_resized.shape[:2]

            # 1. Detection + Tracking (ByteTrack)
            tracks = self.detector.track_frame(frame_resized, persist=True)
            
            # Draw bounding boxes on raw frame for display
            display_frame = frame_resized.copy()
            for track in tracks:
                x1, y1, x2, y2 = [int(val) for val in track["bbox"]]
                track_id = track["track_id"]
                cv2.rectangle(display_frame, (x1, y1), (x2, y2), (139, 92, 246), 2)  # Purple brand color
                cv2.putText(display_frame, f"ID: {track_id}", (x1, y1 - 5), 
                            cv2.FONT_HERSHEY_SIMPLEX, 0.4, (255, 255, 255), 1)

            # 2. Analytics Calculation
            metrics = self.analytics.calculate_metrics(tracks, w, h, fps)
            
            # 3. Risk Calculation
            risk_report = self.risk_engine.calculate_risk(metrics)
            reason = self.risk_engine.get_risk_reason(risk_report)
            
            logger.info(f"METRICS: count={metrics['people_count']}, density={metrics['density']}, speed={metrics['avg_speed']}, risk={risk_report['risk_score']}% ({risk_report['risk_level']})")
            
            # 4. Heatmap Generation
            heatmap = self.heatmap_gen.update(tracks, (h, w))
            overlay_frame = self.heatmap_gen.apply_overlay(display_frame, heatmap, alpha=0.4)

            # 5. Alert Triggering
            alert_report = self.alert_manager.check_and_trigger(risk_report, reason)

            # Base64 encode the output frame (containing overlays)
            _, buffer = cv2.imencode('.jpg', overlay_frame)
            base64_frame = base64.b64encode(buffer).decode('utf-8')

            # Build state payload
            payload = {
                "timestamp": datetime_now_iso(),
                "metrics": metrics,
                "risk": risk_report,
                "alert": alert_report,
                "reason": reason,
                "frame": f"data:image/jpeg;base64,{base64_frame}"
            }

            # Broadcast to listening websockets
            self._broadcast(payload)

            # Write statistical snapshots to history database table
            now_ts = time.time()
            if now_ts - last_db_log_time >= db_log_interval:
                try:
                    execute_query(
                        """
                        INSERT INTO history (timestamp, people_count, risk_score, density, avg_speed, congestion_score)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (
                            datetime_now_iso(),
                            metrics["people_count"],
                            risk_report["risk_score"],
                            metrics["density"],
                            metrics["avg_speed"],
                            metrics["congestion_score"]
                        )
                    )
                    last_db_log_time = now_ts
                except Exception as e:
                    logger.error(f"Failed to log metric history to DB: {e}")

            # Frame rate timing control
            elapsed = time.time() - start_time
            sleep_time = max(0, ((settings.FRAME_SKIP + 1) / fps) - elapsed)
            if sleep_time > 0:
                time.sleep(sleep_time)

        cap.release()
        logger.info("Video source capture released.")
        with self._lock:
            if threading.current_thread() == self.thread:
                self.is_running = False

    def _broadcast(self, data: dict):
        """Broadcasts payload to all callback listeners."""
        with self._lock:
            for listener in self.listeners:
                try:
                    listener(data)
                except Exception as e:
                    logger.error(f"Error calling stream listener: {e}")

def datetime_now_iso() -> str:
    from datetime import datetime
    return datetime.now().isoformat()

# Singleton service instance
stream_service = VideoStreamService()
