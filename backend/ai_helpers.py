# ai_helpers.py — AI chat + grammar/relevance helpers
import os, re, json, requests

OPENROUTER_KEY = os.environ.get('OPENROUTER_API_KEY', '')
AI_MODEL = "mistralai/mistral-small-3.1-24b-instruct:free"

def ai_chat(system, messages):
    if not OPENROUTER_KEY: return "Set OPENROUTER_API_KEY in .env"
    r = requests.post("https://openrouter.ai/api/v1/chat/completions",
        headers={"Authorization": f"Bearer {OPENROUTER_KEY}", "HTTP-Referer": "http://localhost:3000", "Content-Type": "application/json"},
        json={"model": AI_MODEL, "max_tokens": 300,
              "messages": [{"role": "system", "content": system}] + messages},
        timeout=30)
    data = r.json()
    if 'error' in data: raise RuntimeError(f"OpenRouter error: {data['error']}")
    if not data.get('choices'): raise RuntimeError(f"No choices: {data}")
    return data['choices'][0]['message']['content'].strip()

def check_grammar(text):
    if len(text.strip().split()) < 5: return ['Answer too short']
    try:
        resp = ai_chat("Grammar checker. Return ONLY JSON array of issues. Example: [\"wrong tense\"]. If no issues: []",
                       [{"role": "user", "content": f"Check: {text}"}])
        m = re.search(r'\[.*?\]', resp.strip(), re.DOTALL)
        return json.loads(m.group()) if m else []
    except: return []

def check_relevance(question, answer):
    wc = len(answer.strip().split())
    if wc < 5: return {'relevant': False, 'percent': 0, 'reason': 'Too short'}
    words = [w.lower().strip('.,!?') for w in answer.split()]
    if len(set(words)) / max(len(words), 1) < 0.45:
        return {'relevant': False, 'percent': 5, 'reason': 'Repeated/random text'}
    try:
        resp = ai_chat(
            "Strict interview evaluator. Check if answer is relevant (>=80% to pass).\n"
            "Reply ONLY: {\"relevant\": true/false, \"percent\": 0-100, \"reason\": \"one sentence\"}",
            [{"role": "user", "content": f"Question: {question}\nAnswer: {answer}"}])
        m = re.search(r'\{.*?\}', resp.strip(), re.DOTALL)
        if m:
            d = json.loads(m.group())
            pct = int(d.get('percent', 0))
            return {'relevant': pct >= 80, 'percent': pct, 'reason': d.get('reason', '')}
    except: pass
    q_w = set(re.findall(r'\b\w{4,}\b', question.lower()))
    a_w = set(re.findall(r'\b\w{4,}\b', answer.lower()))
    pct = min(75, int(len(q_w & a_w) / max(len(q_w), 1) * 100) + 20)
    return {'relevant': pct >= 80, 'percent': pct, 'reason': 'Keyword overlap'}

def vision_analyze(image_b64, openrouter_key=None):
    key = openrouter_key or OPENROUTER_KEY
    if not key: return {'faces': 1, 'phone': False}
    try:
        r = requests.post("https://openrouter.ai/api/v1/chat/completions",
            headers={"Authorization": f"Bearer {key}", "HTTP-Referer": "http://localhost:3000", "Content-Type": "application/json"},
            json={"model": "anthropic/claude-3-haiku", "max_tokens": 100,
                  "messages": [{"role": "user", "content": [
                      {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{image_b64}"}},
                      {"type": "text", "text": "Analyze webcam. Reply ONLY JSON: {\"faces\": <count>, \"phone\": <true/false>}"}
                  ]}]},
            timeout=10)
        data = r.json()
        if 'error' in data: return {'faces': 1, 'phone': False}
        raw = data['choices'][0]['message']['content'].strip()
        m = re.search(r'\{.*?\}', raw, re.DOTALL)
        if m:
            p = json.loads(m.group())
            return {'faces': int(p.get('faces', 1)), 'phone': bool(p.get('phone', False))}
    except: pass
    return {'faces': 0, 'phone': False}
