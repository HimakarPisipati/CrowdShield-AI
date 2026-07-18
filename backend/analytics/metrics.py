import math
import time
from collections import defaultdict
from backend.core.config import settings

class AnalyticsEngine:
    def __init__(self):
        # Maps track_id -> list of tuples: (x_centroid, y_centroid, timestamp)
        self.trajectories = defaultdict(list)
        self.max_history_len = settings.SPEED_HISTORY_FRAMES * 2  # Keep double history size for buffer
        
    def get_centroid(self, bbox):
        """Calculates the center of a bounding box."""
        x1, y1, x2, y2 = bbox
        return (x1 + x2) / 2.0, (y1 + y2) / 2.0

    def calculate_metrics(self, tracks, frame_width: int, frame_height: int, fps: float = 30.0):
        """
        Calculates all crowd analytics metrics for the current frame.
        """
        current_time = time.time()
        active_ids = set()
        
        # Update trajectories
        for track in tracks:
            track_id = track["track_id"]
            active_ids.add(track_id)
            centroid = self.get_centroid(track["bbox"])
            self.trajectories[track_id].append((centroid[0], centroid[1], current_time))
            
            # Trim history to keep it fast
            if len(self.trajectories[track_id]) > self.max_history_len:
                self.trajectories[track_id].pop(0)
                
        # Clean up dead trajectories (not seen in current tracks)
        dead_ids = set(self.trajectories.keys()) - active_ids
        for dead_id in dead_ids:
            del self.trajectories[dead_id]

        people_count = len(tracks)
        
        # 1. Density Calculation (People per sq m)
        # Use default ROI area if not specified
        roi_area = settings.DEFAULT_ROI_AREA_M2
        density = people_count / roi_area if roi_area > 0 else 0.0
        
        # 2. Average Speed & Movement Direction
        speeds = []
        directions = []
        k = settings.SPEED_HISTORY_FRAMES
        
        for track in tracks:
            track_id = track["track_id"]
            traj = self.trajectories[track_id]
            
            if len(traj) >= 2:
                # Look back k frames or as many as available
                lookback_idx = max(0, len(traj) - k)
                p_current = traj[-1]
                p_old = traj[lookback_idx]
                
                dx = p_current[0] - p_old[0]
                dy = p_current[1] - p_old[1]
                dt = p_current[2] - p_old[2]
                
                if dt > 0:
                    speed = math.sqrt(dx**2 + dy**2) / dt  # pixels per second
                    speeds.append(speed)
                    
                    # Direction angle in radians (-pi to pi)
                    direction = math.atan2(dy, dx)
                    directions.append(direction)
                    
        avg_speed = sum(speeds) / len(speeds) if speeds else 0.0
        
        # 3. Congestion Score
        # Proportion of people whose boxes overlap with each other
        overlap_count = 0
        for i in range(people_count):
            for j in range(i + 1, people_count):
                if self.check_overlap(tracks[i]["bbox"], tracks[j]["bbox"]):
                    overlap_count += 1
                    
        total_possible_pairs = (people_count * (people_count - 1)) / 2.0
        congestion_score = (overlap_count / total_possible_pairs * 100.0) if total_possible_pairs > 0 else 0.0

        # 4. Occupancy Percentage
        # Ratio of total area of bounding boxes to total frame area
        frame_area = frame_width * frame_height
        box_area_sum = 0.0
        for track in tracks:
            x1, y1, x2, y2 = track["bbox"]
            box_area_sum += (x2 - x1) * (y2 - y1)
            
        occupancy_pct = min((box_area_sum / frame_area * 100.0), 100.0) if frame_area > 0 else 0.0
        
        # 5. Movement Flow & Opposing Flow
        opposing_flow_ratio = 0.0
        if len(directions) >= 3:
            # Simple heuristic: find the mean direction vector
            mean_dx = sum(math.cos(d) for d in directions) / len(directions)
            mean_dy = sum(math.sin(d) for d in directions) / len(directions)
            
            opposing_count = 0
            for d in directions:
                # Dot product of unit vectors: cos(theta1)*cos(theta2) + sin(theta1)*sin(theta2)
                dot_product = math.cos(d)*mean_dx + math.sin(d)*mean_dy
                # If dot product is negative, they are moving opposite to the average flow direction
                if dot_product < -0.5:  # ~120 degrees or more angle difference
                    opposing_count += 1
            opposing_flow_ratio = opposing_count / len(directions)

        return {
            "people_count": people_count,
            "density": round(density, 2),
            "avg_speed": round(avg_speed, 2),
            "congestion_score": round(congestion_score, 2),
            "occupancy_percentage": round(occupancy_pct, 2),
            "opposing_flow_ratio": round(opposing_flow_ratio, 2)
        }

    def check_overlap(self, boxA, boxB):
        """Helper to check if two bounding boxes overlap significantly."""
        xA = max(boxA[0], boxB[0])
        yA = max(boxA[1], boxB[1])
        xB = min(boxA[2], boxB[2])
        yB = min(boxA[3], boxB[3])
        
        interArea = max(0, xB - xA) * max(0, yB - yA)
        if interArea == 0:
            return False
            
        boxAArea = (boxA[2] - boxA[0]) * (boxA[3] - boxA[1])
        boxBArea = (boxB[2] - boxB[0]) * (boxB[3] - boxB[1])
        
        iou = interArea / float(boxAArea + boxBArea - interArea)
        return iou > 0.15
