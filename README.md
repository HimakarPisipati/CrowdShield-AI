<div align="center">
  <!-- <img src="docs/logo.png" alt="CrowdShield AI Logo" width="200"/> -->
  
  # 🛡️ CrowdShield AI
  
  **AI-Based Crowd Risk Detection and Early Alert System Using Computer Vision**

  [![Python](https://img.shields.io/badge/Python-3.9+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
  [![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
  [![OpenCV](https://img.shields.io/badge/OpenCV-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](https://opencv.org/)
  [![YOLO](https://img.shields.io/badge/YOLO11n-FF4F00?style=for-the-badge&logo=yolo&logoColor=white)](https://ultralytics.com/)
  [![ByteTrack](https://img.shields.io/badge/ByteTrack-Tracking-blue?style=for-the-badge)](#)
  [![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](https://opensource.org/licenses/MIT)
  [![GitHub stars](https://img.shields.io/github/stars/himakarpisipati/crowdshield-ai?style=for-the-badge)](https://github.com/himakarpisipati/crowdshield-ai/stargazers)

  <p align="center">
    <strong>Currently available for Local Deployment only.</strong>
  </p>
</div>

---

## 📖 Table of Contents
- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Solution](#-solution)
- [Features](#-features)
- [Demo & Screenshots](#-screenshots)
- [Technology Stack](#-technology-stack)
- [System Architecture](#-system-architecture)
- [Downloading Required Datasets](#-downloading-required-datasets)
- [Installation](#-installation)
- [Environment Variables](#-environment-variables)
- [Usage](#-usage)
- [API Documentation](#-api-documentation)
- [Performance Optimizations](#-performance-optimizations)
- [Testing](#-testing)
- [Project Workflow](#-project-workflow)
- [Database Schema](#-database-schema)
- [Future Enhancements](#-future-enhancements)
- [Acknowledgments](#-acknowledgements)

---

## 🎯 Overview
**CrowdShield AI** is a lightweight Computer Vision system designed to detect people from live cameras or uploaded videos using **YOLO11n** and **ByteTrack**. The system acts as an intelligent safety measure to monitor high-density areas, preventing potential stampedes and overcrowding incidents through early risk alerts. 

Designed specifically to run efficiently **locally on CPUs**, it does not require expensive cloud deployments or GPU training, making it highly accessible for real-time safety monitoring.

---

## 🚨 Problem Statement
In crowded public spaces (festivals, transit hubs, stadiums), sudden localized overcrowding can quickly escalate into fatal stampedes or crowd crushes. Traditional surveillance systems are entirely reactive, requiring human operators to constantly monitor screens. There is a critical need for an automated, AI-driven system capable of predicting crowd risk *before* an incident occurs.

---

## 💡 Solution
CrowdShield AI actively analyzes video feeds to calculate crowd density, speed, and congestion. By unifying these metrics into a real-time **Risk Score**, the system generates automated warnings (Safe, Moderate, High, Critical) and plots spatial heatmaps, allowing security personnel to proactively disperse crowds before they reach dangerous levels.

---

## ✨ Features
- 🎥 **Live Webcam Monitoring:** Instantly process local video feeds.
- 📤 **Video Upload:** Analyze pre-recorded CCTV or drone footage.
- 👁️ **YOLO11 Detection:** State-of-the-art accuracy in detecting individuals.
- 🔗 **ByteTrack Tracking:** Robust ID assignment for analyzing movement vectors.
- 👥 **Crowd Counting:** Accurate, real-time population tallies.
- 📈 **Density Estimation:** Calculation of spatial crowding within the frame.
- 🗺️ **Heatmaps:** Visual spatial accumulation highlighting dwell times.
- 📊 **Crowd Analytics:** Deep insights into average speeds and congestion indexes.
- ⚠️ **Risk Detection:** Multi-variable calculation triggering automated alerts.
- 💻 **Modern Dashboard:** A sleek React/Tailwind frontend for seamless operation.

---

## 📸 Screenshots & Demo

### Live Demo
<!-- ![Demo GIF](docs/demo.gif) -->
*(Demo GIF Placeholder: Watch the system in action here)*

<details>
<summary>Click to view Application Screenshots</summary>

### Landing Page
<!-- ![Landing Page](docs/landing.png) -->

### Dashboard
<!-- ![Dashboard](docs/dashboard.png) -->

### Live Camera
<!-- ![Live Camera](docs/live_camera.png) -->

### Video Upload
<!-- ![Video Upload](docs/video_upload.png) -->

### Analytics
<!-- ![Analytics](docs/analytics.png) -->

### Heatmap
<!-- ![Heatmap](docs/heatmap.png) -->

### Alerts
<!-- ![Alerts](docs/alerts.png) -->

### Settings & History
<!-- ![Settings](docs/settings.png) -->
</details>

---

## 🛠️ Technology Stack

| Category | Technologies |
|----------|-------------|
| **Frontend** | React, TypeScript, Vite, TailwindCSS, Recharts, Lucide React |
| **Backend** | Python, FastAPI, WebSockets |
| **AI Models** | YOLO11n (Ultralytics), ByteTrack |
| **Computer Vision** | OpenCV, NumPy |
| **Database** | SQLite (Embedded) |
| **Development** | Uvicorn, ESLint, PostCSS |

---

## 🏗️ System Architecture

```mermaid
graph TD
    subgraph Frontend [React Frontend]
        UI[Dashboard UI]
        WS_C[WebSocket Client]
        HTTP_C[Axios Client]
    end

    subgraph Backend [FastAPI Backend]
        API[REST API Routes]
        WS_S[WebSocket Manager]
        DB[(SQLite DB)]
        
        subgraph Vision_Pipeline [Video Processing Thread]
            CV[OpenCV Capture]
            YOLO[YOLO11n Detector]
            BT[ByteTrack Tracker]
            AE[Analytics Engine]
            RE[Risk Engine]
            HM[Heatmap Generator]
        end
    end

    UI <--> HTTP_C
    UI <--> WS_C
    
    HTTP_C -- REST --> API
    WS_C -- Real-time Data --> WS_S
    
    API --> Vision_Pipeline
    API --> DB
    
    CV --> YOLO
    YOLO --> BT
    BT --> AE
    BT --> HM
    AE --> RE
    
    RE --> WS_S
    HM --> WS_S
    RE --> DB
```

---

## 📂 Folder Structure
```text
CrowdShield-AI/
├── backend/
│   ├── api/             # FastAPI routers
│   ├── analytics/       # Velocity & metric calculations
│   ├── detection/       # YOLO & ByteTrack wrappers
│   ├── risk/            # Risk score logic
│   ├── services/        # Threaded video streaming
│   ├── models/          # Downloaded AI Weights (ignored via git)
│   ├── main.py          # Backend entry point
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Dashboard routes
│   │   ├── lib/         # API & utilities
│   │   └── App.tsx
│   ├── package.json
│   └── tailwind.config.js
├── datasets/            # Video datasets (ignored via git)
├── docs/                # Screenshots and diagrams
├── .gitignore
├── LICENSE
└── README.md
```

---

## 📥 Downloading Required Datasets

**IMPORTANT: Datasets and model weights are NOT included in this repository due to size constraints. They are excluded via `.gitignore`. You must download them manually to run the system on recorded footage.**

### Step 1: Download MOT20 Dataset
MOT20 is a benchmark dataset for multiple object tracking in highly crowded scenes.
1. Visit the [MOTChallenge Official Website](https://motchallenge.net/data/MOT20/).
2. Download the dataset zip file.
3. Extract the contents into `datasets/MOT20/`.

### Step 2: Download UMN Crowd Dataset
The UMN dataset features panic and escape scenarios for anomaly detection.
1. Visit the [UMN Dataset Website](http://mha.cs.umn.edu/Movies/Crowd-Activity-All.avi).
2. Download the video files.
3. Place them in `datasets/UMN/`.

### Step 3: Download YOLO11n Weights
The system uses the nano version of YOLO11 for maximum CPU speed.
1. Download `yolo11n.pt` directly from [Ultralytics Releases](https://github.com/ultralytics/assets/releases).
2. Place the file inside `backend/models/`.

### Final Expected Directory Structure (Local Only):
```text
datasets/
├── MOT20/
│   ├── train/
│   └── test/
├── UMN/
│   └── crowd_activity.avi
backend/
└── models/
    └── yolo11n.pt
```

---

## ⚙️ Installation

### 1. Clone Repository
```bash
git clone https://github.com/himakarpisipati/crowdshield-ai.git
cd crowdshield-ai
```

### 2. Backend Installation (Python Virtual Environment)
```bash
cd backend
python -m venv venv

# Activate Environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Frontend Installation (Node Modules)
```bash
cd ../frontend
npm install
```

---

## 🔐 Environment Variables

Create `.env` files if you wish to override default ports.

**Backend `.env` (Optional):**
```env
# Controls how many frames to skip for CPU optimization (Default: 2)
FRAME_SKIP=2
# Risk threshold percentage to trigger Critical alerts (Default: 80)
CRITICAL_THRESHOLD=80
```

**Frontend `.env` (Optional):**
```env
# URL for the FastAPI Backend (Default is localhost:8000)
VITE_API_URL=http://localhost:8000
```

---

## 🚀 Running the Project

1. **Start Backend:**
   ```bash
   cd backend
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

2. **Start Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Open Browser:** Navigate to `http://localhost:5173`

---

## 💻 Usage
- **Start Camera:** Navigate to "Live Camera" in the sidebar and click Start to process webcam `0`.
- **Upload Video:** Navigate to "Video Upload", enter the absolute path to your dataset file (e.g., `../datasets/MOT20/video.mp4`), and click Upload.
- **View Heatmap:** Switch to the Heatmap tab while a stream is active to view live spatial accumulation.
- **Monitor Analytics:** Use the Dashboard and Analytics tabs to view real-time charts powered by Recharts.

---

## 🔌 API Documentation

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/camera/status` | Returns whether the camera processing thread is currently active. |
| `POST` | `/camera/start` | Initializes YOLO and starts processing the requested video source. |
| `POST` | `/camera/stop` | Terminates the background video processing thread. |
| `WS` | `/stream` | WebSocket endpoint streaming base64 frames, metrics, and risk scores. |
| `GET` | `/analytics/metrics/live` | Fetches the most recent crowd statistics. |
| `GET` | `/analytics/metrics/history`| Retrieves historical data points for chart rendering. |
| `GET` | `/alerts/active` | Retrieves current active alerts from the risk engine. |

---

## ⚡ Performance Optimizations
- **Frame Skipping:** The backend processes 1 out of every 3 frames (`FRAME_SKIP=2`) to maintain real-time performance on standard CPUs without lag.
- **CPU Optimization:** YOLO11n (Nano) is selected specifically for its tiny parameter size and fast CPU inference.
- **OpenCV Optimization:** Frames are captured in their native resolution and processed without heavy pre-scaling, preserving small bounding boxes in dense crowds.
- **ByteTrack Optimization:** Tracking is linked directly to YOLO outputs, preventing the need for secondary feature-extraction networks.

---

## 🧪 Testing

The project is structured to support rigorous testing standards:
- **Unit Testing:** Validating Risk Engine threshold logic and Analytics Engine calculations.
- **Integration Testing:** Ensuring WebSocket broadcasting successfully pairs with React state updates.
- **Performance Testing:** Monitoring CPU core temperatures and RAM utilization during prolonged stream inference.

---

## 🔄 Project Workflow

```mermaid
flowchart LR
    A[Video Source] --> B(OpenCV Capture)
    B --> C{Frame Skip?}
    C -- Yes --> D[Drop Frame]
    C -- No --> E[YOLO11n Detection]
    
    E --> F[ByteTrack IDs]
    F --> G[Analytics Engine]
    F --> H[Heatmap Generator]
    
    G --> I[Risk Engine]
    I --> J{Risk > Threshold?}
    J -- Yes --> K[Trigger Alert]
    J -- No --> L[Safe State]
    
    K --> M[WebSocket Broadcast]
    L --> M
    H --> M
    
    M --> N[React Dashboard UI]
    M --> O[(SQLite History)]
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    HISTORY {
        int id PK
        datetime timestamp
        int people_count
        float risk_score
        float density
        float avg_speed
        float congestion_score
    }
    
    ALERTS {
        int id PK
        datetime timestamp
        string risk_level
        string reason
        boolean resolved
    }
```

---

## 🔮 Future Enhancements
- [ ] **Multiple Cameras:** Support for concurrent multi-threaded camera processing.
- [ ] **IP Camera/RTSP:** Direct integration with CCTV IP network streams.
- [ ] **Cloud Deployment:** Dockerization for AWS/GCP cloud hosting.
- [ ] **Email & SMS Alerts:** Integration with Twilio and SendGrid for physical security teams.
- [ ] **AI Prediction:** LSTM-based forecasting to predict crowd density 5 minutes into the future.

---

## 🤝 Contributing
Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.
1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📜 License
Distributed under the **MIT License**. See `LICENSE` for more information. *(Note: Ultralytics YOLO dependencies are AGPL-3.0).*

---

## 👤 Author
**Himakar Pisipati**
- GitHub: [@himakarpisipati](https://github.com/himakarpisipati)
- LinkedIn: [Himakar Pisipati](https://linkedin.com/in/pisipatihimakar)

---

## 🙏 Acknowledgements
- [Ultralytics (YOLO11)](https://ultralytics.com/)
- [ByteTrack](https://github.com/ifzhang/ByteTrack)
- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://reactjs.org/)
- [TailwindCSS](https://tailwindcss.com/)
- [MOT20 Dataset](https://motchallenge.net/data/MOT20/)
- [UMN Crowd Dataset](http://mha.cs.umn.edu/Movies/Crowd-Activity-All.avi)

---

### 💖 Support
If you found this project helpful or interesting, please consider giving it a ⭐ on GitHub! 
Found a bug? [Report an Issue](https://github.com/himakarpisipati/crowdshield-ai/issues).
