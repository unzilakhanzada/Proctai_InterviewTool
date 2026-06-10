import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { getExamData, submitExam } from '../services/api'
import useProctor, { speak } from '../services/useProctor'

export default function ExamStatic() {
  const navigate = useNavigate()
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [current, setCurrent] = useState(0)
  const [timeLeft, setTimeLeft] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [warning, setWarning] = useState(null)
  const videoRef = useRef(null)
  const timerRef = useRef(null)

  const onWarning = useCallback(({ msg }) => {
    setWarning(msg)
    speak(msg.replace(/[⚠️🚨📱]/g, ''))
    setTimeout(() => setWarning(null), 4000)
  }, [])

  const { startMonitoring, stopMonitoring, getReport } = useProctor({ videoRef, onWarning })

  useEffect(() => {
    getExamData()
      .then(res => {
        setQuestions(res.data.questions || [])
        setTimeLeft((res.data.duration_minutes || 30) * 60)
        setLoading(false)
        startCamera()
        startMonitoring()
        speak('Exam started. Good luck!')
      })
      .catch(() => navigate('/login'))
    return () => stopMonitoring()
  }, [])

  useEffect(() => {
    if (timeLeft === null) return
    if (timeLeft <= 0) { handleSubmit(); return }
    if (timeLeft === 300) speak('5 minutes remaining.')
    timerRef.current = setTimeout(() => setTimeLeft(t => t - 1), 1000)
    return () => clearTimeout(timerRef.current)
  }, [timeLeft])

  // Speak question when changed
  useEffect(() => {
    if (questions[current]) speak(questions[current].text || questions[current].question)
  }, [current, questions])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch {}
  }

  const handleSubmit = async () => {
    setSubmitting(true); stopMonitoring()
    try {
      await submitExam({ answers, proctor: getReport() })
      navigate('/thankyou')
    } catch { setSubmitting(false) }
  }

  const fmt = s => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`
  const q = questions[current]
  const report = getReport()
  const totalWarnings = (report.tab_switches||0) + (report.multi_face||0) + (report.phone_detected||0)

  if (loading) return (
    <div className="min-h-screen bg-dark flex items-center justify-center">
      <div className="text-center"><div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" /><p className="text-slate-400 text-sm">Loading exam...</p></div>
    </div>
  )

  return (
    <div className="min-h-screen bg-dark">
      {warning && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500/90 text-white text-sm px-5 py-3 rounded-xl shadow-lg animate-bounce">
          {warning}
        </div>
      )}
      <div className="border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-sm">Q {current+1}/{questions.length}</span>
          {totalWarnings > 0 && <span className="text-yellow-400 text-xs bg-yellow-400/10 border border-yellow-400/20 px-2 py-0.5 rounded-full">⚠ {totalWarnings} warnings</span>}
        </div>
        <div className={`font-mono text-lg font-bold ${timeLeft < 300 ? 'text-red-400' : 'text-white'}`}>
          {timeLeft !== null ? fmt(timeLeft) : '--:--'}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-5">
          {q && (
            <div className="bg-card border border-border rounded-2xl p-6">
              <div className="flex items-center justify-between mb-3">
                <p className="text-slate-400 text-xs uppercase tracking-widest">Question {current+1}</p>
                <button onClick={() => speak(q.text || q.question)} className="text-xs text-slate-500 hover:text-primary border border-border px-2 py-1 rounded-lg">🔊 Read</button>
              </div>
              <p className="text-white text-lg leading-relaxed mb-5">{q.text || q.question}</p>
              {q.options?.length > 0 ? (
                <div className="space-y-3">
                  {q.options.map((opt, i) => (
                    <button key={i} onClick={() => setAnswers({...answers,[current]:opt})}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-colors ${answers[current]===opt?'border-primary bg-primary/10 text-white':'border-border text-slate-300 hover:border-slate-500'}`}>
                      <span className="font-medium mr-2">{String.fromCharCode(65+i)}.</span>{opt}
                    </button>
                  ))}
                </div>
              ) : (
                <textarea value={answers[current]||''} onChange={e => setAnswers({...answers,[current]:e.target.value})}
                  placeholder="Type your answer..." rows={6}
                  className="w-full bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none" />
              )}
            </div>
          )}
          <div className="flex items-center justify-between">
            <button onClick={() => setCurrent(c => Math.max(0,c-1))} disabled={current===0}
              className="px-5 py-2.5 border border-border text-slate-300 rounded-xl text-sm hover:border-slate-500 disabled:opacity-30 disabled:cursor-not-allowed">← Previous</button>
            {current < questions.length-1 ? (
              <button onClick={() => setCurrent(c => c+1)} className="px-5 py-2.5 bg-primary hover:bg-indigo-500 text-white rounded-xl text-sm font-medium">Next →</button>
            ) : (
              <button onClick={handleSubmit} disabled={submitting} className="px-5 py-2.5 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold">
                {submitting ? 'Submitting...' : 'Submit Exam ✓'}
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border flex items-center gap-2">
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" /><span className="text-xs text-slate-400">Camera Active</span>
            </div>
            <video ref={videoRef} autoPlay muted className="w-full aspect-video object-cover" />
            <div className="px-3 py-2 text-xs space-y-1">
              <div className="flex justify-between text-slate-500"><span>Tab switches</span><span className={report.tab_switches>0?'text-yellow-400':'text-green-400'}>{report.tab_switches||0}</span></div>
              <div className="flex justify-between text-slate-500"><span>Multi-face</span><span className={report.multi_face>0?'text-red-400':'text-green-400'}>{report.multi_face||0}</span></div>
              <div className="flex justify-between text-slate-500"><span>Phone det.</span><span className={report.phone_detected>0?'text-red-400':'text-green-400'}>{report.phone_detected||0}</span></div>
            </div>
          </div>
          <div className="bg-card border border-border rounded-2xl p-4">
            <p className="text-xs text-slate-500 mb-3">Questions</p>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((_,i) => (
                <button key={i} onClick={() => setCurrent(i)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${i===current?'bg-primary text-white':answers[i]?'bg-green-600/20 text-green-400 border border-green-600/30':'bg-dark text-slate-500 border border-border hover:border-slate-500'}`}>
                  {i+1}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
