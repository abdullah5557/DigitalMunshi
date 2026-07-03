"""
Authentication Utilities - JWT & Password Management
"""

import bcrypt
import jwt
from datetime import datetime, timedelta
from functools import wraps
from flask import request, jsonify
from config import JWT_CONFIG


def hash_password(password: str) -> str:
    """Hash password using bcrypt"""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')


def verify_password(password: str, hashed: str) -> bool:
    """Verify password against hash"""
    try:
        return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))
    except Exception:
        return False


def create_access_token(user_id: str, user_type: str = 'citizen') -> str:
    """Create JWT access token"""
    payload = {
        'user_id': str(user_id),
        'user_type': user_type,
        'exp': datetime.utcnow() + timedelta(seconds=JWT_CONFIG['access_token_expires']),
        'iat': datetime.utcnow()
    }
    token = jwt.encode(
        payload,
        JWT_CONFIG['secret'],
        algorithm=JWT_CONFIG['algorithm']
    )
    return token


def create_refresh_token(user_id: str, user_type: str = 'citizen') -> str:
    """Create JWT refresh token"""
    payload = {
        'user_id': str(user_id),
        'user_type': user_type,
        'exp': datetime.utcnow() + timedelta(seconds=JWT_CONFIG['refresh_token_expires']),
        'iat': datetime.utcnow(),
        'type': 'refresh'
    }
    token = jwt.encode(
        payload,
        JWT_CONFIG['secret'],
        algorithm=JWT_CONFIG['algorithm']
    )
    return token


def verify_token(token: str):
    """Verify JWT token and return payload"""
    try:
        payload = jwt.decode(
            token,
            JWT_CONFIG['secret'],
            algorithms=[JWT_CONFIG['algorithm']]
        )
        return payload
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None


def token_required(f):
    """Decorator for protecting routes with JWT"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        # Check Authorization header
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(" ")[1]
            except IndexError:
                return jsonify({'error': 'Invalid authorization header'}), 401
        
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Invalid or expired token'}), 401
        
        # Pass user info to the route
        request.user_id = payload.get('user_id')
        request.user_type = payload.get('user_type')
        
        return f(*args, **kwargs)
    
    return decorated


def admin_required(f):
    """Decorator for admin-only routes"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                token = auth_header.split(" ")[1]
            except IndexError:
                return jsonify({'error': 'Invalid authorization header'}), 401
        
        if not token:
            return jsonify({'error': 'Token is missing'}), 401
        
        payload = verify_token(token)
        if not payload:
            return jsonify({'error': 'Invalid or expired token'}), 401
        
        if payload.get('user_type') != 'admin':
            return jsonify({'error': 'Admin access required'}), 403
        
        request.user_id = payload.get('user_id')
        request.user_type = payload.get('user_type')
        
        return f(*args, **kwargs)
    
    return decorated
