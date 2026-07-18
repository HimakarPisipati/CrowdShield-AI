from backend.database.connection import get_db_connection, execute_query, fetch_one
from backend.core.logger import logger

def init_db():
    """Initializes the SQLite database tables and seeds default values."""
    logger.info("Initializing SQLite database tables...")
    
    with get_db_connection() as conn:
        cursor = conn.cursor()
        
        # 1. Alerts Table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            level TEXT NOT NULL,
            message TEXT NOT NULL,
            reason TEXT NOT NULL
        );
        """)
        
        # 2. Settings Table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );
        """)
        
        # 3. History Table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            people_count INTEGER NOT NULL,
            risk_score REAL NOT NULL,
            density REAL NOT NULL,
            avg_speed REAL NOT NULL,
            congestion_score REAL NOT NULL
        );
        """)
        
        # 4. System Logs Table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            level TEXT NOT NULL,
            message TEXT NOT NULL
        );
        """)
        
    logger.info("Database tables initialized successfully.")
    seed_default_settings()

def seed_default_settings():
    """Seeds default configurations if they don't already exist."""
    defaults = {
        "confidence_threshold": "0.25",
        "iou_threshold": "0.45",
        "risk_threshold": "60.0",
        "frame_skipping": "2",
        "roi_coords": "[]"
    }
    
    for key, value in defaults.items():
        existing = fetch_one("SELECT key FROM settings WHERE key = ?", (key,))
        if not existing:
            execute_query("INSERT INTO settings (key, value) VALUES (?, ?)", (key, value))
            logger.info(f"Seeded default setting: {key} = {value}")
            
    logger.info("Database seeding complete.")
