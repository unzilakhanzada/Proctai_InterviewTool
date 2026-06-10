import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  getCandidates, addCandidate, deleteCandidate,
  getQuestions, addQuestion, deleteQuestion,
  getSettings, updateSettings,
  adminLogout, getCompanyInfo
} from '../../services/api'
import Layout from '../../components/Layout'

const tabs = ['Candidates', 'Questions', 'Settings']

export default function Dashboard() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('Candidates')
  const [candidates, setCandidates] = useState([])
  const [questions, setQuestions] = useState([])
  const [settings, setSettings] = useState({})
  const [company, setCompany] = useState({})
  const [loading, setLoading] = useState(true)

  // Add candidate form
  const [newCand, setNewCand] = useState({ name: '', email: '', password: '' })
  // Add question form
  const [newQ, setNewQ] = useState({ text: '', type: 'text' })

  useEffect(() => {
    Promise.all([getCandidates(), getQuestions(), getSettings(), getCompanyInfo()])
      .then(([c, q, s, co]) => {
        setCandidates(c.data.candidates || [])
        setQuestions(q.data.questions || [])
        setSettings({ ...s.data, company_name: co.data.name || s.data.company_name || '', company_logo: co.data.logo || s.data.company_logo || '' })
        setCompany(co.data || {})
        setLoading(false)
      })
      .catch(() => navigate('/admin/login'))
  }, [])

  const handleLogout = async () => {
    await adminLogout()
    sessionStorage.removeItem('admin_logged_in')
    navigate('/admin/login')
  }

  const handleAddCandidate = async () => {
    if (!newCand.name || !newCand.email || !newCand.password) return
    const res = await addCandidate(newCand)
    if (res.data.success) {
      setCandidates([...candidates, res.data.candidate])
      setNewCand({ name: '', email: '', password: '' })
    }
  }

  const handleDeleteCandidate = async (id) => {
    await deleteCandidate(id)
    setCandidates(candidates.filter(c => c.id !== id))
  }

  const handleAddQuestion = async () => {
    if (!newQ.text) return
    const res = await addQuestion(newQ)
    if (res.data.success) {
      setQuestions([...questions, res.data.question])
      setNewQ({ text: '', type: 'text' })
    }
  }

  const handleDeleteQuestion = async (id) => {
    await deleteQuestion(id)
    setQuestions(questions.filter(q => q.id !== id))
  }

  const handleSaveSettings = async () => {
    await updateSettings(settings)
    alert('Settings saved!')
  }

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-dark flex items-center justify-center">
          <div className="text-slate-400 text-sm">Loading...</div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="min-h-screen bg-dark">
        {/* Sidebar layout */}
        <div className="flex">
          {/* Sidebar */}
          <div className="w-56 min-h-screen border-r border-border bg-card/50 flex flex-col">
            <div className="p-5 border-b border-border">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <span className="text-white text-sm font-bold">P</span>
                </div>
                <div>
                  <p className="text-white text-sm font-semibold leading-none">ProctorAI</p>
                  <p className="text-slate-500 text-xs">Admin</p>
                </div>
              </div>
            </div>
            <nav className="p-3 flex-1 space-y-1">
              {tabs.map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-colors ${
                    activeTab === tab
                      ? 'bg-primary text-white font-medium'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {tab === 'Candidates' && '👥 '}
                  {tab === 'Questions' && '❓ '}
                  {tab === 'Settings' && '⚙️ '}
                  {tab}
                </button>
              ))}
              <button
                onClick={() => navigate('/admin/results')}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              >
                📊 Results
              </button>
            </nav>
            <div className="p-3 border-t border-border">
              <button
                onClick={handleLogout}
                className="w-full text-left px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-red-400 transition-colors"
              >
                🚪 Logout
              </button>
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 p-8">
            {/* Candidates Tab */}
            {activeTab === 'Candidates' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-white text-xl font-semibold">Candidates</h2>
                  <span className="text-slate-400 text-sm">{candidates.length} total</span>
                </div>

                {/* Add form */}
                <div className="bg-card border border-border rounded-2xl p-5">
                  <p className="text-slate-400 text-xs uppercase tracking-wider mb-4">Add New Candidate</p>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="text"
                      placeholder="Full Name"
                      value={newCand.name}
                      onChange={e => setNewCand({ ...newCand, name: e.target.value })}
                      className="bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                    />
                    <input
                      type="email"
                      placeholder="Email"
                      value={newCand.email}
                      onChange={e => setNewCand({ ...newCand, email: e.target.value })}
                      className="bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                    />
                    <div className="flex gap-2">
                      <input
                        type="password"
                        placeholder="Password"
                        value={newCand.password}
                        onChange={e => setNewCand({ ...newCand, password: e.target.value })}
                        className="flex-1 bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                      />
                      <button
                        onClick={handleAddCandidate}
                        className="bg-primary hover:bg-indigo-500 text-white px-4 rounded-xl text-sm font-medium transition-colors"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                {/* List */}
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Name</th>
                        <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Email</th>
                        <th className="text-left px-5 py-3.5 text-xs text-slate-500 font-medium uppercase tracking-wider">Status</th>
                        <th className="px-5 py-3.5"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {candidates.length === 0 ? (
                        <tr><td colSpan={4} className="px-5 py-8 text-center text-slate-600 text-sm">No candidates yet</td></tr>
                      ) : (
                        candidates.map(c => (
                          <tr key={c.id} className="border-b border-border/50 hover:bg-white/2 transition-colors">
                            <td className="px-5 py-4 text-white text-sm">{c.name}</td>
                            <td className="px-5 py-4 text-slate-400 text-sm">{c.email}</td>
                            <td className="px-5 py-4">
                              <span className={`text-xs px-2 py-1 rounded-full border ${
                                c.completed
                                  ? 'bg-green-500/10 text-green-400 border-green-500/20'
                                  : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                              }`}>
                                {c.completed ? 'Completed' : 'Pending'}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-right">
                              <button
                                onClick={() => handleDeleteCandidate(c.id)}
                                className="text-slate-500 hover:text-red-400 text-xs transition-colors"
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Questions Tab */}
            {activeTab === 'Questions' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-white text-xl font-semibold">Questions</h2>
                  <span className="text-slate-400 text-sm">{questions.length} total</span>
                </div>

                {/* Add form */}
                <div className="bg-card border border-border rounded-2xl p-5">
                  <p className="text-slate-400 text-xs uppercase tracking-wider mb-4">Add New Question</p>
                  <div className="space-y-3">
                    <textarea
                      placeholder="Question text..."
                      value={newQ.text}
                      onChange={e => setNewQ({ ...newQ, text: e.target.value })}
                      rows={2}
                      className="w-full bg-dark border border-border text-white placeholder-slate-600 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary resize-none"
                    />
                    <div className="flex gap-3">
                      <select
                        value={newQ.type}
                        onChange={e => setNewQ({ ...newQ, type: e.target.value })}
                        className="bg-dark border border-border text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary"
                      >
                        <option value="text">Text Answer</option>
                        <option value="mcq">MCQ</option>
                      </select>
                      <button
                        onClick={handleAddQuestion}
                        className="bg-primary hover:bg-indigo-500 text-white px-5 rounded-xl text-sm font-medium transition-colors"
                      >
                        Add Question
                      </button>
                    </div>
                  </div>
                </div>

                {/* List */}
                <div className="space-y-3">
                  {questions.length === 0 ? (
                    <div className="bg-card border border-border rounded-2xl py-10 text-center text-slate-600 text-sm">
                      No questions yet
                    </div>
                  ) : (
                    questions.map((q, i) => (
                      <div key={q.id} className="bg-card border border-border rounded-xl px-5 py-4 flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <span className="text-slate-600 text-sm font-mono mt-0.5">{String(i + 1).padStart(2, '0')}</span>
                          <div>
                            <p className="text-white text-sm">{q.text || q.question}</p>
                            <span className="text-xs text-slate-500 mt-1 block">{q.type || 'text'}</span>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="text-slate-500 hover:text-red-400 text-xs shrink-0 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === 'Settings' && (
              <div className="space-y-6 max-w-lg">
                <h2 className="text-white text-xl font-semibold">Settings</h2>

                <div className="bg-card border border-border rounded-2xl p-6 space-y-5">
                  <div>
                    <label className="text-slate-300 text-xs font-medium block mb-1.5">Company Name</label>
                    <input
                      type="text"
                      value={settings.company_name || ''}
                      onChange={e => setSettings({ ...settings, company_name: e.target.value })}
                      placeholder="e.g. Acme Corp"
                      className="w-full bg-dark border border-border text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 text-xs font-medium block mb-1.5">Company Logo URL</label>
                    <input
                      type="text"
                      value={settings.company_logo || ''}
                      onChange={e => setSettings({ ...settings, company_logo: e.target.value })}
                      placeholder="https://yoursite.com/logo.png"
                      className="w-full bg-dark border border-border text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                    {settings.company_logo && (
                      <img src={settings.company_logo} alt="preview" className="mt-2 w-12 h-12 rounded-xl object-contain border border-border" />
                    )}
                  </div>
                  <div>
                    <label className="text-slate-300 text-xs font-medium block mb-1.5">Exam Duration (minutes)</label>
                    <input
                      type="number"
                      value={settings.exam_duration || 30}
                      onChange={e => setSettings({ ...settings, exam_duration: e.target.value })}
                      className="w-full bg-dark border border-border text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 text-xs font-medium block mb-1.5">Max Questions per Exam</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={settings.max_questions || 10}
                      onChange={e => setSettings({ ...settings, max_questions: e.target.value })}
                      className="w-full bg-dark border border-border text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                    <p className="text-slate-600 text-xs mt-1">Static: limits questions shown. AI: total interview questions.</p>
                  </div>
                  <div>
                    <label className="text-slate-300 text-xs font-medium block mb-1.5">Exam Type</label>
                    <select
                      value={settings.exam_type || 'static'}
                      onChange={e => setSettings({ ...settings, exam_type: e.target.value })}
                      className="w-full bg-dark border border-border text-white rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    >
                      <option value="static">Static (Fixed Questions)</option>
                      <option value="ai">AI Interview (Dynamic)</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between py-1">
                    <div>
                      <p className="text-slate-300 text-sm">Enable Proctoring</p>
                      <p className="text-slate-500 text-xs">Camera + tab switch detection</p>
                    </div>
                    <button
                      onClick={() => setSettings({ ...settings, proctoring: !settings.proctoring })}
                      className={`w-11 h-6 rounded-full transition-colors relative ${settings.proctoring ? 'bg-primary' : 'bg-slate-700'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${settings.proctoring ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={handleSaveSettings}
                  className="bg-primary hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
                >
                  Save Settings
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}
