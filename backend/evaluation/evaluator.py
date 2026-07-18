import os
import cv2
import time
import json
from pathlib import Path
from backend.core.config import settings
from backend.core.logger import logger
from backend.detection.yolo import YoloDetector
from backend.analytics.metrics import AnalyticsEngine
from backend.risk.engine import RiskEngine

class DatasetEvaluator:
    def __init__(self):
        self.detector = YoloDetector()
        self.analytics = AnalyticsEngine()
        self.risk_engine = RiskEngine()
        self.results_dir = os.path.join(settings.BASE_DIR, "evaluation", "results")
        os.makedirs(self.results_dir, exist_ok=True)

    def evaluate_dataset(self, dataset_name: str, max_videos: int = 2):
        """Runs evaluation on a specified dataset (UMN or MOT20)"""
        logger.info(f"Starting evaluation for dataset: {dataset_name}")
        
        # settings.BASE_DIR points to backend/, datasets are in the project root
        base_path = os.path.join(os.path.dirname(settings.BASE_DIR), "datasets", dataset_name)
        if not os.path.exists(base_path):
            raise FileNotFoundError(f"Dataset {dataset_name} not found at {base_path}")

        video_paths = []
        if dataset_name.upper() == "UMN":
            abnormal_dir = os.path.join(base_path, "Abnormal Crowds")
            if os.path.exists(abnormal_dir):
                for f in os.listdir(abnormal_dir):
                    if f.endswith(('.avi', '.mp4')):
                        video_paths.append(os.path.join(abnormal_dir, f))
        elif dataset_name.upper() == "MOT20":
            for root, dirs, files in os.walk(base_path):
                if "img1" in dirs:
                    # MOT dataset format uses image sequences (e.g., 000001.jpg)
                    seq_path = os.path.join(root, "img1", "%06d.jpg")
                    video_paths.append(seq_path)
                for f in files:
                    if f.endswith(('.avi', '.mp4', '.webm')):
                        video_paths.append(os.path.join(root, f))

        if not video_paths:
            raise ValueError(f"No video files found for dataset {dataset_name}")

        # Limit videos to process for speed during demonstration
        video_paths = video_paths[:max_videos]
        
        results = []
        for v_path in video_paths:
            res = self._process_video(v_path)
            results.append(res)

        summary = {
            "dataset": dataset_name,
            "timestamp": time.time(),
            "total_videos_processed": len(results),
            "average_fps": sum(r["fps"] for r in results) / len(results) if results else 0,
            "videos": results
        }

        out_file = os.path.join(self.results_dir, f"{dataset_name.lower()}_benchmark.json")
        with open(out_file, 'w') as f:
            json.dump(summary, f, indent=4)
            
        logger.info(f"Evaluation complete. Results saved to {out_file}")
        return summary

    def _process_video(self, video_path: str):
        cap = cv2.VideoCapture(video_path)
        if not cap.isOpened():
            return {"file": os.path.basename(video_path), "error": "Could not open video"}

        vid_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frame_count = 0
        panic_frames = 0
        max_density = 0.0
        start_time = time.time()

        # Process a maximum of 300 frames per video to keep evaluation fast for demo
        MAX_FRAMES = 300 

        while cap.isOpened() and frame_count < MAX_FRAMES:
            ret, frame = cap.read()
            if not ret:
                break

            # Process every 3rd frame similar to stream_service
            if frame_count % (settings.FRAME_SKIP + 1) != 0:
                frame_count += 1
                continue

            frame_resized = cv2.resize(frame, (settings.RESIZE_WIDTH, settings.RESIZE_HEIGHT))
            h, w = frame_resized.shape[:2]

            tracks = self.detector.track_frame(frame_resized, persist=True)
            metrics = self.analytics.calculate_metrics(tracks, w, h, vid_fps)
            risk_report = self.risk_engine.calculate_risk(metrics)

            if risk_report.get("risk_level") in ["High", "Critical"]:
                panic_frames += 1
                
            if metrics["density"] > max_density:
                max_density = metrics["density"]

            frame_count += 1

        cap.release()
        total_time = time.time() - start_time
        processed_frames = frame_count / (settings.FRAME_SKIP + 1)
        fps = processed_frames / total_time if total_time > 0 else 0

        return {
            "file": os.path.basename(video_path),
            "frames_processed": frame_count,
            "fps": round(fps, 2),
            "max_density": round(max_density, 2),
            "panic_detected": panic_frames > 0,
            "panic_frames": panic_frames
        }

evaluator = DatasetEvaluator()
