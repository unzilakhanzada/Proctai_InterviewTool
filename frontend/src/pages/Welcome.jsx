import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCompanyInfo } from '../services/api'

export default function Welcome() {
  const navigate = useNavigate()
  const [company, setCompany] = useState({ name: 'ProctorAI', logo: '' })
  const [ready, setReady] = useState(false)

  useEffect(() => {
    getCompanyInfo().then(r => setCompany(r.data)).catch(() => {})
    setTimeout(() => setReady(true), 100)
  }, [])

  const checks = [
    { icon: '📶', label: 'Stable internet connection' },
    { icon: '🎥', label: 'Front-facing camera enabled' },
    { icon: '🤫', label: 'Quiet, distraction-free space' },
    { icon: '📵', label: 'No phones or extra screens' },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0a1628 100%)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      position: 'relative',
      overflow: 'hidden',
    }}>

      {/* Background glow blobs */}
      <div style={{
        position: 'absolute', top: '-80px', left: '50%', transform: 'translateX(-50%)',
        width: '600px', height: '400px',
        background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '-60px', right: '10%',
        width: '300px', height: '300px',
        background: 'radial-gradient(ellipse, rgba(139,92,246,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Top badge */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)',
        borderRadius: '100px', padding: '6px 16px', marginBottom: '40px',
        opacity: ready ? 1 : 0, transition: 'opacity 0.5s ease',
      }}>
        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#6366f1', display: 'inline-block', boxShadow: '0 0 6px #6366f1' }} />
        <span style={{ color: '#a5b4fc', fontSize: '12px', fontWeight: 500, letterSpacing: '0.05em' }}>
          AI-POWERED PROCTORING ACTIVE
        </span>
      </div>

      {/* Logo + Company name */}
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px',
        marginBottom: '48px',
        opacity: ready ? 1 : 0, transform: ready ? 'translateY(0)' : 'translateY(12px)',
        transition: 'all 0.6s ease 0.1s',
      }}>
        {company.logo ? (
          <img src={company.logo} alt="logo"
            style={{ width: '72px', height: '72px', borderRadius: '20px', objectFit: 'contain',
              boxShadow: '0 0 30px rgba(99,102,241,0.4), 0 8px 32px rgba(0,0,0,0.4)' }} />
        ) : (
          <div style={{
            width: '72px', height: '72px', borderRadius: '20px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 30px rgba(99,102,241,0.4), 0 8px 32px rgba(0,0,0,0.4)',
            fontSize: '28px', fontWeight: 800, color: '#fff',
          }}>
            {(company.name?.[0] || 'P').toUpperCase()}
          </div>
        )}

        <div style={{ textAlign: 'center' }}>
          <h1 style={{
            fontSize: '36px', fontWeight: 800, color: '#f1f5f9',
            letterSpacing: '-0.03em', margin: 0, lineHeight: 1.1,
          }}>
            {company.name}
          </h1>
          <p style={{ color: '#64748b', fontSize: '14px', marginTop: '8px', letterSpacing: '0.08em', fontWeight: 500 }}>
            CANDIDATE PORTAL
          </p>
        </div>
      </div>

      {/* Main card */}
      <div style={{
        background: 'rgba(15,23,42,0.8)', backdropFilter: 'blur(20px)',
        border: '1px solid rgba(51,65,85,0.8)', borderRadius: '24px',
        padding: '40px', width: '100%', maxWidth: '420px',
        boxShadow: '0 24px 64px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05)',
        opacity: ready ? 1 : 0, transform: ready ? 'translateY(0)' : 'translateY(16px)',
        transition: 'all 0.6s ease 0.2s',
      }}>

        <div style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#f1f5f9', margin: '0 0 8px 0' }}>
            Welcome, Candidate 👋
          </h2>
          <p style={{ color: '#64748b', fontSize: '13px', lineHeight: 1.6, margin: 0 }}>
            This interview is monitored by AI proctoring. Ensure you meet all requirements before starting.
          </p>
        </div>

        {/* Checklist */}
        <div style={{ marginBottom: '32px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {checks.map((c, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              background: 'rgba(30,41,59,0.6)', border: '1px solid rgba(51,65,85,0.5)',
              borderRadius: '12px', padding: '10px 14px',
            }}>
              <span style={{ fontSize: '16px' }}>{c.icon}</span>
              <span style={{ color: '#94a3b8', fontSize: '13px', fontWeight: 500 }}>{c.label}</span>
              <span style={{ marginLeft: 'auto', color: '#22c55e', fontSize: '13px' }}>✓</span>
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <button
          onClick={() => navigate('/login')}
          style={{
            width: '100%', padding: '14px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            border: 'none', borderRadius: '14px',
            color: '#fff', fontSize: '15px', fontWeight: 700,
            cursor: 'pointer', letterSpacing: '0.01em',
            boxShadow: '0 4px 24px rgba(99,102,241,0.4)',
            transition: 'all 0.2s ease',
          }}
          onMouseEnter={e => e.target.style.transform = 'translateY(-1px)'}
          onMouseLeave={e => e.target.style.transform = 'translateY(0)'}
        >
          Begin Interview →
        </button>
      </div>

      {/* Footer */}
      <div style={{
        marginTop: '32px', display: 'flex', alignItems: 'center', gap: '20px',
        opacity: ready ? 0.5 : 0, transition: 'opacity 0.6s ease 0.4s',
      }}>
        {['🔒 Secure', '🤖 AI-Proctored', '⚖️ Fair Assessment'].map((t, i) => (
          <span key={i} style={{ color: '#475569', fontSize: '11px', fontWeight: 500 }}>{t}</span>
        ))}
      </div>
    </div>
  )
}
