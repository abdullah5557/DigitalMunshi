"""
Chat Routes
"""

from flask import Blueprint, request, jsonify
from auth_utils import token_required
from db import db
import uuid

chat_bp = Blueprint('chat', __name__, url_prefix='/api/chat')


# ========================================
# GET CHAT SESSIONS
# ========================================
@chat_bp.route('/sessions', methods=['GET'])
@token_required
def get_sessions():
    """Get all chat sessions for user"""
    try:
        user_id = request.user_id
        
        sessions = db.execute_query(
            '''SELECT session_id, session_title, category, language, total_messages,
                      is_active, created_at, last_activity_at
               FROM chat_sessions WHERE user_id = %s
               ORDER BY last_activity_at DESC''',
            (user_id,),
            fetch_all=True
        )
        
        return jsonify({
            'sessions': [
                {
                    'session_id': str(s['session_id']),
                    'session_title': s['session_title'],
                    'category': s['category'],
                    'language': s['language'],
                    'total_messages': s['total_messages'],
                    'is_active': s['is_active'],
                    'created_at': s['created_at'].isoformat() if s['created_at'] else None,
                    'last_activity_at': s['last_activity_at'].isoformat() if s['last_activity_at'] else None
                } for s in sessions
            ]
        }), 200
        
    except Exception as e:
        print(f"❌ Get sessions error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# CREATE CHAT SESSION
# ========================================
@chat_bp.route('/sessions', methods=['POST'])
@token_required
def create_session():
    """Create a new chat session"""
    try:
        user_id = request.user_id
        data = request.get_json()
        
        session_id = str(uuid.uuid4())
        session_title = data.get('session_title', 'Untitled Session').strip()
        category = data.get('category', '').strip()
        language = data.get('language', 'en')
        
        result = db.execute_insert(
            '''INSERT INTO chat_sessions 
               (session_id, user_id, session_title, category, language)
               VALUES (%s, %s, %s, %s, %s)
               RETURNING session_id, user_id, session_title, created_at''',
            (session_id, user_id, session_title, category, language)
        )
        
        if not result:
            return jsonify({'error': 'Failed to create session'}), 500
        
        return jsonify({
            'message': 'Session created successfully',
            'session': {
                'session_id': str(result['session_id']),
                'session_title': result['session_title'],
                'created_at': result['created_at'].isoformat() if result['created_at'] else None
            }
        }), 201
        
    except Exception as e:
        print(f"❌ Create session error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET CHAT SESSION BY ID
# ========================================
@chat_bp.route('/sessions/<session_id>', methods=['GET'])
@token_required
def get_session(session_id):
    """Get a specific chat session"""
    try:
        user_id = request.user_id
        
        session = db.execute_query(
            '''SELECT session_id, session_title, category, language, total_messages,
                      session_summary, is_active, created_at, last_activity_at
               FROM chat_sessions 
               WHERE session_id = %s AND user_id = %s''',
            (session_id, user_id),
            fetch_one=True
        )
        
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        return jsonify({
            'session': {
                'session_id': str(session['session_id']),
                'session_title': session['session_title'],
                'category': session['category'],
                'language': session['language'],
                'total_messages': session['total_messages'],
                'session_summary': session['session_summary'],
                'is_active': session['is_active'],
                'created_at': session['created_at'].isoformat() if session['created_at'] else None,
                'last_activity_at': session['last_activity_at'].isoformat() if session['last_activity_at'] else None
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Get session error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# POST MESSAGE TO SESSION
# ========================================
@chat_bp.route('/sessions/<session_id>/messages', methods=['POST'])
@token_required
def post_message(session_id):
    """Post a message to a chat session"""
    try:
        user_id = request.user_id
        data = request.get_json()
        
        # Verify session belongs to user
        session = db.execute_query(
            'SELECT session_id FROM chat_sessions WHERE session_id = %s AND user_id = %s',
            (session_id, user_id),
            fetch_one=True
        )
        
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        message_id = str(uuid.uuid4())
        content_text = data.get('content_text', '').strip()
        role = data.get('role', 'user')  # 'user' or 'assistant'
        input_type = data.get('input_type', 'text')
        language = data.get('content_language', 'en')
        ai_confidence_score = data.get('ai_confidence_score')
        classified_category = data.get('classified_category')
        
        result = db.execute_insert(
            '''INSERT INTO chat_messages 
               (message_id, session_id, user_id, role, content_text, content_language, input_type,
                ai_confidence_score, classified_category)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
               RETURNING message_id, created_at''',
            (
                message_id, session_id, user_id, role, content_text, language, input_type,
                ai_confidence_score, classified_category
            )
        )
        
        if result:
            # Update session last activity
            db.execute_update(
                '''UPDATE chat_sessions 
                   SET last_activity_at = NOW(), total_messages = total_messages + 1
                   WHERE session_id = %s''',
                (session_id,)
            )
        
        return jsonify({
            'message': 'Message posted successfully',
            'message_data': {
                'message_id': str(result['message_id']) if result else message_id,
                'created_at': result['created_at'].isoformat() if result and result['created_at'] else None
            }
        }), 201
        
    except Exception as e:
        print(f"❌ Post message error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET SESSION MESSAGES
# ========================================
@chat_bp.route('/sessions/<session_id>/messages', methods=['GET'])
@token_required
def get_messages(session_id):
    """Get all messages in a chat session"""
    try:
        user_id = request.user_id
        
        # Verify session belongs to user
        session = db.execute_query(
            'SELECT session_id FROM chat_sessions WHERE session_id = %s AND user_id = %s',
            (session_id, user_id),
            fetch_one=True
        )
        
        if not session:
            return jsonify({'error': 'Session not found'}), 404
        
        messages = db.execute_query(
            '''SELECT message_id, role, content_text, content_language, input_type,
                      ai_confidence_score, classified_category, created_at
               FROM chat_messages 
               WHERE session_id = %s
               ORDER BY created_at ASC''',
            (session_id,),
            fetch_all=True
        )
        
        return jsonify({
            'messages': [
                {
                    'message_id': str(m['message_id']),
                    'role': m['role'],
                    'content_text': m['content_text'],
                    'content_language': m['content_language'],
                    'input_type': m['input_type'],
                    'ai_confidence_score': float(m['ai_confidence_score']) if m['ai_confidence_score'] else None,
                    'classified_category': m['classified_category'],
                    'created_at': m['created_at'].isoformat() if m['created_at'] else None
                } for m in messages
            ]
        }), 200
        
    except Exception as e:
        print(f"❌ Get messages error: {e}")
        return jsonify({'error': str(e)}), 500
