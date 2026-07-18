from fastapi import APIRouter
from backend.database.connection import fetch_all

router = APIRouter(tags=["History & Alerts"])

@router.get("/alerts")
def get_alerts(limit: int = 100):
    """Retrieves all triggered crowd risk alerts logged to the database."""
    query = """
        SELECT id, timestamp, level, message, reason 
        FROM alerts 
        ORDER BY id DESC 
        LIMIT ?
    """
    return fetch_all(query, (limit,))

@router.get("/history")
def get_history_summary(limit: int = 100):
    """Retrieves standard historical statistics logged to the database."""
    query = """
        SELECT id, timestamp, people_count, risk_score, density, avg_speed, congestion_score 
        FROM history 
        ORDER BY id DESC 
        LIMIT ?
    """
    return fetch_all(query, (limit,))

@router.get("/logs")
def get_system_logs(limit: int = 100):
    """Retrieves application/pipeline logs recorded in database."""
    query = """
        SELECT id, timestamp, level, message 
        FROM logs 
        ORDER BY id DESC 
        LIMIT ?
    """
    return fetch_all(query, (limit,))
