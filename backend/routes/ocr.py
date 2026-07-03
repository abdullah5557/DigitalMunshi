"""
OCR (Optical Character Recognition) routes for extracting text from documents.
"""

import os
import uuid
import requests
import json
from datetime import datetime
from pathlib import Path

from flask import Blueprint, jsonify, request
from werkzeug.utils import secure_filename

from auth_utils import token_required
from services.ocr import ocr_service
from db import db

ocr_bp = Blueprint("ocr", __name__, url_prefix="/api/ocr")

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads" / "documents"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_FILE_SIZE = 10 * 1024 * 1024

# Groq Configuration
GROQ_API_KEY = os.getenv('GROQ_API_KEY')
GROQ_API_URL = os.getenv(
    'GROQ_API_URL',
    'https://api.groq.com/openai/v1/chat/completions'
)
GROQ_MODEL = os.getenv('GROQ_MODEL', 'llama-3.3-70b-versatile')


@ocr_bp.route("/extract", methods=["POST"])
@token_required
def extract_text(current_user):
    """
    Extract text from uploaded image/document using PaddleOCR.
    
    Request: POST /api/ocr/extract
    Form Data:
        - file: Image file (JPEG, PNG, PDF)
    
    Response:
        {
            "success": true,
            "data": {
                "text": "extracted text content",
                "confidence": 0.95,
                "character_count": 1234,
                "filename": "document.jpg",
                "language_detected": "English and Urdu"
            }
        }
    """
    try:
        # Check if file in request
        if "file" not in request.files:
            return jsonify({"success": False, "error": "No file provided"}), 400
        
        file = request.files["file"]
        
        # Validate file
        if file.filename == "":
            return jsonify({"success": False, "error": "No file selected"}), 400
        
        # Check file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)
        
        if file_size > MAX_FILE_SIZE:
            return jsonify({
                "success": False,
                "error": f"File size exceeds {MAX_FILE_SIZE / (1024*1024)}MB limit"
            }), 400
        
        # Check file type
        if file.content_type not in ALLOWED_MIME_TYPES:
            return jsonify({
                "success": False,
                "error": "Only JPEG, PNG, and PDF files are allowed"
            }), 400
        
        # Read file bytes
        file_bytes = file.read()
        
        # Extract text using OCR
        ocr_result = ocr_service.extract_text_from_bytes(
            file_bytes,
            secure_filename(file.filename)
        )
        
        if ocr_result["status"] == "error":
            return jsonify({
                "success": False,
                "error": ocr_result["error"]
            }), 500
        
        # Return success response
        return jsonify({
            "success": True,
            "data": {
                "text": ocr_result["text"],
                "confidence": ocr_result["confidence"],
                "character_count": ocr_result["character_count"],
                "filename": secure_filename(file.filename)
            }
        }), 200
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500


@ocr_bp.route("/extract-batch", methods=["POST"])
@token_required
def extract_text_batch(current_user):
    """
    Extract text from multiple uploaded images/documents.
    
    Request: POST /api/ocr/extract-batch
    Form Data:
        - files: Multiple image files (JPEG, PNG, PDF)
    
    Response:
        {
            "success": true,
            "data": [
                {
                    "text": "extracted text",
                    "confidence": 0.95,
                    "character_count": 1234,
                    "filename": "doc1.jpg"
                },
                ...
            ]
        }
    """
    try:
        # Check if files in request
        if "files" not in request.files:
            return jsonify({"success": False, "error": "No files provided"}), 400
        
        files = request.files.getlist("files")
        
        if not files or len(files) == 0:
            return jsonify({"success": False, "error": "No files selected"}), 400
        
        results = []
        
        for file in files:
            if file.filename == "":
                continue
            
            # Check file type
            if file.content_type not in ALLOWED_MIME_TYPES:
                results.append({
                    "filename": secure_filename(file.filename),
                    "success": False,
                    "error": "File type not allowed"
                })
                continue
            
            # Check file size
            file.seek(0, os.SEEK_END)
            file_size = file.tell()
            file.seek(0)
            
            if file_size > MAX_FILE_SIZE:
                results.append({
                    "filename": secure_filename(file.filename),
                    "success": False,
                    "error": f"File size exceeds {MAX_FILE_SIZE / (1024*1024)}MB"
                })
                continue
            
            # Extract text
            file_bytes = file.read()
            ocr_result = ocr_service.extract_text_from_bytes(
                file_bytes,
                secure_filename(file.filename)
            )
            
            results.append({
                "filename": secure_filename(file.filename),
                "success": ocr_result["status"] == "success",
                "text": ocr_result.get("text", ""),
                "confidence": ocr_result.get("confidence", 0),
                "character_count": ocr_result.get("character_count", 0),
                "error": ocr_result.get("error")
            })
        
        return jsonify({
            "success": True,
            "data": results
        }), 200
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500


@ocr_bp.route("/health", methods=["GET"])
def health_check():
    """
    Check if OCR service is ready.
    
    Response:
        {
            "success": true,
            "status": "ready" or "not_ready",
            "service": "PaddleOCR"
        }
    """
    return jsonify({
        "success": True,
        "status": "ready" if ocr_service.ocr else "not_ready",
        "service": "PaddleOCR"
    }), 200


@ocr_bp.route("/generate-response", methods=["POST"])
@token_required
def generate_response_from_text(current_user):
    """
    Generate analysis/response from extracted OCR text using Groq.
    
    Request: POST /api/ocr/generate-response
    JSON Body:
        {
            "extracted_text": "text extracted from OCR",
            "document_title": "optional document name",
            "analysis_type": "summary|legal_analysis|action_items|classification"
        }
    
    Response:
        {
            "success": true,
            "data": {
                "response": "AI generated response",
                "confidence": 0.95,
                "analysis_type": "summary"
            }
        }
    """
    try:
        data = request.get_json()
        
        if not data or "extracted_text" not in data:
            return jsonify({
                "success": False,
                "error": "extracted_text is required"
            }), 400
        
        extracted_text = data.get("extracted_text", "").strip()
        document_title = data.get("document_title", "Document")
        analysis_type = data.get("analysis_type", "summary")
        
        if not extracted_text:
            return jsonify({
                "success": False,
                "error": "extracted_text cannot be empty"
            }), 400
        
        # Validate analysis type
        valid_types = ["summary", "legal_analysis", "action_items", "classification"]
        if analysis_type not in valid_types:
            analysis_type = "summary"
        
        # Build prompt based on analysis type
        prompts = {
            "summary": f"""Summarize the following legal document in 2-3 sentences in simple Urdu/English:

{extracted_text}

Summary:""",
            
            "legal_analysis": f"""Provide a brief legal analysis of the following document. Highlight key points and potential issues:

{extracted_text}

Analysis:""",
            
            "action_items": f"""Extract actionable items from the following legal document:

{extracted_text}

Action Items:""",
            
            "classification": f"""Classify the following legal document. What type of document is it? (e.g., Tenant Agreement, Criminal Case, Property Deed, etc.)

{extracted_text}

Classification:"""
        }
        
        system_prompt = "You are an expert Pakistani lawyer helping analyze legal documents. Provide responses in simple Urdu or English."
        user_prompt = prompts.get(analysis_type, prompts["summary"])
        
        # Call Groq API
        if not GROQ_API_KEY:
            return jsonify({
                "success": False,
                "error": "Groq API key not configured"
            }), 500
        
        headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt}
            ],
            "max_tokens": 500,
            "temperature": 0.7
        }
        
        response = requests.post(GROQ_API_URL, json=payload, headers=headers, timeout=30)
        
        if response.status_code != 200:
            return jsonify({
                "success": False,
                "error": f"Groq API error: {response.text}"
            }), 500
        
        groq_response = response.json()
        ai_response = groq_response.get("choices", [{}])[0].get("message", {}).get("content", "")
        
        if not ai_response:
            return jsonify({
                "success": False,
                "error": "No response from Groq"
            }), 500
        
        # Log to database
        try:
            db.execute_query(
                """
                INSERT INTO ocr_analysis_logs (user_id, document_title, analysis_type, 
                                             extracted_text, ai_response, created_at)
                VALUES (%s, %s, %s, %s, %s, NOW())
                """,
                (current_user, document_title, analysis_type, 
                 extracted_text[:500], ai_response[:1000])
            )
        except Exception as db_error:
            print(f"⚠️ Database logging error: {db_error}")
        
        return jsonify({
            "success": True,
            "data": {
                "response": ai_response,
                "confidence": 0.90,
                "analysis_type": analysis_type,
                "character_count": len(extracted_text)
            }
        }), 200
    
    except requests.Timeout:
        return jsonify({
            "success": False,
            "error": "Groq API request timed out"
        }), 504
    
    except Exception as e:
        return jsonify({
            "success": False,
            "error": f"Server error: {str(e)}"
        }), 500
