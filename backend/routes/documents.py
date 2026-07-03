"""
Document analysis routes.
"""

import json
import os
import re
import uuid
from datetime import datetime
from pathlib import Path

from flask import Blueprint, jsonify, request
from psycopg2.extras import Json
from werkzeug.utils import secure_filename

from auth_utils import token_required
from db import db


documents_bp = Blueprint("documents", __name__, url_prefix="/api/documents")

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOAD_DIR = BASE_DIR / "uploads" / "documents"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png"}
MAX_FILE_SIZE = 10 * 1024 * 1024

CATEGORY_KEYWORDS = {
    "Tenant": ["rent", "tenant", "landlord", "eviction", "premises", "lease", "rented"],
    "Criminal": ["fir", "police", "accused", "offence", "theft", "bail", "arrest", "complaint"],
    "Family": ["marriage", "khula", "divorce", "maintenance", "custody", "dower", "minor"],
    "Property": ["property", "mutation", "registry", "sale deed", "possession", "transfer", "plot"],
    "Labor": ["employee", "employer", "salary", "termination", "wages", "service", "job"],
    "Consumer": ["consumer", "product", "service", "defect", "warranty", "refund", "invoice"],
}

RISK_KEYWORDS = {
    "notice period": ["notice", "period"],
    "payment terms": ["payment", "rent", "salary", "amount", "consideration"],
    "signatures": ["signature", "signed", "witness"],
    "date": ["date", "dated"],
    "CNIC / identity": ["cnic", "identity", "nic"],
    "jurisdiction": ["court", "forum", "police station", "controller"],
}


def extract_pdf_text(path):
    try:
        from pypdf import PdfReader

        reader = PdfReader(str(path))
        pages = []
        for page in reader.pages[:10]:
            pages.append(page.extract_text() or "")
        return "\n".join(pages).strip()
    except Exception as exc:
        print(f"PDF extraction error: {exc}")
        return ""


def extract_text(path, mime_type):
    if mime_type == "application/pdf":
        return extract_pdf_text(path)

    return ""


def detect_category(text, filename):
    haystack = f"{filename} {text}".lower()
    scores = {}
    for category, keywords in CATEGORY_KEYWORDS.items():
        scores[category] = sum(1 for keyword in keywords if keyword in haystack)

    best_category, best_score = max(scores.items(), key=lambda item: item[1])
    return best_category if best_score > 0 else "General"


def split_sentences(text):
    compact = re.sub(r"\s+", " ", text or "").strip()
    if not compact:
        return []
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", compact) if s.strip()]


def analyze_document(text, filename, mime_type):
    category = detect_category(text, filename)
    sentences = split_sentences(text)

    if text:
        summary = " ".join(sentences[:3])
        if len(summary) > 700:
            summary = summary[:700].rsplit(" ", 1)[0] + "..."
    else:
        summary = (
            "Text extraction was limited for this file. If this is a scanned image/PDF, "
            "please upload a clear text-based PDF for deeper analysis."
        )

    lower_text = text.lower()
    missing = []
    present = []
    for label, words in RISK_KEYWORDS.items():
        if any(word in lower_text for word in words):
            present.append(label)
        else:
            missing.append(label)

    key_clauses = []
    for sentence in sentences:
        low = sentence.lower()
        if any(word in low for word in ["rent", "notice", "payment", "termination", "custody", "fir", "refund", "possession"]):
            key_clauses.append(sentence[:260])
        if len(key_clauses) >= 5:
            break

    if not key_clauses:
        key_clauses = [
            f"Detected file type: {mime_type}",
            f"Predicted legal category: {category}",
        ]

    if missing:
        risk_text = "Missing or unclear: " + ", ".join(missing[:4]) + "."
    else:
        risk_text = "Core details appear present, but the document should still be reviewed."

    recommended_action = (
        f"Review the document under {category} law, verify names/dates/signatures, "
        f"and fix these points before filing or relying on it: {risk_text}"
    )

    return {
        "summary": summary,
        "category": category,
        "key_clauses": key_clauses,
        "recommended_action": recommended_action,
    }


def serialize_doc(doc):
    key_clauses = doc.get("key_clauses")
    if isinstance(key_clauses, str):
        try:
            key_clauses = json.loads(key_clauses)
        except Exception:
            key_clauses = []

    return {
        "doc_id": str(doc["doc_id"]),
        "original_filename": doc["original_filename"],
        "mime_type": doc["mime_type"],
        "file_size_bytes": doc["file_size_bytes"],
        "ocr_extracted_text": doc.get("ocr_extracted_text"),
        "ai_summary": doc.get("ai_summary"),
        "key_clauses": key_clauses or [],
        "predicted_category": doc.get("predicted_category"),
        "recommended_action": doc.get("recommended_action"),
        "processing_status": doc["processing_status"],
        "uploaded_at": doc["uploaded_at"].isoformat() if doc.get("uploaded_at") else None,
    }


@documents_bp.route("", methods=["GET"])
@token_required
def list_documents():
    try:
        docs = db.execute_query(
            """SELECT doc_id, original_filename, mime_type, file_size_bytes,
                      ocr_extracted_text, ai_summary, key_clauses, predicted_category,
                      recommended_action, processing_status, uploaded_at
               FROM uploaded_documents
               WHERE user_id = %s
               ORDER BY uploaded_at DESC""",
            (request.user_id,),
            fetch_all=True,
        )
        return jsonify({"documents": [serialize_doc(doc) for doc in docs]}), 200
    except Exception as exc:
        print(f"List documents error: {exc}")
        return jsonify({"error": str(exc)}), 500


@documents_bp.route("/<doc_id>", methods=["GET"])
@token_required
def get_document(doc_id):
    try:
        doc = db.execute_query(
            """SELECT doc_id, original_filename, mime_type, file_size_bytes,
                      ocr_extracted_text, ai_summary, key_clauses, predicted_category,
                      recommended_action, processing_status, uploaded_at
               FROM uploaded_documents
               WHERE user_id = %s AND doc_id = %s""",
            (request.user_id, doc_id),
            fetch_one=True,
        )
        if not doc:
            return jsonify({"error": "Document not found"}), 404
        return jsonify({"document": serialize_doc(doc)}), 200
    except Exception as exc:
        print(f"Get document error: {exc}")
        return jsonify({"error": str(exc)}), 500


@documents_bp.route("/upload", methods=["POST"])
@token_required
def upload_documents():
    try:
        files = request.files.getlist("files")
        if not files:
            single_file = request.files.get("file")
            files = [single_file] if single_file else []

        if not files:
            return jsonify({"error": "No files uploaded"}), 400

        uploaded = []

        for file_obj in files:
            filename = secure_filename(file_obj.filename or "document")
            mime_type = file_obj.mimetype

            if mime_type not in ALLOWED_MIME_TYPES:
                return jsonify({"error": f"Unsupported file type: {mime_type}"}), 400

            file_obj.seek(0, os.SEEK_END)
            file_size = file_obj.tell()
            file_obj.seek(0)

            if file_size <= 0 or file_size > MAX_FILE_SIZE:
                return jsonify({"error": f"Invalid file size for {filename}"}), 400

            doc_id = str(uuid.uuid4())
            stored_name = f"{doc_id}_{filename}"
            stored_path = UPLOAD_DIR / stored_name
            file_obj.save(stored_path)

            extracted_text = extract_text(stored_path, mime_type)
            analysis = analyze_document(extracted_text, filename, mime_type)

            result = db.execute_insert(
                """INSERT INTO uploaded_documents
                   (doc_id, user_id, file_url, original_filename, mime_type,
                    file_size_bytes, ocr_extracted_text, ai_summary, key_clauses,
                    predicted_category, recommended_action, processing_status, uploaded_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'completed', %s)
                   RETURNING doc_id, original_filename, mime_type, file_size_bytes,
                             ocr_extracted_text, ai_summary, key_clauses, predicted_category,
                             recommended_action, processing_status, uploaded_at""",
                (
                    doc_id,
                    request.user_id,
                    str(stored_path),
                    filename,
                    mime_type,
                    file_size,
                    extracted_text,
                    analysis["summary"],
                    Json(analysis["key_clauses"]),
                    analysis["category"],
                    analysis["recommended_action"],
                    datetime.utcnow(),
                ),
            )
            uploaded.append(serialize_doc(result))

        return jsonify({"message": "Document analysis completed", "documents": uploaded}), 201
    except Exception as exc:
        print(f"Upload document error: {exc}")
        return jsonify({"error": str(exc)}), 500
