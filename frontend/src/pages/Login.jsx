import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { candidateLogin, getCompanyInfo } from '../services/api'
import Layout from '../components/Layout'

export default function Login() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!form.email || !form.password) {
      setError('Please fill in all fields')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await candidateLogin(form)
      if (res.data.success) {
        const companyRes = await getCompanyInfo()
        const examType = companyRes.data.exam_type || 'static'
        navigate(examType === 'ai' ? '/exam/ai' : '/exam/static')
      } else {
        setError(res.data.error || 'Login failed')
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Server error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout>
      <div className="min-h-screen bg-dark flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <span className="text-white font-bold">P</span>
            </div>
            <div>
              <h1 className="text-white font-bold text-lg leading-none">ProctorAI</h1>
              <p className="text-slate-500 text-xs">Candidate Login</p>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 shadow-xl">
            <h2 className="text-white font-semibold text-xl mb-1">Sign In</h2>
            <p className="text-slate-400 text-sm mb-6">Enter your credentials to proceed</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-slate-300 text-xs font-medium block mb-1.5">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="your@email.com"
                  className="w-full bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
              <div>
                <label className="text-slate-300 text-xs font-medium block mb-1.5">Password</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  onKeyDown={e => e.key === 'Enter' && handleSubmit()}
                  className="w-full bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full mt-6 bg-primary hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors duration-200"
            >
              {loading ? 'Signing in...' : 'Continue to Interview →'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
