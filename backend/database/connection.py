import sqlite3
from contextlib import contextmanager
from backend.core.config import settings
from backend.core.logger import logger

@contextmanager
def get_db_connection():
    """
    Context manager to safely open and close SQLite database connections.
    Automatically commits transactions on success, rolls back on exception.
    """
    conn = None
    try:
        conn = sqlite3.connect(settings.DATABASE_PATH)
        # Enable foreign key support and return dicts instead of tuples
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.row_factory = sqlite3.Row
        yield conn
        conn.commit()
    except sqlite3.Error as e:
        logger.error(f"Database error occurred: {e}")
        if conn:
            conn.rollback()
        raise e
    finally:
        if conn:
            conn.close()

def execute_query(query: str, params: tuple = ()):
    """Executes a non-selecting write query (INSERT/UPDATE/DELETE)."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        return cursor.lastrowid

def fetch_all(query: str, params: tuple = ()) -> list:
    """Executes a select query and returns all matching rows as dictionaries."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]

def fetch_one(query: str, params: tuple = ()) -> dict:
    """Executes a select query and returns the first matching row or None."""
    with get_db_connection() as conn:
        cursor = conn.cursor()
        cursor.execute(query, params)
        row = cursor.fetchone()
        return dict(row) if row else None
