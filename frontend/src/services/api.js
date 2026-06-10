import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true
})

// ── Company ──────────────────────────────────────────
export const getCompanyInfo    = ()       => api.get('/company')
export const updateCompanyInfo = (data)   => api.post('/admin/company/update', data)

// ── Auth ─────────────────────────────────────────────
export const adminLogin    = (data) => api.post('/admin/login', data)
export const adminLogout   = ()     => api.get('/admin/logout')
export const candidateLogin = (data) => api.post('/login', data)

// ── Candidates ───────────────────────────────────────
export const getCandidates     = ()         => api.get('/admin/candidates')
export const addCandidate      = (data)     => api.post('/admin/candidate/add', data)
export const updateCandidate   = (id, data) => api.post(`/admin/candidate/${id}/update`, data)
export const deleteCandidate   = (id)       => api.post(`/admin/candidate/${id}/delete`)

// ── Questions ────────────────────────────────────────
export const getQuestions    = ()       => api.get('/admin/questions')
export const addQuestion     = (data)   => api.post('/admin/questions/add', data)
export const deleteQuestion  = (id)     => api.post(`/admin/questions/${id}/delete`)

// ── Settings ─────────────────────────────────────────
export const getSettings    = ()     => api.get('/admin/settings')
export const updateSettings = (data) => api.post('/admin/settings/update', data)

// ── Interview ────────────────────────────────────────
export const getExamData   = ()     => api.get('/exam')
export const submitExam    = (data) => api.post('/submit', data)
export const logProctor    = (data) => api.post('/proctor/event', data)

// ── AI ───────────────────────────────────────────────
export const startAI    = ()     => api.post('/ai/start')
export const respondAI  = (data) => api.post('/ai/respond', data)
export const evaluateAI = (data) => api.post('/ai/evaluate', data)

// ── Results ──────────────────────────────────────────
export const getResults      = ()    => api.get('/admin/results')
export const getResultDetail = (id)  => api.get(`/admin/results/${id}`)
export const getResultPDF    = (id)  => `/api/admin/results/${id}/pdf`
