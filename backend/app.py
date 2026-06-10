from flask import Flask
from flask_cors import CORS
import sqlite3, os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'proctorai-dev-secret')
CORS(app, supports_credentials=True, origins=[os.environ.get('FRONTEND_URL', 'http://localhost:3000')])

DB = os.path.join(os.path.dirname(__file__), 'proctorai.db')

def get_db():
    conn = sqlite3.connect(DB); conn.row_factory = sqlite3.Row; return conn

def init_db():
    conn = get_db()
    conn.executescript('''
        CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);
        CREATE TABLE IF NOT EXISTS candidates(
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, email TEXT UNIQUE,
            password TEXT, completed INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS questions(
            id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT,
            type TEXT DEFAULT 'text', options TEXT, correct_answer TEXT);
        CREATE TABLE IF NOT EXISTS results(
            id INTEGER PRIMARY KEY AUTOINCREMENT, candidate_id INTEGER,
            answers TEXT, score REAL, warnings INTEGER DEFAULT 0,
            cheating_report TEXT, submitted_at TEXT DEFAULT CURRENT_TIMESTAMP);
        CREATE TABLE IF NOT EXISTS proctor_events(
            id INTEGER PRIMARY KEY AUTOINCREMENT, candidate_id INTEGER,
            event TEXT, count INTEGER);
    ''')
    for k, v in {'company_name':'ProctorAI','company_logo':'','exam_duration':'30',
                  'exam_type':'static','proctoring':'1','max_questions':'10'}.items():
        conn.execute('INSERT OR IGNORE INTO settings(key,value) VALUES(?,?)', (k, v))
    conn.commit(); conn.close()

import routes, routes_exam, routes_admin
routes.register(app, get_db)
routes_exam.register(app, get_db)
routes_admin.register(app, get_db)

if __name__ == '__main__':
    init_db()
    print("✅ ProctorAI on http://localhost:5000  |  admin / admin123")
    port = int(os.environ.get('PORT', 5000))
app.run(host='0.0.0.0', port=port, debug=False)