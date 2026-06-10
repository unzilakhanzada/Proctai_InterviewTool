// useProctor.js — Fullscreen lock + backend detection
import { useEffect, useRef, useCallback } from 'react'
import { logProctor } from './api'
import axios from 'axios'

export function speak(text, lang = 'en-US') {
  if (!window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = lang; u.rate = 0.95; u.pitch = 1
  window.speechSynthesis.speak(u)
}
export function stopSpeaking() { window.speechSynthesis?.cancel() }

async function analyzeWithBackend(canvas) {
  try {
    const res = await axios.post('/api/proctor/analyze',
      { image: canvas.toDataURL('image/jpeg', 0.7) },
      { withCredentials: true, timeout: 8000 }
    )
    return res.data
  } catch (e) { return null }
}

export default function useProctor({ videoRef, onWarning, enabled = true }) {
  const data         = useRef({ tab_switches: 0, multi_face: 0, phone_detected: 0, no_face: 0 })
  const canvas       = useRef(document.createElement('canvas'))
  const interval     = useRef(null)
  const noFaceConsec = useRef(0)
  const monitoring   = useRef(false)

  const requestFS = useCallback(() => {
    const el = document.documentElement
    ;(el.requestFullscreen || el.webkitRequestFullscreen || el.mozRequestFullScreen)?.call(el)
  }, [])

  useEffect(() => {
    if (!enabled) return
    requestFS()
    const onFSChange = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement && monitoring.current) {
        data.current.tab_switches++
        logProctor({ event: 'fullscreen_exit', count: data.current.tab_switches })
        onWarning?.({ type: 'fullscreen_exit', msg: '⚠️ Warning: Do not exit fullscreen!', data: { ...data.current } })
        setTimeout(() => { if (monitoring.current) requestFS() }, 1000)
      }
    }
    document.addEventListener('fullscreenchange', onFSChange)
    document.addEventListener('webkitfullscreenchange', onFSChange)
    return () => {
      document.removeEventListener('fullscreenchange', onFSChange)
      document.removeEventListener('webkitfullscreenchange', onFSChange)
    }
  }, [enabled, requestFS, onWarning])

  useEffect(() => {
    if (!enabled) return
    const onVis = () => {
      if (document.hidden && monitoring.current) {
        data.current.tab_switches++
        logProctor({ event: 'tab_switch', count: data.current.tab_switches })
        onWarning?.({ type: 'tab_switch', msg: '⚠️ Tab switch detected!', data: { ...data.current } })
      }
    }
    const onKey = (e) => {
      if (!monitoring.current) return
      const blocked = e.key === 'F11' || e.key === 'F12' ||
        (e.ctrlKey && ['w','t','n'].includes(e.key.toLowerCase())) ||
        (e.altKey && (e.key === 'F4' || e.key === 'Tab')) ||
        (e.ctrlKey && e.key === 'Tab')
      if (blocked) { e.preventDefault(); e.stopPropagation() }
    }
    const noCtx = (e) => { if (monitoring.current) e.preventDefault() }
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('contextmenu', noCtx)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('contextmenu', noCtx)
    }
  }, [enabled, onWarning])

  const getFrame = useCallback(() => {
    const v = videoRef?.current
    if (!v || v.readyState < 2 || !v.videoWidth) return null
    canvas.current.width = v.videoWidth || 320
    canvas.current.height = v.videoHeight || 240
    canvas.current.getContext('2d').drawImage(v, 0, 0, canvas.current.width, canvas.current.height)
    return canvas.current
  }, [videoRef])

  const analyzeFrame = useCallback(async () => {
    const f = getFrame(); if (!f) return
    const result = await analyzeWithBackend(f); if (!result) return
    if (result.faces === 0) {
      if (++noFaceConsec.current === 3) {
        data.current.no_face++
        onWarning?.({ type: 'no_face', msg: '⚠️ Please keep your face visible in the camera!', data: { ...data.current } })
      }
    } else {
      noFaceConsec.current = 0
      if (result.faces > 1) {
        data.current.multi_face++
        onWarning?.({ type: 'multi_face', msg: `🚨 Multiple persons detected! (${result.faces})`, data: { ...data.current } })
      }
    }
    if (result.phone) {
      data.current.phone_detected++
      onWarning?.({ type: 'phone', msg: '📱 Phone detected,please put it away.', data: { ...data.current } })
    }
  }, [getFrame, onWarning])

  const startMonitoring = useCallback(() => {
    if (!enabled || monitoring.current) return
    monitoring.current = true
    setTimeout(() => { if (monitoring.current) analyzeFrame() }, 5000)
    interval.current = setInterval(analyzeFrame, 4000)
  }, [enabled, analyzeFrame])

  const stopMonitoring = useCallback(() => {
    monitoring.current = false
    clearInterval(interval.current); interval.current = null
    document.exitFullscreen?.().catch(() => {})
    stopSpeaking()
  }, [])

  const getReport = useCallback(() => ({ ...data.current }), [])
  return { startMonitoring, stopMonitoring, getReport }
}
