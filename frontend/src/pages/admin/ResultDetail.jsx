import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getResultDetail } from '../../services/api'

const riskColor = {
  HIGH:   'text-red-400 bg-red-400/10 border-red-400/30',
  MEDIUM: 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30',
  LOW:    'text-green-400 bg-green-400/10 border-green-400/30'
}

export default function ResultDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getResultDetail(id)
      .then(r => { setResult(r.data.result); setLoading(false) })
      .catch(() => navigate('/admin/results'))
  }, [id])

  if (loading) return (
    <div className="min-h-screen bg-dark flex items-center justify-center">
      <p className="text-slate-400 text-sm">Loading...</p>
    </div>
  )
  if (!result) return null

  const report       = result.cheating_report || {}
  const risk         = report.risk_level || 'LOW'
  const answerAnalysis = report.answer_analysis || []   // new detailed analysis
  const totalGrammar = report.total_grammar_issues || 0

  // Fallback for old results without answer_analysis
  const rawAnswers = result.answers || []
  const answerList = Array.isArray(rawAnswers) ? rawAnswers : Object.values(rawAnswers)

  return (
    <div className="min-h-screen bg-dark p-6">
      <div className="max-w-3xl mx-auto space-y-6">

        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/admin/results')} className="text-slate-400 hover:text-white text-sm">← Back</button>
          <h1 className="text-white font-bold text-xl">Result Detail</h1>
        </div>

        {/* Candidate Info + Score */}
        <div className="bg-card border border-border rounded-2xl p-6 grid grid-cols-2 gap-4">
          <div><p className="text-slate-500 text-xs mb-1">Candidate</p><p className="text-white font-semibold">{result.candidate_name}</p></div>
          <div><p className="text-slate-500 text-xs mb-1">Email</p><p className="text-slate-300 text-sm">{result.candidate_email}</p></div>
          <div><p className="text-slate-500 text-xs mb-1">Submitted</p><p className="text-slate-300 text-sm">{new Date(result.submitted_at).toLocaleString()}</p></div>
          <div>
            <p className="text-slate-500 text-xs mb-1">Score</p>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-bold ${result.score >= 70 ? 'text-green-400' : result.score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                {result.score}%
              </span>
              <div className="flex-1 bg-dark rounded-full h-2">
                <div className="h-2 rounded-full bg-primary transition-all" style={{ width: `${result.score}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* Proctoring Report */}
        <div className="bg-card border border-border rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-semibold">Proctoring Report</h2>
            <span className={`text-xs font-bold px-3 py-1 rounded-full border ${riskColor[risk]}`}>{risk} RISK</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Tab Switches',    val: report.tab_switches    || 0, threshold: 1 },
              { label: 'Multiple Faces',  val: report.multiple_faces  || 0, threshold: 1 },
              { label: 'Phone Detected',  val: report.phone_detected  || 0, threshold: 1 },
              { label: 'No Face Detected',val: report.no_face_detected|| 0, threshold: 3 },
            ].map(({ label, val, threshold }) => (
              <div key={label} className="bg-dark border border-border rounded-xl p-3 flex items-center justify-between">
                <span className="text-slate-400 text-xs">{label}</span>
                <span className={`font-bold text-sm ${val >= threshold ? 'text-red-400' : 'text-green-400'}`}>{val}</span>
              </div>
            ))}
          </div>
          {risk === 'HIGH' && (
            <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-300 text-xs">
              🚨 HIGH RISK: Multiple cheating indicators detected. Manual review recommended.
            </div>
          )}
        </div>

        {/* Answer Analysis — new detailed view */}
        {answerAnalysis.length > 0 ? (
          <div className="bg-card border border-border rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-white font-semibold">Answer Analysis</h2>
              {totalGrammar > 0 && (
                <span className="text-xs text-yellow-400 bg-yellow-400/10 border border-yellow-400/30 px-2 py-1 rounded-full">
                  ⚠ {totalGrammar} grammar issues
                </span>
              )}
            </div>
            <div className="space-y-4">
              {answerAnalysis.map((item, i) => (
                <div key={i} className={`border rounded-xl p-4 ${item.relevant ? 'border-green-500/30 bg-green-500/5' : 'border-red-500/30 bg-red-500/5'}`}>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex-1">
                      <p className="text-slate-400 text-xs mb-1">Q{i+1}: {item.question}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${item.relevant ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {item.relevant ? '✅ PASS' : '❌ FAIL'}
                      </span>
                      <span className={`text-sm font-bold ${item.score >= 70 ? 'text-green-400' : item.score >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {item.score}%
                      </span>
                    </div>
                  </div>

                  <p className="text-white text-sm mb-2 bg-dark/60 rounded-lg px-3 py-2">{item.answer}</p>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="text-slate-500">Relevance: <span className="text-slate-300">{item.relevance_pct}%</span></span>
                    {item.reason && <span className="text-slate-500">— {item.reason}</span>}
                  </div>

                  {item.grammar_issues && item.grammar_issues.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.grammar_issues.map((g, j) => (
                        <span key={j} className="text-xs bg-yellow-400/10 text-yellow-400 border border-yellow-400/20 px-2 py-0.5 rounded-full">
                          {g}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Fallback for old results */
          answerList.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-6">
              <h2 className="text-white font-semibold mb-4">Answers</h2>
              <div className="space-y-3">
                {answerList.map((ans, i) => (
                  <div key={i} className="bg-dark border border-border rounded-xl p-4">
                    <p className="text-slate-500 text-xs mb-1">Question {i + 1}</p>
                    <p className="text-slate-300 text-sm">{typeof ans === 'string' ? ans : JSON.stringify(ans)}</p>
                  </div>
                ))}
              </div>
            </div>
          )
        )}

      </div>
    </div>
  )
}
