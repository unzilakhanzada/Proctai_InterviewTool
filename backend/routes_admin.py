# routes_admin.py — Admin results routes
import json

def register(app, get_db):
    @app.route('/admin/results')
    def get_results():
        conn = get_db()
        rows = conn.execute('''SELECT r.id,r.score,r.warnings,r.submitted_at,r.cheating_report,
               c.name as candidate_name,c.email as candidate_email
               FROM results r JOIN candidates c ON r.candidate_id=c.id
               ORDER BY r.submitted_at DESC''').fetchall()
        conn.close()
        return __import__('flask').jsonify({'results': [dict(r) for r in rows]})

    @app.route('/admin/results/<int:rid>')
    def get_result_detail(rid):
        conn = get_db()
        row = conn.execute('''SELECT r.*,c.name as candidate_name,c.email as candidate_email
              FROM results r JOIN candidates c ON r.candidate_id=c.id WHERE r.id=?''', (rid,)).fetchone()
        conn.close()
        if not row: return __import__('flask').jsonify({'error': 'Not found'}), 404
        result = dict(row)
        for f in ['answers', 'cheating_report']:
            try: result[f] = json.loads(result[f]) if result[f] else {}
            except: result[f] = {}
        return __import__('flask').jsonify({'result': result})
