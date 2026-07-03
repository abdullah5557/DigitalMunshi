"""
Appointment Routes
"""

from flask import Blueprint, request, jsonify
from auth_utils import token_required
from db import db
import uuid
from datetime import datetime

appointments_bp = Blueprint('appointments', __name__, url_prefix='/api/appointments')


# ========================================
# CREATE APPOINTMENT
# ========================================
@appointments_bp.route('', methods=['POST'])
@token_required
def create_appointment():
    """Create a new appointment"""
    try:
        user_id = request.user_id
        data = request.get_json()
        
        required_fields = [
            'lawyer_id', 'appointment_date', 'appointment_time',
            'case_description', 'case_category'
        ]
        
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Validate case description length
        if len(data.get('case_description', '')) < 50:
            return jsonify({'error': 'Case description must be at least 50 characters'}), 400
        
        appointment_id = str(uuid.uuid4())
        lawyer_id = data.get('lawyer_id')
        
        # Get lawyer fee
        lawyer = db.execute_query(
            'SELECT consultation_fee_pkr FROM lawyers WHERE lawyer_id = %s',
            (lawyer_id,),
            fetch_one=True
        )
        
        if not lawyer:
            return jsonify({'error': 'Lawyer not found'}), 404
        
        session_id = data.get('session_id')
        duration_minutes = data.get('duration_minutes', 30)
        appointment_type = data.get('appointment_type', 'online')
        
        result = db.execute_insert(
            '''INSERT INTO appointments 
               (appointment_id, user_id, lawyer_id, session_id, appointment_date,
                appointment_time, duration_minutes, appointment_type, case_description,
                case_category, fee_pkr)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
               RETURNING appointment_id, appointment_date, appointment_time, status, created_at''',
            (appointment_id, user_id, lawyer_id, session_id,
             data.get('appointment_date'), data.get('appointment_time'),
             duration_minutes, appointment_type, data.get('case_description'),
             data.get('case_category'), lawyer['consultation_fee_pkr'])
        )
        
        if not result:
            return jsonify({'error': 'Failed to create appointment'}), 500
        
        return jsonify({
            'message': 'Appointment created successfully',
            'appointment': {
                'appointment_id': str(result['appointment_id']),
                'appointment_date': str(result['appointment_date']),
                'appointment_time': str(result['appointment_time']),
                'status': result['status'],
                'created_at': result['created_at'].isoformat() if result['created_at'] else None
            }
        }), 201
        
    except Exception as e:
        print(f"❌ Create appointment error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET USER APPOINTMENTS
# ========================================
@appointments_bp.route('', methods=['GET'])
@token_required
def get_appointments():
    """Get all appointments for user"""
    try:
        user_id = request.user_id
        
        # Get filter parameter
        status = request.args.get('status', '').strip()
        
        query = '''SELECT appointment_id, lawyer_id, appointment_date, appointment_time,
                          case_category, appointment_type, fee_pkr, status, created_at
                   FROM appointments WHERE user_id = %s'''
        
        params = [user_id]
        
        if status:
            query += ' AND status = %s'
            params.append(status)
        
        query += ' ORDER BY appointment_date DESC'
        
        appointments = db.execute_query(query, tuple(params), fetch_all=True)
        
        # Get lawyer details for each appointment
        result_list = []
        for apt in appointments:
            lawyer = db.execute_query(
                'SELECT full_name, profile_image_url FROM lawyers WHERE lawyer_id = %s',
                (apt['lawyer_id'],),
                fetch_one=True
            )
            
            result_list.append({
                'appointment_id': str(apt['appointment_id']),
                'lawyer_id': str(apt['lawyer_id']),
                'lawyer_name': lawyer['full_name'] if lawyer else 'Unknown',
                'lawyer_image': lawyer['profile_image_url'] if lawyer else None,
                'appointment_date': str(apt['appointment_date']),
                'appointment_time': str(apt['appointment_time']),
                'case_category': apt['case_category'],
                'appointment_type': apt['appointment_type'],
                'fee_pkr': float(apt['fee_pkr']),
                'status': apt['status'],
                'created_at': apt['created_at'].isoformat() if apt['created_at'] else None
            })
        
        return jsonify({
            'appointments': result_list
        }), 200
        
    except Exception as e:
        print(f"❌ Get appointments error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET APPOINTMENT BY ID
# ========================================
@appointments_bp.route('/<appointment_id>', methods=['GET'])
@token_required
def get_appointment(appointment_id):
    """Get a specific appointment"""
    try:
        user_id = request.user_id
        
        appointment = db.execute_query(
            '''SELECT appointment_id, user_id, lawyer_id, appointment_date, appointment_time,
                      duration_minutes, appointment_type, case_description, case_category,
                      fee_pkr, is_paid, status, lawyer_notes, meeting_link, created_at, updated_at
               FROM appointments 
               WHERE appointment_id = %s AND user_id = %s''',
            (appointment_id, user_id),
            fetch_one=True
        )
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        # Get lawyer details
        lawyer = db.execute_query(
            'SELECT full_name, profile_image_url FROM lawyers WHERE lawyer_id = %s',
            (appointment['lawyer_id'],),
            fetch_one=True
        )
        
        return jsonify({
            'appointment': {
                'appointment_id': str(appointment['appointment_id']),
                'lawyer_id': str(appointment['lawyer_id']),
                'lawyer_name': lawyer['full_name'] if lawyer else 'Unknown',
                'lawyer_image': lawyer['profile_image_url'] if lawyer else None,
                'appointment_date': str(appointment['appointment_date']),
                'appointment_time': str(appointment['appointment_time']),
                'duration_minutes': appointment['duration_minutes'],
                'appointment_type': appointment['appointment_type'],
                'case_description': appointment['case_description'],
                'case_category': appointment['case_category'],
                'fee_pkr': float(appointment['fee_pkr']),
                'is_paid': appointment['is_paid'],
                'status': appointment['status'],
                'lawyer_notes': appointment['lawyer_notes'],
                'meeting_link': appointment['meeting_link'],
                'created_at': appointment['created_at'].isoformat() if appointment['created_at'] else None,
                'updated_at': appointment['updated_at'].isoformat() if appointment['updated_at'] else None
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Get appointment error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# CANCEL APPOINTMENT
# ========================================
@appointments_bp.route('/<appointment_id>/cancel', methods=['PUT'])
@token_required
def cancel_appointment(appointment_id):
    """Cancel an appointment"""
    try:
        user_id = request.user_id
        
        appointment = db.execute_query(
            '''SELECT appointment_id, status FROM appointments 
               WHERE appointment_id = %s AND user_id = %s''',
            (appointment_id, user_id),
            fetch_one=True
        )
        
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        if appointment['status'] in ['cancelled', 'completed']:
            return jsonify({'error': f'Cannot cancel appointment with status: {appointment["status"]}'}), 400
        
        # Update status
        result = db.execute_update(
            '''UPDATE appointments 
               SET status = 'cancelled', updated_at = NOW()
               WHERE appointment_id = %s
               RETURNING appointment_id, status''',
            (appointment_id,)
        )
        
        return jsonify({
            'message': 'Appointment cancelled successfully',
            'appointment_id': appointment_id,
            'status': 'cancelled'
        }), 200
        
    except Exception as e:
        print(f"❌ Cancel appointment error: {e}")
        return jsonify({'error': str(e)}), 500
