import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'

export default function ThankYou() {
  const navigate = useNavigate()
  return (
    <Layout>
      <div className="min-h-screen bg-dark flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          {/* Check icon */}
          <div className="w-20 h-20 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-6">
            <svg className="w-10 h-10 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">Exam Submitted!</h1>
          <p className="text-slate-400 text-sm leading-relaxed mb-8">
            Your interview has been recorded and submitted successfully. Results will be reviewed by the admin.
          </p>

          <div className="bg-card border border-border rounded-2xl p-5 text-left space-y-3 mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                <span className="text-green-400 text-sm">✓</span>
              </div>
              <span className="text-slate-300 text-sm">Answers recorded</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                <span className="text-green-400 text-sm">✓</span>
              </div>
              <span className="text-slate-300 text-sm">Proctoring log saved</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <span className="text-primary text-sm">⏳</span>
              </div>
              <span className="text-slate-300 text-sm">Awaiting admin review</span>
            </div>
          </div>

          <button
            onClick={() => navigate('/')}
            className="w-full bg-primary hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </Layout>
  )
}
