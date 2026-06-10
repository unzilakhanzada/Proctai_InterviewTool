import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getResults } from '../../services/api'
import Layout from '../../components/Layout'

export default function Results() {
  const navigate = useNavigate()
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getResults()
      .then(res => { setResults(res.data.results || []); setLoading(false) })
      .catch(() => navigate('/admin/login'))
  }, [])

  const scoreColor = (score) => {
    if (score >= 80) return 'text-green-400'
    if (score >= 60) return 'text-yellow-400'
    return 'text-red-400'
  }

  if (loading) return (
    <Layout>
      <div className="min-h-screen bg-dark flex items-center justify-center">
        <div className="text-slate-400 text-sm">Loading results...</div>
      </div>
    </Layout>
  )

  return (
    <Layout>
      <div className="min-h-screen bg-dark flex">
        {/* Mini sidebar */}
        <div className="w-56 min-h-screen border-r border-border bg-card/50 p-3">
          <div className="p-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-white text-sm font-bold">P</span>
              </div>
              <p className="text-white text-sm font-semibold">ProctorAI</p>
            </div>
          </div>
          <button onClick={() => navigate('/admin')} className="w-full text-left px-3 py-2.5 text-sm text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-colors">
            ← Dashboard
          </button>
          <button className="w-full text-left px-3 py-2.5 text-sm text-white bg-primary rounded-xl mt-1">
            📊 Results
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-white text-xl font-semibold">Interview Results</h2>
            <span className="text-slate-400 text-sm">{results.length} submissions</span>
          </div>

          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Candidate</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Date</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Score</th>
                  <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Warnings</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody>
                {results.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-600 text-sm">
                      No results yet. Candidates haven't completed interviews.
                    </td>
                  </tr>
                ) : (
                  results.map(r => (
                    <tr key={r.id} className="border-b border-border/50 hover:bg-white/2 transition-colors">
                      <td className="px-5 py-4">
                        <p className="text-white text-sm">{r.candidate_name}</p>
                        <p className="text-slate-500 text-xs">{r.candidate_email}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-400 text-sm">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <span className={`font-bold text-sm ${scoreColor(r.score)}`}>
                          {r.score != null ? `${r.score}%` : '—'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`text-sm ${r.warnings > 0 ? 'text-yellow-400' : 'text-slate-500'}`}>
                          {r.warnings || 0}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => navigate(`/admin/results/${r.id}`)}
                          className="text-primary hover:text-indigo-400 text-xs transition-colors"
                        >
                          View Details →
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  )
}
