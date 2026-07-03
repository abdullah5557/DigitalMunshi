"""
DigitalMunshi — Flask API
Complete Authentication & Route Implementation
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import os
import sys
import requests
from dotenv import load_dotenv

# Load env
load_dotenv()

# Services path
sys.path.append(os.path.join(os.path.dirname(__file__), 'services'))

# Import routes
from routes.auth import auth_bp
from routes.users import users_bp
from routes.chat import chat_bp
from routes.lawyers import lawyers_bp
from routes.appointments import appointments_bp
from routes.documents import documents_bp
from routes.ocr import ocr_bp

from config import JWT_CONFIG
from auth_utils import verify_token
from db import db

app = Flask(__name__)

# ===== JWT Configuration =====
app.config['JWT_SECRET_KEY'] = JWT_CONFIG['secret']
app.config['JWT_ALGORITHM'] = JWT_CONFIG['algorithm']
jwt = JWTManager(app)

# ===== CORS Configuration =====
CORS(app, resources={
    r"/api/*": {
        "origins": "*",
        "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        "allow_headers": ["Content-Type", "Authorization"]
    }
})

# ===== Groq Config =====
GROQ_API_KEY = os.getenv('GROQ_API_KEY')
GROQ_API_URL = os.getenv(
    'GROQ_API_URL',
    'https://api.groq.com/openai/v1/chat/completions'
)
GROQ_MODEL = os.getenv('GROQ_MODEL', 'llama-3.3-70b-versatile')

if not GROQ_API_KEY:
    print("⚠️ GROQ_API_KEY missing in .env")

# ===== Load Services =====
print("📥 Loading models...")

classifier = None
retriever = None

try:
    from classifier import QueryClassifier
    classifier = QueryClassifier()
    print("✅ Classifier ready")
except Exception as e:
    print("⚠️  Classifier not loaded (optional):", str(e)[:100])

try:
    from retriever import DocumentRetriever
    retriever = DocumentRetriever()
    print("✅ Retriever ready")
except Exception as e:
    print("⚠️  Retriever not loaded (optional):", str(e)[:100])

# ===== Register Blueprints =====
app.register_blueprint(auth_bp)
app.register_blueprint(users_bp)
app.register_blueprint(chat_bp)
app.register_blueprint(lawyers_bp)
app.register_blueprint(appointments_bp)
app.register_blueprint(documents_bp)
app.register_blueprint(ocr_bp)

print("🟢 Backend ready")


# =========================================================
# 🔥 GROQ GENERATOR (FIXED MEMORY SAFE VERSION)
# =========================================================
def append_model_metadata(answer, category, confidence):
    confidence_percent = round(float(confidence or 0) * 100, 1)
    return (
        f"{answer}\n\n"
        f"Category: {category}\n"
        f"Confidence: {confidence_percent}%"
    )


def get_request_user_id():
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return None

    payload = verify_token(auth_header.split(' ', 1)[1])
    return payload.get('user_id') if payload else None


def load_session_context(session_id, user_id, limit=10):
    if not session_id or not user_id:
        return ""

    try:
        messages = db.execute_query(
            '''SELECT role, content_text, created_at
               FROM chat_messages
               WHERE session_id = %s AND user_id = %s
               ORDER BY created_at DESC
               LIMIT %s''',
            (session_id, user_id, limit),
            fetch_all=True
        )
    except Exception as e:
        print("⚠️ Conversation context load failed:", e)
        return ""

    messages = list(reversed(messages or []))
    context_lines = []
    for msg in messages:
        role = "User" if msg["role"] == "user" else "Assistant"
        text = str(msg["content_text"]).strip()
        if len(text) > 900:
            text = text[:900] + "..."
        context_lines.append(f"{role}: {text}")

    return "\n".join(context_lines)


def generate_answer_with_groq(question, category, documents, conversation_context=""):

    if not GROQ_API_KEY:
        return "❌ GROQ_API_KEY missing"

    # ===== Document Context =====
    if documents:
        doc_context = "\n\n".join([
            f"{doc.get('title','')}\nSection: {doc.get('section','N/A')}\n{doc.get('content', doc.get('body',''))}"
            for doc in documents
        ])
    else:
        doc_context = "No relevant documents found."

    # ===== SAFE MEMORY HANDLING =====
    convo = ""

    if conversation_context:
        convo = f"\nPrevious Conversation:\n{str(conversation_context)}\n"

    # ===== PROMPTS =====
    system_prompt = (
        "You are DigitalMunshi, an AI legal assistant for Pakistani law.\n"
        "Rules:\n"
        "- Use only given documents to answer legal questions\n"
        "- Previous Conversation is provided ONLY as background context to understand follow-up questions\n"
        "- NEVER summarize, list, or repeat the Previous Conversation in your response unless the user explicitly asks 'what did I say earlier' or similar\n"
        "- Answer ONLY the Current Question directly, do not narrate or recap the conversation history\n"
        "- Answer in Roman Urdu\n"
        "- Do not hallucinate law sections"
    )

    user_prompt = f"""
Category: {category}

{convo}

Legal Documents:
{doc_context}

Current Question:
{question}

Answer clearly in Roman Urdu.
"""

    try:
        resp = requests.post(
            GROQ_API_URL,
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {GROQ_API_KEY}"
            },
            json={
                "model": GROQ_MODEL,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                "max_tokens": 800,
                "temperature": 0.3
            },
            timeout=30
        )

        if resp.status_code == 200:
            return resp.json()["choices"][0]["message"]["content"]

        return f"API Error: {resp.status_code} - {resp.text}"

    except Exception as e:
        return f"Error: {str(e)}"


# =========================================================
# API ROUTE
# =========================================================
@app.route('/api/ask', methods=['POST'])
def ask_question():

    try:
        data = request.get_json(force=True)

        question = data.get('question', '').strip()
        conversation_context = data.get('conversation_context', '')
        session_id = data.get('session_id')

        if not question:
            return jsonify({
                'error': 'Question cannot be empty',
                'success': False
            }), 400

        print(f"📩 Question: {question}")

        if not conversation_context and session_id:
            conversation_context = load_session_context(
                session_id,
                get_request_user_id()
            )

        # ===== CLASSIFY =====
        if classifier:
            classification = classifier.classify(question)
        else:
            classification = {'category': 'General', 'confidence': 0.5}

        category = classification.get('category', 'General')
        confidence = classification.get('confidence', 0.5)

        # ===== RETRIEVE =====
        if retriever:
            documents = retriever.retrieve(question, top_k=5)
        else:
            documents = []

        # ===== GENERATE =====
        answer = generate_answer_with_groq(
            question,
            category,
            documents,
            conversation_context
        )
        answer = append_model_metadata(answer, category, confidence)

        # ===== RESPONSE =====
        return jsonify({
            'question': question,
            'answer': answer,
            'category': category,
            'confidence': round(confidence, 3),
            'documents': documents,
            'success': True
        }), 200

    except Exception as e:
        print("❌ Error:", e)
        return jsonify({
            'error': str(e),
            'success': False
        }), 500


# =========================================================
# HEALTH CHECK
# =========================================================
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'OK',
        'model': GROQ_MODEL,
        'classifier': 'Ready' if classifier else 'Not ready',
        'retriever': 'Ready' if retriever else 'Not ready',
        'groq_api': 'OK' if GROQ_API_KEY else 'Missing'
    })


# =========================================================
# RUN SERVER
# =========================================================
if __name__ == '__main__':
    app.run(debug=False, use_reloader=False, host="0.0.0.0", port=5000)
    
