# This file is optional - main.py already handles the /api/ask route
# You can use this for additional route logic if needed

from flask import Blueprint, request, jsonify

ask_bp = Blueprint('ask', __name__)

@ask_bp.route('/ask', methods=['POST'])
def ask():
    """Handle ask endpoint"""
    data = request.json
    # Logic handled in main.py
    pass