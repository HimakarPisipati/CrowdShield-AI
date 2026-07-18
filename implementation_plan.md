# CrowdShield AI: Backend Architecture & CV Pipeline Design

This document details the backend architecture, Computer Vision pipeline, database schema, mathematical formulations, and step-by-step implementation plan for **CrowdShield AI**. 

---

## User Review Required

> [!IMPORTANT]
> - **Hardware Constraints (CPU-Only)**: The system is designed to run locally on an Intel Core i5-1235U CPU. To maintain real-time frame rates (15-30 FPS), we employ frame skipping, resolution downscaling, and asynchronous API streaming.
> - **No Deep Learning for Analytics/Risk**: All metrics (Average Speed, Congestion, Opposing Flow, Risk Score) are calculated using deterministic rule-based algorithms over the tracking trajectories.
> - **Vite Frontend Integration**: The REST APIs and WebSockets will align with the existing React 19 pages.

---

## Deliverables

### 1. Backend Architecture

CrowdShield AI is designed around a single-process, multi-threaded asynchronous architecture. The **FastAPI** application orchestrates API endpoints and handles database queries asynchronously. The compute-heavy Computer Vision (CV) pipeline runs on a dedicated background execution thread to prevent blocking the async event loop.

```mermaid
graph TD
    Client[React Frontend] <-->|HTTP / WS| FastAPI[FastAPI Web Server]
    FastAPI <-->|Read / Write| SQLite[(SQLite Database)]
    FastAPI -->|Job Queue / Commands| VideoProc[Video Processing Service]
    
    subgraph CV Thread
        VideoProc -->|Frame Capture| Dec[YOLO11n Detector]
        Dec -->|BBoxes| Track[ByteTrack Tracker]
        Track -->|Trajectories| Analytics[Analytics Engine]
        Analytics -->|Metrics| Risk[Risk Engine]
        Risk -->|Risk Score| Alert[Alert Engine]
        Analytics -->|Centers| Heat[Heatmap Generator]
    end

    Risk -->|Live Update| FastAPI
    Alert -->|Notification| FastAPI
    Heat -->|Frame/Base64| FastAPI
```

---

### 2. Folder Structure

The backend will be structured modularly as requested:

```text
backend/
├── api/
│   ├── __init__.py
│   ├── routes/
│   │   ├── camera.py
│   │   ├── video.py
│   │   ├── analytics.py
│   │   ├── settings.py
│   │   └── history.py
│   └── dependencies.py
├── core/
│   ├── __init__.py
│   ├── config.py
│   └── logger.py
├── detection/
│   ├── __init__.py
│   └── yolo.py
├── tracking/
│   ├── __init__.py
│   └── bytetrack.py
├── analytics/
│   ├── __init__.py
│   └── metrics.py
├── risk/
│   ├── __init__.py
│   └── engine.py
├── heatmap/
│   ├── __init__.py
│   └── generator.py
├── alerts/
│   ├── __init__.py
│   └── manager.py
├── database/
│   ├── __init__.py
│   ├── connection.py
│   └── models.py
├── services/
│   ├── __init__.py
│   └── stream_service.py
├── utils/
│   ├── __init__.py
│   └── helpers.py
├── weights/
│   └── yolo11n.pt
├── main.py
├── requirements.txt
└── test_backend.py
```

---

### 3. Class Diagram

```mermaid
classDiagram
    class VideoStreamService {
        +bool is_running
        +str source
        +start_stream()
        +stop_stream()
        -_processing_loop()
    }
    class YoloDetector {
        +YOLO model
        +float conf_threshold
        +detect(frame) List[Detection]
    }
    class ByteTrackTracker {
        +BYTETracker tracker
        +update(detections) List[STrack]
    }
    class AnalyticsEngine {
        +dict trajectories
        +calculate_metrics(tracks, frame_width, frame_height) Metrics
    }
    class RiskEngine {
        +float calculate_risk(Metrics) RiskReport
    }
    class AlertManager {
        +check_and_trigger(RiskReport)
    }
    class HeatmapGenerator {
        +ndarray accumulator
        +update(tracks, shape) ndarray
    }
    
    VideoStreamService --> YoloDetector : uses
    VideoStreamService --> ByteTrackTracker : uses
    VideoStreamService --> AnalyticsEngine : uses
    VideoStreamService --> RiskEngine : uses
    VideoStreamService --> HeatmapGenerator : uses
    RiskEngine --> AlertManager : triggers
```

---

### 4. Sequence Diagram

```mermaid
sequenceDiagram
    participant FE as Frontend (React)
    participant BE as Backend (FastAPI)
    participant VS as VideoStreamService
    participant CV as CV Pipeline (YOLO/ByteTrack)
    participant DB as SQLite DB

    FE->>BE: POST /camera/start {source: 0}
    BE->>VS: start_stream(0)
    VS->>BE: stream started successfully
    BE->>FE: 200 OK
    
    loop Every Frame
        VS->>CV: Process Frame (Resize, Frame Skip)
        CV->>CV: YOLO11n Detection
        CV->>CV: ByteTrack Association
        CV->>CV: Calculate Analytics & Risk
        CV->>CV: Update Heatmap
        alt Risk Level Critical
            CV->>DB: Save Alert
            CV->>BE: Push Live Alert
            BE->>FE: WebSocket: Alert Notification
        end
        CV->>BE: Push Metrics + Base64 Heatmap
        BE->>FE: WebSocket: Live Frame & Dashboard Stats
    end

    FE->>BE: POST /camera/stop
    BE->>VS: stop_stream()
    VS->>BE: stream stopped
    BE->>FE: 200 OK
```

---

### 5. Data Flow Diagram (DFD - Level 1)

```mermaid
graph LR
    Video[Video Source / Webcam] -->|Raw Frames| FrameResize[1. Resize & Skip]
    FrameResize -->|Resized Frame| Detection[2. YOLO11n Inference]
    Detection -->|Detections| Tracking[3. ByteTrack Tracking]
    Tracking -->|Tracks & Trajectories| Analytics[4. Metrics Calculator]
    Tracking -->|Positions| HeatmapProc[5. Heatmap Accumulator]
    Analytics -->|Calculated Metrics| RiskEngine[6. Risk Engine Evaluation]
    RiskEngine -->|High Risk Alert| AlertProc[7. Alert Trigger]
    
    AlertProc -->|Alert Payload| DB[(SQLite Database)]
    Analytics -->|Metrics Payload| FE[Frontend WebSocket Output]
    HeatmapProc -->|Heatmap Overlay| FE
```

---

### 6. API Documentation & Pydantic Schemas

We will define standard endpoints using Pydantic schemas:

```python
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# Request Schemas
class CameraStartRequest(BaseModel):
    source: str  # "0" for webcam, or video file path / RTSP URL

class SettingsUpdateRequest(BaseModel):
    confidence_threshold: float = 0.25
    iou_threshold: float = 0.45
    risk_threshold: float = 60.0
    frame_skipping: int = 2
    roi_coords: Optional[List[List[int]]] = None

# Response Schemas
class HealthResponse(BaseModel):
    status: str
    cpu_usage: float
    ram_usage: float

class AnalyticsHistoryItem(BaseModel):
    id: int
    timestamp: datetime
    people_count: int
    risk_score: float
    avg_speed: float
    congestion_score: float

class AlertItem(BaseModel):
    id: int
    timestamp: datetime
    level: str
    message: str
    reason: str
```

#### API Endpoint Directory
- **`POST /camera/start`**: Begins tracking threads. Returns JSON indicating stream status.
- **`POST /camera/stop`**: Terminates the active thread.
- **`POST /video/upload`**: Accepts video file uploads via multipart form data, saves locally to `datasets/uploads/`, and processes.
- **`GET /analytics`**: Fetches the current live analytics dictionary.
- **`GET /heatmap`**: Returns the current heatmap frame as an image stream or base64.
- **`GET /risk`**: Returns current risk index.
- **`GET /alerts`**: Retrieves system alerts.
- **`GET /history`**: Fetches historic logs for Recharts charts.
- **`POST /settings`**: Modifies confidence thresholds, NMS thresholds, or custom thresholds at runtime.

---

### 7. Database Schema

We will use SQLite to keep the local installation zero-config.

```sql
-- Alerts Table
CREATE TABLE IF NOT EXISTS alerts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    level TEXT NOT NULL,          -- 'Moderate', 'High', 'Critical'
    message TEXT NOT NULL,
    reason TEXT NOT NULL
);

-- Settings Table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- History Logs Table
CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    people_count INTEGER NOT NULL,
    risk_score REAL NOT NULL,
    density REAL NOT NULL,
    avg_speed REAL NOT NULL,
    congestion_score REAL NOT NULL
);

-- System Logs
CREATE TABLE IF NOT EXISTS logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    level TEXT NOT NULL,
    message TEXT NOT NULL
);
```

---

### 8. Analytics Module Formulation

Let $T_i$ represent the trajectory of a tracked person $i$ containing historical coordinates: $T_i = \{(x_{i, t}, y_{i, t}) \dots (x_{i, t-k}, y_{i, t-k})\}$.

1. **People Count ($P_t$)**:
   Total unique active trackers in the current frame:
   $$P_t = |\{\text{Active Tracks in frame } t\}|$$

2. **Crowd Density ($D_t$)**:
   Given a Region of Interest (ROI) with area $A_{roi}$ in square meters:
   $$D_t = \frac{P_t}{A_{roi}} \text{ people/m}^2$$

3. **Average Speed ($S_t$)**:
   Calculated by averaging the displacement of bounding box centroids over the last $k$ frames (e.g., $k=15$ for a 0.5s historical window):
   $$v_{i, t} = \frac{\sqrt{(x_{i, t} - x_{i, t-k})^2 + (y_{i, t} - y_{i, t-k})^2}}{k \times \Delta t} \text{ pixels/sec}$$
   $$S_t = \frac{1}{P_t} \sum_{i=1}^{P_t} v_{i, t}$$

4. **Movement Direction ($\theta_{i, t}$)**:
   Angle of trajectory vector:
   $$\theta_{i, t} = \text{atan2}(y_{i, t} - y_{i, t-k}, x_{i, t} - x_{i, t-k}) \text{ rad}$$

5. **Congestion Score ($C_t$)**:
   Determined by calculating the ratio of pairwise overlaps between person bounding boxes. Let $B_i \cap B_j$ be the overlapping area of bounding boxes for person $i$ and $j$:
   $$C_t = \frac{\sum_{i < j} \mathbb{I}(\text{IntersectionOverUnion}(B_i, B_j) > 0.15)}{P_t(P_t - 1) / 2 + 1} \times 100$$

6. **Occupancy Percentage ($O_t$)**:
   Ratio of cumulative bounding box area to total frame/ROI area:
   $$O_t = \min\left( \frac{\sum_{i=1}^{P_t} \text{Area}(B_i)}{\text{Area}_{\text{total}}} \times 100, 100\right)$$

---

### 9. Risk Calculation Logic

We use a rule-based engine mapping deterministic parameters into a [0, 100] scale:

1. **Density Risk ($R_D$)**:
   $$R_D = \min\left(\frac{D_t}{D_{\text{critical}}} \times 100, 100\right) \quad (\text{where } D_{\text{critical}} \approx 4.0 \text{ people/m}^2)$$
2. **Speed Risk ($R_S$)**:
   Sudden changes in speed or excessively high speeds (panic/stampede conditions):
   $$R_S = \begin{cases} 
      100 & \text{if } S_t > S_{\text{panic}} \\
      100 \times \left(1 - \frac{S_t}{S_{\text{normal}}}\right) & \text{if } S_t < S_{\text{normal}} \text{ and } D_t > D_{\text{threshold}} \\
      0 & \text{otherwise}
   \end{cases}$$
3. **Flow Direction Risk ($R_F$)**:
   Calculated by checking standard deviations of movement directions $\theta_{i, t}$. High directional divergence or opposing flows indicate turbulent dynamics:
   $$R_F = \text{Opposing Flow Ratio} \times 100$$

The final consolidated score is:
$$R_{\text{total}} = w_D R_D + w_S R_S + w_F R_F + w_C C_t$$
Weights: $w_D = 0.40$, $w_S = 0.20$, $w_F = 0.20$, $w_C = 0.20$.

| Risk Score Range | Threat Level | Alert Action |
|---|---|---|
| $0 \le R < 35$ | **Safe** | None |
| $35 \le R < 60$ | **Moderate** | Log to DB |
| $60 \le R < 85$ | **High** | Alert to FE, Sound Buzzer |
| $85 \le R \le 100$ | **Critical** | Critical Alert, Continuous logging |

---

### 10. Heatmap Algorithm

We implement a computationally light heatmap using OpenCV:
- Initialize a single-channel `float32` accumulation canvas $A$ with dimensions matched to the resized video input, filled with zeros.
- For each active tracked center $(x_c, y_c)$:
  - Generate a local 2D Gaussian density patch $G(x, y) = \exp\left(-\frac{(x - x_c)^2 + (y - y_c)^2}{2\sigma^2}\right)$ inside a bounding area.
  - Accumulate this patch onto canvas $A$.
- Apply a temporal decay factor to clear historical positions:
  $$A_t = \lambda A_{t-1} + (1 - \lambda) G_t$$
  *(where decay constant $\lambda \approx 0.95$)*
- Normalize $A_t$ to $[0, 255]$, cast to `uint8`, and apply a colormap:
  $$H_t = \text{cv2.applyColorMap}(A_{t, \text{uint8}}, \text{cv2.COLORMAP_JET})$$
- Overlay the colorized heatmap transparently onto the base video frame using:
  $$\text{Output} = \text{cv2.addWeighted}(F_{\text{original}}, 0.6, H_t, 0.4, 0)$$

---

### 11. YOLO11n & ByteTrack Pipeline

- **YOLO11n Loading**: The pretrained weight `yolo11n.pt` is initialized once using the `ultralytics` package.
- **Inference**: Resized frames ($640 \times 360$ pixels) are passed to YOLO.
- **Detections Filtering**: We filter outputs specifically to class ID `0` (Person).
- **Confidence Threshold**: Set to a configurable default of $0.25$. Detections below this are ignored.
- **NMS**: OpenCV/Ultralytics built-in Non-Maximum Suppression with IOU threshold $0.45$ is applied to group overlapping bounding boxes.
- **ByteTrack Tracker**: Tracks are initialized, matching detections to current trackers using Kalman Filters and IoU matching matrices. Trajectories are maintained in memory using a simple python dictionary keyed by `track_id`.

---

### 12. Dataset Usage & Verification

1. **MOT20 (Multi-Object Tracking Challenge 2020)**:
   - **Usage**: Used strictly for offline evaluation and pipeline tuning. We run our detection and tracking pipeline against the benchmark video sets from MOT20 (specifically targeting dense crowd sequences) to measure and record our multi-object tracking accuracy (MOTA) and tracking ID switches.
2. **UMN Crowd Dataset**:
   - **Usage**: Used to validate our Risk and Alert Engines. The UMN dataset contains videos of crowd panic/abrupt movement sequences (e.g., people walking normally then suddenly running in random directions). We feed these sequences into our analytics pipeline to ensure the system successfully triggers "Critical" alerts when the average velocity climbs above the threshold $S_{\text{panic}}$.

---

### 13. CPU Optimization & Performance Tuning

To target the Intel i5-1235U CPU effectively:
- **Frame Skipping**: Run YOLO detection on every 3rd frame. For skipped frames, update tracking trajectories linearly using the tracker's internal velocity predictions.
- **Resolution Scaling**: Scale inputs down to a maximum width of 640px before processing.
- **Batching & Multithreading**: Read video frames in a fast I/O thread while processing them on a separate compute thread.
- **OpenCV Optimization**: Utilize fast vector-based operations in NumPy rather than nested Python loops for calculations (e.g. Euclidean distances).

---

### 14. Testing Strategy

1. **Unit Tests**: Test isolation of the `AnalyticsEngine` mathematical formulas and `RiskEngine` boundaries using mock coordinates and mock trajectories.
2. **Integration Tests**: Verify database storage, settings modification, and video routing pipelines.
3. **Performance Tests**: Benchmark FPS processing throughput over standard 1080p, 720p, and webcam streams on the target Core i5 processor.
4. **Edge Cases**: Check processing response when zero persons are detected, handling of corrupted input streams, and recovery from sudden camera disconnection.

---

### 15. Complete Implementation Roadmap

```mermaid
gantt
    title CrowdShield AI Implementation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Environment & Base Core
    Setup structures & DB       :2026-07-15, 4d
    section Phase 2: CV Pipeline
    YOLO & ByteTrack Integration:after a1, 6d
    section Phase 3: Analytics & Risk
    Mathematics & Alerts        :after a2, 5d
    section Phase 4: API & Integration
    FastAPI Endpoints & WS      :after a3, 5d
    section Phase 5: Verification
    Unit testing & performance  :after a4, 4d
```

#### Phase 1: Core Scaffolding & DB (Days 1–4)
- **Objective**: Establish folders, configure logs, write configuration file, set up SQLite schemas.
- **Files**: `core/config.py`, `core/logger.py`, `database/connection.py`, `database/models.py`.
- **Expected Output**: A fully initialized DB structure with settings defaults.

#### Phase 2: Detection & Tracking Pipeline (Days 5–10)
- **Objective**: Load YOLO11n, integrate ByteTrack, implement frame scaling/skipping.
- **Files**: `detection/yolo.py`, `tracking/bytetrack.py`, `services/stream_service.py`.
- **Expected Output**: Text logs printing tracked IDs and coordinates.

#### Phase 3: Analytics, Heatmap & Risk Engines (Days 11–15)
- **Objective**: Implement mathematical calculations, overlay heatmap, calculate risk scores.
- **Files**: `analytics/metrics.py`, `risk/engine.py`, `heatmap/generator.py`, `alerts/manager.py`.
- **Expected Output**: Metrics outputs (speed, occupancy) matching trajectory simulations.

#### Phase 4: FastAPI Web Layer (Days 16–20)
- **Objective**: Expose HTTP endpoints, implement WebSockets for live video/heatmap overlays.
- **Files**: `api/routes/*.py`, `main.py`.
- **Expected Output**: Complete API coverage accessible via OpenAPI docs (`/docs`).

#### Phase 5: Verification & Calibration (Days 21–24)
- **Objective**: Performance profiling, CPU tuning, testing edge cases.
- **Files**: `test_backend.py`.
- **Expected Output**: Successful runs on UMN dataset with automatic alarm triggers.

---

## Verification Plan

### Automated Verification
Run the complete integration suite to test the YOLO model and database persistence:
```bash
pytest backend/test_backend.py
```

### Manual Verification
- Launch backend server on local port `8000`.
- Connect React UI to `http://localhost:8000/api/v1`.
- Verify the video upload processes files without crashing, and live webcam metrics appear correctly on the dashboard.
