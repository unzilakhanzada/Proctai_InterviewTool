import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminLogin } from '../../services/api'
import Layout from '../../components/Layout'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!form.username || !form.password) {
      setError('Please fill in all fields')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await adminLogin(form)
      if (res.data.success) {
        sessionStorage.setItem('admin_logged_in', 'true')
        navigate('/admin')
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
              <p className="text-slate-500 text-xs">Admin Panel</p>
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 shadow-xl">
            <h2 className="text-white font-semibold text-xl mb-1">Admin Login</h2>
            <p className="text-slate-400 text-sm mb-6">Restricted access — admins only</p>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3 mb-4">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="text-slate-300 text-xs font-medium block mb-1.5">Username</label>
                <input
                  type="text"
                  value={form.username}
                  onChange={e => setForm({ ...form, username: e.target.value })}
                  placeholder="admin"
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
              className="w-full mt-6 bg-primary hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {loading ? 'Signing in...' : 'Access Admin Panel →'}
            </button>

            <div className="mt-4 text-center">
              <button onClick={() => navigate('/')} className="text-slate-500 text-xs hover:text-slate-400">
                ← Back to candidate login
              </button>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
