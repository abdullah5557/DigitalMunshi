"""
Database Configuration
"""

import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_CONFIG = {
    'host': os.getenv('DB_HOST', 'localhost'),
    'port': os.getenv('DB_PORT', 5432),
    'database': os.getenv('DB_NAME', 'digital_munshi'),
    'user': os.getenv('DB_USER', 'postgres'),
    'password': os.getenv('DB_PASSWORD', 'postgres'),
}

JWT_CONFIG = {
    'secret': os.getenv('JWT_SECRET', 'your-secret-key-change-this'),
    'algorithm': 'HS256',
    'access_token_expires': 3600,  # 1 hour
    'refresh_token_expires': 604800,  # 7 days
}

GROQ_CONFIG = {
    'api_key': os.getenv('GROQ_API_KEY'),
    'model': os.getenv('GROQ_MODEL', 'llama-3.3-70b-versatile'),
    'api_url': os.getenv('GROQ_API_URL', 'https://api.groq.com/openai/v1/chat/completions'),
}
