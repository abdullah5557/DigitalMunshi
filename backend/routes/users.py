"""
User Routes
"""

from flask import Blueprint, request, jsonify
from auth_utils import token_required
from db import db

users_bp = Blueprint('users', __name__, url_prefix='/api/users')


# ========================================
# GET USER PROFILE
# ========================================
@users_bp.route('/profile', methods=['GET'])
@token_required
def get_profile():
    """Get current user profile"""
    try:
        user_id = request.user_id
        
        user = db.execute_query(
            '''SELECT user_id, email, full_name, phone_number, cnic_number,
                      profile_image_url, subscription_tier, is_active,
                      total_queries_used, monthly_queries_used, created_at, last_login_at
               FROM users WHERE user_id = %s''',
            (user_id,),
            fetch_one=True
        )
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'user': {
                'user_id': str(user['user_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'phone_number': user['phone_number'],
                'cnic_number': user['cnic_number'],
                'profile_image_url': user['profile_image_url'],
                'subscription_tier': user['subscription_tier'],
                'is_active': user['is_active'],
                'total_queries_used': user['total_queries_used'],
                'monthly_queries_used': user['monthly_queries_used'],
                'created_at': user['created_at'].isoformat() if user['created_at'] else None,
                'last_login_at': user['last_login_at'].isoformat() if user['last_login_at'] else None
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Get profile error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# UPDATE USER PROFILE
# ========================================
@users_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile():
    """Update user profile"""
    try:
        user_id = request.user_id
        data = request.get_json()
        
        # Allowed fields to update
        allowed_fields = ['full_name', 'phone_number', 'profile_image_url']
        
        update_fields = []
        values = []
        
        for field in allowed_fields:
            if field in data:
                update_fields.append(f"{field} = %s")
                values.append(data[field])
        
        if not update_fields:
            return jsonify({'error': 'No valid fields to update'}), 400
        
        values.append(user_id)
        
        query = f'''UPDATE users SET {', '.join(update_fields)}, updated_at = NOW()
                   WHERE user_id = %s
                   RETURNING user_id, email, full_name, phone_number, profile_image_url'''
        
        updated_user = db.execute_query(
            query,
            tuple(values),
            fetch_one=True
        )
        
        if not updated_user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'message': 'Profile updated successfully',
            'user': {
                'user_id': str(updated_user['user_id']),
                'email': updated_user['email'],
                'full_name': updated_user['full_name'],
                'phone_number': updated_user['phone_number'],
                'profile_image_url': updated_user['profile_image_url']
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Update profile error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET USER DASHBOARD
# ========================================
@users_bp.route('/dashboard', methods=['GET'])
@token_required
def get_dashboard():
    """Get user dashboard with statistics"""
    try:
        user_id = request.user_id
        
        # Get user basic info
        user = db.execute_query(
            'SELECT user_id, email, full_name, subscription_tier FROM users WHERE user_id = %s',
            (user_id,),
            fetch_one=True
        )
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Get chat sessions count
        sessions_count = db.execute_query(
            'SELECT COUNT(*) as count FROM chat_sessions WHERE user_id = %s',
            (user_id,),
            fetch_one=True
        )
        
        # Get total messages
        messages_count = db.execute_query(
            'SELECT COUNT(*) as count FROM chat_messages WHERE user_id = %s',
            (user_id,),
            fetch_one=True
        )
        
        # Get active appointments
        appointments = db.execute_query(
            '''SELECT COUNT(*) as count FROM appointments 
               WHERE user_id = %s AND status IN ('pending', 'confirmed')''',
            (user_id,),
            fetch_one=True
        )
        
        # Get recent sessions
        recent_sessions = db.execute_query(
            '''SELECT session_id, session_title, created_at, last_activity_at
               FROM chat_sessions WHERE user_id = %s
               ORDER BY last_activity_at DESC LIMIT 5''',
            (user_id,),
            fetch_all=True
        )
        
        return jsonify({
            'user': {
                'user_id': str(user['user_id']),
                'email': user['email'],
                'full_name': user['full_name'],
                'subscription_tier': user['subscription_tier']
            },
            'statistics': {
                'total_sessions': sessions_count['count'],
                'total_messages': messages_count['count'],
                'active_appointments': appointments['count']
            },
            'recent_sessions': [
                {
                    'session_id': str(s['session_id']),
                    'session_title': s['session_title'],
                    'created_at': s['created_at'].isoformat() if s['created_at'] else None,
                    'last_activity_at': s['last_activity_at'].isoformat() if s['last_activity_at'] else None
                } for s in recent_sessions
            ]
        }), 200
        
    except Exception as e:
        print(f"❌ Get dashboard error: {e}")
        return jsonify({'error': str(e)}), 500
