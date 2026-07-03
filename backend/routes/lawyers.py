"""
Lawyer Routes
"""

from flask import Blueprint, request, jsonify
from auth_utils import token_required, hash_password
from db import db
import uuid

lawyers_bp = Blueprint('lawyers', __name__, url_prefix='/api/lawyers')


# ========================================
# LAWYER REGISTRATION
# ========================================
@lawyers_bp.route('/register', methods=['POST'])
def register_lawyer():
    """Register a new lawyer"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = [
            'email', 'password', 'full_name', 'phone_number', 'cnic_number',
            'bar_council_license', 'enrollment_number', 'bar_council_name',
            'high_court_name', 'years_of_experience', 'specialization_areas',
            'office_address', 'city', 'province'
        ]
        
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        email = data.get('email').strip().lower()
        phone_number = data.get('phone_number').strip()
        cnic_number = data.get('cnic_number').strip()
        bar_license = data.get('bar_council_license').strip()
        
        # Check if lawyer already exists
        existing = db.execute_query(
            'SELECT lawyer_id FROM lawyers WHERE email = %s OR bar_council_license = %s',
            (email, bar_license),
            fetch_one=True
        )
        
        if existing:
            return jsonify({'error': 'Lawyer already registered'}), 409
        
        # Create lawyer
        lawyer_id = str(uuid.uuid4())
        password_hash = hash_password(data.get('password'))
        
        specialization_areas = data.get('specialization_areas', [])
        
        result = db.execute_insert(
            '''INSERT INTO lawyers 
               (lawyer_id, firebase_uid, email, full_name, phone_number, cnic_number,
                bar_council_license, enrollment_number, bar_council_name,
                high_court_name, years_of_experience, specialization_areas,
                office_address, city, province, password_hash)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
               RETURNING lawyer_id, email, full_name, verification_status''',
            (lawyer_id, lawyer_id, email, data.get('full_name'), phone_number,
             cnic_number, bar_license, data.get('enrollment_number'),
             data.get('bar_council_name'), data.get('high_court_name'),
             data.get('years_of_experience'),
             specialization_areas, data.get('office_address'),
             data.get('city'), data.get('province'), password_hash)
        )
        
        if not result:
            return jsonify({'error': 'Failed to register lawyer'}), 500
        
        return jsonify({
            'message': 'Lawyer registered successfully. Awaiting verification.',
            'lawyer': {
                'lawyer_id': str(result['lawyer_id']),
                'email': result['email'],
                'full_name': result['full_name'],
                'verification_status': result['verification_status']
            }
        }), 201
        
    except Exception as e:
        print(f"❌ Lawyer registration error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# SEARCH LAWYERS
# ========================================
@lawyers_bp.route('/search', methods=['GET'])
def search_lawyers():
    """Search for lawyers with filters"""
    try:
        # Get query parameters
        city = request.args.get('city', '').strip()
        province = request.args.get('province', '').strip()
        specialization = request.args.get('specialization', '').strip()
        min_rating = request.args.get('min_rating', 0, type=float)
        max_fee = request.args.get('max_fee', None, type=float)
        
        # Build dynamic query
        query = '''SELECT lawyer_id, email, full_name, phone_number, city, province,
                          specialization_areas, average_rating, total_reviews,
                          consultation_fee_pkr, is_available_online, profile_bio, created_at
                   FROM lawyers WHERE verification_status = 'approved' AND is_active = TRUE'''
        
        params = []
        
        if city:
            query += ' AND city ILIKE %s'
            params.append(f'%{city}%')
        
        if province:
            query += ' AND province = %s'
            params.append(province)
        
        if specialization:
            query += ' AND %s = ANY(specialization_areas)'
            params.append(specialization)
        
        if min_rating > 0:
            query += ' AND average_rating >= %s'
            params.append(min_rating)
        
        if max_fee is not None:
            query += ' AND consultation_fee_pkr <= %s'
            params.append(max_fee)
        
        query += ' ORDER BY average_rating DESC, total_reviews DESC'
        
        lawyers = db.execute_query(query, tuple(params), fetch_all=True)
        
        return jsonify({
            'lawyers': [
                {
                    'lawyer_id': str(l['lawyer_id']),
                    'email': l['email'],
                    'full_name': l['full_name'],
                    'phone_number': l['phone_number'],
                    'city': l['city'],
                    'province': l['province'],
                    'specialization_areas': l['specialization_areas'],
                    'average_rating': float(l['average_rating']),
                    'total_reviews': l['total_reviews'],
                    'consultation_fee_pkr': float(l['consultation_fee_pkr']),
                    'is_available_online': l['is_available_online'],
                    'profile_bio': l['profile_bio'],
                    'created_at': l['created_at'].isoformat() if l['created_at'] else None
                } for l in lawyers
            ],
            'total': len(lawyers)
        }), 200
        
    except Exception as e:
        print(f"❌ Search lawyers error: {e}")
        return jsonify({'error': str(e)}), 500


# ========================================
# GET LAWYER BY ID
# ========================================
@lawyers_bp.route('/<lawyer_id>', methods=['GET'])
def get_lawyer(lawyer_id):
    """Get lawyer profile by ID"""
    try:
        lawyer = db.execute_query(
            '''SELECT lawyer_id, email, full_name, phone_number, cnic_number,
                      bar_council_license, enrollment_number, bar_council_name,
                      high_court_name, years_of_experience, specialization_areas,
                      office_address, city, province, profile_image_url, profile_bio,
                      consultation_fee_pkr, is_available_online, average_rating,
                      total_reviews, total_appointments, verification_status, created_at
               FROM lawyers WHERE lawyer_id = %s AND is_active = TRUE''',
            (lawyer_id,),
            fetch_one=True
        )
        
        if not lawyer:
            return jsonify({'error': 'Lawyer not found'}), 404
        
        return jsonify({
            'lawyer': {
                'lawyer_id': str(lawyer['lawyer_id']),
                'email': lawyer['email'],
                'full_name': lawyer['full_name'],
                'phone_number': lawyer['phone_number'],
                'cnic_number': lawyer['cnic_number'],
                'bar_council_license': lawyer['bar_council_license'],
                'enrollment_number': lawyer['enrollment_number'],
                'bar_council_name': lawyer['bar_council_name'],
                'high_court_name': lawyer['high_court_name'],
                'years_of_experience': lawyer['years_of_experience'],
                'specialization_areas': lawyer['specialization_areas'],
                'office_address': lawyer['office_address'],
                'city': lawyer['city'],
                'province': lawyer['province'],
                'profile_image_url': lawyer['profile_image_url'],
                'profile_bio': lawyer['profile_bio'],
                'consultation_fee_pkr': float(lawyer['consultation_fee_pkr']),
                'is_available_online': lawyer['is_available_online'],
                'average_rating': float(lawyer['average_rating']),
                'total_reviews': lawyer['total_reviews'],
                'total_appointments': lawyer['total_appointments'],
                'verification_status': lawyer['verification_status'],
                'created_at': lawyer['created_at'].isoformat() if lawyer['created_at'] else None
            }
        }), 200
        
    except Exception as e:
        print(f"❌ Get lawyer error: {e}")
        return jsonify({'error': str(e)}), 500
