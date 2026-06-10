// ExamAI.jsx — Auto mic on after AI question, silence = auto submit
import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { startAI, respondAI, evaluateAI } from '../services/api'
import useProctor, { speak, stopSpeaking } from '../services/useProctor'
import useAutoVoice from '../services/useAutoVoice'
import ProctoringPanel from '../components/ProctoringPanel'

export default function ExamAI() {
  const navigate = useNavigate()
  const [question, setQuestion]     = useState('')
  const [qNum, setQNum]             = useState(0)
  const [totalQ, setTotalQ]         = useState(5)
  const [answer, setAnswer]         = useState('')
  const [loading, setLoading]       = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [warning, setWarning]       = useState(null)
  const [timeLeft, setTimeLeft]     = useState(null)
  const [stats, setStats]           = useState({ tab_switches:0, multi_face:0, phone_detected:0, no_face:0 })
  const videoRef  = useRef(null)
  const answerRef = useRef('')

  const onWarning = useCallback(({ msg }) => {
    setWarning(msg); setTimeout(() => setWarning(null), 5000)
  }, [])

  const { startMonitoring, stopMonitoring, getReport } = useProctor({ videoRef, onWarning })

  // ── Submit & move to next question ───────────────────────────────────────
  const handleNext = useCallback(async (text) => {
    const finalAnswer = (text ?? answerRef.current).trim()
    if (!finalAnswer || submitting) return
    stopVoiceRef.current?.()
    setSubmitting(true)
    try {
      const res = await respondAI({ answer: finalAnswer, question_num: qNum })
      if (res.data.done) {
        stopMonitoring()
        await evaluateAI({ proctor: getReport() }).catch(() => {})
        navigate('/thankyou')
      } else {
        const nq = res.data.next_question
        setQuestion(nq); setQNum(res.data.question_num)
        setAnswer(''); answerRef.current = ''
        speak(nq)
        setTimeout(() => startVoiceRef.current?.((t) => { setAnswer(t); answerRef.current = t }),
          estimateDuration(nq))
      }
    } catch(e) { console.error(e) }
    finally { setSubmitting(false) }
  }, [qNum, submitting, stopMonitoring, getReport, navigate])

  const { recording, startVoice, stopVoice, estimateTTSDuration: estimateDuration, silenceMs } =
    useAutoVoice({ onSilenceSubmit: handleNext })

  const startVoiceRef = useRef(startVoice)
  const stopVoiceRef  = useRef(stopVoice)
  useEffect(() => { startVoiceRef.current = startVoice; stopVoiceRef.current = stopVoice }, [startVoice, stopVoice])

  // ── Timer ────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (timeLeft === null) return
    if (timeLeft <= 0) { handleNext(answerRef.current); return }
    if (timeLeft === 60) speak('1 minute remaining.')
    const t = setTimeout(() => setTimeLeft(n => n - 1), 1000)
    return () => clearTimeout(t)
  }, [timeLeft])

  const fmt = s => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`

  // ── Init ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(s => { if (videoRef.current) videoRef.current.srcObject = s }).catch(() => {})
    startAI().then(res => {
      const q = res.data.question
      setQuestion(q); setQNum(res.data.question_num)
      setTotalQ(res.data.total_questions || 5)
      setTimeLeft((res.data.duration_minutes || 30) * 60)
      setLoading(false); setTimeout(() => startMonitoring(), 3000)
      speak(q)
      setTimeout(() => startVoiceRef.current?.((t) => { setAnswer(t); answerRef.current = t }), estimateDuration(q))
    }).catch(() => navigate('/login'))
    const t = setInterval(() => setStats({ ...getReport() }), 2000)
    return () => { clearInterval(t); stopMonitoring(); stopSpeaking(); stopVoiceRef.current?.() }
  }, [])

  if (loading) return (
    <div className="min-h-screen bg-dark flex items-center justify-center">
      <div className="text-center">
        <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"/>
        <p className="text-slate-400 text-sm">Preparing AI interview, please wait...</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-dark">
      {warning && <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-500/90 text-white text-sm px-5 py-3 rounded-xl shadow-lg animate-bounce">{warning}</div>}

      <div className="border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-slate-400 text-sm">Question {qNum} / {totalQ}</span>
          <span className="text-xs bg-primary/10 text-primary border border-primary/20 px-2 py-0.5 rounded-full">AI Mode</span>
          {recording && <span className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 px-2 py-0.5 rounded-full animate-pulse">🎤 Listening...</span>}
        </div>
        {timeLeft !== null && <span className={`font-mono text-lg font-bold ${timeLeft<60?'text-red-400 animate-pulse':timeLeft<300?'text-yellow-400':'text-white'}`}>{fmt(timeLeft)}</span>}
      </div>

      <div className="max-w-4xl mx-auto px-6 py-8 grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-5">
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-primary/20 flex items-center justify-center"><span className="text-primary text-xs font-bold">AI</span></div>
              <span className="text-slate-400 text-xs">Interviewer</span>
              <button onClick={() => speak(question)} className="ml-auto text-xs text-slate-500 hover:text-primary border border-border px-2 py-1 rounded-lg">🔊 Replay</button>
            </div>
            <p className="text-white text-lg leading-relaxed">{question}</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-slate-400 text-xs">Your Answer</span>
              <div className="flex gap-2">
                {!recording
                  ? <button onClick={() => startVoice((t) => { setAnswer(t); answerRef.current = t })} className="text-xs px-3 py-1.5 rounded-lg border border-border text-slate-400 hover:border-slate-500">🎤 Mic On</button>
                  : <button onClick={stopVoice} className="text-xs px-3 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400"> ⏹ Stop</button>
                }
              </div>
            </div>
            <textarea value={answer} onChange={e => { setAnswer(e.target.value); answerRef.current = e.target.value }}
              placeholder="Mic turns on automatically after the question... or type here"
              rows={6} className="w-full bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none"/>
            {answer && <div className="mt-1.5 text-right text-xs text-slate-600">{answer.trim().split(/\s+/).length} words</div>}
          </div>

          <p className="text-center text-xs text-slate-500 bg-card border border-border rounded-xl py-2">
          Answer auto-submits after {silenceMs/1000} seconds of silence
          </p>

          <button onClick={() => handleNext()} disabled={submitting || !answer.trim()}
            className="w-full bg-primary hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors">
            {submitting ? 'Processing.....' : qNum >= totalQ ? 'Finished Interview ✓' : 'Submit Answer →'}
          </button>
        </div>
        <div><ProctoringPanel videoRef={videoRef} stats={stats}/></div>
      </div>
    </div>
  )
}
