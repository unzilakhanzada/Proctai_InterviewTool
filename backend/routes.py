# routes.py — auth, candidates, questions, settings, company
from flask import jsonify, request, session
import sqlite3, json, hashlib

def hash_pw(pw): return hashlib.sha256(pw.encode()).hexdigest()

def register(app, get_db):

    @app.route('/company')
    def get_company():
        conn = get_db(); s = {r['key']: r['value'] for r in conn.execute('SELECT key,value FROM settings').fetchall()}; conn.close()
        return jsonify({'name': s.get('company_name','ProctorAI'), 'logo': s.get('company_logo',''),
                        'exam_duration': int(s.get('exam_duration',30)), 'exam_type': s.get('exam_type','static')})

    @app.route('/login', methods=['POST'])
    def candidate_login():
        d = request.get_json(); conn = get_db()
        row = conn.execute('SELECT * FROM candidates WHERE email=? AND password=?',
            (d.get('email','').strip(), hash_pw(d.get('password','')))).fetchone(); conn.close()
        if row: session['candidate_id'] = row['id']; return jsonify({'success': True, 'candidate': {'name': row['name'], 'email': row['email']}})
        return jsonify({'success': False, 'error': 'Invalid credentials'}), 401

    @app.route('/admin/login', methods=['POST'])
    def admin_login():
        d = request.get_json()
        if d.get('username') == 'admin' and d.get('password') == 'admin123':
            session['admin'] = True; return jsonify({'success': True})
        return jsonify({'success': False, 'error': 'Invalid credentials'}), 401

    @app.route('/admin/logout')
    def admin_logout(): session.clear(); return jsonify({'success': True})

    @app.route('/admin/candidates')
    def get_candidates():
        conn = get_db(); rows = conn.execute('SELECT id,name,email,completed,created_at FROM candidates').fetchall(); conn.close()
        return jsonify({'candidates': [dict(r) for r in rows]})

    @app.route('/admin/candidate/add', methods=['POST'])
    def add_candidate():
        d = request.get_json()
        try:
            conn = get_db()
            conn.execute('INSERT INTO candidates(name,email,password) VALUES(?,?,?)', (d['name'], d['email'], hash_pw(d['password'])))
            conn.commit()
            row = conn.execute('SELECT id,name,email,completed FROM candidates WHERE email=?', (d['email'],)).fetchone(); conn.close()
            return jsonify({'success': True, 'candidate': dict(row)})
        except sqlite3.IntegrityError: return jsonify({'success': False, 'error': 'Email already exists'}), 400

    @app.route('/admin/candidate/<int:cid>/delete', methods=['POST'])
    def delete_candidate(cid):
        conn = get_db(); conn.execute('DELETE FROM candidates WHERE id=?', (cid,)); conn.commit(); conn.close()
        return jsonify({'success': True})

    @app.route('/admin/questions')
    def get_questions():
        conn = get_db(); rows = conn.execute('SELECT * FROM questions ORDER BY id').fetchall(); conn.close()
        return jsonify({'questions': [dict(r) for r in rows]})

    @app.route('/admin/questions/add', methods=['POST'])
    def add_question():
        d = request.get_json(); conn = get_db()
        conn.execute('INSERT INTO questions(text,type,options,correct_answer) VALUES(?,?,?,?)',
            (d['text'], d.get('type','text'), json.dumps(d.get('options',[])), d.get('correct_answer','')))
        conn.commit(); row = conn.execute('SELECT * FROM questions ORDER BY id DESC LIMIT 1').fetchone(); conn.close()
        return jsonify({'success': True, 'question': dict(row)})

    @app.route('/admin/questions/<int:qid>/delete', methods=['POST'])
    def delete_question(qid):
        conn = get_db(); conn.execute('DELETE FROM questions WHERE id=?', (qid,)); conn.commit(); conn.close()
        return jsonify({'success': True})

    @app.route('/admin/settings')
    def get_settings():
        conn = get_db(); rows = conn.execute('SELECT key,value FROM settings').fetchall(); conn.close()
        return jsonify({r['key']: r['value'] for r in rows})

    @app.route('/admin/settings/update', methods=['POST'])
    @app.route('/admin/company/update', methods=['POST'])
    def update_settings():
        d = request.get_json(); conn = get_db()
        for k, v in d.items(): conn.execute('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)', (k, str(v)))
        conn.commit(); conn.close(); return jsonify({'success': True})
