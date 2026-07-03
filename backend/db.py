"""
Database Connection Management
"""

import psycopg2
from psycopg2.extras import RealDictCursor, register_uuid
from contextlib import contextmanager
from config import DATABASE_CONFIG
import uuid

# Register UUID support in psycopg2
register_uuid()


class Database:
    """Database connection handler"""
    
    def __init__(self):
        self.config = DATABASE_CONFIG
    
    def get_connection(self):
        """Get a database connection"""
        try:
            conn = psycopg2.connect(**self.config)
            return conn
        except Exception as e:
            print(f"❌ Database connection error: {e}")
            raise
    
    @contextmanager
    def get_cursor(self, commit=True):
        """Context manager for database cursor"""
        conn = self.get_connection()
        try:
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            yield cursor
            if commit:
                conn.commit()
        except Exception as e:
            conn.rollback()
            raise
        finally:
            cursor.close()
            conn.close()
    
    def execute_query(self, query: str, params=None, fetch_one=False, fetch_all=True):
        """Execute SELECT query"""
        try:
            with self.get_cursor(commit=False) as cursor:
                cursor.execute(query, params or ())
                if fetch_one:
                    return cursor.fetchone()
                if fetch_all:
                    return cursor.fetchall()
                return None
        except Exception as e:
            print(f"❌ Query error: {e}")
            raise
    
    def execute_insert(self, query: str, params=None):
        """Execute INSERT query and return ID"""
        try:
            with self.get_cursor(commit=True) as cursor:
                cursor.execute(query, params or ())
                return cursor.fetchone() if cursor.rowcount > 0 else None
        except Exception as e:
            print(f"❌ Insert error: {e}")
            raise
    
    def execute_update(self, query: str, params=None):
        """Execute UPDATE query"""
        try:
            with self.get_cursor(commit=True) as cursor:
                cursor.execute(query, params or ())
                return cursor.rowcount
        except Exception as e:
            print(f"❌ Update error: {e}")
            raise
    
    def execute_delete(self, query: str, params=None):
        """Execute DELETE query"""
        try:
            with self.get_cursor(commit=True) as cursor:
                cursor.execute(query, params or ())
                return cursor.rowcount
        except Exception as e:
            print(f"❌ Delete error: {e}")
            raise


# Global database instance
db = Database()
