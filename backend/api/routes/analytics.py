from fastapi import APIRouter
from backend.database.connection import fetch_all

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("")
def get_historical_analytics(limit: int = 50):
    """
    Retrieves historical metrics from the database (e.g. people count, density, risk trends).
    Used directly by Recharts on the frontend dashboard.
    """
    query = """
        SELECT id, timestamp, people_count, risk_score, density, avg_speed, congestion_score 
        FROM history 
        ORDER BY id DESC 
        LIMIT ?
    """
    rows = fetch_all(query, (limit,))
    
    # Return chronologically (oldest first) so charts plot left-to-right correctly
    return list(reversed(rows))
