"""
Authentication Routes
"""
from flask import Blueprint, request, jsonify
from auth_utils import (
    hash_password, verify_password,
    create_access_token, create_refresh_token
)
from db import db
import uuid

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


# ========================================
# CITIZEN REGISTRATION
# ========================================
@auth_bp.route('/citizen/register', methods=['POST'])
def citizen_register():
    """Register a new citizen user"""
    try:
        data = request.get_json()
        
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        full_name = data.get('full_name', '').strip()
        phone_number = data.get('phone_number', '').strip()
        
        # Validation
        if not all([email, password, full_name, phone_number]):
            return jsonify({'error': 'Missing required fields'}), 400
        
        if len(password) < 6:
            return jsonify({'error': 'Password must be at least 6 characters'}), 400
        
        # Check if user already exists
        existing_user = db.execute_query(
            'SELECT user_id FROM users WHERE email = %s',
            (email,),
            fetch_one=True
        )
        
        if existing_user:
            return jsonify({'error': 'Email already registered'}), 409
        
        # Create user
        user_id = str(uuid.uuid4())
        hashed_password = hash_password(password)
        
        user_data = db.execute_insert(
            '''INSERT INTO users 
               (user_id, email, password_hash, full_name, phone_number, firebase_uid)
               VALUES (%s, %s, %s, %s, %s, %s)
               RETURNING user_id, email, full_name''',
            (user_id, email, hashed_password, full_name, phone_number, user_id)
        )
        
        access_token = create_access_token(user_id, 'citizen')
        
        return jsonify({
            'message': 'Citizen registered successfully',
            'access_token': access_token,
            'user': dict(user_data) if user_data else {'user_id': user_id, 'email': email}
        }), 201
        
    except Exception as e:
        print(f"❌ Registration error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# CITIZEN LOGIN
# ========================================
@auth_bp.route('/citizen/login', methods=['POST'])
def citizen_login():
    """Login a citizen user"""
    try:
        data = request.get_json()
        
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        
        if not email or not password:
            return jsonify({'error': 'Email and password required'}), 400
        
        # Find user
        user = db.execute_query(
            '''SELECT user_id, email, password_hash, full_name, subscription_tier
               FROM users WHERE email = %s AND is_active = TRUE''',
            (email,),
            fetch_one=True
        )
        
        if not user or not verify_password(password, user['password_hash']):
            return jsonify({'error': 'Invalid email or password'}), 401
        
        # Update last login
        db.execute_update(
            'UPDATE users SET last_login_at = NOW() WHERE user_id = %s',
            (user['user_id'],)
        )
        
        access_token = create_access_token(user['user_id'], 'citizen')
        refresh_token = create_refresh_token(user['user_id'], 'citizen')
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'refresh_token': refresh_token,
            'user': {
                'user_id': str(user['user_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'subscription_tier': user['subscription_tier']
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Login error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# ADMIN LOGIN
# ========================================
@auth_bp.route('/admin/login', methods=['POST'])
def admin_login():
    """Login an admin user"""
    try:
        data = request.get_json()
        
        email = data.get('email', '').strip()
        password = data.get('password', '').strip()
        
        if not email or not password:
            return jsonify({'error': 'Email and password required'}), 400
        
        # Find admin
        admin = db.execute_query(
            '''SELECT admin_id, email, password_hash, full_name, role
               FROM admins WHERE email = %s AND is_active = TRUE''',
            (email,),
            fetch_one=True
        )
        
        if not admin or not verify_password(password, admin['password_hash']):
            return jsonify({'error': 'Invalid email or password'}), 401
        
        # Update last login
        db.execute_update(
            'UPDATE admins SET last_login_at = NOW() WHERE admin_id = %s',
            (admin['admin_id'],)
        )
        
        access_token = create_access_token(admin['admin_id'], 'admin')
        refresh_token = create_refresh_token(admin['admin_id'], 'admin')
        
        return jsonify({
            'message': 'Admin login successful',
            'access_token': access_token,
            'refresh_token': refresh_token,
            'admin': {
                'admin_id': str(admin['admin_id']),
                'email': admin['email'],
                'full_name': admin['full_name'],
                'role': admin['role']
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Admin login error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# LOGOUT
# ========================================
@auth_bp.route('/logout', methods=['POST'])
def logout():
    """Logout endpoint (token invalidation on client side)"""
    try:
        return jsonify({
            'message': 'Logged out successfully',
            'note': 'Clear token from client'
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
