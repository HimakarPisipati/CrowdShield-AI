import asyncio
import psutil
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from backend.core.config import settings
from backend.core.logger import logger
from backend.database.models import init_db
from backend.api.routes import camera, video, analytics, settings as settings_route, history, evaluation
from backend.services.stream_service import stream_service

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Python Backend and CV Pipeline for CrowdShield AI project.",
    version="1.0.0"
)

# Configure CORS so React (Vite default port 5173) can access endpoints
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production if necessary
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include HTTP routers
app.include_router(camera.router, prefix=settings.API_V1_STR)
app.include_router(video.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(settings_route.router, prefix=settings.API_V1_STR)
app.include_router(history.router, prefix=settings.API_V1_STR)
app.include_router(evaluation.router, prefix=settings.API_V1_STR)

@app.on_event("startup")
def on_startup():
    """Starts backend configurations and ensures DB tables are populated."""
    logger.info("Starting CrowdShield AI Backend Service...")
    init_db()

@app.get("/health", tags=["Health"])
def health_check():
    """Returns runtime CPU, RAM, and general systems status."""
    return {
        "status": "healthy",
        "cpu_usage_pct": psutil.cpu_percent(interval=None),
        "ram_usage_pct": psutil.virtual_memory().percent,
        "active_threads": psutil.Process().num_threads()
    }

@app.websocket("/ws/stream")
async def websocket_stream_endpoint(websocket: WebSocket):
    """
    WebSocket endpoint that streams real-time video frames and calculated analytics.
    Bridges background camera processing thread with asynchronous WebSocket client.
    """
    await websocket.accept()
    logger.info("New WebSocket client connected for live monitoring stream.")
    
    loop = asyncio.get_event_loop()
    event_queue = asyncio.Queue()

    # Callback registered to receive frames from StreamService
    def on_frame_callback(data: dict):
        # Safely insert the payload into the async queue from the OS background thread
        loop.call_soon_threadsafe(event_queue.put_nowait, data)

    # Register list listener
    stream_service.add_listener(on_frame_callback)

    try:
        while True:
            # Wait for frame/metrics data to appear in the queue
            payload = await event_queue.get()
            
            # Send payload directly as JSON to the frontend client
            await websocket.send_json(payload)
            event_queue.task_done()
    except WebSocketDisconnect:
        logger.info("WebSocket connection closed by client.")
    except Exception as e:
        logger.error(f"WebSocket execution error: {e}")
    finally:
        # Clean up listeners when connection closes
        stream_service.remove_listener(on_frame_callback)
