# routes_exam.py — exam, proctor, AI interview routes
from flask import jsonify, request, session
import json, re, requests, os
OPENROUTER_KEY = os.environ.get('OPENROUTER_API_KEY', '')
from ai_helpers import ai_chat, check_grammar, check_relevance, vision_analyze

def register(app, get_db):

    @app.route('/exam')
    def get_exam():
        cid = session.get('candidate_id')
        if not cid: return jsonify({'error': 'Not logged in'}), 401
        conn = get_db()
        questions = conn.execute('SELECT * FROM questions ORDER BY id').fetchall()
        s = {r['key']: r['value'] for r in conn.execute('SELECT key,value FROM settings').fetchall()}
        conn.close()
        qs = []
        for q in questions:
            qd = dict(q)
            try: qd['options'] = json.loads(qd['options']) if qd['options'] else []
            except: qd['options'] = []
            qs.append(qd)
        return jsonify({'questions': qs, 'duration_minutes': int(s.get('exam_duration', 30)),
                        'type': s.get('exam_type', 'static'), 'max_questions': int(s.get('max_questions', 10))})

    @app.route('/submit', methods=['POST'])
    def submit_exam():
        cid = session.get('candidate_id')
        if not cid: return jsonify({'error': 'Not logged in'}), 401
        d = request.get_json()
        answers = d.get('answers', {}); proctor = d.get('proctor', {})
        conn = get_db()
        questions = list(conn.execute('SELECT * FROM questions ORDER BY id').fetchall())
        total = max(len(questions), 1); score = 0
        for idx, (_, ans) in enumerate(answers.items()):
            if idx < len(questions):
                q = questions[idx]; correct = q['correct_answer'] or ''
                if q['type'] == 'mcq':
                    if str(ans).strip().lower() == str(correct).strip().lower(): score += 1
                elif correct and ans:
                    kws = [w.lower() for w in correct.split() if len(w) > 3]
                    if kws and sum(1 for kw in kws if kw in str(ans).lower()) / len(kws) >= 0.7: score += 1
        final = round((score / total) * 100, 1)
        w = proctor.get('tab_switches', 0)
        report = {'tab_switches': w, 'multiple_faces': proctor.get('multi_face', 0),
                  'phone_detected': proctor.get('phone_detected', 0), 'no_face_detected': proctor.get('no_face', 0),
                  'risk_level': 'HIGH' if (w > 2 or proctor.get('multi_face', 0) > 0 or proctor.get('phone_detected', 0) > 0) else 'LOW' if w == 0 else 'MEDIUM'}
        conn.execute('INSERT INTO results(candidate_id,answers,score,warnings,cheating_report) VALUES(?,?,?,?,?)',
                     (cid, json.dumps(answers), final, w, json.dumps(report)))
        conn.execute('UPDATE candidates SET completed=1 WHERE id=?', (cid,))
        conn.commit(); conn.close()
        return jsonify({'success': True, 'score': final})

    @app.route('/proctor/event', methods=['POST'])
    def log_proctor():
        cid = session.get('candidate_id'); d = request.get_json()
        if cid:
            conn = get_db()
            conn.execute('INSERT INTO proctor_events(candidate_id,event,count) VALUES(?,?,?)',
                         (cid, d.get('event'), d.get('count', 1)))
            conn.commit(); conn.close()
        return jsonify({'success': True})

    @app.route('/proctor/analyze', methods=['POST'])
    def analyze_frame():
        """Claude Vision-based phone + face detection"""
        cid = session.get('candidate_id')
        d = request.get_json()
        img_data = d.get('image', '')
        if not img_data:
            return jsonify({'error': 'no image'}), 400
        try:
            results = {'faces': 0, 'phone': False, 'warnings': []}
            if not OPENROUTER_KEY:
                return jsonify({'error': 'OPENROUTER_API_KEY not set'}), 500
            base64_image = img_data.split(',')[-1]
            vision_response = requests.post(
                "https://openrouter.ai/api/v1/chat/completions",
                headers={"Authorization": f"Bearer {OPENROUTER_KEY}",
                         "HTTP-Referer": "http://localhost:3000",
                         "Content-Type": "application/json"},
                json={"model": "anthropic/claude-3-haiku", "max_tokens": 100,
                      "messages": [{"role": "user", "content": [
                          {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_image}"}},
                          {"type": "text", "text": "Analyze this webcam frame. Reply ONLY with JSON, no explanation:\n{\n  \"faces\": <number of human faces visible>,\n  \"phone\": <true if a mobile phone/smartphone is visible, false otherwise>\n}\nBe strict: phone=true ONLY if you clearly see a smartphone/mobile device. faces should count only real human faces."}
                      ]}]},
                timeout=10)
            vdata = vision_response.json()
            if 'error' in vdata:
                print(f"Vision API error: {vdata['error']}")
                return jsonify({'faces': 1, 'phone': False, 'warnings': []})
            raw_text = vdata['choices'][0]['message']['content'].strip()
            json_match = re.search(r'\{.*?\}', raw_text, re.DOTALL)
            if json_match:
                parsed = json.loads(json_match.group())
                face_count = int(parsed.get('faces', 1))
                phone_detected = bool(parsed.get('phone', False))
            else:
                face_count = 1
                phone_detected = False
            results['faces'] = face_count
            results['phone'] = phone_detected
            if face_count == 0:
                results['warnings'].append({'type': 'no_face', 'msg': 'Face not visible! Please stay in frame.'})
            elif face_count > 1:
                results['warnings'].append({'type': 'multi_face', 'msg': f'Multiple people detected! ({face_count} faces)'})
            if phone_detected:
                results['warnings'].append({'type': 'phone', 'msg': 'Phone detected! Please put it away.'})
            if cid and results['warnings']:
                conn = get_db()
                for ww in results['warnings']:
                    conn.execute('INSERT INTO proctor_events(candidate_id,event,count) VALUES(?,?,?)',
                                 (cid, ww['type'], 1))
                conn.commit(); conn.close()
            print(f"Vision result: faces={face_count}, phone={phone_detected}")
            return jsonify(results)
        except Exception as e:
            print(f'analyze_frame error: {e}')
            return jsonify({'error': str(e)}), 500

    # ── AI Interview ──────────────────────────────────────────────────────────
    @app.route('/ai/start', methods=['POST'])
    def ai_start():
        cid = session.get('candidate_id')
        if not cid: return jsonify({'error': 'Not logged in'}), 401
        conn = get_db()
        s = {r['key']: r['value'] for r in conn.execute('SELECT key,value FROM settings').fetchall()}
        conn.close()
        max_q = int(s.get('max_questions', 5)); duration = int(s.get('exam_duration', 30))
        session['ai_history'] = []; session['ai_qnum'] = 1; session['ai_max_q'] = max_q
        return jsonify({'question': 'Please introduce yourself — your background, skills, and what you are looking for.',
                        'question_num': 1, 'total_questions': max_q, 'duration_minutes': duration})

    @app.route('/ai/respond', methods=['POST'])
    def ai_respond():
        cid = session.get('candidate_id')
        if not cid: return jsonify({'error': 'Not logged in'}), 401
        d = request.get_json(); history = session.get('ai_history', [])
        qnum = session.get('ai_qnum', 1); max_q = session.get('ai_max_q', 5)
        history.append({'role': 'user', 'content': f"Q{qnum}: {d.get('answer', '')}"})
        session['ai_history'] = history
        if qnum >= max_q: return jsonify({'done': True})
        fallbacks = ['What is your greatest professional strength?',
                     'Describe a challenging project you worked on.',
                     'Where do you see yourself in 5 years?', 'Why are you interested in this role?']
        try:
            nq = ai_chat("Professional interviewer. Ask ONE short follow-up question (1-2 sentences). No repeats.",
                         history + [{"role": "user", "content": "Ask the next question."}])
        except: nq = fallbacks[min(qnum - 1, 3)]
        history.append({'role': 'assistant', 'content': nq})
        session['ai_history'] = history; session['ai_qnum'] = qnum + 1
        return jsonify({'next_question': nq, 'question_num': qnum + 1, 'done': False})

    @app.route('/ai/evaluate', methods=['POST'])
    def ai_evaluate():
        cid = session.get('candidate_id')
        if not cid: return jsonify({'error': 'Not logged in'}), 401
        d = request.get_json() or {}; proctor = d.get('proctor', {})
        history = session.get('ai_history', [])
        user_answers = [h['content'] for h in history if h['role'] == 'user']
        all_questions = ['Please introduce yourself — your background, skills, and what you are looking for.'] + \
                        [h['content'] for h in history if h['role'] == 'assistant']
        per_scores = []; answer_reports = []; total_grammar = 0
        for i, ans in enumerate(user_answers):
            q = all_questions[i] if i < len(all_questions) else 'Tell me about yourself.'
            raw = ans.replace(f'Q{i+1}: ', '', 1)
            grammar = check_grammar(raw); rel = check_relevance(q, raw)
            score = rel['percent'] if rel['relevant'] else min(20, rel['percent'] // 4)
            per_scores.append(score); total_grammar += len(grammar)
            answer_reports.append({'question': q, 'answer': raw, 'relevant': rel['relevant'],
                                   'relevance_pct': rel['percent'], 'reason': rel['reason'],
                                   'grammar_issues': grammar, 'score': score})
        ai_score = round(sum(per_scores) / len(per_scores), 1) if per_scores else 0.0
        failed = [r for r in answer_reports if not r['relevant']]
        try:
            summary = "\n".join([f"Q{i+1}: {r['question']}\nAnswer: {r['answer']}\nResult: {'PASS' if r['relevant'] else 'FAIL'} ({r['relevance_pct']}%)"
                                 for i, r in enumerate(answer_reports)])
            feedback = ai_chat("Strict interviewer. Write 2-3 sentences of critical feedback. No encouraging phrases.",
                               [{"role": "user", "content": f"Evaluation:\n{summary}"}])
        except:
            feedback = f"{len(failed)} answer(s) were not relevant." if failed else "Answers were generally relevant."
        if total_grammar > 0: feedback += f" ({total_grammar} grammar issues found.)"
        cheating_report = {'type': 'ai_interview', 'tab_switches': proctor.get('tab_switches', 0),
                           'multiple_faces': proctor.get('multi_face', 0), 'phone_detected': proctor.get('phone_detected', 0),
                           'no_face_detected': proctor.get('no_face', 0),
                           'risk_level': 'HIGH' if (proctor.get('multi_face', 0) > 0 or proctor.get('phone_detected', 0) > 0 or proctor.get('tab_switches', 0) > 2) else 'LOW',
                           'answer_analysis': answer_reports, 'total_grammar_issues': total_grammar}
        conn = get_db()
        conn.execute('INSERT INTO results(candidate_id,answers,score,warnings,cheating_report) VALUES(?,?,?,?,?)',
                     (cid, json.dumps([h['content'] for h in history]), ai_score,
                      proctor.get('tab_switches', 0), json.dumps(cheating_report)))
        conn.execute('UPDATE candidates SET completed=1 WHERE id=?', (cid,))
        conn.commit(); conn.close()
        return jsonify({'evaluation': f"Score: {int(ai_score)}\nFeedback: {feedback}", 'score': ai_score})
