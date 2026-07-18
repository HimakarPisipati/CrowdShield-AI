from datetime import datetime
from backend.database.connection import execute_query
from backend.core.logger import logger

class AlertManager:
    def __init__(self, risk_threshold: float = 60.0):
        self.risk_threshold = risk_threshold
        self.last_triggered_level = "Safe"
        self.cooldown_seconds = 5  # Prevent duplicate alert storms in database
        self.last_alert_time = 0

    def check_and_trigger(self, risk_report: dict, reason: str) -> dict:
        """
        Evaluates current risk, saves alert to DB if threshold is breached, and returns alert dict.
        """
        score = risk_report["risk_score"]
        level = risk_report["risk_level"]
        current_time = datetime.now()

        # If risk level is High/Critical and exceeds numerical threshold
        if score >= self.risk_threshold and level in ["High", "Critical"]:
            import time
            now_ts = time.time()
            
            # Rate limit database writes
            if now_ts - self.last_alert_time >= self.cooldown_seconds:
                message = f"Warning: {level} crowd risk level detected ({score}%)."
                try:
                    execute_query(
                        "INSERT INTO alerts (timestamp, level, message, reason) VALUES (?, ?, ?, ?)",
                        (current_time.isoformat(), level, message, reason)
                    )
                    logger.warning(f"DATABASE ALERT SAVED: {message} - Reason: {reason}")
                    self.last_alert_time = now_ts
                except Exception as e:
                    logger.error(f"Failed to log alert to database: {e}")

                return {
                    "triggered": True,
                    "level": level,
                    "message": message,
                    "timestamp": current_time.isoformat(),
                    "reason": reason
                }

        return {"triggered": False}
